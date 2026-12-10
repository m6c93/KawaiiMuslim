const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../km-companion.js'), 'utf8');

function screen(session = new Map()) {
  const animations = [], pulses = [], saved = new Map();
  const document = {
    hidden: false, addEventListener() {}, querySelectorAll: () => [],
    documentElement: {style: {removeProperty() {}}, dataset: {}}
  };
  const target = {
    isConnected: true, getBoundingClientRect: () => ({width: 80, height: 80, top: 100, bottom: 180}),
    animate: (frames, timing) => animations.push({frames, timing})
  };
  const world = {
    KMActivityProgress: {scope: 'child:one', isCurrent: () => true},
    dispatchEvent() {}, addEventListener() {}, innerHeight: 680, matchMedia: () => ({matches: false}),
    navigator: {userActivation: {hasBeenActive: true}, vibrate: ms => { pulses.push(ms); return true; }}
  };
  vm.runInNewContext(source, {
    document, window: world, CustomEvent: class {},
    localStorage: {getItem: key => saved.get(key)},
    sessionStorage: {getItem: key => session.get(key), setItem: (key, value) => session.set(key, value)}
  });
  return {signal: world.KMCompanion.signalReading, api:world.KMCompanion, target, animations, pulses, document, world, saved};
}

test('one visible wiggle per reading need and one shared tactile cue across both homes', () => {
  const session = new Map();
  const home = screen(session);
  home.signal(home.target, null);
  home.signal(home.target, null);
  assert.equal(home.animations.length, 1);
  assert.ok(home.animations[0].timing.duration < 500);
  assert.deepEqual(home.pulses, [22]);
  const room = screen(session);
  room.signal(room.target, null);
  assert.equal(room.animations.length, 1);
  assert.deepEqual(room.pulses, []);
  room.signal(room.target, 12000);
  assert.deepEqual(room.pulses, [22]);
  room.world.KMActivityProgress.scope = 'child:two';
  room.signal(room.target, 12000);
  assert.deepEqual(room.pulses, [22,22]);
});

test('a background, offscreen, stale or motion-reduced portrait stays still', () => {
  const p = screen();
  p.document.hidden = true;
  p.signal(p.target, null);
  p.document.hidden = false;
  p.world.frameElement = {getAttribute: () => 'true'};
  p.signal(p.target, null);
  p.world.frameElement = null;
  p.signal({...p.target, getBoundingClientRect: () => ({top: 1000, bottom: 1080, width: 80, height: 80})}, null);
  p.world.matchMedia = () => ({matches: true});
  p.signal(p.target, null);
  p.world.matchMedia = () => ({matches: false});
  p.world.KMActivityProgress.isCurrent = () => false;
  p.signal(p.target, null);
  assert.deepEqual(p.animations, []);
  assert.deepEqual(p.pulses, []);
});

test('visual feedback works without haptics, and browsers can pulse when the child first taps', () => {
  const p = screen();
  p.saved.set('mimi-buzz', 'off');
  p.signal(p.target, null);
  assert.equal(p.animations.length, 1);
  assert.deepEqual(p.pulses, []);
  p.saved.delete('mimi-buzz');
  p.world.navigator.userActivation.hasBeenActive = false;
  p.signal(p.target, null);
  assert.deepEqual(p.pulses, []);
  p.world.navigator.userActivation.hasBeenActive = true;
  p.signal(p.target, null);
  assert.deepEqual(p.pulses, [22]);
  delete p.world.navigator.vibrate;
  p.signal(p.target, 1000);
  assert.equal(p.animations.length, 2);
});

test('an old cached outfit cannot hide the new portrait artwork', () => {
  const {api, saved} = screen();
  const scope = 'kmw.monmimi.profile:child:one:';
  const dress = {companion:'chat-creme', scarf:'pastel-corail'};
  saved.set(scope + 'kmw.monmimi.dressing.v1', JSON.stringify(dress));
  const legacy = JSON.stringify([dress.companion,dress.scarf,null,null,null,null,null,null]);
  saved.set(scope + api.miniKey, JSON.stringify({signature: legacy, src:'data:image/webp;base64,AAAA'}));
  assert.equal(api.read().src, '/mon-mimi/pets/chat-creme-hello.webp');
  assert.notEqual(api.signature(dress), legacy);
});
