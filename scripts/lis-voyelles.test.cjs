const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const dir = path.join(__dirname, '../applications/lis-arabe');
const window = {};
const context = vm.createContext({window, setTimeout, clearTimeout});
for (const name of ['data', 'curriculum', 'textes', 'reading-practice', 'dechiffrage',
  'oral', 'histoires', 'voix', 'voyelles', 'dictee', 'course-state']) {
  const filename = path.join(dir, name + '.js');
  vm.runInContext(fs.readFileSync(filename, 'utf8'), context, {filename});
}
const {KMCourseState: state, ReadArabic: {letters}} = window;
const units = [...window.KMCurriculum.units, ...window.KMReadingTexts];
const missions = units.flatMap(u => u.missions.map(m => ({...m, unit:u.id})));
const alphabet = missions.filter(m => m.unit < 2);
const ids = missions.map(m => m.id);
const variants = [0,1];
const keys = ['a','u','i'];

test('names, short and long forms stay separate and never use the French device voice', () => {
  const heard = [];
  const missing = [];
  window.SpeechSynthesisUtterance = class {};
  window.speechSynthesis = {getVoices:()=>[{lang:'fr-FR'}],speak:assert.fail};
  window.KMVoix.connect({play:file=>heard.push(file),stop(){},notify:message=>missing.push(message)});
  for (const [n,[letter]] of letters.entries()) {
    const id = String(n+1).padStart(2,'0');
    window.KMVoix.ar(letter);
    assert.equal(heard.at(-1),'letter-'+id);
    for (const sound of window.KMVowels.soundsFor(n)) {
      if(!window.KMVoix.recording(sound.ar)){
        assert.ok(!window.KMVoix.recording(sound.extended));
        assert.equal(window.KMVoix.ar(sound.ar),false);
        assert.equal(window.KMVoix.ar(sound.extended),false);
        continue;
      }
      window.KMVoix.ar(sound.ar.normalize('NFD'));
      assert.equal(heard.at(-1),'sound-'+id+'-'+sound.key,sound.phon);
      window.KMVoix.ar(sound.extended);
      assert.equal(heard.at(-1),'long-'+id+'-'+sound.key,sound.longPhon);
    }
  }
  assert.equal(new Set(heard).size,28+2*75);
  assert.equal(missing.length,2*9);
  assert.ok(missing.every(message=>message.includes('arabe indisponible')));
  assert.equal(window.KMVoix.recording('بِ'),'sound-02-i');
  assert.equal(window.KMVoix.recording('بِي'),'long-02-i');
  for(const [letter,number] of [['ض',15],['ظ',17]]){
    for(const [key,mark,extension] of [['a','َ','ا'],['u','ُ','و'],['i','ِ','ي']]){
      assert.equal(window.KMVoix.recording(letter+mark),'sound-'+number+'-'+key);
      assert.equal(window.KMVoix.recording(letter+mark+extension),'long-'+number+'-'+key);
    }
  }
});

test('all 28 letters teach a, ou and i, then assess three distinct short vowels in both variants', () => {
  assert.equal(alphabet.length,28);
  assert.equal(new Set(alphabet.map(m => m.tasks[0].letter)).size,28);
  for (const m of alphabet) for (const variant of variants) {
    const tasks = state.sequence(m,{edition:6,variant});
    const letter = letters[m.tasks[0].letter][0];
    const expected = letter === 'ا' ? ['أَ','أُ','إِ'] : ['َ','ُ','ِ'].map(mark => letter+mark);
    assert.equal(tasks[0].kind,'card',m.id);
    assert.equal(tasks[0].letter,m.tasks[0].letter,m.id);
    assert.equal(tasks[1].kind,'vowels',m.id);
    assert.deepEqual(Array.from(tasks[1].sounds,s => s.key),keys,m.id);
    assert.deepEqual(Array.from(tasks[1].sounds,s => s.ar),expected,m.id);
    for (const sound of tasks[1].sounds) assert.match(sound.phon,/\S/,m.id);
    assert.equal(new Set(tasks.map(t => t.id)).size,tasks.length,m.id);
    const checks = tasks.filter(t => t.check && t.vowel);
    assert.equal(checks.length,3,m.id);
    assert.deepEqual(new Set(checks.map(t => t.vowel)),new Set(keys),m.id);
    assert.deepEqual(new Set(checks.map(t => t.kind)),new Set(['vowelFish','vowelMark','decode']),m.id);
    for (const check of checks) {
      assert.equal(check.ar,expected[keys.indexOf(check.vowel)],check.id);
    }
  }
});

test('each missed vowel is retried in isolation, even when the variant switches', () => {
  for (const m of alphabet) for (const variant of variants) {
    const checks = state.sequence(m,{edition:6,variant}).filter(t => t.check);
    for (const missed of checks.filter(t => t.vowel)) {
      const answers = Object.fromEntries(checks.map(t => [t.id,t !== missed]));
      const previous = state.result(null,checks,answers,100,null,variant);
      assert.equal(previous.passed,false,missed.id);
      const review = state.sequence(m,{edition:6,variant:1-variant,review:true},previous);
      const retry = review.filter(t => t.check);
      assert.equal(retry.length,1,missed.id);
      assert.equal(retry[0].id,missed.id);
      assert.equal(retry[0].vowel,missed.vowel,missed.id);
      assert.equal(retry[0].ar,missed.ar,missed.id);
    }
  }
});

test('dictations come last, use only taught letters and stay separate from the reading score', () => {
  for (const variant of variants) {
    const taught = new Set();
    for (const [i,m] of alphabet.entries()) {
      const position = i+1;
      const current = m.tasks[0].letter;
      taught.add(current);
      const tasks = state.sequence(m,{edition:6,variant});
      const dictations = tasks.filter(t => t.kind === 'dictation');
      const lengths = [1];
      if (position%3 === 0) lengths.push(3);
      if (position%5 === 0 || position === 28) lengths.push(5);
      assert.deepEqual(Array.from(dictations,t => t.letters.length).sort(),lengths,m.id);
      assert.ok(tasks.slice(-dictations.length).every(t => t.kind === 'dictation'),m.id);
      for (const t of dictations) {
        assert.ok(!t.check,t.id);
        assert.equal(new Set(t.letters).size,t.letters.length,t.id);
        if (t.letters.length === 1) assert.equal(t.letters[0],current,t.id);
        for (const letter of t.letters) {
          assert.ok(Number.isInteger(letter) && letter >= 0 && letter < 28 && taught.has(letter),t.id);
        }
      }
      const checks = tasks.filter(t => t.check);
      const answers = Object.fromEntries(checks.map(t => [t.id,true]));
      assert.equal(state.result(null,checks,answers,100).passed,true,m.id);
    }
  }
});

test('saved edition 5 lessons keep their steps, edition 6 changes only the alphabet', () => {
  for (const m of missions) for (const variant of variants) {
    const saved = state.createState({version:2,resume:{id:m.id,edition:5,variant,step:1}},ids);
    assert.equal(saved.resume.edition,5);
    assert.equal(saved.resume.step,1);
    const practice = window.KMReadingPractice.tasksFor(m,variant);
    const original = window.KMDecoding.extend(m,practice,variant);
    const oral = window.KMOral.task(m,variant);
    if (oral) original.push(oral);
    assert.deepEqual(state.sequence(m,saved.resume),original,m.id);
    const next = state.createState({version:2,resume:{id:m.id,edition:6,variant,step:1}},ids);
    assert.equal(next.resume.edition,6);
    if (m.unit >= 2) assert.deepEqual(state.sequence(m,next.resume),original,m.id);
    else assert.equal(state.sequence(m,next.resume)[next.resume.step].kind,'vowels',m.id);
  }
});

test('dictées use the 28 recorded names and resume in the same order with the same score', () => {
  for (const m of alphabet) {
    const n=m.tasks[0].letter;
    const source=window.KMVoix.recording(letters[n][0]);
    assert.equal(source,'letter-'+String(n+1).padStart(2,'0'));
    assert.ok(fs.statSync(path.join(dir,'audio/mama-v4',source+'.mp3')).size>0);
    const session={id:m.id,edition:6,variant:1,seed:6754321,step:0};
    const tasks=state.sequence(m,session);
    for(const t of tasks.filter(t=>t.kind==='decode')){
      assert.ok(t.parts.every(s=>t.options.includes(s)),t.id);
      for(const s of t.options)assert.ok(t.spoken[s],t.id+' '+s);
    }
    const last=tasks.at(-1);
    const score={first:0,pen:1,total:1};
    const progress={id:last.id,index:last.letters.length-1,first:0,pen:0,keyboard:true,assisted:true};
    const raw={version:2,dictations:{[m.id+':dict-1']:score,invalid:score},
      resume:{...session,step:tasks.length-1,pen:progress}};
    const saved=state.createState(JSON.parse(JSON.stringify(raw)),ids);
    assert.deepEqual({...saved.dictations[m.id+':dict-1']},score);
    assert.equal(saved.dictations.invalid,undefined);
    assert.deepEqual({...saved.resume.pen},progress);
    const resumed=state.sequence(m,saved.resume)[saved.resume.step];
    assert.deepEqual(resumed.letters,last.letters);
  }
});

test('Bâ and Alif each stay alone, followed by short and long vowels before the individual dictation',()=>{
  const plan=state.sequence(alphabet[0],{edition:7,variant:0,seed:0,known:[]});
  assert.deepEqual(Array.from(plan,t=>t.kind),['card','vowels','vowelFish','vowelMark','decode','longSounds','choice','dictation']);
  assert.deepEqual(Array.from(plan[5].sounds,s=>[s.ar,s.extended]),[['بَ','بَا'],['بُ','بُو'],['بِ','بِي']]);
  assert.deepEqual(Array.from(window.KMVowels.soundsFor(0),s=>s.extended),['آ','أُو','إِي']);
  for(const m of alphabet.slice(0,2))for(const variant of variants)for(let seed=0;seed<6;seed++){
    // Even on a later repeat these two lessons are always independent.
    const steps=state.sequence(m,{edition:7,variant,seed,known:letters.map((_,n)=>n)});
    const n=m.tasks[0].letter;
    const forms=window.KMVowels.soundsFor(n);
    assert.ok(!steps.some(t=>t.mixed||t.kind==='fish'||t.kind==='blend'||t.latin));
    assert.deepEqual(Array.from(steps.at(-1).letters),[n]);
    assert.deepEqual(steps[2].pool,forms.map(s=>s.ar));
    assert.deepEqual(steps[4].options,forms.map(s=>s.phon));
    assert.deepEqual(Array.from(steps[6].options),[forms[(seed+variant)%3].ar,forms[(seed+variant)%3].extended]);
  }
});

test('every alphabet lesson finishes its own dictation before mixing only previously introduced letters',()=>{
  const known=[];
  for(const [index,m] of alphabet.entries()){
    const n=m.tasks[0].letter;
    const alone=state.sequence(m,{edition:7,variant:0,known:[]});
    assert.ok(!alone.some(t=>t.mixed),m.id);
    for(const variant of variants){
      const session={id:m.id,edition:7,variant,step:5,stretch:3,known,seed:304};
      const saved=state.createState({version:2,resume:session},ids);
      assert.equal(saved.resume.stretch,3);
      const tasks=state.sequence(m,saved.resume);
      const solo=tasks.findIndex(t=>t.kind==='dictation');
      assert.deepEqual(Array.from(tasks[solo].letters),[n]);
      assert.ok(tasks.slice(0,solo+1).every(t=>!t.mixed));
      assert.ok(tasks.slice(solo+1).every(t=>t.mixed));
      assert.equal(new Set(tasks.map(t=>t.id)).size,tasks.length);
      assert.equal(tasks.filter(t=>t.mixed&&t.kind==='fish').length,index>=2?1:0);
      for(const task of tasks.slice(solo+1)){
        const pool=[...known,n];
        for(const letter of task.pool||task.letters||[])assert.ok(pool.includes(letter),task.id);
        for(const text of [task.ar,...Object.values(task.spoken||{}),...(task.model||[]).map(row=>row[0])]){
          for(const glyph of text||'')if(/[ء-ي]/u.test(glyph)){
            assert.ok(pool.some(i=>letters[i][0]===glyph),task.id+' '+text);
          }
        }
      }
      if(index===2){
        assert.ok(tasks.some(t=>t.kind==='decode'&&t.ar==='بَاب'));
        assert.equal(tasks.at(-1).letters.length,3);
      }
    }
    known.push(n);
  }
});

test('old mistakes cannot bring Tâ or Thâ back into a Bâ review',()=>{
  const previous={contrast:{expected:'Bâ',chosen:'Thâ'},missed:['letter-1:3']};
  const retry=state.sequence(alphabet[0],{edition:7,variant:1,review:true,known:[]},previous);
  assert.ok(retry.length>0&&retry.every(t=>t.check&&!t.mixed&&!t.latin));
  assert.ok(!retry.some(t=>t.kind==='contrast'));
});

test('deferred audio stays a listening task on every later shuffle',()=>{
  const m=alphabet[0];
  for(const key of keys)for(let seed=0;seed<6;seed++){
    const missed=[m.id+':vowel-'+key];
    const retry=state.sequence(m,{edition:7,variant:1,review:true,seed},{audioLater:true,missed});
    assert.equal(retry.length,1);
    assert.equal(retry[0].kind,'vowelFish');
    assert.equal(retry[0].vowel,key);
  }
});
