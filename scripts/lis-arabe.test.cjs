const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const dir = path.join(__dirname, '../applications/lis-arabe');
const window = {};
for (const filename of ['data', 'curriculum', 'textes', 'reading-practice', 'course-state']) {
  vm.runInNewContext(fs.readFileSync(path.join(dir, filename + '.js'), 'utf8'), {window}, {filename});
}
const { KMCourseState: state, KMReadingPractice: practice } = window;
const units = [...window.KMCurriculum.units, ...window.KMReadingTexts];
const missions = units.flatMap(({ id, missions }) => missions.map(m => ({...m, unit:id})));
const ids = missions.map(m => m.id);
const variants = [0, 1];

test('each mission has distinct, answerable checks with stable identifiers', () => {
  assert.equal(new Set(ids).size, missions.length);
  for (const m of missions) {
    for (const variant of variants) {
      const tasks = practice.tasksFor(m, variant);
      const intro = tasks.filter(task => !task.check);
      const checks = tasks.filter(task => task.check);
      assert.ok(intro.length && checks.length, m.id);
      assert.equal(new Set(tasks.map(task => task.id)).size, tasks.length);
      assert.deepEqual(new Set(checks.map(t => t.id)), new Set(m.tasks.filter(t => t.check).map(t => t.id)));
      for (const task of tasks) {
        if (task.audio) assert.ok(fs.existsSync(path.join(dir, 'audio/mama-v4', task.audio + '.mp3')), task.id);
        if (task.kind !== 'choice') continue;
        assert.ok(task.options.length >= 2 && task.options.includes(task.answer), task.id);
        assert.equal(new Set(task.options).size, task.options.length, task.id);
        assert.ok(task.explain, task.id);
        if (task.check) {
          const repeated = intro.some(t => t.kind === 'choice' && t.ar === task.ar && t.answer === task.answer);
          assert.equal(repeated, false, task.id);
        }
      }
    }
  }
});

test('each text uses different passages for the model, assessment and targeted review', () => {
  const texts = new Set();
  for (const m of missions.filter(m => m.unit >= 16)) {
    const passages = [m.tasks[0].ar];
    for (const variant of variants) {
      const first = practice.tasksFor(m, variant).find(t => t.check);
      passages.push(first.ar);
      if (m.unit >= 18) {
        assert.match(first.vocalized, /[\u064b-\u0652]/);
        assert.equal(first.vocalized.replace(/[\u064b-\u0652]/g, ''), first.ar);
      }
    }
    for (const passage of passages) {
      assert.ok(!texts.has(passage), m.id);
      texts.add(passage);
    }
  }
  assert.ok(texts.size >= 36);
});

test('old in-flight sessions keep their original prompts and progress', () => {
  const m = missions.find(m => m.id === 'sentence-5');
  const raw = {
    version:2, resume:{id:m.id, step:2, review:false, answers:{}, mistakes:{}},
    results:{'letter-1':{seen:true, passed:true, checkedAt:100, due:200, streak:1}}
  };
  const migrated = state.createState(raw, ids);
  assert.equal(migrated.results['letter-1'].passed, true);
  assert.equal(migrated.resume.step, 2);
  assert.equal(state.sequence(m, migrated.resume, null), m.tasks);
});

test('a missed or assisted answer gets a focused retry, then spaced review of every skill', () => {
  const m = missions.find(m => m.id === 'text-evidence');
  const checks = state.sequence(m, {edition:3, variant:0, review:true});
  const answers = Object.fromEntries(checks.map((t, i) => [t.id, i !== 1]));
  let result = state.result(null, checks, answers, 100);
  assert.equal(result.passed, false);
  assert.equal(result.due, 100);
  const retry = state.sequence(m, {edition:3, variant:1, review:true}, result);
  assert.equal(retry.length, 1);
  assert.equal(retry[0].id, checks[1].id);
  assert.notEqual(retry[0].ar, checks[1].ar);
  answers[checks[1].id] = true;
  let tasks = retry;
  for (const days of [1, 3, 7, 14, 14]) {
    result = state.result(result, tasks, answers, result.due);
    assert.equal(result.passed, true);
    assert.equal(result.due - result.checkedAt, days * 86400000);
    tasks = state.sequence(m, {edition:3, variant:0, review:true}, result);
    assert.equal(tasks.length, checks.length);
  }
});

test('older reviews alternate with new lessons and never override explicit placement', () => {
  const profile = state.createState(null, ids);
  profile.start = 2;
  const due = missions.filter(m => m.unit === 0);
  for (const m of due) profile.results[m.id] = {seen:true, passed:true, due:1};
  const placed = state.plan(missions, due, profile, 19);
  assert.equal(placed.mission.unit, 19);
  const review = state.plan(missions, due, profile, null);
  assert.ok(review.review && review.mission.unit === 0);
  profile.lastReview = true;
  const next = state.plan(missions, due.slice(1), profile, null);
  assert.equal(next.mission.unit, 2);
  assert.equal(profile.start, 2);
});

test('every retry uses a different prompt, recording, word or set of options', () => {
  for (const m of missions) {
    const [first, retry] = variants.map(v => practice.tasksFor(m, v).filter(t => t.check));
    for (const t of retry) {
      assert.notDeepEqual(t, first.find(q => q.id === t.id), t.id);
      if (t.w) assert.equal(t.w.parts.join(''), t.w.ar);
    }
  }
});

test('the first word is available before the alphabet ends and older sessions keep their step numbers',()=>{
  vm.runInNewContext(fs.readFileSync(path.join(dir,'dechiffrage.js'),'utf8'),{window});
  const firstWord=missions.find(m=>m.id==='letter-0');
  const current=state.sequence(firstWord,{edition:4,variant:0});
  assert.equal(current[1].kind,'blend');
  assert.equal(current.at(-1).ar,'بَاب');
  const earlier=state.sequence(firstWord,{edition:3,variant:0});
  assert.equal(earlier[1].kind,'fish');
  const saved=state.createState({version:2,resume:{id:firstWord.id,edition:4,step:1}},ids);
  assert.equal(saved.resume.edition,4);
  const ta=missions.find(m=>m.id==='letter-2');
  const retry=state.sequence(ta,{edition:4,variant:1,review:true},{missed:['letter-2:decode']});
  assert.equal(retry.length,1);
  assert.equal(retry[0].ar,'تَابَ');
  assert.equal(state.sequence(ta,{edition:4,variant:0}).at(-1).ar,'بَاتَ');
});

test('each decoding exercise is solvable and sound choices use the matching audio files',()=>{
  vm.runInNewContext(fs.readFileSync(path.join(dir,'dechiffrage.js'),'utf8'),{window});
  for (const mission of missions) for (const variant of variants) {
    const tasks=state.sequence(mission,{edition:4,variant});
    for (const t of tasks) {
      if(t.kind==='decode'){
        assert.equal(t.parts.length,t.chunks.length,t.id);
        assert.ok(t.parts.every(s=>t.options.includes(s)),t.id);
        assert.ok(t.options.length>=3,t.id);
      }
      if(t.kind==='compare'){
        assert.equal(t.clips[t.options.indexOf(t.answer)],tasks[0].audio);
        assert.equal(new Set(t.clips).size,3);
        for(const file of t.clips)assert.ok(fs.existsSync(path.join(dir,'audio/mama-v4',file+'.mp3')));
      }
    }
  }
});
