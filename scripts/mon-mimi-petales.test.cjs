const test=require('node:test');
const assert=require('node:assert/strict');
const {createMimiCare}=require('../mon-mimi/mimi-care');
const catalog=require('../mon-mimi/mimi-finishes');
const themes=require('../mon-mimi/mimi-room-themes');

function fresh(){
  const data=new Map();
  let time=Date.UTC(2026,1,1);
  const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const open=()=>createMimiCare({storage,now:()=>time});
  return {open,nextDay:()=>time+=86400000};
}
test('Only fruit changes fullness, the meal turn and picnic history',async()=>{
  const {open}=fresh(),care=open();
  const start=care.state();
  assert.equal(start.fullness,38);
  for(const word of Object.keys(care.dhikr)){
    assert.equal((await care.shareDhikr(word,0)).status,'shared');
    assert.deepEqual(open().state(),start);
    assert.equal(care.lastSnack(),null);
  }
  assert.equal((await care.feed('fraise',0,'mimi')).status,'fed');
  const after=care.state(),last=care.lastSnack();
  assert.equal(after.fullness,74);
  assert.equal((await care.feed('poire',0,'mimi')).status,'changed');
  assert.equal((await care.shareDhikr('bismillah',0)).status,'changed');
  await care.shareDhikr('alhamdoulillah',after.mealTurn);
  assert.deepEqual(open().state(),after);
  assert.deepEqual(open().lastSnack(),last);
});
test('Repeated snacks on one day do not invent a favourite',async()=>{
  const {open,nextDay}=fresh(),care=open();
  await care.feed('myrtilles',care.state().mealTurn,'mimi');
  await care.feed('myrtilles',care.state().mealTurn,'mimi');
  assert.equal(care.state().favoriteFruit,null);
  nextDay();
  await care.feed('myrtilles',care.state().mealTurn,'mimi');
  assert.equal(open().state().favoriteFruit,'myrtilles');
});
test('All new coordinated looks have distinct valid pieces and exactly two are free',()=>{
  const ids=new Set();
  for(const outfit of catalog.outfits){
    for(const [key,value] of Object.entries(outfit.pieces)){
      assert.equal(catalog.resolveDressing(outfit.pieces,0,true)[key],value);
    }
    ids.add(JSON.stringify(outfit.pieces));
  }
  assert.equal(ids.size,catalog.outfits.length);
  assert.ok(ids.size>=11);
  const free=catalog.outfits.filter(o=>Object.entries(o.pieces).every(([key,id])=>!catalog.needsFamily(key,id)));
  assert.deepEqual(free.map(o=>o.id),['fraise','vichy']);
  assert.deepEqual(themes.options.filter(t=>!t.family).map(t=>t.id),['chambre','lecture']);
  assert.ok(themes.options.length>=8);
  for(const [key,group] of Object.entries(catalog.groups)){
    assert.equal(new Set(group.items.map(row=>row[0])).size,group.items.length);
    assert.equal(group.items.filter(([id])=>!catalog.needsFamily(key,id)&&!['aucun','aucune'].includes(id)).length,2);
  }
  for(const key of ['scarf','curtain','pillow','cushion','wall','plumage']){
    for(const id of catalog.prints){
      assert.ok(catalog.needsFamily(key,id));
      assert.notEqual(catalog.resolveDressing({[key]:id},100,false)[key],id);
      assert.equal(catalog.resolveDressing({[key]:id},0,true)[key],id);
    }
  }
});

test('Bath and games update independent gauges without changing meals or recitations', async()=>{
  const data=new Map(),events=[];
  const storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
  let time=Date.UTC(2026,1,1),current=true;
  const open=()=>createMimiCare({storage,now:()=>time,active:()=>current,changed:kind=>events.push(kind)});
  const room=open(), initial=room.state();
  assert.equal(initial.fullness,38);
  assert.equal(initial.review,100);
  assert.equal(initial.lastReviewedAt,null);
  assert.equal(initial.cleanliness,70);
  assert.equal(initial.fun,50);
  room.completeBath();
  assert.deepEqual(open().state(),{...initial,cleanliness:100});
  room.completePlay();
  assert.deepEqual(open().state(),{...initial,cleanliness:100,fun:100});
  assert.deepEqual(events,['bath','play']);
  time+=8*3600000;
  const later=open().state();
  assert.equal(later.cleanliness,67);
  assert.equal(later.fun,50);
  assert.equal(later.review,67);
  await room.completeReview(1);
  assert.deepEqual(open().state(),{...later,review:100,reviewLabel:'Jauge pleine',lastReviewedAt:time,lastSurah:1});
  await room.feed('fraise',0);
  assert.equal(room.state().fun,50);
  assert.equal(room.state().cleanliness,67);
  assert.equal(room.state().fullness,36);
  time+=24*3600000;
  current=false;
  room.completePlay();
  room.completeBath();
  assert.equal(open().state().fun,0);
  assert.equal(open().state().cleanliness,0);
  assert.deepEqual(events,['bath','play','review','meal']);
});
