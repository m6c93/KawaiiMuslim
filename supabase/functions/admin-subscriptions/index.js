// Admin dashboard only. Read existing family subscriptions and verified Stripe records.
// No event collection, writes, contact details in results or changes to payment flows.
const cors = {
  'Access-Control-Allow-Origin': 'https://www.kawaiimuslimworld.com',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control':'private, no-store', 'Content-Type':'application/json'
};
const response = (data,status=200)=>new Response(JSON.stringify(data),{status,headers:cors});
const familyPlans = new Set(['family_1_child','family_2_children','family_3_children']);
const timestamp = val => new Date(val).getTime()/1000;
const familyPlan = obj => familyPlans.has(obj?.metadata?.plan_code);
export function aggregate(since,accounts,verified,linked,apple,checkout,invoices,now) {
  const members=new Map(linked.filter(s=>s.stripe_subscription_id?.startsWith('sub_') && accounts.has(s.user_id)).map(s=>[s.stripe_subscription_id,s]));
  const recent=new Set([...accounts].filter(([,created])=>timestamp(created)>=since).map(([id])=>id));
  const count=fn=>new Set([...members.values()].filter(fn).map(s=>s.user_id)).size;
  const valid=s=>timestamp(s.current_period_end)>now;
  const results={
    accounts:recent.size,
    confirmed:verified ? [...recent].filter(id=>verified.has(id)).length : null,
    linked:count(s=>recent.has(s.user_id)),
    current:count(s=>s.status==='active' && valid(s)),
    trialing:count(s=>s.status==='trialing' && valid(s)),
    stopping:count(s=>s.cancel_at_period_end && valid(s) && ['active','trialing'].includes(s.status)),
    pastDue:count(s=>['past_due','unpaid'].includes(s.status)),
    apple:apple ? new Set(apple.filter(a=>accounts.has(a.user_id)&&a.environment==='Production'&&
      !a.revoked_at && [1,4].includes(a.apple_status) && timestamp(a.expires_at)>now).map(a=>a.user_id)).size : null
  };
  if (checkout) {
    const started=new Set(), trials=new Set(), completed=new Set();
    for(const entry of checkout) {
      const id=entry.client_reference_id;
      if(!entry.livemode || entry.mode!=='subscription' || entry.created<since ||
         !accounts.has(id) || entry.metadata?.supabase_user_id!==id || !familyPlan(entry)) continue;
      started.add(id);
      if (entry.status==='complete') {
        completed.add(id);
        const s=entry.subscription;
        if(s && typeof s==='object' && s.trial_start>=since && s.trial_end>s.trial_start) trials.add(id);
      }
    }
    Object.assign(results,{started:started.size,completed:completed.size,trials:trials.size});
  }
  if(invoices) {
    const paid=new Set();
    for(const bill of invoices) {
      const details=bill.parent?.subscription_details;
      const member=members.get(details?.subscription || bill.subscription);
      if(!bill.livemode || bill.status!=='paid' || !(bill.amount_paid>0) ||
         !(bill.status_transitions?.paid_at>=since)) continue;
      const id=member?.user_id || (familyPlan(details) && details.metadata.supabase_user_id);
      if(accounts.has(id)) paid.add(id);
    }
    results.paid=paid.size;
  }
  return results;
}
// Only orders originating in the selected window. A renewal of an older membership
// cannot count as a new campaign sale. Never return account or transaction IDs.
export function ayaOrders(since,accounts,checkout,invoices) {
  if (!Array.isArray(checkout)) return null;
  const allowed=new Set(['instagram','tiktok','youtube','bio','accueil','boutique','partenaire','qr','direct','partage','appli']);
  const paid=Array.isArray(invoices)?new Set():null;
  if (paid) for (const invoice of invoices) {
    if (!invoice.livemode || invoice.status!=='paid' || !(invoice.amount_paid>0) ||
        !(invoice.status_transitions?.paid_at>=since)) continue;
    const sub=invoice.parent?.subscription_details?.subscription || invoice.subscription;
    const key=typeof sub==='string'?sub:sub?.id;
    if (key) paid.add(key);
  }
  const groups=new Map();
  function bucket(name) {
    if(!groups.has(name)) groups.set(name,{opened:new Set(),trials:new Set(),paid:new Set()});
    return groups.get(name);
  }
  bucket('all');
  for(const entry of checkout) {
    const source=entry.metadata?.aya_source, owner=entry.client_reference_id;
    if (!allowed.has(source) || !entry.livemode || entry.mode!=='subscription' || !(entry.created>=since)
        || !accounts.has(owner) || entry.metadata.supabase_user_id!==owner || !familyPlan(entry)) continue;
    for (const counts of [bucket(source),bucket('all')]) {
      counts.opened.add(owner);
      if (entry.status!=='complete') continue;
      const sub=entry.subscription;
      if (sub?.trial_start>=since && sub.trial_end>sub.trial_start) counts.trials.add(owner);
      const key=typeof sub==='string'?sub:sub?.id;
      if (key && paid?.has(key)) counts.paid.add(owner);
    }
  }
  return Object.fromEntries([...groups].map(([name,b])=>[name,{opened:b.opened.size,trials:b.trials.size,paid:paid?b.paid.size:null}]));
}

async function json(url,headers,options={}) {
  const r=await fetch(url,{headers,redirect:'error',signal:AbortSignal.timeout(7000),...options});
  if(!r.ok) throw Error('Read failed');
  return r.json();
}
async function stripeList(resource,options,secret) {
  if(!secret) throw Error('Missing Stripe');
  const params=new URLSearchParams({limit:'100',...options});
  const data=[];
  for(let page=0;page<10;page++){
    const r=await json('https://api.stripe.com/v1/'+resource+'?'+params,{
      Authorization:'Bearer '+secret,'Stripe-Version':'2026-07-29.dahlia'
    });
    data.push(...r.data);
    if(!r.has_more) return data;
    params.set('starting_after',r.data.at(-1).id);
  }
  throw Error('Incomplete period');
}
export async function handler(req) {
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  if(req.method!=='POST')return response({},405);
  const authorization=req.headers.get('authorization')||'';
  const base=Deno.env.get('SUPABASE_URL');
  const headers={apikey:Deno.env.get('SUPABASE_ANON_KEY'),Authorization:authorization};
  const denied=()=>response({error:'Accès administrateur vérifié requis.'},403);
  let days,includeAya;
  try {
    if(!/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(authorization))return denied();
    // Validate the bearer at Auth before reading claims, then check role and MFA again in Postgres.
    const user=await json(base+'/auth/v1/user',headers);
    const segment=authorization.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
    const claims=JSON.parse(atob(segment.padEnd(Math.ceil(segment.length/4)*4,'=')));
    if(!user?.id || claims.sub!==user.id || claims.aal!=='aal2' || !(claims.exp>Date.now()/1000))return denied();
    if(await json(base+'/rest/v1/rpc/is_admin',headers)!==true) return denied();
    const body=await req.json();
    days=body.days;
    includeAya=body.aya===true;
    if(![7,30,90].includes(days))return response({},400);
  } catch {return denied();}
  try {
    const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const read=path=>json(base+path,{apikey:key,Authorization:'Bearer '+key});
    const rows=async path=>{
      const list=[];
      for(let page=0;page<30;page++){
        const batch=await read('/rest/v1/'+path+'&limit=500&offset='+list.length);
        if(!batch.length)return list;
        list.push(...batch);
      }
      throw Error('Incomplete result');
    };
    const confirmed=async()=>{
      const set=new Set();
      for(let page=1;page<=30;page++){
        const {users}=await read('/auth/v1/admin/users?page='+page+'&per_page=200');
        if(!users.length)return set;
        for(const user of users)if(user.email_confirmed_at)set.add(user.id);
        if(users.length<200)return set;
      }
      throw Error('Incomplete result');
    };
    const now=Math.floor(Date.now()/1000),since=now-86400*days;
    const secret=Deno.env.get('STRIPE_SECRET_KEY');
    const [parents,verified,subscriptions,apple,sessions,invoices]=await Promise.all([
      rows('profiles?role=eq.parent&select=id,created_at&order=id'),
      confirmed().catch(()=>null),
      rows('subscriptions?select=user_id,status,cancel_at_period_end,current_period_end,stripe_subscription_id&order=user_id'),
      rows('apple_subscriptions?environment=eq.Production&select=user_id,environment,revoked_at,apple_status,expires_at&order=original_transaction_id').catch(()=>null),
      stripeList('checkout/sessions',{'created[gte]':String(since),'expand[]':'data.subscription'},secret).catch(()=>null),
      stripeList('invoices',{status:'paid','created[gte]':String(since)},secret).catch(()=>null)
    ]);
    const result=aggregate(since,new Map(parents.map(p=>[p.id,p.created_at])),verified,subscriptions,apple,sessions,invoices,now);
    if(includeAya) result.aya=ayaOrders(since,new Set(parents.map(p=>p.id)),sessions,invoices);
    return response({days,...result});
  }catch{return response({error:'Statistiques momentanément indisponibles.'},503);}
}
if(typeof Deno!=='undefined') Deno.serve(handler);
