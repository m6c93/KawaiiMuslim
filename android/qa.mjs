import {execFileSync,spawn} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {setTimeout as sleep} from 'node:timers/promises';
import {createRequire} from 'node:module';
import {runPhotoQa} from './qa-photo.mjs';
import {runQuranQa} from './qa-quran.mjs';
const require=createRequire(import.meta.url);
const origin=process.env.KMW_QA_ORIGIN;
if(origin!=='http://127.0.0.1:8765')throw Error('QA loopback only');
const adb=(...args)=>execFileSync('adb',args.map(String),{maxBuffer:12000000});
const shell=(...args)=>adb('shell',...args).toString().trim();
const screen=name=>writeFileSync('results/'+name+'.png',adb('exec-out','screencap','-p'));
mkdirSync('results',{recursive:true});
const tabs=await (await fetch('http://127.0.0.1:9222/json')).json();
const ws=new WebSocket(tabs[0].webSocketDebuggerUrl);
await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=no});
let id=0, intercept;
const pending=new Map();
ws.onmessage=e=>{const m=JSON.parse(e.data);
  if(m.id)pending.get(m.id)?.(m);
  if(m.method==='Fetch.requestPaused')intercept(m.params);
  if(m.method==='Page.javascriptDialogOpening')send('Page.handleJavaScriptDialog',{accept:false});
};
function send(method,params={}){
  const seq=++id;
  return new Promise((ok,no)=>{
    const timer=setTimeout(()=>{pending.delete(seq);no(Error(method+' timeout'))},12000);
    pending.set(seq,m=>{pending.delete(seq);clearTimeout(timer);m.error?no(Error(m.error.message)):ok(m.result)});
    ws.send(JSON.stringify({id:seq,method,params}));
  });
}
await send('Page.enable');
const q=JSON.stringify;
async function js(code){
  const expression='(()=>{const f=document.querySelector("iframe.km-app-view.is-active"),d=f?.contentDocument||document,$=s=>d.querySelector(s),all=s=>[...d.querySelectorAll(s)],visible=e=>!!e&&e.getBoundingClientRect().width>0&&getComputedStyle(e).visibility!=="hidden";return ('+code+')})()';
  const r=await send('Runtime.evaluate',{expression,returnByValue:true,userGesture:true});
  if(r.exceptionDetails)throw Error((r.exceptionDetails.exception?.description||r.exceptionDetails.text).slice(0,135));
  return r.result?.value;
}
async function wait(code,seconds=17){
  let err;const deadline=Date.now()+seconds*1000;
  do{try{const x=await js(code);if(x)return x}catch(e){err=e}await sleep(350)}while(Date.now()<deadline);
  throw Error(code.slice(0,155)+(err?' '+err.message:''));
}
const click=async s=>{await wait('$('+q(s)+')!=null');await js('$('+q(s)+').click()')};
const go=async path=>{await js('location.assign('+q(new URL(path,origin).href)+')');await sleep(700)};
const ready=k=>'document.body.dataset.kmSection==='+q(k)+' && !!f && d.body.innerText.length>30';
const section=async (k,guest=true)=>{await go('/Application.dc.html?section='+k+(guest?'&guest=1':''));await wait(ready(k),30)};
const results=[];
async function test(label,fn){
  const start=Date.now();
  try{await fn();results.push({label,ok:true,ms:Date.now()-start});console.log('PASS',label)}
  catch(e){results.push({label,ok:false,error:e.message});console.log('FAIL',label,e.message);
    try{screen('fail-'+results.length);console.log(await js('[d.location.pathname,d.body.innerText.slice(0,240)]'))}catch{}
  }
  writeFileSync('results/checks.json',JSON.stringify(results,null,2));
}
function check(value,message){if(!value)throw Error(message)}
async function rotate(n){
  // Drive Android's screen configuration directly on headless tablets.
  if(process.argv[3]==='tablet'){shell('wm','size',n?'960x600':'600x960');await sleep(1600);return}
  shell('settings','put','system','accelerometer_rotation','0');shell('settings','put','system','user_rotation',n);await sleep(1350)}
const finish=()=>{ws.close();process.exitCode=results.some(r=>!r.ok)?1:0};

if(process.argv[2]==="guest"){

await test('Accueil, navigation tactile et retour Android',async()=>{
 await wait(ready('today')+' && location.search.includes("guest=1")',35);
 await wait('visible($("#prayerCityButton"))');screen('accueil');
 check(await js('!visible($("#prayerLocateButton")) && !visible(document.querySelector(".km-guest-signup"))'),'offre ou GPS');
 for(const [i,k] of ['library','workshop','invocations','apps'].entries()){
  const rect=await js('document.querySelector(".km-app-nav a[data-km-nav-index=\\"'+(i+1)+'\\"]").getBoundingClientRect().toJSON()');
  const pt={x:rect.x+rect.width/2,y:rect.y+rect.height/2};
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]});
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  try{await wait(ready(k),32)}catch(e){console.log('Navigation state',await js('[document.querySelector("#kmAppStatus")?.innerText,[...document.querySelectorAll("iframe.km-app-view")].map(x=>({path:x.getAttribute("src"),state:x.contentDocument?.readyState,react:!!x.contentWindow?.React,root:!!x.contentDocument?.querySelector("#dc-root")?.firstElementChild,boot:x.contentDocument?.querySelector("#kmLibraryBoot")?.className}))]'));throw e}await sleep(450);
  check(await js('d.documentElement.scrollWidth<=d.documentElement.clientWidth+3'),k+' largeur');
 }
 shell('input','keyevent',4);await wait(ready('invocations'));
});
await test('Ville Saint-Denis, cinq horaires et mémorisation',async()=>{
 await section('today');await click('#prayerCityButton');
 await js('($("#prayerCityInput").value="93200",$("#prayerCityInput").dispatchEvent(new Event("input",{bubbles:true})))');
 await wait('all("#prayerCitySuggestions button").some(x=>/Saint.Denis/i.test(x.innerText))');
 await js('all("#prayerCitySuggestions button").find(x=>/Saint.Denis/i.test(x.innerText)).click()');
 const times=' /Saint.Denis/i.test($("#prayerCityLabel").textContent) && ($("#prayerSchedule").textContent.match(/\\d\\d:\\d\\d/g)||[]).length>=5';
 await wait(times,25);await section('today');await wait(times);screen('horaires');
});
await test('Invocation, lecture trilingue et verrou audio',async()=>{
 await section('invocations');await wait('all("[data-locked-dua]").length>0 && all("[data-read]").length===0');
 await click('[data-locked-dua]');await wait('$("#km-discovery-unlock")?.open');
 check(await js('!visible($(".km-unlock-price")) && $(".km-unlock-primary").href.includes("Connexion.dc")'),'offre visible');
 await section('today');await click('#duaReference summary');
 await wait('$("#duaReference").open && [".dua-arabic",".dua-phonetic",".dua-translation"].every(k=>$(k).textContent.trim().length>4)');
 screen('invocation');await click('#duaReference [data-listen]');await wait('$("#weeklyDua audio")?.currentTime>0',30);
});
await test('Coloriage tactile, annuler, rétablir, reprise',async()=>{
 await section('workshop');await click('#drawingChoices a');
 await wait('visible($("#drawCanvas")) && !visible($("#loading"))',30);
 check(await js('["#finishButton","#undoButton","#paintMore"].every(s=>!visible($(s))||$(s).getBoundingClientRect().right<=d.documentElement.clientWidth+1)'),'bouton de dessin coupé');
 const hash='$("#drawCanvas").toDataURL().length';
 const base=await js(hash);
 const point=await js('(()=>{let b=$("#drawCanvas").getBoundingClientRect(),a=f?.getBoundingClientRect();return {x:b.left+b.width*.45+(a?.left||0),y:b.top+b.height*.45+(a?.top||0)}})()');
 for(const [i,t] of ['touchStart','touchMove','touchMove','touchEnd'].entries()){
  await send('Input.dispatchTouchEvent',{type:t,touchPoints:t==='touchEnd'?[]:[{x:point.x+i*14,y:point.y+i*10}]});await sleep(120);
 }
 await wait(hash+'!=='+base,5);await click('#undoButton');await wait(hash+'==='+base,5);
 await click('#redoButton');await wait(hash+'!=='+base,5);await sleep(2200);screen('coloriage');
 const saved=await js(hash);await js('d.location.reload()');await sleep(1300);
 await wait('visible($("#drawCanvas")) && '+hash+'==='+saved);
});
await test('Coran, récitation réelle et arbre après dix écoutes',async()=>{
 await go('/applications/coran/?guest=1#read/1/1');
 await wait('all("[data-verse-id]").length===7 && all("[data-verse-id]").some(el=>el.dataset.verseId==="1:1")');
 await js('window.ends=0,$("#recitation").addEventListener("ended",()=>window.ends++)');
 await click('[data-action=tree-repeat]');await wait('$("#recitation").currentTime>0',25);
 await wait('window.ends>=10',110);
 await wait('JSON.parse(localStorage.getItem("km-coran-discovery-v1")).treeEarned.includes("1:1")');
 await go('/applications/coran/?guest=1#garden');await sleep(1600);screen('jardin');
});
await test('Découverte limitée, accès famille sans offre de paiement',async()=>{
 await go('/applications/coran/?guest=1#read/2/1');
 await wait('!!window.KMDiscovery && !!$("[data-action=discovery-unlock]") && !all("[data-verse-id]").length');
 await click('[data-action=discovery-unlock]');await wait('$("#km-discovery-unlock").open');
 check(await js('!visible($(".km-unlock-price")) && $(".km-unlock-primary").href.includes("Connexion.dc")'),'prix ou lien incorrect');
});
for(const [label,path,selector] of [
 ['Salah','applications/salah/','#app button'],['Prophètes','prophetes/','#story-grid > *'],
 ['Mimi Fly','applications/mimi/','#play'],['Chansons Aya','applications/aya-chansons/','#screen button'],
 ['Lettres','books/colorie-ecris-apprends.html','#letterGrid button'],['Lis arabe','applications/lis-arabe/','#app button']
])await test('Activité '+label,async()=>{
 await go('/'+path+'?guest=1');await wait('d.location.pathname.includes('+q(path)+') && all('+q(selector)+').some(visible) && d.body.innerText.length>28');
 
 if(label==='Salah'){
   await click('#start');await wait('visible($("#next"))');
   const first=await js('$("#app").innerText');await click('#next');await wait('$("#app").innerText!=='+q(first));
 }
 if(label==='Prophètes'){
   await wait('all(".story-tile").length===25');await click('.story-tile');await wait('visible($("#story")) && $("#name").textContent.includes("Adam")');
 }
 if(label==='Chansons Aya'){
   await click('[data-song=colors]');await wait('$("video")?.currentTime>0 && $("video").videoWidth>0',30);
 }
 if(label==='Lettres'){
   await wait('visible($("#letterGrid"))');await click('#letterGrid button:not([disabled])');await wait('visible($("#lessonView")) && $("#lessonView").dataset.step!=null');
 }
 if(label==='Lis arabe'){
   const before=await js('$("#app").innerText');await click('[data-resume]');await wait('$("#app").innerText!=='+q(before)+' && !visible($("[data-resume]"))');
 }
 if(label==='Mimi Fly'){
   await wait('visible($("#world")) && visible($("#play")) && !$("#play").disabled');
   await click('#play');await wait('$("#game").dataset.view==="running" || (visible($("#score")) && $("#game").dataset.view!=="ready")');
   const b=await js('$("#world").getBoundingClientRect().toJSON()');
   await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
   await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await wait('parseInt($("#score").textContent)>0',8);
 }

 screen(path.split('/').filter(Boolean).pop().replace('.html',''));
});
await test('Retour depuis arrière-plan',async()=>{
 await section('apps');shell('input','keyevent',3);await sleep(950);
 shell('am','start','-W','-a','android.intent.action.MAIN','-c','android.intent.category.LAUNCHER','-f','0x10200000','-n','com.kawaiimuslimworld.android.test/com.kawaiimuslimworld.android.World');await wait(ready('apps')+' && document.visibilityState==="visible"');
});
await test('Connexion, mot de passe visible et récupération',async()=>{
 await go('/Connexion.dc.html');await wait('d.readyState==="complete" && !!window.KMAuth && visible($("#togglePassword"))',25);await click('#togglePassword');await wait('$("#password").type==="text"');
 await click('#togglePassword');await wait('$("#password").type==="password"');
 await click('#forgotPassword');await wait('$("#message").textContent.includes("adresse e-mail")');
});
await test('Coupure Internet, réessayer et reprise',async()=>{
 await section('today');
 const health=async()=>{try{return (await fetch(origin+'/__qa_health',{signal:AbortSignal.timeout(600)})).ok}catch{return false}};
 const pid=Number(process.env.KMW_QA_SERVER_PID);
 check(Number.isSafeInteger(pid)&&pid>1 && await health(),'serveur de fixture absent');
 let replacement;
 async function restore(){
   if(await health())return;
   if(!replacement){
     replacement=spawn(process.execPath,['android/qa-server.mjs','qa-site'],{stdio:'ignore'});
     replacement.unref();process.on('exit',()=>{try{replacement.kill()}catch{}});
   }
   for(let i=0;i<20;i++){if(await health())return;await sleep(300)}
   throw Error('serveur de fixture non redémarré');
 }
 try{
  // End the loopback server and its sockets, not merely the reverse listener.
  process.kill(pid,'SIGTERM');
  for(let i=0;i<12&&await health();i++)await sleep(300);
  check(!await health(),'coupure non confirmée');
  await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});
  // Navigate the installed WebView to a unique URL and wait for its native error UI.
  const navigation=await send('Page.navigate',{url:origin+'/Application.dc.html?guest=1&networkTest='+Date.now()});
  console.log('Offline navigation',navigation.errorText||'waiting for native error');await sleep(800);
  let xml='',b;
  for(let i=0;i<16;i++){
    try{shell('uiautomator','dump','/sdcard/offline.xml');xml=shell('cat','/sdcard/offline.xml')}catch{}
    const node=xml.match(/<node[^>]*text="Réessayer"[^>]*>/i)?.[0];
    b=node?.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/i);
    if(b && /Internet/i.test(xml))break;
    await sleep(900);
  }
  screen('hors-ligne');
  console.log("offline",xml.match(/text="[^"]+"/g)?.slice(-5));check(b && /Internet/i.test(xml),'bouton natif de reprise absent');
  await restore();
  shell('input','tap',Math.round((+b[1]+ +b[3])/2),Math.round((+b[2]+ +b[4])/2));
  await wait(ready('today'),35);
 }finally{await restore()}
});
await test('Tawakkul, pages, rotation et zoom',async()=>{
 await go('/books/tawakkul-decouverte.html?guest=1');
 await wait('$("#progress") && all("#coverStage img").some(i=>i.naturalWidth>0)');
 for(let i=0;i<5 && await js('$("#coverStage").hidden');i++){const pos=await js('$("#progress").value');await click('#prevBtn');await wait('$("#progress").value!=='+q(pos),20);}
 await wait('!$("#coverStage").hidden && !$("#nextBtn").disabled');
 await click('#nextBtn');await wait('$("#coverStage").hidden && all("#spread img").some(i=>i.naturalWidth>0)');
 const anchor='$("#progress").dataset.readingIndex';
 const first=await js(anchor);check(Number(first)>0,'index initial');
 await sleep(900);await click('#nextBtn');await wait(anchor+'!=='+q(first),25);
 await wait('all("#spread img").some(i=>i.complete&&i.naturalWidth>0)');
 const second=await js(anchor);check(Number(second)>Number(first),'pas de progression');
 const portrait=await js('innerHeight>innerWidth');await rotate(1);
 await wait('(innerHeight>innerWidth)!=='+portrait,12);await sleep(1200);
 await wait(anchor+'==='+q(second)+' && all("#spread img").some(i=>i.complete&&i.naturalWidth>0)',15);
 screen('livre');await click('#zoomIn');await wait('$("#book").classList.contains("zoomed")',8);await click('#zoomOut');await wait('!$("#book").classList.contains("zoomed")',8);
 await rotate(0);await wait('(innerHeight>innerWidth)==='+portrait,12);await sleep(800);
 await wait(anchor+'==='+q(second),12);await click('#prevBtn');await wait(anchor+'==='+q(first),25);
});
await rotate(0);
finish();

}else{

// Synthetic Supabase host, intercepted only in this disposable debug WebView.
const parent='11111111-1111-4111-8111-111111111111',child='22222222-2222-4222-8222-222222222222';
const user={id:parent,email:'parent@example.invalid',user_metadata:{},app_metadata:{},role:'authenticated',aud:'authenticated'};
const epoch=Math.floor(Date.now()/1000);
const encode=x=>Buffer.from(q(x)).toString('base64url');
const token=encode({alg:'HS256',typ:'JWT'})+'.'+encode({sub:parent,exp:epoch+7200,iat:epoch,role:'authenticated',aal:'aal1'})+'.'+encode('not-a-signature');
const second=process.argv[2]==='receive';
let progress=second?JSON.parse(readFileSync('prior/progress.json')):null,signup;
let status='active',loginOK=false,calls=new Set();
const photo=process.argv[2]==='photo', quran=process.argv[2]==='quran';
const sibling='33333333-3333-4333-8333-333333333333';
const quranCounts={auth:0,content:0,forbidden:[]};
let photoUploads=0,photoInserts=0,photoAuthAttempts=0,photoLocalLogouts=0,photoPrayerWrites=0,photoUnrelatedWrites=0;
intercept=({requestId,request})=>{
 const u=new URL(request.url),p=u.pathname;
 const respond=(data,code=200,kind='application/json')=>send('Fetch.fulfillRequest',{requestId,responseCode:code,responseHeaders:[
  {name:'Content-Type',value:kind},{name:'Access-Control-Allow-Origin',value:'*'},
  {name:'Access-Control-Allow-Headers',value:'authorization,apikey,content-type,accept,accept-profile,content-profile,x-client-info,x-supabase-api-version,prefer,range,range-unit,x-upsert,x-metadata'},
  {name:'Access-Control-Allow-Methods',value:'POST,GET,OPTIONS,PATCH,DELETE,PUT'}
 ],body:Buffer.from(kind==='application/json'?q(data):data).toString('base64')}).catch(()=>{});
 if(p==='/api/mimi-family' && u.origin===origin){
   calls.add(p);
   if(!loginOK || !Object.values(request.headers).some(v=>String(v)==='Bearer '+token))return respond({access:'signin'},401);
   if(status==='canceled')return respond({access:'subscribe'},403);
   if(!['active','trialing'].includes(status))return respond({access:'unavailable'},503);
   const collection=u.searchParams.get('collection'),chapter=u.searchParams.get('chapter');
   if(collection==='invocations'||collection==='prophets')return respond({access:'allowed',entries:require('../qa-site/api/_family-collections.js')[collection]});
   if(chapter && /^[1-9][0-9]{0,2}$/.test(chapter)&&Number(chapter)<=114){
     if(quran)quranCounts.content++;
     return respond({access:'allowed',chapter:JSON.parse(readFileSync('qa-site/applications/coran/data/'+chapter+'.json'))});
   }
   if(!collection&&!chapter)return respond({access:'allowed'});
   return respond({access:'unavailable'},404);
 }
 if(p==='/km-config.js')return respond('window.KM_CONFIG={supabaseUrl:"https://family.invalid",supabaseAnonKey:"fixture"}',200,'application/javascript');
 if(quran && /\/(?:quran_verse_progress|quran_surah_validations)(?:\/|$)/.test(p)){
   quranCounts.forbidden.push(request.method+' '+p);
   return respond([],418);
 }
 if(u.hostname!=='family.invalid')return send('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'}).catch(()=>{});
 if(request.method==='OPTIONS')return respond({});
 calls.add(p);
 if(photo && request.method==='POST' && p.startsWith('/storage/v1/object/child-artworks/')){
   photoUploads++;
   return respond({Key:p.slice('/storage/v1/object/'.length)});
 }
 if(photo && request.method==='POST' && p.endsWith('/child_artworks')){
   photoInserts++;
   return respond(JSON.parse(request.postData));
 }
 if(p==='/auth/v1/signup'){
   signup=JSON.parse(request.postData);
   return respond({...user,identities:[{id:parent}]});
 }
 if(p.endsWith('/child_activity_progress'))return respond(progress && u.searchParams.get('child_profile_id')==='eq.'+child?[progress]:[]);
 if(p.endsWith('/save_child_activity_progress')){
   const body=JSON.parse(request.postData);
   if(quran && /coran|quran/i.test(body.p_key))quranCounts.forbidden.push(request.method+' '+p+' '+body.p_key);
   if(photo && /^kmw-(?:salah-|dua-|weekly-dua-)/.test(body.p_key))photoPrayerWrites++;
   if(photo && body.p_key==='kmw-aya-chansons-v1')photoUnrelatedWrites++;
   const row={progress_key:body.p_key,revision:body.p_revision+1,state:body.p_state,applied:true};
   if(body.p_child_id===child && body.p_key==='kmw-salah-journal-v1')progress=row;
   return respond(row);
 }
 if(p==='/auth/v1/token'){
   const allowed=loginOK && (!photo || JSON.parse(request.postData||'{}').password==='OnlyForFixture123!');
   if(photo)photoAuthAttempts++;
   if(quran && allowed)quranCounts.auth++;
   return allowed?respond({access_token:token,token_type:'bearer',expires_in:7200,refresh_token:'fixture',user}):
     respond({error:'invalid_grant',msg:'Invalid login credentials',code:'invalid_credentials'},400);
 }
 if(photo && p==='/auth/v1/logout' && u.searchParams.get('scope')==='local')photoLocalLogouts++;
 if(p==='/auth/v1/user')return respond(user);
 if(p.startsWith('/auth/v1/'))return respond({});
 const profile={id:parent,role:'parent',is_active:true,display_name:'Parent test',name:'Parent test'};
 const kid={id:child,parent_id:parent,name:'Test',age:7,gender:'girl',avatar:'🌷',is_active:true};
 if(quran && p.endsWith('/child_profiles'))return respond([kid,{...kid,id:sibling,name:'Deuxième enfant',avatar:'🌙'}]);
 const sub={provider:'stripe',status,child_limit:quran?3:1,plan_code:quran?'family_3_children':'family_1_child',current_period_end:new Date(Date.now()+86400000).toISOString()};
 const single=Object.values(request.headers).some(v=>String(v).includes('vnd.pgrst.object'));
 const row=p.endsWith('/profiles')?profile:p.endsWith('/child_profiles')?kid:p.endsWith('/get_family_subscription')?sub:null;
 return respond(row?(single?row:[row]):(single?null:[]));
};
await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});
await send('Fetch.enable',{patterns:[origin+'/api/mimi-family*','*km-config.js*','https://family.invalid/*','https://*.supabase.co/*'].map(urlPattern=>({urlPattern}))});
const submit=()=>js('($("#email").value="parent@example.invalid",$("#password").value="OnlyForFixture123!",$("#loginForm").requestSubmit())');
if(photo){
 await runPhotoQa({
  adb,shell,screen,js,wait,click,section,go,check,test,submit,child,
  enableLogin:()=>{loginOK=true},
  fixtureCounts:()=>({
   uploads:photoUploads,inserts:photoInserts,authAttempts:photoAuthAttempts,
   localLogouts:photoLocalLogouts,prayerWrites:photoPrayerWrites,unrelatedWrites:photoUnrelatedWrites
  })
 });
 finish();
}else if(quran){
 await runQuranQa({
  js,wait,click,go,check,test,submit,screen,child,sibling,
  enableLogin:()=>{loginOK=true}, fixtureCounts:()=>quranCounts
 });
 finish();
}else{
if(!second)await test('Création gratuite, confirmation et absence de paiement',async()=>{
 await go('/Connexion.dc.html?creer=1');
 await wait('window.KM_CONFIG?.supabaseUrl==="https://family.invalid" && visible($("#kmw-parent"))');
 await js('(()=>{let f=$("#kmw-parent");f.elements.first.value="Test";f.elements.email.value="parent@example.invalid";f.elements.pass.value="Short";f.querySelector("[type=checkbox]").checked=true;f.requestSubmit()})()');
 check(!signup,'mot de passe court accepté');
 await js('($("#kmw-parent").elements.pass.value="OnlyForFixture123!",$("#kmw-parent").requestSubmit())');
 await wait('$("#kmw-parent [role=status]").textContent.includes("confirme")');
 check(signup.data.full_name==="Test"&&!signup.data.pending_plan_code&&!calls.has("/functions/v1/create-checkout-session"),"inscription ou plan");
 screen('inscription');
});
await test('Erreur de connexion et récupération simulées',async()=>{
 await go('/Connexion.dc.html');await wait('window.KM_CONFIG?.supabaseUrl==="https://family.invalid" && !!window.KMAuth');
 await submit();await wait('$("#message").textContent.length>2 && !$("#submitButton").disabled');
 check(calls.has('/auth/v1/token'),'login non intercepté');
 await click('#forgotPassword');await wait('$("#message").classList.contains("success")');
 check(calls.has('/auth/v1/recover'),'récupération non interceptée');
});
await test('Connexion, profil enfant fictif, session après rechargement',async()=>{
 check(await js('window.KM_CONFIG?.supabaseUrl==="https://family.invalid"'),'fixture absente');
 loginOK=true;await submit();await wait('visible($("[data-type=child]"))',30);
 screen('profils');await click('[data-type=child]');await wait('!!f && !location.search.includes("guest")',28);
 await go('/Application.dc.html?section=today&kmw_launch=1');
 await wait(ready('today')+' && !location.search.includes("guest") && /Test/.test(d.body.innerText)',25);
});
if(!calls.has('/rest/v1/rpc/get_family_subscription')){console.log([...calls]);throw Error('Session simulée manquante')}
await test(second?'Deuxième Android, profil et journal Salah récupérés':'Premier Android, sauvegarde du journal Salah',async()=>{
 await wait('d.defaultView.KMActivityProgress?.scope==="child:'+child+'"');
 const key='kmw-salah-journal-v1';
 if(second){
   await wait('JSON.parse(d.defaultView.KMActivityProgress.storage.getItem("'+key+'")||"{}").fixture===7',30);
 }else{
   await js('d.defaultView.KMActivityProgress.storage.setItem("'+key+'",JSON.stringify({fixture:7}))');
   for(let i=0;i<60&&!progress?.state?.fixture;i++)await sleep(500);
   check(progress?.state.fixture===7,'progression absente');writeFileSync('results/progress.json',q(progress));
 }
});
if(second){finish()}else{
const openCard=async()=>{await section('invocations',false);await wait('all("[data-flip]").length>0 && all("[data-locked-dua]").length===0',30);await click('[data-flip]');await click('[data-read]');await wait('$("#invocationReader").open && ["Arabic","Phonetic","Translation"].every(k=>$("#reader"+k).textContent.length>4)')};
await test('Abonnement actif simulé, audio Premium',async()=>{
 await openCard();await click('#listenDua');await wait('!$("#audioControls").hidden',22);screen('audio');await click('#stopAudio');
});
await test('Export PNG par le sélecteur Android',async()=>{
 await click('#downloadDua');
 let xml='';
 for(let i=0;i<8;i++){await sleep(1800);try{shell('rm','-f','/sdcard/doc.xml');shell('uiautomator','dump','/sdcard/doc.xml');xml=shell('cat','/sdcard/doc.xml')}catch{continue}if(/documentsui/.test(xml))break}
 check(/documentsui/.test(xml),'sélecteur absent');screen('export');
 const b=xml.match(/text="(?:Save|Enregistrer)"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]/i);
 check(b,'bouton enregistrer absent');shell('input','tap',Math.round((+b[1]+ +b[3])/2),Math.round((+b[2]+ +b[4])/2));
 for(let attempt=0;attempt<20;attempt++){await sleep(1000);const path=shell('find','/storage/emulated/0/Download','-name','Invocation-Kawaii-Muslim.png').split('\n')[0];
 if(path && adb('exec-out','cat',path).subarray(-8,-4).toString()==='IEND')return;}throw Error('PNG incomplet ou absent');
});
await test('Import de dessin sur papier',async()=>{
 adb("push","qa-site/brand/assets/mascot-nour.png","/sdcard/Download/QA-drawing.png");
 shell("am","broadcast","-a","android.intent.action.MEDIA_SCANNER_SCAN_FILE","-d","file:///sdcard/Download/QA-drawing.png");
 await section('workshop',false);await wait('$("#scanChild")?.value!=="" && $("#scanChild")?.value==='+q(child),30);await click('#openScan');await wait('visible($("#scanModal"))');
 await click('#scanFile');await sleep(1900);
 const foreground=shell('dumpsys','activity','activities').split('\n').find(x=>x.includes('mResumedActivity')||x.includes('topResumedActivity'));
 check(/picker|documentsui|resolver/i.test(foreground||''),'sélecteur absent '+foreground);screen('import');
 shell('uiautomator','dump','/sdcard/list.xml');
 const item=shell('cat','/sdcard/list.xml').match(/(?:text|content-desc)="[^"]*QA-drawing[^"]*"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/i);
 if(!item){console.log(shell('cat','/sdcard/list.xml').match(/text="[^"]+"/g));shell('input','keyevent',4);throw Error("Photo de test non trouvée")}
 shell('input','tap',Math.round((+item[1]+ +item[3])/2),Math.round((+item[2]+ +item[4])/2));
 await wait('$("#scanFile").files?.[0]?.type==="image/png" && $("#scanFile").files[0].size>8000');
});
await test('Sourate hors découverte avec abonnement simulé',async()=>{
 await go('/applications/coran/#read/2/1');
 await wait('all("[data-verse-id]").some(el=>el.dataset.verseId==="2:1") && visible($("[data-verse-id]"))',32);
});
await test('Essai Famille simulé, accès audio selon le contrat actuel',async()=>{
 status='trialing';await openCard();await click('#listenDua');await wait('!$("#audioControls").hidden',22);await click('#stopAudio');
});
await test('Abonnement arrêté, accès refusé et offres masquées',async()=>{
 status='canceled';await go('/applications/coran/#read/2/1');await wait('visible($("[data-action=discovery-unlock]")) && !all("[data-verse-id]").length');
 await click('[data-action=discovery-unlock]');await wait('$("#km-discovery-unlock")?.open');
 check(await js('!visible($(".km-unlock-price"))'),'paiement visible');screen('abonnement');
});
await test('Déconnexion et retour en découverte',async()=>{
 status='active';await go('/Profils.dc.html');await wait('visible($("[data-type=child]"))');await click('#logout');
 await wait('location.pathname.includes("Connexion.dc")');await go('/Application.dc.html?section=today&kmw_launch=1');
 await wait(ready('today')+' && location.search.includes("guest=1")');
});
console.log('Mock routes', [...calls]);finish();

}

}

}
