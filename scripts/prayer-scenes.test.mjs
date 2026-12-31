import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const timings = { Fajr:'06:15', Dhuhr:'12:00', Asr:'15:45', Maghrib:'18:17', Isha:'20:30' };
const clips = JSON.parse(read('audio/prayer/reperes.json'));
const soundKey = 'km-prayer-reminders:v1';
const enabled = () => new Map([[soundKey, '1']]);
const tick = () => new Promise(resolve => setImmediate(resolve));

// Run the home controller with its ordinary guest entry point, clock and API response.
class Element extends EventTarget {
  children = [];
  dataset = {};
  attrs = new Map();
  classList = { add() {}, remove() {} };
  setAttribute(k,v) { this.attrs.set(k,v); }
  getAttribute(k) { return this.attrs.get(k); }
  removeAttribute(k) { this.attrs.delete(k); }
  appendChild(el) {
    const parent = el.parentNode;
    if (parent) parent.children = parent.children.filter(x => x !== el);
    el.parentNode = this;
    this.children.push(el);
  }
  append(...els) { els.forEach(el => this.appendChild(el)); }
  prepend(el) { this.appendChild(el); this.children.unshift(this.children.pop()); }
  focus() {}
  showModal() { this.open = true; }
  close() { this.open = false; this.emit('close'); }
  emit(event) { this.dispatchEvent(new Event(event)); }
}
async function home(time, storage = new Map(), valid = true, options = {}) {
  const ui = Object.fromEntries([...read("Aujourd'hui.dc.html").matchAll(/id="(\w+)"/g)].map(([,id]) => [id, new Element()]));
  const doc = Object.assign(new Element(), {
    getElementById: id => ui[id], querySelectorAll: () => [], createElement: () => new Element()
  });
  const calls = [], requests = [];
  let now, refresh;
  // UTC device, Europe/Paris city (winter).
  function setTime(hour, date = '2026-12-16') { now = Date.parse(date + 'T' + hour + ':00+01:00'); }
  setTime(time, options.date);
  const win = Object.assign(new Element(), {
    KMPrayerVoice: { play: async parts => calls.push([...parts]), stop() {} }
  });
  const context = vm.createContext({
    document: doc, window: win, navigator: {}, URLSearchParams, AbortController,
    KMCompanion: {read: () => ({name:'Mimi'})},
    location: {search:'?guest=1', hostname:'localhost'}, matchMedia: () => ({matches:false}),
    Date: class extends Date {
      constructor(...args) { super(...(args.length ? args : [now])); }
      static now() { return now; }
    },
    localStorage: {getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v)},
    setTimeout(fn,delay) { if (delay === 60000) refresh = fn; return fn; },
    clearTimeout(id) { if (id === refresh) refresh = null; },
    fetch: async (_, {body}) => {
      const query = JSON.parse(body);
      requests.push(query);
      const date = query.date.split('-').reverse().join('-');
      const data = options.response ? await options.response(query) : { timings: valid ? timings : {}, date: {gregorian:{date}}, meta:{timezone:'Europe/Paris'} };
      return {ok:true, json:async () => ({code:200, data})};
    }
  });
  vm.runInContext(read('mon-mimi/mimi-prayer-cue.js'), context);
  vm.runInContext(read('today-v2.js'), context);
  await tick();
  return { ui, doc, win, calls, requests, setTime, sky:ui.prayerCard.dataset,
    async advance(time, day) { setTime(time, day); refresh(); await tick(); }
  };
}

for (const [index, [key, hour]] of Object.entries(timings).entries()) {
  test(key + ': ten-minute mat, current scene, one announcement, next slot', async () => {
    const before = minutes => new Date(Date.parse('2026-12-16T' + hour + ':00Z') - minutes*60000).toISOString().slice(11,16);
    const {ui, sky, calls, advance, win} = await home(before(11), enabled());
    assert.equal(sky.sky, Object.keys(timings).at(index-1));
    assert.equal(sky.mat, undefined);
    const slot = ui.prayerSchedule.children[index];
    await advance(before(10));
    assert.equal(sky.mat, 'open');
    assert.equal(ui.prayerMimi.parentNode, slot);
    assert.equal(slot.dataset.highlight,'true');
    await advance(before(1));
    assert.equal(sky.mat, 'open');
    assert.equal(calls.length, 0);
    await advance(hour);
    assert.equal(sky.sky, key);
    assert.equal(sky.mat, 'open');
    assert.equal(ui.prayerMimi.parentNode, slot);
    assert.equal(slot.getAttribute('aria-current'),'time');
    assert.deepEqual(ui.prayerSchedule.children.filter(el => el.dataset.highlight === 'true'),[slot]);
    assert.match(ui.prayerHint.textContent, /^C’est l’heure/);
    win.emit('pageshow');
    await tick();
    assert.deepEqual(calls, [['now-' + key,'prepare']]);
    assert.ok(calls[0].every(clip => clips[clip]));
    await advance(before(-1));
    assert.equal(sky.mat, undefined);
    assert.equal(sky.sky, key);
    assert.equal(slot.dataset.highlight,'false');
    assert.equal(ui.prayerMimi.parentNode, ui.prayerSchedule.children[index+1] || ui.prayerNoteRow);
    assert.equal(calls.length, 1);
  });
}

test('the reminder is optional, mirrored in the house and remembered across reloads', async () => {
  const storage = new Map();
  const {ui,calls} = await home(timings.Dhuhr, storage);
  assert.equal(calls.length,0);
  ui.prayerSound.emit('click');
  assert.equal(ui.prayerHouseSound.getAttribute('aria-pressed'),'true');
  assert.deepEqual(calls,[['now-Dhuhr','prepare']]);
  ui.prayerExpand.emit('click');
  assert.equal(ui.prayerBoard.parentNode,ui.prayerHouseBoard);
  const restored = await home(timings.Dhuhr,storage);
  assert.equal(restored.calls.length,0);
  assert.equal(restored.ui.prayerSound.getAttribute('aria-pressed'),'true');
  ui.prayerHouseSound.emit('click');
  assert.equal(ui.prayerSound.getAttribute('aria-pressed'),'false');
  assert.equal(storage.get(soundKey),'0');
  ui.prayerMimi.emit('click');
  assert.equal(calls.length,2);
});

test('hidden or inactive sections never play a late announcement', async () => {
  for (const hidden of [true,false]) {
    const {doc, win, calls, setTime, sky} = await home('11:58', enabled());
    doc.hidden = hidden;
    doc.emit(hidden ? 'visibilitychange' : 'km-app-inactive');
    setTime('12:00');
    win.emit('pageshow');
    assert.equal(calls.length,0);
    setTime('12:01');
    doc.hidden = false;
    doc.emit(hidden ? 'visibilitychange' : 'km-app-active');
    await tick();
    assert.equal(sky.sky,'Dhuhr');
    assert.equal(calls.length,0);
  }
});

test('night continues across the local date boundary and gives way to Fajr', async () => {
  const {calls,advance,sky} = await home('23:59', enabled());
  await advance('00:00','2026-12-17');
  assert.equal(sky.sky,'Isha');
  assert.equal(calls.length,0);
  await advance(timings.Fajr,'2026-12-17');
  assert.equal(sky.sky,'Fajr');
  assert.equal(calls.length,1);
});

test('no announcement or imaginary sky without a valid schedule', async () => {
  const {calls,sky,ui} = await home('12:00', enabled(), false);
  assert.deepEqual(sky,{});
  assert.equal(ui.prayerSound.hidden,true);
  assert.equal(calls.length,0);
});

test('recorded announcement schedules the prayer then the invitation and cancels pending audio', async () => {
  const starts = [];
  let resumeAudio;
  const paused = new Promise(resolve => { resumeAudio = resolve; });
  class AudioContext {
    currentTime = 0;
    resume() { return paused; }
    async decodeAudioData() { return {duration:107}; }
    createBufferSource() {
      return { connect() {}, disconnect() {}, stop() {}, start(...args) { starts.push(args); } };
    }
  }
  const window = {AudioContext};
  const fetch = async () => ({ok:true, json:async () => clips, arrayBuffer:async () => new ArrayBuffer(0)});
  vm.runInNewContext(read('prayer-voice.js'), {window,fetch,setTimeout,clearTimeout});
  const player = window.KMPrayerVoice;
  const pending = player.play(['now-Asr','prepare'], () => {});
  player.stop();
  resumeAudio();
  await pending;
  assert.equal(starts.length,0);
  await player.play(['now-Asr','prepare'], () => {});
  assert.deepEqual(starts.map(s => s.slice(1)),[clips['now-Asr'],clips.prepare]);
  assert.ok(starts[1][0] > starts[0][0] + starts[0][2]);
  player.stop();
});

test('a prayer already marked on this profile stays quiet', async () => {
  const storage = enabled();
  storage.set('km-prayer-done:guest:2026-12-16:Asr','1');
  const {calls,sky} = await home(timings.Asr,storage);
  assert.equal(calls.length,0);
  assert.equal(sky.sky,'Asr');
});

const gmp = {id:'gmp-calendar',label:'Grande Mosquée de Paris · décembre 2026'};
const mwl = {id:'aladhan-mwl',label:'Horaires calculés · Ligue islamique mondiale'};
const officialTimes = {Fajr:'07:04',Dhuhr:'12:54',Asr:'15:15',Maghrib:'17:06',Isha:'18:33'};
function rolloverResponse({mode = 'success'} = {}) {
  return ({date,method}) => {
    const next = date === '2027-01-01';
    const meta = {timezone:'Europe/Paris',source:gmp};
    const payload = {date:{gregorian:{date:date.split('-').reverse().join('-')}},meta};
    if (!next) return {...payload,timings:officialTimes};
    if (method !== 'mwl') return {...payload,presentation:'official-calendar',calendar:null};
    if (mode === 'offline') throw new Error('Horaires indisponibles');
    return {...payload,meta:{timezone: mode === 'wrong-zone'?'UTC':'Europe/Paris',
      source: mode === 'wrong-source'?gmp:mwl},timings:{...officialTimes,Fajr:'06:48'}};
  };
}

test('official same-month tomorrow stays official and needs no fallback', async () => {
  const {ui,requests} = await home('19:00',new Map(),true,{date:'2026-12-30',response:rolloverResponse()});
  assert.equal(ui.prayerHint.textContent,'Demain · Fajr à 07:04');
  assert.equal(requests.filter(q=>q.date==='2026-12-31').length,1);
  assert.match(ui.prayerSource.children.at(-1).textContent,/Grande Mosquée de Paris/);
});

test('cross-month Fajr falls back to MWL without changing today or its official source', async () => {
  const {ui,requests,advance} = await home('19:00',new Map(),true,{date:'2026-12-31',response:rolloverResponse()});
  assert.equal(ui.prayerHint.textContent,'Demain · Fajr à 06:48 · Calcul MWL');
  assert.match(ui.prayerMimi.getAttribute('aria-label'),/Calcul MWL/);
  assert.match(ui.prayerTitle.textContent,/18:33/);
  assert.match(ui.prayerSource.children.at(-1).textContent,/Grande Mosquée de Paris/);
  assert.deepEqual(requests.filter(q=>q.date==='2027-01-01').map(q=>q.method),[undefined,'mwl']);
  await advance('19:01','2026-12-31');
  assert.equal(requests.filter(q=>q.date==='2027-01-01').length,2);
  await advance('00:00','2027-01-01');
  assert.match(ui.prayerTitle.textContent,/06:48/);
  assert.match(ui.prayerSource.children.at(-1).textContent,/Ligue islamique mondiale/);
});

test('explicit mosque-only preference does not request the MWL fallback', async () => {
  const storage=new Map([
    ['km-prayer-location-mode:v1','manual'],
    ['km-prayer-place:v1',JSON.stringify({version:1,kind:'manual',label:'Saint-Denis (93)',city:'Saint-Denis',cityId:'fr:93066',latitude:48.9378,longitude:2.3657,timeZone:'Europe/Paris',officialOnly:true})]
  ]);
  const {ui,requests}=await home('19:00',storage,true,{date:'2026-12-31',response:rolloverResponse()});
  assert.equal(ui.prayerHint.textContent,'Demain · Fajr');
  assert.equal(requests.filter(q=>q.date==='2027-01-01').length,1);
  assert.match(ui.prayerTitle.textContent,/18:33/);
});

for (const mode of ['offline','wrong-zone','wrong-source']) {
  test('unavailable or unverified tomorrow ('+mode+') preserves today without inventing a time', async () => {
    const {ui,requests}=await home('19:00',new Map(),true,{date:'2026-12-31',response:rolloverResponse({mode})});
    assert.equal(ui.prayerHint.textContent,'Demain · Fajr');
    assert.match(ui.prayerTitle.textContent,/18:33/);
    assert.deepEqual(requests.filter(q=>q.date==='2027-01-01').map(q=>q.method),[undefined,'mwl']);
  });
}
