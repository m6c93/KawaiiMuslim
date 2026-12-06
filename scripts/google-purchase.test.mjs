import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {validate} from '../supabase/functions/google-purchase/core.mjs';
const owner='a'.repeat(64),now=Date.now();
const item={productId:'kmw_family_2',expiryTime:new Date(now+60000).toISOString(),offerDetails:{basePlanId:'monthly'},autoRenewingPlan:{autoRenewEnabled:true}};
const response={externalAccountIdentifiers:{obfuscatedExternalAccountId:owner},subscriptionState:'SUBSCRIPTION_STATE_ACTIVE',acknowledgementState:'ACKNOWLEDGEMENT_STATE_PENDING',lineItems:[item]};
test('Play account binding, package products and test separation',()=>{
 const r=validate(response,owner,now);
 assert.equal(r.status,'active');assert.ok(r.acknowledge);
 for(const diff of [{testPurchase:{}},{linkedPurchaseToken:'old'},{lineItems:[]},{lineItems:[{...item,productId:'unknown'}]}, {externalAccountIdentifiers:{}}])
    assert.throws(()=>validate({...response,...diff},owner,now));
 assert.throws(()=>validate(response,'b'.repeat(64),now));
});
test('Play expiry, cancellation, pending, trial and suspension',()=>{
 for(const state of ['PENDING','ON_HOLD','PAUSED','EXPIRED','UNKNOWN'])
   assert.equal(validate({...response,subscriptionState:'SUBSCRIPTION_STATE_'+state},owner,now).status,'inactive');
 assert.equal(validate({...response,subscriptionState:'SUBSCRIPTION_STATE_CANCELED'},owner,now).status,'active');
 assert.equal(validate(response,owner,now+60000).status,'inactive');
 assert.equal(validate({...response,lineItems:[{...item,offerPhase:{freeTrial:{}}}]},owner,now).status,'trialing');
});
test('Google SQL isolates receipts, preserves existing subscriptions, expires stale grants',async()=>{
 const parent='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222';
 const db=new PGlite();
 await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create schema storage;
 create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
 grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;
 create table public.profiles(id uuid primary key,role text,is_active boolean);
 create table public.child_profiles(id uuid primary key default gen_random_uuid(),parent_id uuid references public.profiles(id));
 create table public.subscriptions(user_id uuid,plan_code text,child_limit smallint,status text,cancel_at_period_end boolean,current_period_end timestamptz,price_id text);
 create table storage.objects(id uuid default gen_random_uuid(),bucket_id text);alter table storage.objects enable row level security;grant usage on schema storage to authenticated;grant select on storage.objects to authenticated;
 create function public.can_manage_content() returns boolean language sql as $$select false$$;
 insert into profiles values('${parent}','parent',true),('${other}','parent',true);insert into storage.objects(bucket_id) values('content-books');`);
 await db.exec(await readFile(new URL('../supabase/migrations/20261010170000_apple_subscriptions.sql',import.meta.url),'utf8'));

 try{
 await db.exec(await readFile(new URL('../supabase/google-play.sql',import.meta.url),'utf8'));
 await db.query("insert into google_subscriptions(digest,user_id,encrypted_token,product,status,cancelled,expires_at,checked_at) values ($1,$2,'fixture','kmw_family_2','active',false,now()+interval '1 day',now())",[owner,parent]);
 await assert.rejects(db.query("update google_subscriptions set user_id=$1",[other]));
 const claims=async uid=>{await db.exec('reset role');await db.query("select set_config('test.uid',$1,false)",[uid]);await db.exec('set role authenticated')};
 await claims(parent);
 const sub=async()=> (await db.query('select * from get_family_subscription()')).rows;
 assert.equal((await sub())[0].child_limit,2);
 await assert.rejects(db.query('select * from google_subscriptions'));
 await claims(other);assert.equal((await sub()).length,0);
 await db.exec('reset role');
 await db.query("insert into subscriptions values ($1,'family_1_child',1,'active',false,now()+interval '1 day','test')",[other]);
 await db.query("insert into google_subscriptions values ($1,$2,'fixture','kmw_family_3','active',false,now()+interval '1 day',now()-interval '3 hours',now())",['b'.repeat(64),other]);
 await claims(other);assert.equal((await sub())[0].provider,'stripe');
 }finally{await db.close()}
});