import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { setImmediate as flush } from 'node:timers/promises';

const load = name => readFile(new URL('../applications/kawaii-muslim-story/'+name,import.meta.url),'utf8');
const listening = await load('listening.js');
const series = await load('series.js');
const owner = randomUUID();
const child = randomUUID();
const session = {user:{id:owner},access_token:'test',expires_at:Date.now()/1000+3600};
const fire = (target,event) => target.dispatchEvent(new Event(event));

function fixture({scope='child:'+child, episode='mystere-1', duration=100, position=0,
                  storage=new Map(), getSession=async () => session, fail=false}={}) {
  const calls = [];
  let current = true;
  let clock = 0;
  let authCalls = 0;
  const document = new EventTarget();
  const window = new EventTarget();
  const audio = Object.assign(new EventTarget(),{currentTime:position, duration, paused:true,
    ended:false, seeking:false, playbackRate:1});
  window.crypto = {randomUUID};
  window.KMActivityProgress = {scope, isCurrent:() => current, storage:{
    getItem:key => storage.get(key) ?? null, setItem:(key,v) => storage.set(key,v), removeItem:key => storage.delete(key)
  }};
  window.KM_CONFIG = {supabaseUrl:'https://test.invalid',supabaseAnonKey:'public'};
  const sandbox = {document,window,performance:{now:() => clock},navigator:{onLine:true},
    fetch:async (url,options) => {
      if (fail) throw new Error('offline');
      calls.push({url,options,...JSON.parse(options.body)});
      return {ok:true};
    }
  };
  runInNewContext(listening,sandbox);
  const tracker = window.KMStoryListening(episode,async () => { authCalls++; return getSession(); });
  tracker?.attach(audio);
  return {audio, window, document, storage, tracker, sandbox, calls, authCalls:() => authCalls,
    changeProfile:() => { current = false; },
    async play() { audio.paused = audio.ended = false; fire(audio,'playing'); await flush(); },
    move(seconds, elapsed=seconds) {
      clock += elapsed*1000;
      audio.currentTime += seconds;
      fire(audio,'timeupdate');
    },
    pause() { audio.paused = true; fire(audio,'pause'); },
    seek(at) {
      audio.seeking = true;
      audio.currentTime = at;
      fire(audio,'seeking'); fire(audio,'timeupdate');
      audio.seeking = false; fire(audio,'seeked');
    },
    end() { audio.ended = audio.paused = true; fire(audio,'pause'); fire(audio,'ended'); }
  };
}

test('no events on preload, text reading, failed play or <3 seconds, then cumulative snapshots',async () => {
  const f = fixture();
  for (const event of ['play','loadedmetadata','error','timeupdate']) fire(f.audio,event);
  assert.equal(f.authCalls(),0);
  await f.play();
  f.move(2.5);
  f.pause();
  await flush();
  assert.equal(f.calls.length,0);
  await f.play();
  f.move(0.5);
  await flush();
  const first = f.calls[0];
  assert.equal(first.url,'https://test.invalid/rest/v1/rpc/track_story_listening');
  assert.equal(first.options.method,'POST');
  assert.equal(first.options.keepalive,true);
  assert.equal(first.options.headers.Authorization,'Bearer test');
  assert.deepEqual(JSON.parse(first.options.body),{p_episode:'mystere-1',p_child:child,
    p_play:first.p_play,p_seconds:3,p_duration:100,p_covered:3,p_event:'progress'});
  f.move(14);
  await flush();
  assert.equal(f.calls.length,1);
  f.move(1);
  await flush();
  f.move(2);
  f.pause();
  fire(f.window,'pagehide');
  await flush();
  await f.play();
  f.move(2);
  f.document.hidden = true;
  fire(f.document,'visibilitychange');
  f.move(1);
  fire(f.window,'pagehide');
  await flush();
  assert.deepEqual(f.calls.map(x => x.p_seconds),[3,18,20,22,23]);
  assert.equal(new Set(f.calls.map(x => x.p_play)).size,1);
});

test('seeking and buffering do not count, replayed seconds never add new coverage', async () => {
  const f = fixture({scope:'parent:'+owner,episode:'ines'});
  await f.play();
  f.move(30);
  f.seek(0);
  f.move(30);
  f.seek(0);
  f.move(30);
  fire(f.audio,'waiting');
  f.move(0,60);
  await f.play();
  f.move(60,0.01); // Unannounced jump
  f.move(10);
  f.end();
  await flush();
  const last = f.calls.at(-1);
  assert.equal(last.p_child,null);
  assert.equal(last.p_episode,'ines');
  assert.equal(last.p_seconds,100);
  assert.equal(last.p_covered,40);
  assert.ok(f.calls.every(x => x.p_event === 'progress'));
});

test('a resumed position reuses the play and its covered ranges; a new replay is distinct', async () => {
  const f = fixture();
  await f.play();
  f.move(50);
  f.pause();
  await flush();
  const first = f.calls[0].p_play;
  f.storage.set('story.position.mystere-1.v1','50'); // player.js checkpoint
  const g = fixture({position:50,storage:f.storage});
  await g.play();
  g.move(30);
  g.seek(90);
  g.move(10);
  g.end();
  await flush();
  const last = g.calls.at(-1);
  assert.equal(last.p_event,'ended');
  assert.equal(last.p_seconds,90);
  assert.equal(last.p_covered,90);
  assert.equal(last.p_play,first);
  assert.ok(!f.storage.has('story.listening.mystere-1.v1'));
  g.seek(0);
  await g.play();
  g.move(3);
  await flush();
  assert.notEqual(g.calls.at(-1).p_play,first);
  assert.equal(g.calls.at(-1).p_seconds,3);
});

test('completion requires actual ended and at least 90% unique coverage, even near rounding boundary',async () => {
  const f = fixture();
  await f.play();
  f.move(89.9);
  f.seek(100);
  f.end();
  await flush();
  assert.ok(f.calls.every(x => x.p_event !== 'ended'));
  const other = fixture();
  await other.play();
  other.move(95);
  other.pause();
  await flush();
  assert.ok(other.calls.every(x => x.p_event !== 'ended'));
});

test('guests and invalid scopes make no auth, storage or RPC calls', async () => {
  for (const scope of ['guest','child:invalid','parent:',null,'', 'child:'+child+':extra']) {
    const f = fixture({scope,episode:'mystere-4'});
    f.tracker?.access('blocked');
    await f.play();
    f.move(20);
    f.pause();
    await flush();
    assert.equal(f.authCalls(),0);
    assert.equal(f.calls.length,0);
    assert.equal(f.storage.size,0);
  }
});

test('missing session, wrong owner, switched profile and network failures are isolated', async () => {
  for (const options of [{getSession:async () => null},{scope:'parent:'+randomUUID()},
    {getSession:async () => { throw Error('offline'); }},{fail:true}]) {
    const f = fixture(options);
    await f.play();
    f.move(10);
    f.pause();
    await flush();
    assert.equal(f.calls.length,0);
  }
  const f = fixture();
  await f.play();
  f.move(3);
  f.changeProfile(); // Between request and resolution of getSession
  f.move(17);
  f.pause();
  fire(f.window,'pagehide');
  await flush();
  assert.equal(f.calls.length,0);
});

test('premium access events are distinct from audio, limited to one per opening', async () => {
  const f = fixture({episode:'mystere-5'});
  f.tracker.access('opened');
  f.tracker.access('opened');
  await f.play();
  f.move(3);
  await flush();
  assert.deepEqual(f.calls.map(x => x.p_event),['opened','progress']);
  assert.notEqual(f.calls[0].p_play,f.calls[1].p_play);
  assert.equal(f.calls[0].p_seconds+f.calls[0].p_duration+f.calls[0].p_covered,0);
  const free = fixture();
  free.tracker.access('blocked');
  await flush();
  assert.equal(free.calls.length,0);
});

test('a disconnected session does not enqueue a backlog, a fresh snapshot uses the same ID', async () => {
  const f = fixture();
  await f.play();
  f.move(3);
  await flush();
  f.sandbox.navigator.onLine = false;
  f.move(15);
  f.move(15);
  f.pause();
  f.sandbox.navigator.onLine = true;
  fire(f.window,'online');
  await flush();
  assert.equal(f.calls.length,1);
  await f.play();
  f.move(2);
  f.pause();
  await flush();
  assert.deepEqual(f.calls.map(x => x.p_seconds),[3,35]);
  assert.equal(f.calls[1].p_play,f.calls[0].p_play);
});

// Exercise the actual series loader, including the automatic premium audio
// fetch, without a network or a real Supabase account.
async function openPage(status, {episode='4', missing=false, guest=false}={}) {
  const f = fixture({scope:guest ? 'guest' : 'parent:'+owner});
  const {window,document,sandbox} = f;
  if (missing) delete window.KMStoryListening;
  const events = [];
  const node = () => ({content:{querySelector:node},cloneNode:node,querySelector:node,
    href:'https://test.invalid/',append(){},replaceChildren(){},dataset:{}});
  const audio = new EventTarget();
  document.createElement = document.querySelector = node;
  document.getElementById = id => id === 'audio' ? audio : node();
  window.KMStoryPlayer = {enableReading(){events.push('reading');},enableAudio(){events.push('audio');}};
  window.KMActivityProgress.remember = () => {};
  window.supabase = {createClient:() => ({auth:{getSession:async () => ({data:{session}})}})};
  const originalFetch = sandbox.fetch;
  Object.assign(sandbox,{URL,URLSearchParams,AbortController,setTimeout,clearTimeout,
    sessionStorage:{getItem:() => guest ? '1' : null},
    location:new URL('https://test.invalid/?episode='+episode),
    fetch:async (url,opts) => {
      if (url.includes('/rpc/')) return originalFetch(url,opts);
      return {status,ok:status===200,json:async () => ({audio:true,scenes:[{title:'test',lines:[{text:'test'}]}]}),
        blob:async () => new Blob(['test'],{type:'audio/mp4'})};
    }});
  runInNewContext(series,sandbox);
  await flush();
  return {events,reports:f.calls.map(x => x.p_event)};
}

test('only premium success and subscription lock report access, never auth or technical errors',async () => {
  assert.deepEqual(await openPage(200),{events:['reading','audio'],reports:['opened']});
  assert.deepEqual(await openPage(403,{episode:'5'}),{events:[],reports:['blocked']});
  for (const code of [401,503]) assert.deepEqual(await openPage(code),{events:[],reports:[]});
  assert.deepEqual(await openPage(200,{guest:true}),{events:[],reports:[]});
  for (const episode of ['1','2','3','ines','4','5']) {
    assert.deepEqual(await openPage(200,{episode,missing:true}),{events:['reading','audio'],reports:[]});
  }
});
