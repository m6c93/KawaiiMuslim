import {execFileSync} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
const tabs=await (await fetch('http://127.0.0.1:9222/json')).json();
const ws=new WebSocket(tabs[0].webSocketDebuggerUrl);
await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=no});
let id=0;
function js(expression){
  return new Promise(ok=>{
    ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id===id)ok(m.result?.result?.value)};
    ws.send(JSON.stringify({id:++id,method:'Runtime.evaluate',params:{expression,returnByValue:true,userGesture:true}}));
  });
}
async function wait(label,expression){
  for(let i=0;i<50;i++){if(await js(expression)){console.log('OK',label);return}await sleep(800)}
  console.error(await js('location.href+" "+document.body.innerText.slice(0,250)'));
  throw Error(label);
}
const active='document.querySelector(\'iframe.km-app-view[aria-hidden="false"]\')';
const ready=key=>'document.body.dataset.kmSection==="'+key+'" && '+active+'?.contentDocument?.body?.innerText.length>20';
await wait('Découverte',ready('today')+' && location.search.includes("guest=1")');
await wait('Ville et horaires',active+'.contentDocument.getElementById("prayerCityButton")!=null');
for(const [index,key] of ['library','workshop','invocations','apps'].entries()){
  await js('document.querySelector(\'.km-app-nav a[data-km-nav-index="'+(index+1)+'"]\').click()');
  await wait(key,ready(key));
}
execFileSync('adb',['shell','input','keyevent','4']);
await wait('Retour Android',ready('invocations'));
await js('location.assign("/Connexion.dc.html")');
await wait('Connexion famille','!!document.querySelector("input[type=password]")');
ws.close();
