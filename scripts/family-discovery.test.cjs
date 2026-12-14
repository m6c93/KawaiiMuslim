const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const api=require('../api/mimi-family.js');
const {createGarden}=require('../mon-mimi/mimi-garden.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');

function storage(){
  const data=new Map();
  return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),get length(){return data.size},key:i=>Array.from(data.keys())[i]};
}
test('Two actual styles per category, plus the option to remove an accessory',()=>{
  const f=require('../mon-mimi/mimi-finishes.js');
  for(const [key,category] of Object.entries(f.groups)){
    const free=category.items.filter(([id])=>!['aucune','aucun'].includes(id) && !f.needsFamily(key,id));
    assert.equal(free.length,2,key);
    assert.deepEqual(free.map(([id])=>id).sort(),[...f.starter[key]].sort());
    for(const [id,,,level] of category.items){
      const saved={[key]:id};
      const restricted=f.resolveDressing(saved,100,false)[key];
      const remove=['aucun','aucune'].includes(id);
      assert.equal(restricted===id,remove||f.starter[key].includes(id),key+' '+id);
      assert.equal(f.resolveDressing(saved,level,true)[key],id);
      if(level)assert.notEqual(f.resolveDressing(saved,level-1,true)[key],id);
      if(remove)assert.equal(f.needsFamily(key,id),false);
    }
    if(f.quick[key])assert.deepEqual(f.quick[key].map(id=>f.needsFamily(key,id)),[false,false,true]);
  }
  assert.equal(f.needsFamily('scarf',f.sakuraId),true);
});
test('Two room themes and two coordinated outfits are wearable without membership',()=>{
  let full=false;
  const f=require('../mon-mimi/mimi-finishes.js');
  const context={MimiFamily:{allowed:()=>full},MimiFinishes:f};
  const themes=vm.runInNewContext(read('mon-mimi/mimi-room-themes.js')+'\nMimiRoomThemes',context);
  assert.equal(themes.options.filter(t=>!themes.locked(t.id)).length,2);
  const free=f.outfits.filter(look=>Object.entries(look.pieces).every(([key,id])=>!f.needsFamily(key,id)));
  assert.equal(free.length,2);
  for(const look of f.outfits){
    for(const [key,id] of Object.entries(look.pieces)){
      assert.equal(f.resolveDressing(look.pieces,0,true)[key],id);
    }
  }
  full=true;
  assert.ok(themes.options.every(t=>!themes.locked(t.id)));
});
test('A saved family look survives expiry and cannot be reapplied before renewal',async()=>{
  const finishes=require('../mon-mimi/mimi-finishes.js');
  const {createLookbook}=require('../mon-mimi/mimi-lookbook.js');
  for(const marker of ['classic','starter','discovery-v2']){
    const data=storage(),key='kmw.monmimi.dressing.v1';
    const original=JSON.stringify({companion:'mimi',crest:'pastel-iris',scarf:'pastel-lagon',sakura:['scarf']});
    data.setItem('wardrobe.catalogue.v1',marker);
    data.setItem(key,original);
    let full=true;
    const book=createLookbook({storage:data,scope:'user',current:()=>true,finishes,count:()=>100,
      companions:{id:id=>id,forms:{mimi:{species:'Oiseau'}}},family:{allowed:()=>full,refresh:async()=>{}}});
    assert.equal(await book.change('save',book.view(),0,'Ma tenue'),'ok');
    full=false;
    const state=book.view(),saved=state.slots[0].look;
    assert.equal(state.wear.crest,'nature');
    assert.equal(book.outfit('mimi',saved).crest,'pastel-iris');
    assert.equal(book.outfit('mimi',saved).scarf,finishes.sakuraId);
    assert.equal(book.available(saved),false);
    assert.equal(await book.change('apply',state,0),'locked');
    assert.equal(data.getItem(key),original);
    full=true;
    assert.equal(await book.change('apply',book.view(),0),'ok');
    assert.equal(book.view().wear.crest,'pastel-iris');
  }
});
test('One pot can be reused. Every plant can be finished after trial expiry',async()=>{
  const data=storage();
  let time=Date.UTC(2026,11,5,12),full=false;
  const g=createGarden({storage:data,now:()=>time,timezone:()=>'Europe/Paris',family:()=>full});
  assert.deepEqual(g.summary().free,['rose','bleuet','tournesol']);
  assert.ok(await g.act('rose','planted'));
  assert.equal(await g.act('bleuet','planted'),false);
  assert.equal(await g.act('rose','watered'),false);
  full=true;
  assert.ok(await g.act('perceneige','planted'));
  full=false;
  time+=86400000;
  for(const id of ['rose','perceneige'])assert.ok(await g.act(id,'watered'));
  time+=86400000;
  for(const id of ['rose','perceneige'])assert.ok(await g.act(id,'bloomed'));
  assert.deepEqual(g.summary().free,['bleuet','tournesol']);
  assert.ok(await g.compose('rose','perceneige'));
  assert.equal(g.collection().length,1);
  assert.ok(await g.act('bleuet','planted'));
  assert.equal(g.summary().flowers,2);
});
test('Free reader allows five pages or two drawings',()=>{
  for (const slug of ['tawakkul','miracles','invocations','hijabi']){
    const data=JSON.parse(read('books/'+slug+'-decouverte.html').match(/id="bookConfig">([\s\S]*?)<\/script>/)[1]);
    assert.equal(data.pages.length+(data.numberOffset||0),slug==='hijabi'?2:5);
    assert.ok(data.discovery);
  }
});
test('Public catalogues contain only the offered stories and card titles',()=>{
  const stories=JSON.parse(read('prophetes/stories.json'));
  assert.equal(stories.length,25);
  assert.deepEqual(stories.filter(row=>row.bubbles).map(r=>r.id),[0,1,2]);
  const ctx={window:{}};
  vm.runInNewContext(read('invocation-cards-data.js'),ctx);
  assert.equal(ctx.window.KMInvocationCards.length,10);
  assert.ok(ctx.window.KMInvocationCards.every(card=>card.title&&!card.arabic&&!card.translation));
});
test('Full collections require a current membership or trial',async t=>{
  let status='trialing',future=true;
  t.mock.method(global,'fetch',async url=>{
    if(url.endsWith('/user'))return Response.json({id:'00000000-0000-0000-0000-000000000001'});
    if(url.includes('/profiles?'))return Response.json([{is_active:true,role:'parent'}]);
    return Response.json([{status,current_period_end:new Date(Date.now()+(future?1:-1)*600000).toISOString()}]);
  });
  async function get(query,signed=true){
    const res={headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(obj){this.body=obj}};
    await api({method:'GET',headers:signed?{authorization:'Bearer fixture'}:{},query},res);
    assert.match(res.headers['Cache-Control'],/no-store/);
    return res;
  }
  for(const collection of ['prophets','invocations']){
    const query={collection};
    assert.equal((await get(query,false)).code,401);
    for(status of ['active','trialing']){
      future=true;
      const result=await get(query);
      assert.equal(result.code,200);
      assert.equal(result.body.entries.length,collection==='prophets'?22:10);
      future=false;
      assert.equal((await get(query)).code,403);
    }
    future=true;status='canceled';
    assert.equal((await get(query)).code,403);
  }
  assert.equal((await get({collection:'other'})).code,404);
  assert.equal((await get({collection:'prophets',chapter:'2'})).code,404);
});
