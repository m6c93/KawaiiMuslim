import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
class Element {
  children=[];dataset={};nodes=new Map();handlers={};
  querySelector(q){if(!this.nodes.has(q))this.nodes.set(q,new Element());return this.nodes.get(q);}
  setAttribute(a,b){this[a]=b;}
  addEventListener(a,fn){this.handlers[a]=fn;}
  replaceChildren(...els){this.children=els;}
  append(...els){this.children.push(...els);}
  showModal(){this.open=true;}
  close(){this.open=false;}
  scrollIntoView(){}
  focus(){}
}
const store=new Map();
function home(scope='guest',days=0){
  const document=new Element(),win=new Element();
  document.createElement=()=>new Element();
  document.createTextNode=t=>t;
  win.KMActivityProgress={scope,isCurrent:()=>true};
  const location=new URL('https://kmw.invalid/today'+(scope==='guest'?'?guest=1':''));
  const storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
  class Clock extends Date{constructor(){super(2026,11,14+days,14,30);}}
  runInNewContext(source('km-week.js'),{document,window:win,location,URL,URLSearchParams,Date:Clock,addEventListener(){},localStorage:storage});
  const route=document.querySelector('#kmWeek'),dialog=document.querySelector('#kmPreferences');
  return {route,dialog,edit:document.querySelector('#kmPersonalize'),choice:dialog.querySelector('.week-choices')};
}
test('Default home stays unchanged until chosen. Cancel, switch profiles, change day and fully reset',()=>{
  const {edit,route,choice,dialog}=home();
  assert.ok(route.hidden);assert.ok(!dialog.open);assert.equal(store.size,0);
  edit.onclick();dialog.querySelector('.week-close').onclick();assert.equal(store.size,0);
  edit.onclick();assert.equal(choice.children.length,6);
  choice.children[2].handlers.click();
  const link=route.querySelector('a');
  assert.match(link.href,/colorie-ecris-apprends.html\?guest=1/);
  const links=new Set();
  for(const tab of route.querySelector('.week-days').children){
    tab.onclick();assert.match(link.href,/guest=1/);links.add(link.href);
  }
  assert.equal(links.size,7);
  assert.match(home('guest',1).route.querySelector('a').href,/mon-mimi/);
  assert.match(home('guest',7).route.querySelector('a').href,/colorie-ecris/);
  assert.equal(home('child:1').route.hidden,true);
  const member=home('child:2');member.edit.onclick();member.choice.children[4].handlers.click();
  assert.equal(member.route.querySelector('a').href,'https://kmw.invalid/books/tawakkul.html');
  route.querySelector('.week-edit').onclick();dialog.querySelector('.week-reset').onclick();
  assert.ok(home().route.hidden);assert.equal(home('child:2').route.hidden,false);
});
test('Every album and bow in the workshop has its own offer. No parent profile tile or parent panel.',()=>{
  const studio=source('Atelier.dc.html'), offers=source('km-discovery.js');
  for(const [_,key] of studio.matchAll(/\["([a-z-]+)","[^"]+","(?:cover|coloring)-[^"]+"\]/g)) {
    if(key!=='hijabi-girls')assert.ok(offers.includes("'"+key+"': ["),key);
  }
  assert.ok(studio.includes('item===bow?"bow":"hijabi"'));
  assert.ok(offers.includes("bow: ['Le nœud de Mimi'"));
  assert.doesNotMatch(source("Aujourd'hui.dc.html"),/family-home|ESPACE PARENTS/);
  assert.doesNotMatch(source("Profils.dc.html"),/type: "parent"/);
  assert.match(source('Profils.dc.html'),/aria-label="Mon compte"/);
});

test('Confirmation mail is requested only after the user presses Resend, with the selected plan', async ()=>{
  const document=new Element();document.createElement=()=>new Element();document.head=new Element();
  const form=document.querySelector('#signupForm');
  form.classList={add(){},remove(){}};
  form.querySelector('#email').value='example@example.org';
  const calls=[];
  const km={client:()=>({auth:{resend:async data=>{calls.push(data);return {};}}})};
  const window={};
  let interval;let now=1000;
  runInNewContext(source('km-confirm-email.js'),{document,window,KMAuth:km,location:{origin:'https://kmw.invalid'},Date:{now:()=>now},setInterval:fn=>{interval=fn;},clearInterval(){}});
  window.KMShowConfirmation('family_2_children');
  const panel=form.children[0],button=panel.querySelector('[data-resend]');
  assert.ok(button.disabled);await button.onclick();assert.equal(calls.length,0);
  now+=61000;interval();assert.ok(!button.disabled);
  await button.onclick();await button.onclick();
  assert.equal(calls.length,1);assert.equal(calls[0].type,'signup');
  assert.equal(calls[0].options.emailRedirectTo,'https://kmw.invalid/Profils.dc.html?checkout_plan=family_2_children');
  assert.ok(button.disabled);
});
