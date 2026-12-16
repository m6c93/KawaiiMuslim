import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const { readings, readingFor, nextMidnight, sourceFor } = createRequire(import.meta.url)('../daily-hadith.js');
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const home = read("Aujourd'hui.dc.html");
process.env.TZ = 'Europe/Paris';

test('40 distinct sourced meanings and separate activities', () => {
  assert.ok(readings.length >= 40);
  for (const key of ['ref','meaning','action']) {
    assert.equal(new Set(readings.map(h => h[key])).size, readings.length);
  }
  for (const entry of readings) {
    assert.match(entry.ref,/^(muslim|bukhari):[1-9]\d*[a-z]?$/);
    const source = sourceFor(entry);
    assert.equal(source.url,'https://sunnah.com/' + entry.ref);
    const [book,number] = entry.ref.split(':');
    assert.equal(source.short, (book === 'muslim' ? 'Muslim' : 'Al-Bukhari') + ' n° ' + number);
    assert.ok(source.full.endsWith(number));
    assert.ok(entry.meaning.length > 10 && entry.action.length > 10);
  }
});

test('one reading per calendar day with no repeat until the whole cycle ends', () => {
  const count = readings.length;
  for (let offset = -400; offset <= 800; offset++) {
    const start = new Date(2026, 11, 16 + offset);
    const end = new Date(2026, 11, 16 + offset, 23, 59, 59, 999);
    const actual = readingFor(start);
    assert.ok(actual);
    assert.equal(readingFor(end),actual);
    assert.notEqual(readingFor(nextMidnight(end)),actual);
    assert.equal(readingFor(new Date(2026,11,16 + offset + count)),actual);
  }
  assert.equal(new Set(Array.from({length:count}, (_,i) => readingFor(new Date(2026,11,i+16)))).size,count);
});

test('midnight is local even on days with 23 or 25 hours', () => {
  for (const [month, day, hours] of [[2,29,23],[9,25,25]]) {
    const date = new Date(2026,month,day);
    const midnight = nextMidnight(date);
    assert.equal(midnight - date, hours*3600000);
    assert.equal(readingFor(new Date(+midnight - 1)),readingFor(date));
    assert.notEqual(readingFor(midnight), readingFor(date));
  }
});

class Element extends EventTarget {
  dataset = {};
  hidden = true;
  setAttribute(name,value) { this[name] = value; }
  emit(name) { this.dispatchEvent(new Event(name)); }
}
function mounted(reduce = false, synth = null) {
  const parts = Object.fromEntries([...home.matchAll(/id="((?:dailyHadith|hadith)\w*)"/g)].map(([,id]) => [id, new Element()]));
  const doc = Object.assign(new Element(), {hidden:false, getElementById:id => parts[id]});
  const win = Object.assign(new Element(), {matchMedia:() => ({matches:reduce})});
  class SpeechSynthesisUtterance { constructor(text) { this.text = text; } }
  Object.assign(win, {speechSynthesis:synth, SpeechSynthesisUtterance});
  let current = new Date(2026,11,16,23,59,59);
  let pending, motion;
  const line = parts.hadithLine;
  line.getBoundingClientRect = () => ({width:501});
  line.parentNode = {
    parentNode:{clientWidth:170},
    animate() {
      motion = {play(){this.playing=true;},pause(){this.playing=false;},cancel(){this.canceled=true;}};
      return motion;
    }
  };
  vm.runInNewContext(read('daily-hadith.js'), {
    document:doc,window:win,SpeechSynthesisUtterance,
    Date: class extends Date { constructor(...args) { super(...(args.length ? args : [current])); } },
    setTimeout(fn,delay) { pending = {fn,delay}; return pending; },
    clearTimeout(id) { if (id === pending) pending = null; }
  });
  return {parts,doc,win, get pending(){return pending;},get motion(){return motion;},
    advance(days) { current = new Date(2026,11,16 + days,0,0,0,60); }};
}

test('the ribbon sits between prayer and invocation and updates an open reading at midnight', () => {
  assert.match(home,/id="prayerCard"[\s\S]*id="dailyHadith"[\s\S]*id="weeklyDua"/);
  const page = mounted();
  const ui = page.parts;
  assert.equal(ui.dailyHadith.hidden,false);
  assert.equal(ui.hadithRef.textContent,'Muslim n° 2626');
  assert.equal(ui.hadithSource.href,'https://sunnah.com/muslim:2626');
  assert.ok(page.pending.delay >= 1000 && page.pending.delay <= 1100);
  ui.hadithRead.emit('click');
  assert.equal(ui.hadithDetails.hidden,false);
  assert.ok(page.motion.canceled);
  page.advance(1);
  page.pending.fn();
  assert.equal(ui.hadithRef.textContent,'Al-Bukhari n° 2989');
  assert.equal(ui.hadithSource.href,'https://sunnah.com/bukhari:2989');
  assert.equal(ui.hadithMeaning.textContent,ui.hadithLine.textContent);
  assert.equal(ui.hadithCopy.textContent,ui.hadithLine.textContent);
  assert.equal(ui.hadithAction.textContent,readings[1].action);
});

test('motion respects pause, reduced motion and inactive app tabs', () => {
  const page = mounted();
  const ui = page.parts;
  assert.ok(page.motion.playing);
  ui.hadithPause.emit('click');
  assert.equal(page.motion.playing,false);
  page.doc.emit('km-app-inactive');
  assert.ok(page.motion.canceled);
  assert.equal(page.pending,null);
  page.advance(2);
  page.doc.emit('km-app-active');
  assert.equal(ui.hadithLine.textContent,readings[2].meaning);
  assert.equal(page.motion.playing,false);
  ui.hadithPause.emit('click');
  assert.equal(page.motion.playing,true);
  const quiet = mounted(true);
  assert.equal(quiet.parts.hadithPause.hidden,true);
  assert.equal(quiet.motion,undefined);
  quiet.parts.hadithRead.emit('click');
  assert.equal(quiet.parts.hadithDetails.hidden,false);
  assert.equal(quiet.parts.hadithListen.hidden,true);
});

test('only offer speech with a French voice, including devices that load voices late', () => {
  const synth = Object.assign(new Element(), {
    voices: [], getVoices(){ return this.voices; },
    speak(speech) { this.current = speech; }, cancel() { this.current = null; }
  });
  const {parts,doc} = mounted(false,synth);
  parts.hadithRead.emit('click');
  assert.equal(parts.hadithListen.hidden,true);
  synth.voices.push({lang:'en-US',localService:true});
  synth.emit('voiceschanged');
  assert.equal(parts.hadithListen.hidden,true);
  synth.voices.push({lang:'fr-CA'},{lang:'fr-FR',localService:true});
  synth.emit('voiceschanged');
  assert.equal(parts.hadithListen.hidden,false);
  parts.hadithListen.emit('click');
  assert.equal(synth.current.voice,synth.voices[2]);
  assert.ok(synth.current.text.includes(parts.hadithMeaning.textContent));
  assert.ok(synth.current.text.includes(parts.hadithAction.textContent));
  doc.emit('km-app-inactive');
  assert.equal(synth.current,null);
});
