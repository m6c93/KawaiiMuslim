import {execFileSync} from 'node:child_process';
import {writeFileSync,mkdirSync} from 'node:fs';
import {setTimeout as sleep} from 'node:timers/promises';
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
const go=async path=>{await js('location.assign('+q(path)+')');await sleep(700)};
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
async function rotate(n){shell('settings','put','system','accelerometer_rotation','0');shell('settings','put','system','user_rotation',n);await sleep(1350)}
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
  await wait(ready(k));await sleep(450);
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
 await section('invocations');await click('[data-flip]');await click('[data-read]');
 await wait('$("#invocationReader").open && ["Arabic","Phonetic","Translation"].every(k=>$("#reader"+k).textContent.length>4)');
 screen('invocation');await click('#listenDua');await wait('$("#premiumDialog").open');
 check(await js('!visible($("#premiumDialog .primary"))&&!visible($("#premiumDialog small"))'),'offre visible');
});
await test('Tawakkul, pages, rotation et zoom',async()=>{
 await go('/books/tawakkul-decouverte.html?guest=1');
 await wait('all("#coverStage img").some(i=>i.naturalWidth>0)');
 await click('#nextBtn');await wait('$("#coverStage").hidden && all("#spread img").some(i=>i.naturalWidth>0)');
 const first=await js('$("#pageLabel").textContent');
 await sleep(850);await click('#nextBtn');await wait('$("#pageLabel").textContent!=='+q(first));
 const second=await js('$("#pageLabel").textContent');
 const portrait=await js('innerHeight>innerWidth');await rotate(1);
 await wait('(innerHeight>innerWidth)!=='+portrait);
 check(await js('$("#pageLabel").textContent==='+q(second)),'page perdue');screen('livre');
 await click('#zoomBtn');await sleep(500);await click('#zoomBtn');await sleep(500);
 await click('#prevBtn');await wait('$("#pageLabel").textContent==='+q(first));
});
await rotate(0);
await test('Coloriage tactile, annuler, rétablir, reprise',async()=>{
 await section('workshop');await click('#drawingChoices a');
 await wait('visible($("#drawCanvas")) && !visible($("#loading"))',30);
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
 await go('/applications/coran/?guest=1#read/112/1');
 await wait('all("[data-verse-id]").length===4');
 await js('window.ends=0,$("#recitation").addEventListener("ended",()=>window.ends++)');
 await click('[data-action=tree-repeat]');await wait('$("#recitation").currentTime>0',25);
 await wait('window.ends>=10',110);
 await wait('JSON.parse(localStorage.getItem("km-coran-discovery-v1")).treeEarned.includes("112:1")');
 await go('/applications/coran/?guest=1#garden');await sleep(1600);screen('jardin');
});
for(const [label,path,selector] of [
 ['Salah','applications/salah/','#app button'],['Prophètes','prophetes/','#story-grid > *'],
 ['Mimi Fly','applications/mimi/','button'],['Chansons Aya','applications/aya-chansons/','#screen button'],
 ['Lettres','books/colorie-ecris-apprends.html','#chooseButton'],['Lis arabe','applications/lis-arabe/','#app button']
])await test('Ouverture '+label,async()=>{
 await go('/'+path+'?guest=1');await wait('d.location.pathname.includes('+q(path)+') && all('+q(selector)+').some(visible) && d.body.innerText.length>28');
 screen(path.split('/').filter(Boolean).pop().replace('.html',''));
});
await test('Retour depuis arrière-plan',async()=>{
 await section('apps');shell('input','keyevent',3);await sleep(950);
 shell('monkey','-p','com.kawaiimuslimworld.android.test','1');await wait(ready('apps'));
});
await test('Connexion, mot de passe visible et récupération',async()=>{
 await go('/Connexion.dc.html');await click('#togglePassword');await wait('$("#password").type==="text"');
 await click('#togglePassword');await wait('$("#password").type==="password"');
 await click('#forgotPassword');await wait('d.body.innerText.toLowerCase().includes("réinitialis")');
});
await test('Coupure Internet, réessayer et reprise',async()=>{
 await section('today');
 try{
  shell('svc','wifi','disable');shell('svc','data','disable');await sleep(1900);
  await go('/Application.dc.html?guest=1&networkTest='+Date.now());await sleep(2800);
  shell('uiautomator','dump','/sdcard/offline.xml');
  const xml=shell('cat','/sdcard/offline.xml');screen('hors-ligne');
  const b=xml.match(/text="Réessayer"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]/i);
  check(b,'bouton de reprise absent');
  shell('svc','wifi','enable');shell('svc','data','enable');await sleep(4500);
  shell('input','tap',Math.round((+b[1]+ +b[3])/2),Math.round((+b[2]+ +b[4])/2));
  await wait(ready('today'),35);
 }finally{shell('svc','wifi','enable');shell('svc','data','enable')}
});
finish();

}else{

}
