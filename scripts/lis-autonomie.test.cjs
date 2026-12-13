const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const path = require('node:path');
const vm = require('node:vm');

const dir = path.join(__dirname, '../applications/lis-arabe');
const window = {};
const context = vm.createContext({window, setTimeout, clearTimeout});
for (const name of ['data', 'curriculum', 'textes', 'reading-practice', 'dechiffrage',
  'oral', 'histoires', 'course-state', 'voix']) {
  const filename = path.join(dir, name + '.js');
  vm.runInContext(fs.readFileSync(filename, 'utf8'), context, {filename});
}
const {KMCourseState: state, KMOral: oral, KMHistoires: {stories}, KMVoix: voices} = window;
const units = [...window.KMCurriculum.units, ...window.KMReadingTexts];
const missions = units.flatMap(u => u.missions.map(m => ({...m, unit:u.id})));
const ids = missions.map(m => m.id);
const variants = [0, 1];
const plain = text => text.replace(/[\u064b-\u0652\u0670]/g, '');

test('30 missions end with a separate, unscored, unseen oral reading in each variant', () => {
  const readings = new Set();
  for (const m of missions) for (const variant of variants) {
    const tasks = state.sequence(m, {edition:5, variant});
    const transfers = tasks.filter(t => t.kind === 'oral');
    assert.equal(transfers.length, m.unit >= 14 ? 1 : 0, m.id);
    if (!transfers.length) continue;
    const [t] = transfers;
    assert.equal(tasks.at(-1), t);
    assert.ok(!t.check && t.meaning && t.modelAr, t.id);
    assert.equal(t.ar, m.unit >= 18 ? plain(t.modelAr) : t.modelAr, t.id);
    assert.ok(!tasks.slice(0, -1).some(q => q.ar === t.ar || q.ar === t.modelAr), t.id);
    assert.ok(!readings.has(t.modelAr), t.id);
    readings.add(t.modelAr);
  }
  assert.equal(readings.size, 60);
});

test('both variants of all 52 decoding tasks have distinct Arabic audio cues including distractors', () => {
  for (const variant of variants) {
    const tasks = missions.flatMap(m => state.sequence(m, {edition:5, variant})).filter(t => t.kind === 'decode');
    assert.equal(tasks.length, 52);
    for (const t of tasks) {
      assert.equal(t.chunks.join(''), t.ar, t.id);
      assert.equal(t.parts.length, t.chunks.length, t.id);
      assert.equal(new Set(t.options.map(s => t.spoken[s])).size, t.options.length, t.id);
      for (const s of t.options) assert.match(t.spoken[s], /[ء-ي]/u, t.id+' '+s);
      t.parts.forEach((s,i) => {
        assert.ok(t.options.includes(s), t.id);
        assert.equal(t.spoken[s], t.chunks[i], t.id);
      });
    }
  }
});

test('six stories point to real pages with one visible target each, including when vowels are hidden', () => {
  assert.deepEqual(stories.map(s => s.unit).join(','), '14,15,16,17,18,19');
  assert.equal(new Set(stories.map(s => s.id)).size, 6);
  for (const s of stories) {
    const [page, prompt, target] = s.spot;
    const [proof, reason] = s.proof;
    assert.ok(prompt && reason && s.pages[page] && s.pages[proof], s.id);
    for (const [ar, fr] of s.pages) assert.ok(ar && fr, s.id);
    const words = s.pages[page][0].replace(/[.،«»]/g,'').split(' ');
    assert.ok(words.includes(target), s.id);
    const label = page >= s.hideFrom ? plain : x => x;
    assert.equal(words.filter(w => label(w) === label(target)).length, 1, s.id);
    assert.equal(new Set(s.question.slice(1)).size, 3, s.id);
  }
  const storiesDone = Object.fromEntries(stories.map(s => [s.id,{correct:2,total:2}]));
  const saved = state.createState({version:2, stories:{...storiesDone, bad:{correct:2,total:2}}}, ids);
  assert.deepEqual(JSON.parse(JSON.stringify(saved.stories)), storiesDone);
});

test('a saved confusion precedes only the missed check on retry, preserving the oral result', () => {
  const m = missions.find(m => m.id === 'word-0');
  const contrast = {chosen:'ba', expected:'bâ', count:2};
  const checks = state.sequence(m,{edition:5, variant:0}).filter(t => t.check);
  const missed = checks.find(t => t.kind === 'decode');
  const answers = Object.fromEntries(checks.map(t => [t.id,t !== missed]));
  const result = {...state.result(null,checks,answers,100), contrast, transfer:'solo'};
  const resume = {id:m.id, edition:5, step:1, review:true, variant:1, contrast};
  const saved = state.createState({version:2, resume, results:{[m.id]:result}}, ids);
  const previous = saved.results[m.id];
  assert.deepEqual({...saved.resume.contrast}, contrast);
  assert.deepEqual({...previous.contrast}, contrast);
  assert.equal(previous.transfer,'solo');
  const retry = state.sequence(m, saved.resume, previous);
  assert.equal(retry.length, 2);
  assert.equal(retry[0].kind, 'contrast');
  assert.ok(!retry[0].check);
  for (const [key,value] of Object.entries(contrast)) assert.equal(retry[0][key], value);
  assert.equal(retry[1].id, missed.id);
  assert.notEqual(retry[1].ar, missed.ar);
  for (const transfer of ['help','retry']) {
    assert.equal(state.sequence(m,saved.resume,{...previous,transfer}).at(-1).kind,'oral');
  }
});

test('all resumed edition 4 missions retain their task sequence without extra oral or contrast steps', () => {
  for (const m of missions) for (const variant of variants) {
    const saved = state.createState({version:2,resume:{id:m.id,step:1,edition:4,variant}},ids);
    assert.equal(saved.resume.edition, 4);
    assert.equal(saved.resume.step, 1);
    const original = window.KMDecoding.extend(m,window.KMReadingPractice.tasksFor(m,variant),variant);
    assert.deepEqual(state.sequence(m,saved.resume), original, m.id);
    const review = state.sequence(m,{...saved.resume,review:true},{contrast:{chosen:'ب',expected:'ت'}});
    assert.deepEqual(review,original.filter(t => t.check),m.id);
  }
});

// Minimal controls to drive the real oral callbacks without a browser.
test('solo can never report a confirmed reading and the model is withheld until a result', () => {
  class Control {
    children = [];
    dataset = {};
    classList = {add() {}};
    setAttribute(name, value) { this[name] = value; }
    addEventListener(name, callback) { this[name] = callback; }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    focus() {}
    getBoundingClientRect() { return {bottom:0}; }
  }
  context.document = {createElement:() => new Control()};
  context.innerHeight = 600;
  const task = oral.task({id:'text-evidence'});
  for (const status of ['solo','confirmed','help','retry']) {
    const root = new Control(), results = [], heard = [];
    oral.render(root,task,{finish:value => results.push(value),listen:text => heard.push(text)});
    const [passage,panel] = root.children;
    const button = name => panel.children.find(c => 'data-oral-'+name in c);
    const choice = value => panel.children.find(c => c.dataset.oralResult === value);
    assert.equal(passage.textContent, task.ar);
    assert.equal(button('listen'), undefined);
    button('attempt').click();
    assert.equal(choice('confirmed'), undefined);
    assert.equal(button('listen'), undefined);
    if (status !== 'solo') button('adult').click();
    const select = choice(status);
    select.click();
    select.click();
    assert.deepEqual(results,[status]);
    assert.equal(passage.textContent,task.modelAr);
    button('listen').click();
    assert.deepEqual(heard,[task.modelAr]);
    assert.deepEqual(results,[status]);
  }
});

function audioHarness(available) {
  const clips = [], spoken = [], messages = [];
  window.SpeechSynthesisUtterance = class { constructor(text) {this.text = text;} };
  window.speechSynthesis = {
    getVoices:() => available,
    speak(item) { spoken.push(item); item.onstart(); item.onend(); },
    cancel() {}
  };
  voices.connect({play:file => clips.push(file),stop() {voices.cancel();},notify:s => messages.push(s)});
  return {clips,spoken,messages};
}

test('Arabic and French use their own voices and missing Arabic never falls back to French', () => {
  const fr = {lang:'fr-FR',localService:true}, ar = {lang:'ar-SA',localService:true};
  const {spoken, messages} = audioHarness([fr,{lang:'ar_EG'},ar]);
  assert.ok(voices.ar('قَمَرٌ'));
  assert.ok(voices.fr('Lis la phrase.'));
  assert.equal(spoken[0].voice,ar);
  assert.equal(spoken[1].voice,fr);
  assert.equal(messages.length,0);
  const missing = audioHarness([fr]);
  assert.equal(voices.ar('قَمَرٌ'),false);
  assert.equal(missing.spoken.length,0);
  assert.match(missing.messages[0],/arabe indisponible/);
});

test('all letter, short vowel, extended vowel and word clips take priority over speech synthesis', () => {
  const {clips, spoken} = audioHarness([{lang:'ar-SA',localService:true}]);
  const files = fs.readdirSync(path.join(dir,'audio/mama-v4')).filter(f => f.endsWith('.mp3'));
  assert.equal(files.length,28+2*75+4);
  const hashes = new Set();
  for (const file of files) {
    const data = fs.readFileSync(path.join(dir,'audio/mama-v4',file));
    assert.ok(data.length > 1500,file);
    hashes.add(createHash('sha256').update(data).digest('hex'));
    const [type,number,vowel] = file.slice(0,-4).split('-');
    const index = Number(number)-1;
    const text = type === 'letter' ? window.ReadArabic.letters[index][0] :
      type === 'long' ? (index===0 ? {a:'آ',u:'أُو',i:'إِي'}[vowel] :
        window.ReadArabic.letters[index][0]+{a:'َا',u:'ُو',i:'ِي'}[vowel]) :
      type === 'sound' ? window.KMCurriculum.syllables[index].forms['aiu'.indexOf(vowel)] :
      units[14].missions[index].tasks[0].ar;
    assert.ok(voices.ar(text+'؟'),file);
    assert.equal(clips.at(-1)+'.mp3',file);
  }
  assert.equal(hashes.size,files.length);
  assert.equal(clips.length,files.length);
  assert.equal(spoken.length,0);
});

test('Bâ presents the name and the short syllable together before fishing in either variant', () => {
  for (const variant of variants) {
    const [, pair, next] = state.sequence(missions[0], {edition:5, variant});
    assert.ok(pair.nameAndSound);
    assert.equal(pair.model[0][0], 'ب');
    assert.equal(pair.model[1][0], 'بَ');
    assert.equal(pair.model[0][3], 'letter-02');
    assert.equal(pair.model[1][3], 'sound-02-a');
    assert.equal(next.kind, 'fish');
  }
});

test('only an explicitly skipped listening check may be left for later, even after a reload', () => {
  const [ba, alif] = missions;
  const checks = state.sequence(ba, {edition:5,variant:0}).filter(t => t.check);
  const sound = checks.find(t => t.audioOnly);
  const answers = Object.fromEntries(checks.map(t => [t.id, t !== sound]));
  const silent = [sound.id];
  const profile = state.createState({version:2, resume:{id:ba.id, step:3, edition:5, silent}}, ids);
  const saved = state.result(null, checks, answers, 100, null, 0, profile.resume.silent);
  assert.equal(saved.passed, false);
  assert.equal(saved.score, checks.length-1);
  const restored = state.createState({version:2, results:{[ba.id]:saved}}, ids);
  const pending = restored.results[ba.id];
  assert.equal(pending.audioLater, true);
  assert.equal(state.plan(missions,[ba],restored,null).mission.id, alif.id);
  const retry = state.sequence(ba, {edition:5,variant:1,review:true}, pending);
  assert.equal(retry.length, 1);
  assert.equal(retry[0].id, sound.id);
  const done = state.result(pending, retry, {[sound.id]:true}, 200);
  assert.ok(done.passed && !done.audioLater);
  for (const [responses, skip] of [[answers,[]],[{...answers,[checks.at(-1).id]:false},silent]]) {
    restored.results[ba.id] = state.result(null,checks,responses,100,null,0,skip);
    const plan = state.plan(missions,[ba],restored,null);
    assert.ok(plan.review && plan.mission.id === ba.id);
  }
});
