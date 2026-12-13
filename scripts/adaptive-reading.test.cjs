const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const ctx = { document:{getElementById:()=>null} };
vm.runInNewContext(source('books/picture-reader.js'), ctx);

test('one page upright, two on wide displays', () => {
  for (const [w,h,n] of [[320,568,1],[390,844,1],[844,390,2],[768,1024,1],[1024,768,2],
      [820,1180,1],[1180,820,2],[1280,720,2],[1920,1080,2],[450,600,1]]) {
    assert.equal(ctx.readerColumns(w,h),n);
  }
  assert.equal(ctx.readerColumns(960,870,.71),2);
});

test('each printed page survives every single/spread conversion without passing the preview limit', () => {
  for (const blank of [false,true]) for (let count=0;count<=100;count++) {
    const single=ctx.bookPagination(count,blank,true), wide=ctx.bookPagination(count,blank,false);
    const skip=blank && count>1 ? 1 : 0;
    assert.equal(single.last,count-skip);
    assert.deepEqual([...single.indices(0)],[]);
    for (let page=1+skip;page<=count;page++) {
      const pair=wide.slot(page);
      assert.ok(wide.indices(pair).includes(page));
      assert.ok(wide.indices(pair).every(n=>n<=count));
      assert.equal(single.indices(single.slot(page))[0],page);
      assert.equal(single.firstOnSpread(pair),Math.max(1+skip,2*pair-1));
    }
    assert.equal(single.slot(999),single.last);
    assert.equal(wide.slot(999),wide.last);
  }
});

test('reading shortcut follows current catalogue rights, profile and completed book', () => {
  const values = new Map(), window = {
    location:new URL('https://km.test/Bibliotheque%20Kawaii%20Muslim.dc.html'),addEventListener(){}
  };
  vm.runInNewContext(source('library-catalog.js'), {window, URL, localStorage:{getItem:k=>values.get(k)??null}});
  const {resume}=window.KMLibraryCatalog;
  const entry={url:'books/tawakkul-decouverte.html?guest=1',canRead:true,coverImg:'cover.webp'};
  const save = {id:'tawakkul-decouverte',page:3,total:5,finished:false,href:'https://invalid.test'};
  values.set('km-library-reading-v1:guest',JSON.stringify(save));
  assert.equal(resume([entry],true).href,'/books/tawakkul-decouverte.html?guest=1');
  assert.equal(resume([entry],false),null);
  assert.equal(resume([{...entry,canRead:false}],true),null);
  assert.equal(resume([{...entry,url:'https://invalid.test/books/tawakkul-decouverte.html'}],true),null);
  values.set('km-active-profile-v2',JSON.stringify({id:'sara'}));
  values.set('km-library-reading-v1:profile:sara',JSON.stringify({...save,id:'hijabi-girls',finished:true}));
  const full = [{...entry,url:'LivreColoriage.dc.html?book=hijabi-girls'}];
  assert.equal(resume(full,false).href,'/LivreColoriage.dc.html?book=hijabi-girls&position=0');
  values.set('km-active-profile-v2',JSON.stringify({id:'omar'}));
  assert.equal(resume(full,false),null);
});

test('double tap zoom, pan, pinch release and canceled gestures never turn a page', () => {
  const handlers={}, turns=[];
  const node=()=>({style:{},clientWidth:360,clientHeight:360,hidden:true,
    addEventListener:(name,fn)=>{handlers[name]=fn;},classList:{toggle(){},contains:name=>name==='single-page'},
    setAttribute(){},hasAttribute:()=>false,getBoundingClientRect:()=>({left:0,top:0,width:360,height:360})});
  const book=node(),cover=node(),spread=node(),zoomButton=node();
  cover.firstElementChild=node();
  ctx.window={addEventListener(){}};
  ctx.document.documentElement=node();
  const control=ctx.bindBookGestures({book,cover,coverImage:cover,spread,zoomButton,turn:n=>turns.push(n)});
  let clock=0;
  function point(type,x,id=1) {
    handlers[type]({type,button:0,pointerId:id,clientX:x,clientY:120,pointerType:'touch',
      target:{closest:()=>false},timeStamp:clock+=40});
  }
  const swipe=(from,to)=>{point('pointerdown',from);point('pointermove',to);point('pointerup',to)};
  swipe(180,180);swipe(180,180);
  assert.match(spread.style.transform,/scale\(2\)/);
  swipe(267,38);
  assert.deepEqual(turns,[]);
  control.reset();
  point('pointerdown',100);point('pointerdown',200,2);point('pointermove',340,2);
  assert.match(spread.style.transform,/scale\(2.4\)/);
  point('pointerup',340,2);point('pointerup',30);
  control.reset();
  point('pointerdown',290);point('pointercancel',100);
  assert.deepEqual(turns,[]);
  swipe(245,30);swipe(50,220);
  assert.deepEqual(turns,[1,-1]);
});

test('phones open as one landscape spread in either orientation, without turning a tablet or a demo', () => {
  const view = {document:{getElementById:()=>null},window:{navigator:{maxTouchPoints:5}}};
  vm.runInNewContext(source('books/picture-reader.js'),view);
  for (const [w,h] of [[320,568],[375,667],[390,844],[430,932],[412,732],[360,500]]) {
    for (const ratio of [.71,1,1.4]) {
      const portrait=view.readerViewport(w,h,ratio);
      assert.deepEqual({...portrait},{width:h,height:w,turned:true,columns:2,phone:true});
      const wide=view.readerViewport(h,w,ratio);
      assert.deepEqual({...wide},{...portrait,turned:false});
    }
  }
  assert.equal(view.readerViewport(768,1024,1).columns,1);
  assert.equal(view.readerViewport(1024,768,1).phone,false);
  assert.equal(view.readerViewport(390,844,1,true).turned,false);
  view.window.navigator.maxTouchPoints=0;
  assert.equal(view.readerViewport(390,844,1).phone,false);
});

test('swiping along a rotated book turns one spread and perpendicular motion leaves it still', () => {
  const handlers={}, turns=[];
  const node=()=>({style:{},clientWidth:660,clientHeight:330,hidden:true,
    addEventListener:(name,fn)=>{handlers[name]=fn;},classList:{toggle(){},contains:name=>name==='km-reader-turned'},
    setAttribute(){},hasAttribute:()=>false,getBoundingClientRect:()=>({left:20,top:60,right:350,width:330,height:660})});
  const book=node(),cover=node(),spread=node(),zoomButton=node();
  cover.firstElementChild=node();
  const view={document:{getElementById:()=>null,documentElement:node()},window:{addEventListener(){}}};
  vm.runInNewContext(source('books/picture-reader.js'),view);
  view.bindBookGestures({book,cover,coverImage:cover,spread,zoomButton,turn:n=>turns.push(n)});
  function point(type,x,y) {
    handlers[type]({type,button:0,pointerId:1,clientX:x,clientY:y,pointerType:'touch',target:{closest:()=>false}});
  }
  point('pointerdown',240,600);point('pointerup',245,160);
  point('pointerdown',225,200);point('pointerup',230,605);
  point('pointerdown',310,460);point('pointerup',70,460);
  assert.deepEqual(turns,[1,-1]);
});
