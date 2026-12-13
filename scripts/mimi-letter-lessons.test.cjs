const test = require('node:test');
const assert = require('node:assert/strict');
const { lessons, hints, progress, nextLesson, session, apply } = require('../applications/mimi/letter-lessons.js');

test('the 12 groups cover all 28 letters exactly once, with a cue for each one', () => {
  const groups = lessons.filter(item => item.shapes);
  const alphabet = Array.from('ابتثجحخدذرزسشصضطظعغفقكلمنهوي');
  assert.equal(groups.length, 12);
  assert.deepEqual(groups.flatMap(item => Array.from(item.shapes)).sort(), alphabet.sort());
  for (const glyph of alphabet) assert.ok(hints[glyph], glyph);
});

test('each question offers one valid answer, counting from the right and skipping vowel marks', () => {
  assert.equal(lessons.length, 16);
  for (const { example, tasks } of lessons) {
    for (const item of (example ? [example, ...tasks] : tasks)) {
      const options = Array.from(item.options);
      assert.ok(options.length >= 2 && options.length <= 4);
      assert.equal(new Set(options).size, options.length);
      assert.ok(options.includes(item.answer));
      for (const option of options) assert.ok(hints[option], option);
      if (item.glyphs) {
        const letters = Array.from(item.glyphs).filter(ch => /\p{Letter}/u.test(ch));
        assert.equal(letters[item.position], item.answer);
      }
    }
  }
});

test('a late miss is explained, spaced and retried before mastery is recorded', () => {
  let state = progress();
  const run = session(0, state);
  const step = choice => { state = apply(state, 0, run.answer(choice)); };
  step(run.task.answer);
  const missed = run.task;
  step(Array.from(missed.options).find(glyph => glyph !== missed.answer));
  assert.deepEqual(state.done, []);
  assert.equal(state.review.length, 1);
  assert.notEqual(run.task, missed);
  assert.equal(session(nextLesson(state), progress(state)).task, missed);
  step(run.task.answer);
  assert.equal(run.task, missed);
  assert.deepEqual(state.done, []);
  step(run.task.answer);
  assert.equal(run.mastered, lessons[0].tasks.length);
  assert.deepEqual(state.review, []);
  assert.deepEqual(state.done, [0]);
});

test('resuming advanced lessons, reviewing mistakes and replaying never inflate progress', () => {
  let state = progress({ done: [false, '4', -1], recent: -1, review: ['012:2','x:0','2:10'] });
  assert.equal(nextLesson(state), 0);
  const solve = id => {
    const run = session(id, state);
    while (run.task) state = apply(state, id, run.answer(run.task.answer));
    assert.equal(run.mastered, lessons[id].tasks.length);
  };
  solve(14);
  assert.equal(nextLesson(progress(state)), 15);
  solve(14);
  assert.deepEqual(state.done, [14]);
  state = apply(state, 5, session(5, state).answer('x'));
  assert.equal(nextLesson(state), 5);
  for (let id = 0; id < lessons.length; id++) solve(id);
  assert.equal(nextLesson(state), -1);
  assert.equal(state.done.length, 16);
  assert.deepEqual(state.review, []);
});
