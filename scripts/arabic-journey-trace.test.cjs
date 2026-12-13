const test = require('node:test');
const assert = require('node:assert/strict');
const { LETTERS } = require('../books/arabic-journey-core.js');
const models = require('../books/arabic-journey-strokes.js');
const { check, validLines } = require('../books/arabic-journey-trace.js');

const body = model => model.strokes.map(stroke => stroke.points);
const drawing = model => [...body(model), ...model.dots.map(point => [point])];
const label = i => LETTERS[i][1];

test('all 28 worksheets have drawable paths and the correct number of separate dots', () => {
  assert.equal(models.length, LETTERS.length);
  assert.deepEqual(models.map(model => model.dots.length), [
    0, 1, 2, 3, 1, 0, 1, 0, 1, 0, 1, 0, 3, 0, 1, 0, 1, 0, 1, 1, 2, 0, 0, 0, 1, 0, 0, 2
  ]);
  for (const [i, model] of models.entries()) {
    assert.ok(validLines(drawing(model)), label(i));
    assert.ok(model.strokes.length > 0, label(i));
    assert.equal(Boolean(model.dotCue), model.dots.length > 0, label(i));
    for (const stroke of model.strokes) {
      assert.ok(stroke.cue && stroke.points.length > 1, label(i));
      for (let j = 1; j < stroke.points.length; j++) {
        const [x, y] = stroke.points[j];
        const [previousX, previousY] = stroke.points[j - 1];
        const distance = Math.hypot(x - previousX, y - previousY);
        assert.ok(distance > 0 && distance <= 20, label(i));
      }
    }
  }
});

for (const memory of [false, true]) {
  const mode = memory ? 'from memory' : 'with a guide';
  test(`all letters pass ${mode}, even when input is uneven and dots come in another order`, () => {
    for (const [i, model] of models.entries()) {
      assert.equal(check(model, drawing(model), memory).complete, true, label(i));
      const gestures = body(model).map(line => line
        .filter((_, j) => j % 3 !== 1 || j === line.length - 1)
        .map(([x, y], j) => [x + 8 * Math.cos(j), y + 8 * Math.sin(j)]));
      const dots = model.dots.slice().reverse().map(([x, y]) => [[x, y], [x + 6, y + 4]]);
      assert.equal(check(model, [...gestures, ...dots], memory).complete, true, label(i));
    }
  });

  test(`a different model never earns credit ${mode}, including confusable letter families`, () => {
    for (const [i, target] of models.entries()) {
      for (const [j, provided] of models.entries()) {
        if (i === j) continue;
        const result = check(target, drawing(provided), memory);
        assert.ok(!result.complete, `${label(i)} accepted ${label(j)}`);
      }
    }
  });

  test(`a reversed stroke is identified in place ${mode}, including the closed loop in Hâ`, () => {
    for (const [i, model] of models.entries()) {
      for (let j = 0; j < model.strokes.length; j++) {
        const attempt = drawing(model);
        attempt[j] = attempt[j].slice().reverse();
        const result = check(model, attempt, memory);
        assert.equal(result.error, 'reverse', label(i));
        assert.equal(result.index, j, label(i));
      }
    }
  });

  test(`missing dots stay pending and misplaced or extra dots get specific feedback ${mode}`, () => {
    const [ba, ta, tha, jim, ha, kha] = models.slice(1, 7);
    for (const model of [ba, ta, tha, jim, kha]) {
      const result = check(model, body(model), memory);
      assert.equal(result.complete, false);
      assert.deepEqual(result.pending, model.dots);
    }
    // The bowl is identical. One dot underneath is Bâ, two above are Tâ.
    assert.equal(check(ba, drawing(ta), memory).error, 'dotPlace');
    assert.equal(check(ta, drawing(ba), memory).error, 'dotPlace');
    assert.equal(check(jim, drawing(kha), memory).error, 'dotPlace');
    assert.equal(check(ha, drawing(jim), memory).error, 'extra');
    assert.deepEqual(check(tha, drawing(ta), memory).pending, [tha.dots[2]]);
  });

  test(`two dots must be distinct ${mode}, not connected, coincident or stacked`, () => {
    const ta = models[2];
    assert.equal(check(ta, [...body(ta), ta.dots], memory).error, 'dotSize');
    for (const dots of [
      [[[384, 277]], [[384, 277]]],
      [[[400, 275]], [[378, 278]]],
      [[[384, 252]], [[384, 324]]]
    ]) {
      const result = check(ta, [...body(ta), ...dots], memory);
      assert.ok(result.error && !result.complete, JSON.stringify(dots));
    }
  });

  test(`a tap, an undersized line or a scribble does not complete Alif ${mode}`, () => {
    const alif = models[0];
    assert.equal(check(alif, [], memory).complete, false);
    assert.equal(check(alif, [[[382, 218]]], memory).error, 'short');
    assert.equal(check(alif, [[[370, 116], [373, 151]]], memory).error, 'short');
    const scribble = Array.from({length: 48}, (_, i) => [i % 2 ? 175 : 675, 25 + i * 14]);
    assert.equal(check(alif, [scribble], memory).error, 'shape');
  });
}

test('memory mode fits a translated and resized letter with all of its dots as one drawing', () => {
  for (const [i, model] of models.entries()) {
    const smaller = drawing(model).map(line =>
      line.map(([x, y]) => [Math.round(0.55 * x + 35), Math.round(0.55 * y + 30)]));
    assert.equal(check(model, smaller, true).complete, true, label(i));
    assert.ok(!check(model, smaller, false).complete, label(i));
    if (model.dots.length) {
      smaller[model.strokes.length] = [model.dots[0]];
      assert.equal(check(model, smaller, true).error, 'dotPlace', label(i));
    }
  }
});

test('non-finite, out-of-bounds or malformed saved coordinates are rejected before matching', () => {
  for (const lines of [null, [[]], [[[10]]], [[[0, NaN]]], [[[-1, 420]]], [[[700, 769]]]]) {
    assert.equal(validLines(lines), false);
    assert.equal(check(models[0], lines, true).error, 'outside');
  }
});

const journey = require('../books/arabic-journey-core.js');
test('previous lesson and parent records survive, without equating a saved picture to a memory test', () => {
  const prior = {
    version: 2,
    resume: {letter: 1, step: 2},
    sessions: 9,
    letters: {1: {listen: true, write: true, color: true, sessions: 2, manualReview: true,
      checks: [{stage: 4, assisted: false, date: '2026-10-12'}], confusions: {2: 3}}}
  };
  const state = journey.parseState(JSON.stringify(prior), 3);
  assert.equal(state.resume.step, 2);
  assert.equal(state.letters[1].color, true);
  assert.equal(journey.recognized(state.letters[1]), true);
  assert.equal(journey.needsReview(state.letters[1]), true);
  assert.equal(journey.writtenCount(state, 3), 0);
  assert.equal(state.letters[1].confusions[2], 3);
  assert.equal(state.sessions, 9);
  state.letters[1].guidedAt='2026-10-13';
  assert.equal(journey.writtenCount(state, 3), 0);
  state.letters[1].memoryAt='2026-10-14';
  const restored = journey.parseState(JSON.stringify(state), 3);
  assert.equal(journey.writtenCount(restored, 3), 1);
  assert.equal(journey.nextWriter(restored, 3, 0), 2);
});

test('recognition starts with a lookalike and gives priority to previous confusions in the accessible set', () => {
  const state = journey.fresh();
  const options = (i, limit) => journey.recognitionChoices(state, i, limit, a => a);
  assert.deepEqual(options(1, 3), [1, 2]);
  assert.deepEqual(options(4, 28), [4, 5]);
  journey.recordConfusion(state, 4, 6);
  assert.deepEqual(options(4, 28), [4, 6]);
  journey.recordConfusion(state, 1, 3);
  assert.deepEqual(options(1, 3), [1, 2]);
});

test('correcting with feedback stays assisted until a fresh blank attempt', () => {
  const vm = require('node:vm');
  const source = require('node:fs').readFileSync(require.resolve('../books/arabic-journey-board.js'), 'utf8');
  const env = {
    window: {KMArabicTrace: {check, validLines}},
    KMArabicJourney: journey, KMArabicStrokes: models,
    cancelAnimationFrame() {}, matchMedia() {return {matches: true};}
  };
  vm.runInNewContext(source, env);
  const context = new Proxy({}, {get() {return () => {}; }});
  const feedback = {dataset: {}};
  const board = env.window.createArabicBoard({
    canvas: {getContext() {return context;}}, feedback, coach: {dataset: {}},
    advance() {}, save() {}, requestedReview() {}
  });
  const ba = models[1];
  board.init(1, true);
  board.accept(ba.strokes[0].points);
  board.checkMemory();
  assert.equal(board.snapshot().completed, false);
  assert.match(feedback.textContent, /un point en dessous/);
  board.accept([ba.dots[0]]);
  board.checkMemory();
  assert.equal(board.snapshot().completed, true);
  assert.equal(board.snapshot().helped, true);
  board.reset();
  for (const line of drawing(ba)) board.accept(line);
  board.checkMemory();
  assert.equal(board.snapshot().completed, true);
  assert.equal(board.snapshot().helped, false);
});
