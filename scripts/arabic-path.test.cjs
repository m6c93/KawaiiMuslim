const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function page(db, profile, query='') {
  db.set('km-active-profile-v2',JSON.stringify(profile));
  const win = {
    location:new URL('https://kmw.example/Applications.dc.html'+query), URL, URLSearchParams,
    document:new EventTarget(), CustomEvent, addEventListener(){},
    localStorage:{getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)},
    sessionStorage:{getItem:()=>null}
  };
  win.window = win;
  for (const script of ['km-activity-progress.js','applications/arabe/parcours.js']) {
    vm.runInNewContext(fs.readFileSync(script,'utf8'),win);
  }
  return win;
}
const a = {type:'child',id:'a'};
const b = {type:'child',id:'b'};
const parent = {type:'parent',ownerId:123};
const letter = {done:2,total:28,next:'Tracer Tâ',locked:false,review:1};

test('placement never passes a lesson and is replaced by the real reading session',()=>{
  const {KMArabicPath:p} = page(new Map(),a);
  p.place(16);
  assert.equal(p.placement(),16);
  assert.equal(p.snapshot().read,null);
  p.report('read',{done:0,total:110,stage:16,locked:true});
  assert.equal(p.placement(),16);
  assert.equal(p.snapshot().read.done,0);
  p.startedReading();
  p.report('read',{done:1,total:110,stage:16});
  assert.equal(p.placement(),null);
  assert.equal(p.snapshot().read.stage,16);
  assert.equal(p.snapshot().read.done,1);
});

test('summaries stay separate for siblings, guests and parents, including hidden tabs',()=>{
  const db = new Map();
  const first = page(db,a).KMArabicPath;
  first.report('write',letter);
  first.place(14);
  for (const [profile,query] of [[b,''],[a,'?guest=1'],[parent,'']]) {
    const other = page(db,profile,query).KMArabicPath;
    assert.equal(other.placement(),null);
    assert.equal(other.snapshot().write,null);
    other.report('play',{done:1,total:16});
  }
  first.report('listen',{done:8,total:20});
  first.place(0);
  assert.equal(first.snapshot().write,null);
  assert.equal(page(db,parent).KMArabicPath.snapshot().listen,null);
  const reopened = page(db,a).KMArabicPath;
  assert.equal(reopened.placement(),14);
  assert.equal(reopened.snapshot().write.done,2);
  assert.equal(reopened.snapshot().play,null);
  assert.equal(reopened.snapshot().listen,null);
});

test('no URL or markup is executed, invalid counts are ignored and identical writes are skipped',()=>{
  const db = new Map();
  const {KMArabicPath:p,document} = page(db,a);
  let changes=0;
  document.addEventListener('km-activity-write',()=>changes++);
  p.report('write',{...letter,href:'https://invalid.example'});
  p.report('write',letter);
  p.report('write',{...letter,done:30});
  p.report('read',{done:-1,total:100});
  p.report('play',{done:0,total:0});
  p.report('listen',{done:NaN,total:20});
  p.place(99);
  p.report('placement',{done:1,total:2});
  assert.equal(changes,1);
  assert.equal(p.snapshot().write.href,undefined);
  assert.equal(p.snapshot().write.done,2);
  assert.equal(p.snapshot().listen,null);
  assert.equal(p.placement(),null);
  db.set('km-activity-v1:child:a:arabic-path-v1:write','broken');
  assert.equal(p.snapshot().write,null);
});

test('scheduled reminders refresh without opening a lesson or changing its results',()=>{
  const {KMArabicPath:p} = page(new Map(),a);
  p.report('read',{done:3,total:110,stage:1,next:'Découvrir Thâ',locked:true,reviewAt:Date.now()-1});
  assert.equal(p.snapshot().read.reminder,true);
  assert.equal(p.snapshot().read.reviewing,true);
  assert.equal(p.snapshot().read.locked,false);
  assert.equal(p.snapshot().read.done,3);
  assert.equal(p.snapshot().read.review,0);
  p.report('listen',{done:2,total:20,reviewAt:Infinity});
  assert.equal(p.snapshot().listen.reviewAt,null);
  p.report('read',{done:4,total:110,review:1,reviewing:false,next:'Reprendre Bâ'});
  assert.equal(p.snapshot().read.reviewing,false);
  assert.equal(p.snapshot().read.next,'Reprendre Bâ');
});
