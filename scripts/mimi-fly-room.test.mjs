import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { METRE } from '../applications/mimi/flight-engine.mjs';
import { bestKey, savedBest, metres } from '../applications/mimi/flight-record.mjs?v=1';

test('Both home screens read the game record, including first visit, resume and another tab', async t => {
  let saved = null;
  let label;
  const events = {};
  const addEventListener = (name, fn) => { events[name] = fn; };
  const globals = {
    window: { addEventListener },
    document: {
      addEventListener,
      querySelector: () => label,
      createElement: () => {
        label = {textContent:'0 m'};
        return {querySelector: () => label};
      }
    },
    location: {origin:'https://example.test',search:'?from=apps&guest=1&theme=girl&extra=omit'},
    localStorage: {getItem: key => { assert.equal(key, bestKey); return saved; }}
  };
  for (const [name,value] of Object.entries(globals)) {
    const old = Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{value,configurable:true});
    t.after(() => old ? Object.defineProperty(globalThis,name,old) : delete globalThis[name]);
  }
  assert.equal(bestKey, 'mimi-distance-normal');
  for (saved of [null, '', 'NaN', 'Infinity', '-1', 'invalid']) assert.equal(metres(savedBest()),'0 m');
  saved = null;
  await import('../applications/mimi/flight-link.js');
  const home = window.MimiFlyLink.create('today');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(home.href,'https://example.test/applications/mimi/?from=today&guest=1&theme=girl');
  assert.equal(home.target,'_top');
  assert.match(home.innerHTML,/data-fly-record>0 m/);
  assert.equal(label.textContent,'0 m');
  saved = String(359.9 * METRE);
  events.pageshow();
  assert.equal(label.textContent,'359 m');
  const room = window.MimiFlyLink.create('mon-mimi');
  assert.equal(room.href,'https://example.test/applications/mimi/?from=mon-mimi&roomFrom=apps&guest=1&theme=girl');
  assert.equal(label.textContent,'359 m');
  saved = String(1001 * METRE);
  events.storage({key:bestKey});
  assert.equal(label.textContent,'1001 m');
  saved = String(1100 * METRE);
  events['km-app-active']();
  assert.equal(label.textContent,'1100 m');
  globals.localStorage.getItem = () => { throw Error('unavailable'); };
  events.visibilitychange();
  assert.equal(label.textContent,'0 m');
});

test('Mimi invites the child to fly in free time and keeps care and prayer priorities', () => {
  const view = {dataset:{}};
  const action = {dataset:{},replaceChildren(){},append(){}};
  let url, need = null;
  const context = {
    window:{MimiFlyLink:{href: from => '/applications/mimi/?from='+from}},
    document:{querySelector:()=>view,createTextNode:line=>line},get:()=>action,
    location:{assign:href=>{url=href}},icons:{},paintIcons(){},say(){},
    MimiBedtime:{asleep:()=>false},MimiLetter:{hasNote:()=>false},
    MimiCare:{state:()=>({}),needRequest:()=>need,lastSnack:()=>null},
    mimiProfile:null, mimiStorage:{getItem:()=>Date.now()},requestAnimationFrame(){}
  };
  context.MimiFlyLink = context.window.MimiFlyLink;
  const source = readFileSync(new URL('../mon-mimi/mimi-room.js',import.meta.url),'utf8');
  const room = runInNewContext(source+'\nMimiRoom',context);
  room.enter();
  assert.equal(action.dataset.destination,'fly');
  room.act(action.dataset.destination);
  assert.equal(url,'/applications/mimi/?from=mon-mimi');
  for (const to of ['snack','sleep','review']) {
    need = {to};
    room.enter();
    assert.equal(action.dataset.destination,to);
  }
  room.callToPrayer({line:'Prière'});
  assert.equal(action.dataset.destination,'pray');
});
