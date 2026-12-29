import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { ayaOrders } from '../supabase/functions/admin-subscriptions/index.js';
const source=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');

test('Only positive, live Stripe invoices matching a completed Aya checkout count as paid',()=>{
  const owners=new Set(['p1','p2']);
  const order=(p,s,tag)=>({metadata:{supabase_user_id:p,plan_code:'family_1_child',aya_source:tag},status:'complete',created:105,mode:'subscription',livemode:true,client_reference_id:p,subscription:{id:s,trial_start:105,trial_end:205}});
  const inv=s=>({livemode:true,amount_paid:499,status:'paid',status_transitions:{paid_at:225},parent:{subscription_details:{subscription:s}}});
  const first=order('p1','sub_1','instagram'),second=order('p2','sub_2','tiktok');
  const orders=[first,first,second,{...order('p2','expired','qr'),created:5},order('p1','foreign','bad'),
    {...order('p1','sub_3','bio'),status:'open'}, {...second,livemode:false},order('not-a-parent','subX','direct')];
  const invoices=[inv('sub_1'),inv('sub_1'),inv('sub_3'),inv('old-renewal'),inv('expired'),inv('foreign'),inv('subX'),
    {...inv('sub_2'),amount_paid:0},{...inv('sub_2'),livemode:false},{...inv('sub_2'),status:'open'}];
  const a=ayaOrders(100,owners,orders,invoices);
  assert.deepEqual(a.all,{opened:2,trials:2,paid:1});
  assert.equal(a.instagram.paid,1);
  assert.equal(a.tiktok.paid,0);
  assert.equal(a.bio.trials,0);
  assert.equal(a.qr,undefined);
  assert.equal(a.bad,undefined);
  assert.equal(a.direct,undefined);
  assert.equal(ayaOrders(100,owners,orders,null).all.paid,null);
  assert.equal(ayaOrders(100,owners,null,[]),null);
  assert.doesNotMatch(JSON.stringify(a),/p1|p2|sub_/);
});

function enter(url,privacy=false) {
  const calls=[];
  const location=new URL(url,'https://www.kawaiimuslimworld.com');
  const window={location,KM_CONFIG:{supabaseUrl:'https://mock.invalid',supabaseAnonKey:'public'}};
  const context={window,location,document:{addEventListener(){}},navigator:{globalPrivacyControl:privacy},URL,URLSearchParams,
    fetch:async(_,init)=>{calls.push(JSON.parse(init.body))}};
  vm.runInNewContext(source('km-aya.js'),context);
  vm.runInNewContext(source('km-auth.js'),context);
  return {...window,calls};
}
test('Public notices carry one coarse channel without arbitrary text or user IDs',()=>{
  const start='/applications/kawaii-muslim-story/?episode=1&utm_source=instagram&other=secret';
  const page=enter(start);
  for (const key of ['start_1','start_1','bad','finish_1']) page.KMAya.event(key);
  assert.deepEqual(page.calls,['view_1','start_1','finish_1'].map(p_step=>({p_source:'instagram',p_step})));
  assert.equal(enter(start,true).calls.length,0);
  assert.equal(enter(start.replace('instagram','example@bad.invalid')).KMAya.source,'direct');
  assert.equal(page.KMAya.link('https://unrelated.invalid/'),'https://unrelated.invalid/');
  assert.equal(enter('/Inscription.dc.html').KMAya.source,'');
  const route=page.KMAya.link('/Inscription.dc.html?essai=1&next=%2Fapplications%2Fkawaii-muslim-story%2F%3Fepisode%3D4#signupForm');
  assert.doesNotMatch(route,/secret/);
  const target=enter(route).KMAuth.withCheckoutTarget('/Compte.dc.html?abonnement=requis');
  const login=enter('/Connexion.dc.html?reason=parent&next='+encodeURIComponent(target));
  assert.equal(login.KMAya.source,'instagram');
  assert.equal(enter(target).KMAuth.checkoutTarget(),'/applications/kawaii-muslim-story/?episode=4');
});

test('Daily event counters are write-only for visitors, bounded and require admin MFA for reports',async()=>{
  const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');
  const db=new PGlite();
  try{
    await db.exec(`create role anon;create role authenticated;create schema auth;
    create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('aal',current_setting('test.aal',true))$$;
    create function public.is_admin() returns boolean language sql as $$select current_setting('test.admin',true)='yes'$$;`);
    const sql=source('supabase/migrations/20261229183500_aya_campaign_counts.sql');
    await db.exec(sql.slice(0,sql.indexOf('select cron.schedule')));
    await db.exec("set role anon; select public.track_aya_event('bio','start_1'); select public.track_aya_event('bio','start_1')");
    await assert.rejects(db.exec("select public.track_aya_event('secret','start_1')"));
    await assert.rejects(db.exec("select public.track_aya_event('bio','paid')"));
    await assert.rejects(db.exec('select * from aya_metrics.daily'));
    await assert.rejects(db.exec('select public.admin_aya_daily(7)'));
    await db.exec("reset role;set role authenticated;set test.aal='aal2';set test.admin='no'");
    await assert.rejects(db.exec('select public.admin_aya_daily(7)'));
    await db.exec("set test.admin='yes';set test.aal='aal1'");
    await assert.rejects(db.exec('select public.admin_aya_daily(7)'));
    await db.exec("set test.aal='aal2'");
    const {rows}=await db.query('select public.admin_aya_daily(7) as totals');
    assert.deepEqual(rows[0].totals,{bio:{start_1:2}});
    await assert.rejects(db.exec('select public.admin_aya_daily(500)'));
  } finally {await db.close()}
});
