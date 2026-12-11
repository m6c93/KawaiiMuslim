const test=require('node:test');
const assert=require('node:assert/strict');
const handler=require('../api/mimi-family.js');
const catalog=require('../applications/coran/data/index.json');

test('Mimi checks the current family before sending a members-only reading',async t=>{
  const id='00000000-0000-0000-0000-000000000001';
  let role='parent',active=true,subscription=null,identity=200,failRpc=false;
  t.mock.method(global,'fetch',async(url,options)=>{
    assert.equal(options.headers.authorization,'Bearer stub');
    if(url.endsWith('/user'))return Response.json({id},{status:identity});
    if(url.includes('/profiles?'))return Response.json([{role,is_active:active}]);
    if(url.endsWith('/get_family_subscription'))return Response.json(subscription?[subscription]:[],{status:failRpc?503:200});
    throw Error('unexpected request');
  });
  async function check(chapter,expected,authenticated=true){
    const headers={};
    const res={setHeader:(k,v)=>headers[k]=v,status(n){this.code=n;return this;},json(data){this.body=data;}};
    await handler({method:'GET',query:chapter===undefined?{}:{chapter},headers:authenticated?{authorization:'Bearer stub'}:{}},res);
    assert.equal(res.code,expected);
    assert.equal(headers['Cache-Control'],'private, no-store');
    if(expected!==200 || !chapter)assert.equal(res.body.chapter,undefined);
    else assert.equal(res.body.chapter.id,Number(chapter));
    return res.body;
  }
  await check('112',401,false);await check('112',403);
  for(const id of ['1','0','115','2.1','../112',['112']])await check(id,404);
  for(const status of ['active','trialing','past_due']){
    subscription={status,current_period_end:new Date(Date.now()+3600000).toISOString()};
    assert.equal((await check(undefined,200)).access,'allowed');
    await check('112',200);await check('113',200);await check('114',200);
  }
  assert.equal(catalog.length,114);
  for(const entry of catalog){
    if(entry.id===1)continue;
    const chapter=String(entry.id);
    await check(chapter,401,false);
    const body=await check(chapter,200);
    assert.deepEqual(body.chapter,require('../applications/coran/data/'+chapter+'.json'));
  }
  subscription.current_period_end=new Date(0).toISOString();await check('113',403);
  subscription={status:'canceled'};await check('112',403);
  role='admin';await check('112',200);active=false;await check('112',403);
  active=true;identity=401;await check('112',401);
  identity=200;failRpc=true;await check('112',503);
});
