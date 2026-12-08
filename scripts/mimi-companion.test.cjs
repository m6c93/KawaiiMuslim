const test = require('node:test');
const assert = require('node:assert/strict');
const {createMimiCare} = require('../mon-mimi/mimi-care.js');
const {createLetter} = require('../mon-mimi/mimi-letter.js');

function storage() {
  const values = new Map();
  return {getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value)};
}

test('a favorite takes separate days of real meals and survives reopening the room', async () => {
  const saved = storage();
  let time = new Date(2026, 11, 8, 12).getTime();
  const options = {storage: saved, now: () => time};
  saved.setItem('care.appetite.v1', JSON.stringify({at:time, hunger:100, turn:7}));
  let care = createMimiCare(options);
  assert.equal(care.state().favoriteFruit, null);
  const first = await care.feed('fraise', 7);
  assert.equal(first.remembers, false);
  assert.equal((await care.feed('fraise', 7)).status, 'changed');
  await care.feed('fraise', 8);
  assert.equal(care.state().favoriteFruit, null);
  time += 86400000;
  assert.equal((await care.feed('fraise', 9)).remembers, false);
  care = createMimiCare(options);
  assert.equal(care.state().favoriteFruit, 'fraise');
  time += 7 * 86400000;
  assert.equal((await care.feed('fraise', 10)).remembers, true);
  assert.equal((await care.feed('fraise', 11)).remembers, false);
  assert.equal(createMimiCare({storage: storage()}).state().favoriteFruit, null);
});

test('one gift per profile survives retries and an absence', async () => {
  const saved = storage();
  const care = createMimiCare({storage:saved});
  assert.equal(await care.keepFlower('bleuet'), true);
  assert.equal(await care.keepFlower('bleuet'), true);
  assert.equal(await care.keepFlower('rose'), false);
  assert.equal(createMimiCare({storage:saved}).keptFlower(), 'bleuet');
  assert.equal(createMimiCare({storage:storage()}).keptFlower(), null);
  assert.equal(await createMimiCare({storage:saved,active:()=>false}).keepFlower('bleuet'), false);
});

test('picnic memories use completed baskets, including earlier saved photos and replays', async () => {
  const saved = storage();
  const letter = createLetter({storage:saved});
  const mimi = 'data:image/png;base64,QQ==';
  const first = {at:100, basket:['poire','myrtilles'], mimi};
  saved.setItem('letter.aya.picnic.v1', JSON.stringify({stage:'picnic',basket:first.basket,first}));
  assert.equal(letter.sharedFruit('poire'), true);
  assert.equal(letter.sharedFruit('fraise'), false);
  await letter.change('replay');
  await letter.change('toggle','fraise');
  await letter.change('toggle','poire');
  assert.equal(letter.sharedFruit('fraise'), false);
  await letter.change('finish', {basket:['fraise','poire'], mimi});
  await letter.change('replay');
  await letter.change('toggle','poire');
  await letter.change('toggle','myrtilles');
  await letter.change('finish', {basket:first.basket, mimi});
  assert.equal(createLetter({storage:saved}).sharedFruit('fraise'), true);
  assert.deepEqual(letter.photo(true), first);
});
