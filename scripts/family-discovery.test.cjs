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
test('Three styles in each category for a new profile, original wardrobes and gifts preserved',()=>{
  const finishes=require('../mon-mimi/mimi-finishes.js');
  const current=storage();
  assert.equal(finishes.initWardrobe(current),false);
  for(const [name,category] of Object.entries(finishes.groups)){
    const starter=category.items.filter(([id,,,level])=>level===0 && !['aucune','aucun'].includes(id) && !finishes.needsFamily(name,id));
    assert.equal(starter.length,3,name);
    for(const [id,,,level] of category.items)if(level)assert.equal(finishes.needsFamily(name,id),false);
  }
  const dress={crest:'pastel-iris'};
  assert.equal(finishes.resolveDressing(dress,0,false).crest,'nature');
  assert.equal(finishes.resolveDressing(dress,0,true).crest,'pastel-iris');
  assert.equal(finishes.initWardrobe(current),false);
  assert.equal(finishes.needsFamily('crest','pastel-iris'),true);
  const old=storage();
  old.setItem('wardrobe.catalogue.v1','starter');
  finishes.initWardrobe(old);
  assert.equal(finishes.needsFamily('crest','pastel-iris'),false);
  assert.equal(finishes.needsFamily('scarf','pastel-iris'),true);
  const classic=storage();
  classic.setItem('kmw.monmimi.dressing.v1',JSON.stringify(dress));
  assert.equal(finishes.initWardrobe(classic),true);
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
