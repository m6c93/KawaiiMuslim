const {test} = require('node:test');
const assert = require('node:assert/strict');
const finishes = require('../mon-mimi/mimi-finishes.js');
const {createLookbook} = require('../mon-mimi/mimi-lookbook.js');

const wardrobeKey = 'kmw.monmimi.dressing.v1';
const forms = {mimi:{species:'Oiseau'}, chat:{species:'Chat'}, lilas:{species:'Chat'}, chien:{species:'Chien'}};
const companions = {forms, id:key => Object.hasOwn(forms, key) ? key : 'mimi'};

function harness(initial = {}, refresh, legacy = true) {
  const values = new Map(), env = {scope:'A', count:0, allowed:false, current:true};
  let checks = 0;
  const lockNames = [];
  const storage = {
    getItem:key => values.get(env.scope + '.' + key) || null,
    setItem:(key, value) => values.set(env.scope + '.' + key, value)
  };
  const book = createLookbook({storage, scope:'A', current:() => env.current, count:() => env.count,
    finishes, companions, legacy:() => legacy, locks:{request:(name, fn) => {lockNames.push(name); return fn();}},
    family:{allowed:() => env.allowed, refresh:async() => {checks++; if (refresh) await refresh(env);}}});
  function saveWardrobe(data) { storage.setItem(wardrobeKey, JSON.stringify(data)); }
  const wardrobe = () => JSON.parse(storage.getItem(wardrobeKey) || '{}');
  saveWardrobe(initial);
  return {book, env, storage, wardrobe, saveWardrobe, checks:() => checks, lockNames};
}

test('three named slots follow the child and species and can be reopened on another form of the same species', async () => {
  const {book, env, saveWardrobe, lockNames} = harness({companion:'chat', scarf:'pastel-corail'});
  for (const index of [0,1,2]) assert.equal(await book.change('save',book.view(), index, '  Pêche ' + index + '  '), 'ok');
  assert.equal(await book.change('save',book.view(), 3), 'stale');
  assert.equal(book.view().slots[2].look.name, 'Pêche 2');
  saveWardrobe({companion:'chien'});
  assert.deepEqual(book.view().slots, [null, null, null]);
  saveWardrobe({companion:'lilas'});
  assert.equal(book.outfit('lilas', book.view().slots[0].look).companion, 'lilas');
  env.scope = 'B';
  saveWardrobe({companion:'lilas'});
  assert.deepEqual(book.view().slots, [null, null, null]);
  assert.ok(lockNames.every(name => name.includes('.A.Chat.')));
});

test('applying a look changes only worn pieces and preserves current unrelated and unknown fields', async () => {
  const {book, saveWardrobe, wardrobe} = harness({companion:'chat', companionName:'Miel', scarf:'pastel-corail', satchel:'pastel-lagon'});
  await book.change('save', book.view(), 0, 'Ma balade');
  const view = book.view();
  const today = {companion:'chat', companionName:'Prune', wall:'vichy', sky:'soir', sound:true, caress:'etoiles', sakura:['curtain'], future:{bed:'fraise'}};
  saveWardrobe(today);
  assert.equal(await book.change('apply', view, 0), 'ok');
  assert.equal(wardrobe().scarf, 'pastel-corail');
  assert.equal(wardrobe().satchel, 'pastel-lagon');
  for (const [k,v] of Object.entries(today)) assert.deepEqual(wardrobe()[k], v, k);
  assert.deepEqual(Object.keys(view.slots[0].look.wear).sort(),
    Object.keys(finishes.groups).filter(key => finishes.groups[key].space==='mimi' && key!=='caress').concat('sakura').sort());
});

test('replacement can be undone after reopening and a stale tab cannot overwrite a newer slot or species', async () => {
  const {book, wardrobe, saveWardrobe} = harness({companion:'chat'});
  await book.change('save',book.view(),0,'Neige');
  const original = book.view().slots[0].look;
  saveWardrobe({...wardrobe(), scarf:'pastel-corail'});
  const displayed = book.view();
  await book.change('save',displayed,0,'Coquelicot');
  assert.equal(await book.change('save',displayed,0,'Double'), 'stale');
  assert.equal(book.view().slots[0].look.name, 'Coquelicot');
  assert.equal(await book.change('undo',book.view(),0), 'ok');
  assert.deepEqual(book.view().slots[0], {look:original, previous:null});
  const old = book.view();
  saveWardrobe({companion:'chien'});
  assert.equal(await book.change('apply',old,0), 'stale');
  assert.deepEqual(wardrobe(),{companion:'chien'});
});

test('prayer gifts and family access are rechecked when equipping a stored look', async () => {
  const {book, env, checks, saveWardrobe, wardrobe} = harness({scarf:'abricot', sakura:['scarf','curtain']}, e => {e.allowed = false;});
  env.count = 52; env.allowed = true;
  await book.change('save',book.view(),0,'Sakura');
  saveWardrobe({scarf:'menthe', sakura:['curtain']});
  assert.equal(await book.change('apply',book.view(),0), 'locked');
  assert.equal(checks(), 1);
  assert.deepEqual(wardrobe(),{scarf:'menthe', sakura:['curtain']});
  assert.equal(book.outfit('mimi', book.view().slots[0].look).scarf, 'abricot');
  env.count = 0;
  assert.equal(book.outfit('mimi', book.view().slots[0].look).scarf, 'menthe');
  env.allowed = true;
  assert.equal(book.available(book.view().slots[0].look), false);
  env.allowed = false; env.count = 52; saveWardrobe({scarf:'abricot'});
  await book.change('save',book.view(),1,'Cadeau');
  saveWardrobe({scarf:'menthe'}); env.count = 0;
  assert.equal(await book.change('apply',book.view(),1), 'locked');
  assert.equal(wardrobe().scarf, 'menthe');
});

test('family accessories compose with current room pieces, and a pending operation stops after leaving or switching profiles', async () => {
  let signal;
  const {book, env, saveWardrobe, wardrobe} = harness({scarf:'menthe', sakura:['crest']}, async () => {if (signal) signal();});
  env.allowed = true;
  await book.change('save',book.view(),0,'Fleurs');
  saveWardrobe({sakura:['scarf','curtain'], sound:false});
  assert.equal(await book.change('apply',book.view(),0), 'ok');
  assert.deepEqual(wardrobe().sakura, ['curtain','crest']);
  const before = wardrobe();
  let active = true;
  signal = () => {active = false;};
  assert.equal(await book.change('apply',book.view(),0,'', () => active), 'profile');
  assert.deepEqual(wardrobe(), before);
  signal = () => {env.current = false;};
  assert.equal(await book.change('apply',book.view(),0), 'profile');
  assert.deepEqual(wardrobe(), before);
});

test('renaming a worn look preserves the clothes and prior pocket without touching the wardrobe', async () => {
  const {book, wardrobe, saveWardrobe} = harness({companion:'chat'});
  await book.change('save',book.view(),0);
  saveWardrobe({companion:'chat', scarf:'pastel-corail'});
  await book.change('save',book.view(),0,'Balade');
  const before = book.view().slots[0];
  const clothes = wardrobe();
  await book.change('rename',book.view(),0,'Mes fleurs');
  assert.deepEqual(book.view().slots[0], {...before, look:{...before.look, name:'Mes fleurs'}});
  assert.deepEqual(wardrobe(), clothes);
});

test('family clothes in saved looks stay previewable and are rechecked before a new profile can wear them', async () => {
  let subscribed = true;
  const {book, env, checks, wardrobe, saveWardrobe} = harness({satchel:'pastel-lagon'}, e => {e.allowed = subscribed;}, false);
  env.allowed = true;
  await book.change('save',book.view(),0,'Coquillage');
  const look = book.view().slots[0].look;
  saveWardrobe({satchel:'pastel-miel'});
  subscribed = false;
  assert.equal(await book.change('apply',book.view(),0),'locked');
  assert.equal(checks(),1);
  assert.equal(book.available(look),false);
  assert.equal(book.outfit('mimi',look).satchel,'pastel-lagon');
  assert.deepEqual(wardrobe(),{satchel:'pastel-miel'});
  assert.equal(book.view().slots[0].look.name,'Coquillage');
  subscribed = true;
  assert.equal(await book.change('apply',book.view(),0),'ok');
  assert.equal(wardrobe().satchel,'pastel-lagon');
});

test('starter and grandfathered clothes can be put on without a subscription', async () => {
  for (const [legacy, satchel] of [[false,'pastel-miel'], [true,'pastel-lagon']]) {
    const {book, checks, wardrobe, saveWardrobe} = harness({satchel}, undefined, legacy);
    await book.change('save',book.view(),0);
    saveWardrobe({});
    assert.equal(await book.change('apply',book.view(),0),'ok');
    assert.equal(wardrobe().satchel,satchel);
    assert.equal(checks(),0);
  }
});
