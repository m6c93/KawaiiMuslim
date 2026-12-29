import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const login=readFileSync(new URL('../Connexion.dc.html',import.meta.url),'utf8');
const source=login.slice(login.indexOf('    const loginParams'),login.indexOf('    document.getElementById("togglePassword")'));
async function run(next,role='parent',signedIn=true){
 const stored=new Map([['km-guest-mode','1']]);
 const window={location:{origin:'https://www.kawaiimuslimworld.com',search:'?reason=parent&next='+encodeURIComponent(next),replace(url){this.href=url;}}};
 const message={textContent:''};
 const sandbox=vm.createContext({window,message,URL,URLSearchParams,sessionStorage:{removeItem:k=>stored.delete(k),setItem:(k,v)=>stored.set(k,v)},KMAuth:{completeAppleSignup:async()=>false,getContext:async()=>signedIn?{profile:{role}}:null}});
 vm.runInContext(source,sandbox);
 await vm.runInContext('continueAfterAuthentication()',sandbox);
 return {window,stored,message};
}
test('parent sign-in resumes the subscription page including its query',async()=>{
 const r=await run('/Compte.dc.html?abonnement=requis');
 assert.equal(r.window.location.href,'/Compte.dc.html?abonnement=requis');
 assert.equal(r.stored.has('km-after-profile'),false);
 assert.equal(r.stored.has('km-guest-mode'),false);
 assert.match(r.message.textContent,/Connecte-toi/);
});
test('administrator still passes through MFA before any requested parent page',async()=>{
 const r=await run('/Compte.dc.html','admin');
 assert.equal(r.window.location.href,'MFA.dc.html?next=%2FChoisir-administration.dc.html');
});
test('external and backslash destinations cannot escape the site',async()=>{
 for(const next of ['//example.com/Compte.dc.html','/\\example.com/Compte.dc.html','https://example.com/']){
  const r=await run(next);assert.equal(r.window.location.href,'Profils.dc.html');
  assert.equal(r.stored.get('km-after-profile'),'Aujourd%27hui.dc.html');
 }
});
test('missing session does not continue as an authenticated parent',async()=>{
 await assert.rejects(run('/Compte.dc.html','parent',false),/Connecte-toi/);
});
const account=readFileSync(new URL('../Compte.dc.html',import.meta.url),'utf8');
test('signed-out parent stays on offers without loading private account data',async()=>{
 const prefix=account.slice(account.indexOf('    const load = async () => {'),account.indexOf('      document.querySelectorAll("[data-auth-only]")'));
 let rendered=0;
 const box=vm.createContext({KMAuth:{completeAppleSignup:async()=>false,getContext:async()=>null},renderSignedOutOffer:async()=>{rendered++;}});
 await vm.runInContext(prefix+'}; load();',box);
 assert.equal(rendered,1);
});
async function publicOffers(products,failed=false,payBeforeAccount=false){
 const apple={payBeforeAccount,pending:async()=>({paid:false}),products:async()=>{if(failed)throw Error('offline');return {products};}};
 const page=await runAccount({guest:true,apple});
 const retry=page.get('retryAppleOffer');
 return {
  nodes:page.nodes, options:page.choices, members:page.members, apple,
  billingMessage:page.get('billingMessage'),retry:()=>retry.click({currentTarget:retry})
 };
}
test('public native offers show Apple prices and free sign-up, with private views hidden',async()=>{
 const r=await publicOffers([{id:'com.kawaiimuslimworld.family1.monthly',price:'4,99 €',isEligibleForIntroOffer:false}]);
 assert.equal(r.nodes.get('logout').hidden,true);
 assert.equal(r.nodes.get('parentWelcome').hidden,false);
 assert.match(r.nodes.get('createParentAccount').textContent,/gratuitement/);
 assert.ok(r.members.every(item=>item.hidden));
 assert.equal(r.options[0].strong.textContent,'4,99 €');
 assert.equal(r.options[0].disabled,false);
 assert.equal(r.options[1].disabled,true);
 const eligible=await publicOffers([{id:'com.kawaiimuslimworld.family1.monthly',price:'4,99 €',isEligibleForIntroOffer:true}]);
 assert.match(eligible.options[0].strong.textContent,/7 jours gratuits/);
 assert.match(eligible.options[0].small.textContent,/4,99 €/);
});
test('unavailable Apple products never display fabricated prices',async()=>{
 const r=await publicOffers([],true);
 assert.ok(r.options.every(item=>item.disabled&&item.strong.textContent==='Indisponible'));
});
test('anonymous plan selection goes to account creation and never starts checkout',async()=>{
 const page=await runAccount({guest:true});
 await page.choose(2);
 assert.equal(page.navigation[0],'Inscription.dc.html?plan=family_2_children');
 assert.equal(page.requests.length,0);
});

test('pay-first Apple offers recover from unavailable prices without allowing unpaid signup',async()=>{
 for(const failure of [false,true]){
  const offer=await publicOffers([],failure,true);
  assert.ok(offer.options.every(option=>option.disabled));
  assert.equal(offer.nodes.get('createParentAccount').hidden,true);
  assert.equal(offer.nodes.get('appleOfferRecovery').hidden,false);
  assert.doesNotMatch(offer.billingMessage.textContent,/créer ton compte gratuitement/);
  offer.apple.products=async()=>({products:[{id:'com.kawaiimuslimworld.family1.monthly',price:'4,99 €'}]});
  await offer.retry();
  assert.equal(offer.options[0].disabled,false);
  assert.equal(offer.nodes.get('appleOfferRecovery').hidden,true);
  assert.equal(offer.nodes.get('createParentAccount').hidden,true);
 }
});
test('failure checking an existing Apple purchase allows a retry without another purchase',async()=>{
 const offer=await publicOffers([],false,true);
 offer.apple.pending=async()=>{throw Error('bridge offline')};
 await offer.retry();
 assert.equal(offer.nodes.get('appleOfferRecovery').hidden,false);
 assert.ok(offer.options.every(option=>option.disabled));
 offer.apple.pending=async()=>({paid:true});
 await offer.retry();
 assert.equal(offer.nodes.get('appleOfferRecovery').hidden,true);
 assert.equal(offer.nodes.get('planOptions').hidden,true);
 assert.equal(offer.nodes.get('createParentAccount').href,'Inscription.dc.html?apple_paid=1');
});
test('manual logout closes the web session even if the native bridge fails and can retry',async()=>{
 const stored=new Map([['km-active-profile-v2','parent']]);
 const storage={getItem:key=>stored.get(key),setItem:(key,item)=>stored.set(key,item),removeItem:key=>stored.delete(key)};
 let nativeClearCalls=0,webSignouts=0,offline=true;
 const window={location:new URL('https://example.test/Compte.dc.html'),
  KM_CONFIG:{supabaseUrl:'https://example.test',supabaseAnonKey:'test'},
  KMApple:{clear:async()=>{nativeClearCalls++;if(offline)throw Error('bridge offline')}},
  supabase:{createClient:()=>({auth:{signOut:async()=>{webSignouts++;return {}}}})}};
 vm.runInNewContext(readFileSync(new URL('../km-auth.js',import.meta.url),'utf8'),{URLSearchParams,URL,window,localStorage:storage,sessionStorage:storage});
 const {applePending}=await window.KMAuth.logout();
 assert.equal(applePending,true);assert.equal(webSignouts,1);assert.equal(stored.has('km-active-profile-v2'),false);
 assert.equal(window.KMAuth.hasPendingAppleLogout(),true);
 offline=false;await window.KMAuth.clearNativeSession();
 assert.equal(window.KMAuth.hasPendingAppleLogout(),false);assert.equal(nativeClearCalls,2);
});
test('web signup shows real trial terms before submission, and links to the published notices',()=>{
 const html=readFileSync(new URL('../Inscription.dc.html',import.meta.url),'utf8');
 assert.ok(html.indexOf('id="signupBillingNote"')<html.indexOf('id="submitButton"'));
 assert.ok(html.indexOf('id="webOfferTerms"')<html.indexOf('id="submitButton"'));
 assert.match(html,/href="presentation.html#tarifs"/);
 assert.match(html,/href="Confidentialite.dc.html"/);
 assert.match(html,/apple\.com\/legal\/internet-services\/itunes\/dev\/stdeula/);
});

test('leaving login opens the guest library without requiring a session, or the public parent offers',()=>{
 assert.match(login,/id="backFromLogin"[^>]*>← Retour à la découverte<\/a>/);
 const guestHref=login.match(/id="backFromLogin" href="([^"]+)"/)[1].replaceAll('&amp;','&');
 const start=login.indexOf('    if (parentDestination || loginParams');
 const block=login.slice(start,login.indexOf('    document.getElementById("forgotPassword")',start));
 const back={href:guestHref,querySelector:()=>({})};
 vm.runInNewContext(block,{parentDestination:false,loginParams:new URLSearchParams(),document:{getElementById:()=>back}});
 const target=new URL(back.href,'https://example.test');
 assert.equal(target.searchParams.get('section'),'library');
 assert.equal(target.searchParams.get('guest'),'1');
 const entry=readFileSync(new URL('../km-app-shell-entry.js',import.meta.url),'utf8');
 const storage=new Map();const sessionStorage={getItem:key=>storage.get(key),setItem:(key,val)=>storage.set(key,val)};
 const hop={href:target.href,pathname:target.pathname,search:target.search,hash:'',replace:url=>hop.next=url};
 vm.runInNewContext(entry,{window:{webkit:{messageHandlers:{kmShell:{}}}},location:hop,URL,URLSearchParams,sessionStorage});
 const window={location:new URL(hop.next)};
 const gate=readFileSync(new URL('../km-access-gate.js',import.meta.url),'utf8');
 vm.runInNewContext(gate,{window,URL,URLSearchParams,sessionStorage,document:{documentElement:{}}});
 assert.equal(window.KM_GUEST_MODE,true);
 vm.runInNewContext(block,{parentDestination:true,loginParams:new URLSearchParams('reason=parent&next=https://unrelated.invalid'),document:{getElementById:()=>back}});
 assert.equal(back.href,'Compte.dc.html');
});

// Exercise the page's actual click handlers and URL helpers, with payment and network calls stubbed.
async function runAccount({query='',guest=false,subscription=null,status=0,apple,failLoad=false}={}) {
 const nodes=new Map(), navigation=[], requests=[];
 const get=id=>{
  if(!nodes.has(id)){
   const classes=new Set();
   nodes.set(id,{textContent:'',hidden:account.split('id="'+id+'"')[1]?.split('>')[0]?.includes('hidden')??false,
    classList:{add:name=>classes.add(name),remove:name=>classes.delete(name),contains:name=>classes.has(name),
     toggle(name,on){if(on) classes.add(name);else classes.delete(name);}},
    querySelector:key=>get(id+' '+key),addEventListener(key,fn){this[key]=fn;}});
  }
  return nodes.get(id);
 };
 const choices=Array.from(account.matchAll(/data-plan="([^"]+)" data-limit="(\d)">\s*<span[^>]*>([^<]+)<\/span><strong>([^<]+)/g),
  ([,plan,limit,label,price])=>{
   const option=get(plan);
   option.dataset={plan,limit};
   option.querySelector('strong').textContent=price;
   option.strong=option.querySelector('strong');
   option.small=option.querySelector('small');
   option.querySelector('.plan-children').textContent=label;
   return option;
  });
 assert.equal(choices.length,3);
 get('planOptions').querySelectorAll=()=>choices;
 const members=[get('children'),get('parentForm')];
 const location=new URL('https://example.test/Compte.dc.html?'+query);
 location.replace=location.assign=url=>navigation.push(url);
 location.reload=()=>navigation.push(location.href);
 const client={auth:{getSession:async()=>({data:{session:guest?null:{user:{id:'parent'}}}})},
  functions:{invoke:async(endpoint,{body})=>{
   requests.push({endpoint,body});
   return status?{error:{context:{status,json:async()=>({})}}}:{data:{url:'https://stripe.test/session'}};
  }}};
 const box=vm.createContext({location,URL,URLSearchParams,console,addEventListener(){},
  history:{replaceState:(_,__,url)=>{location.href=url;}},
  document:{getElementById:get,querySelector:get,documentElement:get('html'),querySelectorAll:key=>key==='.plan-option'?choices:key==='[data-member-only]'?members:[]},
  KMApple:apple,KM_CONFIG:{supabaseUrl:location.origin,supabaseAnonKey:'test'},supabase:{createClient:()=>client},
  fetch:async()=>{throw Error('offline');}});
 box.window=box;
 vm.runInContext(readFileSync(new URL('../km-auth.js',import.meta.url),'utf8'),box);
 Object.assign(box.KMAuth,{
  getContext:async()=>guest?null:{profile:{role:'parent'},children:[]},
  getSubscription:async()=>{if(failLoad) throw Error('offline');return subscription;},
  listReadingProgress:async()=>{throw Error('offline');},
  listQuranProgress:async()=>new Promise(()=>{}),listQuranValidations:async()=>[]
 });
 for(const [,script] of account.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(script,box);
 await new Promise(resolve=>setImmediate(resolve));
 return {nodes,members,get,requests,navigation,location,choices,choose:i=>get('planOptions').click({target:{closest:()=>choices[i-1]}})};
}

const next='/books/tawakkul.html?leaf=5';
const cancelledQuery='paiement=annule&plan=family_1_child&next='+encodeURIComponent(next);
test('cancelled Stripe checkout offers the selected price with no automatic payment and one explicit request',async()=>{
 const p=await runAccount({query:cancelledQuery});
 assert.equal(p.requests.length,0);
 assert.equal(p.get('planOptions').hidden,false);
 assert.equal(p.choices[0].classList.contains('selected'),true);
 assert.match(p.get('familyPrice').textContent,/4,99/);
 assert.match(p.get('billingNote').textContent,/Carte bancaire.+7 jours.+prévu le \d/);
 await Promise.all([p.choose(1),p.choose(2)]);
 assert.equal(p.requests.length,1);
 assert.equal(p.requests[0].body.planCode,'family_1_child');
 assert.equal(p.requests[0].body.next,next);
});
test('reconnect after cancellation keeps the selected offer and only a safe return destination',async()=>{
 for(const dest of [next,'https://unrelated.invalid']){
  const p=await runAccount({guest:true,query:'paiement=annule&plan=family_1_child&next='+encodeURIComponent(dest)});
  const login=new URL(p.get('parentSignIn').href,p.location);
  const target=new URL(login.searchParams.get('next'),p.location);
  assert.equal(target.pathname,'/Compte.dc.html');
  assert.equal(target.searchParams.get('plan'),'family_1_child');
  assert.equal(target.searchParams.get('paiement'),'annule');
  assert.equal(target.searchParams.get('next'),dest===next?next:null);
  assert.equal(p.get('planOptions').hidden,true);
 }
});
test('payment returns and uncertain account states allow a status check but no checkout',async()=>{
 for(const args of [{query:'abonnement=verification'},{query:'abonnement=confirme'},{query:'session_id=cs_test'},
  {subscription:{provider:'stripe',status:'trialing'}},{subscription:{status:'incomplete'}},{failLoad:true}]){
  const p=await runAccount(args);
  assert.equal(p.get('billingCheck').hidden,false);
  assert.equal(p.get('planOptions').hidden,true);
  await p.choose(1);
  p.get('billingCheck').click();
  assert.equal(p.requests.length,0);
  assert.equal(p.navigation[0],p.location.href);
 }
 for(const status of [409,503,500]){
  const p=await runAccount({status,query:cancelledQuery});
  await p.choose(1);
  assert.equal(p.get('billingCheck').hidden,false);
  assert.equal(p.get('planOptions').hidden,true);
  await p.choose(2);
  assert.equal(p.requests.length,1);
 }
});
test('the management action follows the existing provider even when reading and Quran data are unavailable',async()=>{
 const trial={provider:'stripe',status:'trialing',child_limit:2,current_period_end:'2099-01-03T08:00:00Z'};
 const p=await runAccount({query:cancelledQuery,subscription:trial});
 assert.match(p.get('subscriptionIntro').textContent,/2099/);
 assert.match(p.get('familyPrice').textContent,/5,98/);
 assert.equal(new URL(p.get('resumeContent').href,p.location).searchParams.get('next'),next);
 const due=await runAccount({subscription:{...trial,status:'past_due'}});
 assert.equal(due.get('planOptions').hidden,true);
 assert.match(due.get('subscriptionAction').textContent,/paiement/);
 await Promise.all([due.get('subscriptionAction').click(),due.get('subscriptionAction').click()]);
 assert.equal(due.requests.length,1);
 assert.equal(due.requests[0].endpoint,'create-portal-session');
 const apple=await runAccount({subscription:{provider:'apple',status:'active'}});
 await apple.get('subscriptionAction').click();
 assert.equal(apple.navigation[0],'https://apps.apple.com/account/subscriptions');
 assert.equal(apple.requests.length,0);
 const native=await runAccount({subscription:trial,apple:{}});
 assert.equal(native.get('subscriptionAction').hidden,true);
 assert.match(native.get('billingNote').textContent,/kawaiimuslimworld.com/);
 assert.equal(native.requests.length,0);
});
test('a portal error can be retried without opening a new checkout',async()=>{
 const p=await runAccount({subscription:{provider:'stripe',status:'past_due'},status:503});
 const action=p.get('subscriptionAction');
 await action.click();
 assert.equal(action.disabled,false);
 assert.equal(p.get('billingHelp').hidden,false);
 await action.click();
 assert.deepEqual(p.requests.map(req=>req.endpoint),['create-portal-session','create-portal-session']);
});
test('native Apple can retry a cancellation but cannot repeat a pending purchase',async()=>{
 let purchases=0;
 const apple={
  products:async()=>({products:[{id:'com.kawaiimuslimworld.family1.monthly',price:'4,99 €'}]}),
  purchase:async()=>++purchases===1?{cancelled:true}:{pending:true}
 };
 const p=await runAccount({apple,query:'paiement=apple'});
 await p.choose(1);
 assert.equal(p.get('planOptions').hidden,false);
 assert.equal(p.choices[1].disabled,true);
 await p.choose(1);
 assert.equal(p.get('planOptions').hidden,true);
 assert.equal(p.get('billingCheck').hidden,false);
 await p.choose(1);
 assert.equal(purchases,2);
 assert.equal(p.requests.length,0);
});
