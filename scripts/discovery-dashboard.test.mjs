import test from 'node:test';
import assert from 'node:assert/strict';
import { handler, aggregate } from '../supabase/functions/admin-subscriptions/index.js';
const at=seconds=>new Date(seconds*1000).toISOString();
test('Reports only families, separates completed checkout, trial and paid invoice, ignores duplicates and Apple sandbox',()=>{
  const accounts=new Map([['first',at(20)],['older',at(3)],['waiting',at(15)]]);
  const web=[{user_id:'first',stripe_subscription_id:'sub_trial',status:'trialing',current_period_end:at(300)},
    {user_id:'older',stripe_subscription_id:'sub_ok',status:'active',current_period_end:at(400),cancel_at_period_end:true},
    {user_id:'waiting',stripe_subscription_id:null,status:'trialing'}];
  const apple=['Sandbox','Production'].map((environment,i)=>({user_id:i?'older':'first',apple_status:1,environment,expires_at:at(450)}));
  const order={client_reference_id:'first',mode:'subscription',livemode:true,created:21,metadata:{supabase_user_id:'first',plan_code:'family_1_child'},status:'complete',subscription:{trial_start:21,trial_end:300}};
  const paid={status:'paid',status_transitions:{paid_at:25},livemode:true,amount_paid:499,parent:{subscription_details:{subscription:'sub_ok'}}};
  assert.deepEqual(aggregate(10,accounts,new Set(['first','older']),web,apple,[order,order,{...order,client_reference_id:'older'}],
    [paid,paid,{...paid,subscription:'sub_trial',parent:null,amount_paid:0}],100),{accounts:2,confirmed:1,linked:1,current:1,trialing:1,stopping:1,pastDue:0,apple:1,started:1,completed:1,trials:1,paid:1});
});
test('Rejects an anonymous call, a wrong user, a stale token, missing MFA and non-admin before any protected reads',async t=>{
  const jwt=(aal='aal2',sub='member',exp=4e9)=>'Bearer a.'+Buffer.from(JSON.stringify({aal,sub,exp})).toString('base64url')+'.b';
  t.after(()=>{delete globalThis.Deno;});
  let admin=false;
  const calls=[];
  globalThis.Deno={env:{get:key=>{if(key.includes('SERVICE')||key.includes('STRIPE'))throw Error('Privileged read');return 'https://test.invalid'}}};
  t.mock.method(globalThis,'fetch',async url=>{
    calls.push(url);
    return Response.json(url.endsWith('/user')?{id:'member'}:admin);
  });
  const call=(value,days=7)=>handler(new Request('https://test.invalid/',{method:'POST',headers:{authorization:value},body:JSON.stringify({days})}));
  for(const token of ['',jwt('aal1'),jwt('aal2','another'),jwt('aal2','member',100),jwt()]){
    const result=await call(token);assert.equal(result.status,403);
  }
  admin=true;
  assert.equal((await call(jwt(),999)).status,400);
  assert.equal(calls.filter(s=>s.endsWith('is_admin')).length,2);
});
test('MFA administrator receives only counts, never names, mail or payment identifiers',async t=>{
  const jwt='Bearer a.'+Buffer.from(JSON.stringify({aal:'aal2',exp:4e9,sub:'manager'})).toString('base64url')+'.b';
  globalThis.Deno={env:{get:k=>'https://test.invalid'}};
  t.after(()=>{delete globalThis.Deno;});
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(options.method||'GET','GET');
    if(url.endsWith('/user'))return Response.json({id:'manager'});
    if(url.endsWith('is_admin'))return Response.json(true);
    if(url.includes('admin/users'))return Response.json({users:[{id:'sample',email:'account@example.org',email_confirmed_at:at(100)}]});
    if(url.includes('profiles?') && url.endsWith('offset=0'))return Response.json([{id:'sample',created_at:new Date().toISOString()}]);
    if(url.includes('stripe.com'))return Response.json({data:[],has_more:false});
    return Response.json([]);
  });
  const r=await handler(new Request('https://test.invalid/',{method:'POST',headers:{authorization:jwt},body:'{"days":7}'}));
  const data=await r.json();assert.equal(r.status,200);assert.equal(data.confirmed,1);
  assert.ok(Object.values(data).every(v=>Number.isInteger(v)));
});
