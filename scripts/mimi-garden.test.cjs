const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createGarden,seeds} = require('../mon-mimi/mimi-garden.js');

function setup({data=new Map(), profile='guest', current=()=>true, timezone='Europe/Paris', locks}={}) {
  let at=Date.parse('2026-12-08T10:00:00Z');
  const storage={
    getItem:k=>data.get(profile+':'+k)??null,
    setItem:(k,v)=>data.set(profile+':'+k,v)
  };
  const events=[];
  const garden=createGarden({storage,scope:profile,locks,current,timezone:()=>timezone,now:()=>at,changed:(...args)=>events.push(args)});
  function legacy(id,bloom=true) {
    const planted=Date.parse('2026-11-01T10:00:00Z');
    storage.setItem('garden.pot.v1.'+id,JSON.stringify({id,zone:'Europe/Paris',planted,watered:planted+86400000,bloomed:bloom?planted+2*86400000:null}));
  }
  return {garden,data,events,legacy,storage,date:d=>at=Date.parse(d),advance:()=>at+=86400000};
}

test('existing shelf is read in place. All three original flowers immediately unlock new seeds and bouquets',async()=>{
  const x=setup();
  ['rose','bleuet','tournesol'].forEach(id=>x.legacy(id));
  const before=Array.from(x.data);
  const s=x.garden.summary();
  assert.equal(s.flowers,3);
  assert.equal(s.free.length,7);
  assert.equal(s.action,'Composer un bouquet');
  assert.equal(s.firstBloomAt,Date.parse('2026-11-03T10:00Z'));
  assert.deepEqual(Array.from(x.data),before);
  assert.deepEqual(await x.garden.compose('rose','bleuet'),{surprise:'Papillon'});
  assert.deepEqual(Array.from(x.data).slice(0,3),before);
  assert.equal(x.garden.summary().flowers,3);
});

test('beginners can decorate immediately, find a different seasonal seed in each quarter and catch up later',async()=>{
  const x=setup();
  assert.equal(await x.garden.decorate('ornament','moulin'),true);
  assert.equal(await x.garden.decorate('border','vichy'),true);
  assert.deepEqual(x.garden.decor(0),{border:'vichy',ornament:'moulin'});
  for(const [date,id] of [['2026-12-10','perceneige'],['2027-03-10','tulipe'],['2027-06-10','coquelicot'],['2027-09-10','aster']]){
    x.date(date+'T12:00Z');
    const s=x.garden.summary();
    assert.equal(s.seasonal,id);
    assert.deepEqual(s.free,['rose','bleuet','tournesol',id]);
  }
  assert.equal(await x.garden.act('tulipe','planted'),false);
  assert.equal(await x.garden.act('aster','planted'),true);
  x.date('2028-03-20T12:00Z');
  assert.equal(await x.garden.act('aster','watered'),true);
  assert.equal(await x.garden.act('aster','bloomed'),false);
  x.advance();
  assert.equal(await x.garden.act('aster','bloomed'),true);
  assert.ok(x.garden.summary().free.includes('paquerette'));
  x.legacy('rose');x.legacy('bleuet');
  assert.ok(x.garden.summary().free.includes('perceneige'));
});

test('legacy buds survive missed visits, clock changes, retries and DST in the planting timezone',async()=>{
  const x=setup();
  x.legacy('rose',false);
  assert.equal(await x.garden.act('tournesol','planted'),false);
  x.date('2028-08-01T11:00Z');
  assert.equal(await x.garden.act('rose','bloomed'),true);
  assert.equal(await x.garden.act('rose','bloomed'),false);
  const y=setup();
  y.date('2027-03-27T22:55Z');
  assert.equal(await y.garden.act('bleuet','planted'),true);
  const abroad=setup({data:y.data,timezone:'Pacific/Honolulu'});
  abroad.date('2027-03-26T23:10Z');
  assert.equal(abroad.garden.summary().ready,false);
  abroad.date('2027-03-27T23:05Z');
  assert.deepEqual(await Promise.all([abroad.garden.act('bleuet','watered'),abroad.garden.act('bleuet','watered')]),[true,false]);
  abroad.date('2027-03-28T22:05Z');
  assert.equal(await abroad.garden.act('bleuet','bloomed'),true);
});

test('all ten varieties and 45 pairings can be collected for free. Replaying a pairing keeps its first date and gift',async()=>{
  const x=setup();
  for(const id of Object.keys(seeds)){
    assert.equal(await x.garden.act(id,'planted'),true,id);
    x.advance();assert.equal(await x.garden.act(id,'watered'),true,id);
    x.advance();assert.equal(await x.garden.act(id,'bloomed'),true,id);
  }
  assert.equal(x.garden.summary().flowers,10);
  assert.deepEqual(x.garden.summary().free,[]);
  assert.equal(x.garden.summary().action,'Composer un bouquet');
  const ids=Object.keys(seeds),gifts=[];
  for(const [i,left] of ids.entries())for(const right of ids.slice(i+1)){
    const result=await x.garden.compose(left,right);
    if(result.surprise)gifts.push(result.surprise);
  }
  assert.deepEqual(gifts,['Papillon','Nichoir','Lanterne']);
  const original=x.garden.collection().find(x=>x.ids.join('.')==='bleuet.rose');
  x.advance();
  assert.deepEqual(await x.garden.compose('bleuet','rose'),{surprise:null});
  const all=x.garden.collection();
  assert.equal(all.length,45);
  assert.deepEqual(all[0].ids,original.ids);
  assert.equal(all[0].first,original.first);
  assert.ok(all[0].last>original.last);
  assert.equal(await x.garden.decorate('ornament','lanterne'),true);
  const restored=setup({data:x.data}).garden;
  assert.equal(restored.collection().length,45);
  assert.equal(restored.decor(45).ornament,'lanterne');
});

test('writes reject incomplete bouquets, locked ornaments, stale profiles and unavailable storage',async()=>{
  let active=true;
  const x=setup({current:()=>active});
  x.legacy('rose');x.legacy('bleuet',false);
  assert.equal(await x.garden.compose('rose','bleuet'),false);
  assert.equal(await x.garden.compose('rose','rose'),false);
  assert.equal(await x.garden.compose('rose','absent'),false);
  assert.equal(await x.garden.decorate('ornament','papillon'),false);
  x.legacy('bleuet');
  active=false;
  assert.equal(await x.garden.compose('rose','bleuet'),false);
  assert.equal(await x.garden.act('tournesol','planted'),false);
  assert.equal(await x.garden.decorate('border','sauge'),false);
  assert.equal(setup({data:x.data,profile:'child:autre'}).garden.summary().flowers,0);
  active=true;
  x.storage.setItem=()=>{throw Error('Storage unavailable');};
  assert.equal(await x.garden.compose('rose','bleuet'),false);
  assert.equal(await x.garden.decorate('border','sauge'),false);
  assert.equal(await x.garden.act('tournesol','planted'),false);
  assert.equal(x.events.length,0);
});

test('competing requests use the same profile lock. Different bouquets persist and an identical one earns one surprise', async()=>{
  let tail=Promise.resolve();
  const locks={request:(key,fn)=>{assert.equal(key,'mon-mimi-garden:guest');tail=tail.then(fn);return tail;}};
  const x=setup({locks}),y=setup({data:x.data,locks});
  ['rose','bleuet','tournesol'].forEach(id=>x.legacy(id));
  const results=await Promise.all([x.garden.compose('rose','bleuet'),y.garden.compose('bleuet','rose'),y.garden.compose('rose','tournesol')]);
  assert.deepEqual(results,[{surprise:'Papillon'},{surprise:null},{surprise:null}]);
  assert.equal(x.garden.collection().length,2);
});

test('Today reads the same pots without starting a room, writing rewards or leaking another profile',()=>{
  const vm=require('node:vm');
  const fs=require('node:fs');
  const path=require.resolve('../mon-mimi/mimi-garden.js');
  const data=new Map();
  let active=true;
  const host={document:{},location:{pathname:"/Aujourd'hui.dc.html"},
    KMActivityProgress:{scope:'child:9',isCurrent:()=>active},localStorage:{getItem:k=>data.get(k)}};
  host.window=host;
  vm.runInNewContext(fs.readFileSync(path,'utf8'),host);
  assert.deepEqual(Object.keys(host.MimiGarden),['summary']);
  const prefix='kmw.monmimi.profile:child:9:';
  data.set(prefix+'garden.pot.v1.lavande',JSON.stringify({planted:946684800000,zone:'Europe/Paris'}));
  assert.equal(host.MimiGarden.summary().color,'lavande');
  assert.equal(host.MimiGarden.summary().stage,1);
  assert.equal(host.MimiGarden.summary().ready,true);
  active=false;
  assert.equal(host.MimiGarden.summary().stage,0);
});

test('a malformed record leaves the other pots, pairings and decorations readable',async()=>{
  const x=setup();
  x.legacy('rose');x.legacy('bleuet');x.legacy('tournesol');
  await x.garden.compose('rose','bleuet');
  x.storage.setItem('garden.pot.v1.tulipe','{');
  x.storage.setItem('garden.pot.v1.cosmos',JSON.stringify({planted:1,zone:'Mars'}));
  x.storage.setItem('garden.bouquet.v1.bleuet.tournesol','{"first":400,"last":200}');
  x.storage.setItem('garden.decor.v1.ornament','"unknown"');
  assert.equal(x.garden.summary().flowers,3);
  assert.equal(x.garden.collection().length,1);
  assert.equal(x.garden.decor(1).ornament,'simple');
});
