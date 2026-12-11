const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createMimiCare} = require('../mon-mimi/mimi-care.js');

const script = fs.readFileSync(path.join(__dirname, '../mon-mimi/mimi-bedtime.js'), 'utf8');

function room() {
  const now = new Date(2026, 11, 11, 20).getTime();
  const saved = new Map([
    ['care.appetite.v1', JSON.stringify({hunger: 10, at: now, turn: 8})],
    ['care.recitation.v1', JSON.stringify({at: now, chapter: 1})]
  ]);
  const storage = {getItem: key => saved.get(key), setItem: (key, value) => saved.set(key, value)};
  const context = {
    section: 'home', window: {addEventListener() {}}, document: {hidden: false, querySelector: () => null},
    mimiProfile: {isCurrent: () => true}, mimiStorage: storage, MimiRoomPrayer: {visible: () => false},
    MimiCare: createMimiCare({storage, now: () => now}), get: () => ({setAttribute() {}, focus() {}}),
    openSection() {}, chime() {}, sparkle() {}
  };
  const bedtime = vm.runInNewContext(script + '\nMimiBedtime', context);
  return {context, bedtime, saved, now};
}

test('reaching the cushion puts the companion to bed without crediting a child activity', () => {
  const {bedtime, saved, now} = room();
  const before = [...saved];
  assert.equal(bedtime.beginAutoNap(), true);
  assert.equal(bedtime.asleep(), true);
  assert.deepEqual([...saved], [...before, ['care.sleep.v1', '1']]);
  assert.equal(bedtime.beginAutoNap(), false);
  bedtime.wake();
  assert.equal(bedtime.asleep(), false);
  assert.equal(saved.get('care.last-wake.v1'), String(now));
  assert.equal(bedtime.beginAutoNap(), false);
});

test('an interrupted journey or a more urgent need prevents autonomous sleep', () => {
  const {context, bedtime, saved, now} = room();
  context.MimiRoomPrayer.visible = () => true;
  assert.equal(bedtime.beginAutoNap(), false);
  context.MimiRoomPrayer.visible = () => false;
  context.document.querySelector = () => ({});
  assert.equal(bedtime.beginAutoNap(), false);
  context.document.querySelector = () => null;
  context.document.hidden = true;
  assert.equal(bedtime.beginAutoNap(), false);
  context.document.hidden = false;
  context.section = 'album';
  assert.equal(bedtime.beginAutoNap(), false);
  context.section = 'home';
  context.mimiProfile.isCurrent = () => false;
  assert.equal(bedtime.beginAutoNap(), false);
  context.mimiProfile.isCurrent = () => true;
  saved.set('care.appetite.v1', JSON.stringify({hunger: 80, at: now, turn: 8}));
  assert.equal(bedtime.beginAutoNap(), false);
  assert.equal(saved.has('care.sleep.v1'), false);
});

test('postponing reading allows bedtime without marking any reading complete', () => {
  const {bedtime, saved, now} = room();
  const previous = JSON.stringify({at: now - 86400000, chapter: 1});
  saved.set('care.recitation.v1', previous);
  assert.equal(bedtime.beginAutoNap(), false);
  assert.equal(bedtime.beginAutoNap(true), true);
  assert.equal(saved.get('care.recitation.v1'), previous);
});
