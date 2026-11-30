const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
test('Lundi à Paris, reprise du parcours et cycle de huit semaines', () => {
  const nodes = new Map();
  function node(key) {
    if (!nodes.has(key)) nodes.set(key, {
      dataset: {}, classList: { add(){}, remove(){}, toggle(){} },
      querySelector: s => node(key + s), querySelectorAll: () => [],
      append(){}, replaceChildren(){}, setAttribute(){}, addEventListener(){}, pause(){}
    });
    return nodes.get(key);
  }
  let now = '2026-11-29T22:59:59Z';
  class Clock extends Date { constructor(...args) { super(...(args.length ? args : [now])); } }
  const events = {};
  const document = {querySelector: node, querySelectorAll: () => [], createElement: node,
    addEventListener: (k, f) => events[k] = f};
  const data = new Map();
  const storage = {getItem: k => data.get(k) || null, setItem: (k,v) => data.set(k,v)};
  const window = {KMActivityProgress:{storage}, addEventListener(){}};
  const ctx = vm.createContext({window, document, Date:Clock, Intl, Option:class {}, setInterval(){}, clearInterval(){}});
  for (const file of ['invocation-cards-data.js','dua-ritual.js','weekly-invocation.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),ctx);
  }
  const id = () => node('#weeklyDua').dataset.duaId;
  assert.equal(id(), 'leaving');
  window.KMDuaProgress.complete('leaving');
  now = '2026-11-29T23:00:00Z';
  events['km-app-active']();
  assert.equal(id(), 'morning');
  const picker = node('select');
  assert.equal(picker.hidden,false);
  picker.value = 'leaving';
  picker.onchange();
  assert.equal(id(),'leaving');
  assert.equal(window.KMDuaProgress.read('leaving').count,1);
  assert.equal(window.KMDuaProgress.read('morning').count,0);
  picker.value = 'morning';
  picker.onchange();
  const seen = new Set();
  for(let i=0;i<=8;i++){
    now = new Date(Date.UTC(2026,10,30+i*7)).toISOString();
    events['km-app-active']();
    if(i<8) seen.add(id());
  }
  assert.equal(seen.size,8);
  assert.equal(id(),'morning');
});
