import test from 'node:test';
import assert from 'node:assert/strict';
import {inventory,equip} from '../applications/mimi/wardrobe.mjs';
import {Flight, difficulty, levels, METRE, STEP, X} from '../applications/mimi/flight-engine.mjs';

function seed(n) {
  return () => ((n = (1664525*n+1013904223) >>> 0) / 4294967296);
}
function advanceUntil(game, predicate, limit=10) {
  for (let i=0; i<limit/STEP; i++) {
    if (predicate()) return;
    game.step();
  }
  assert.fail('Expected state not reached at '+game.metres+' m');
}
test('Speed and spacing progress smoothly and stop increasing after the last stage',()=>{
  let prev = difficulty(0);
  for(let m=1; m<=levels.at(-1)[0]+100; m++) {
    const next = difficulty(m*METRE);
    assert.ok(next.speed>=prev.speed && next.speed-prev.speed<1);
    assert.ok(next.width<=prev.width && next.gap>=prev.gap);
    prev=next;
  }
  assert.deepEqual(prev,difficulty(100000*METRE));
});
function travel(n, vary, stop=2300){
  const events=[];
  const game=new Flight({random:seed(n),emit:type=>events.push(type)});
  let start=0, action=false;
  game.tap();
  for(let i=0;i<200/STEP && game.metres<stop && game.state==='running';i++){
    // The varied run must succeed independently of pickups and rescues.
    if(vary)for(const p of game.pads)if(p.items.length)p.items.length=0;
    if(game.pad){
      if(vary && game.pad.kind==='spring'){
        // Let the spring launch the bird.
      }else if(game.x>=game.pad.end || (vary && game.pad.breakAt-game.time<.06)){
        game.tap();start=game.time;action=false;
      }
    }else if(vary && !action){
      const kind=game.next?.crossing;
      if(kind==='long' && game.time-start>=.55){game.tap();action=true}
      if(kind==='storm' && game.time-start>=.44){game.plunge();action=true}
    }
    game.step();
  }
  return {game,events};
}
test('Changing the timing and gestures clears all six worlds on 80 courses without pickups',()=>{
  for(let n=0;n<80;n++){
    const {game,events}=travel(n,true);
    assert.equal(game.heart,true,'missed on course '+n+' at '+game.metres+' m');
    assert.equal(game.metres,2300);
    assert.equal(game.coins,0);
    assert.equal(events.filter(e=>e==='medal').length,5);
    assert.equal(events.filter(e=>e==='world').length,9);
    assert.ok(events.includes('dive') && events.includes('spring'));
    assert.ok(game.pads.length<14);
  }
});
test('Repeating a single edge jump is beginner-friendly but no longer enough to reach 1000 m',()=>{
  for(let n=0;n<80;n++){
    const {game}=travel(n,false,1000);
    assert.ok(game.metres>=250 && game.metres<1000,'seed '+n+' reached '+game.metres+' m');
  }
});
test('Each new obstacle has its own introduction before mixed runs',()=>{
  for(let n=0;n<100;n++){
    const game=new Flight({random:seed(n)});
    game.cover(12800);
    for(const [key,min,max] of [['motion',250,400],['long',280,500],['cloud',400,600],
      ['wind',600,800],['spring',600,800],['storm',800,1000]]){
      const debut=game.pads.find(p=>p.kind===key||p.crossing===key||(key==='motion'&&p.motion));
      const m=(debut.x-X)/METRE;
      assert.ok(m>=min&&m<max,'seed '+n+' '+key+' at '+m);
    }
  }
});
test('A missed first jump gets exactly one automatic rescue and time to recover',()=>{
  const events=[];
  const game=new Flight({random:seed(301),emit:e=>events.push(e),best:24*METRE});
  game.tap();
  advanceUntil(game,()=>game.cue);
  advanceUntil(game,()=>game.rescue);
  assert.equal(game.heart,false);
  advanceUntil(game,()=>!game.rescue);
  assert.ok(game.pad && game.x<game.pad.x+.35*game.pad.width);
  advanceUntil(game,()=>game.state==='over');
  assert.equal(events.filter(e=>e==='rescue').length,1);
  assert.equal(events.filter(e=>e==='record').length,1);
  assert.equal(events.at(-1),'finish');
  const end=game.distance;
  game.tap();game.step();
  assert.equal(game.distance,end);
});
test('A slightly late jump remains a real jump with two spare flaps',()=>{
  const game=new Flight();
  game.tap();
  advanceUntil(game,()=>game.lateUntil>game.time);
  for(let i=0;i<10;i++)game.step();
  game.tap();
  assert.equal(game.flaps,2);
  assert.ok(game.vy<0);
  game.tap();game.tap();
  assert.equal(game.flaps,0);
  game.plunge();
  assert.ok(game.vy>0);
});
test('Only distinct platforms count towards the temporary bonus',()=>{
  const game=new Flight({random:seed(2)});
  game.tap();
  for(let n=1;n<=3;n++){
    const p=game.pads[n];
    game.distance=p.x+p.width/2-X;
    game.land(p);
    game.land(p);
    assert.equal(game.perfects,n);
    assert.equal(game.capacity,n===3?3:2);
  }
  assert.equal(game.flaps,3);
  assert.equal(game.goldUntil-game.time,6);
  game.time=game.goldUntil;
  assert.equal(game.capacity,2);
});
function flyThrough(type){
  const game=new Flight({random:seed(0)});
  game.cover(5000);
  const target=game.pads.find(p=>p.items.some(item=>item.type===type));
  const pad=game.pads[target.n-1];
  game.pad=game.last=pad;
  game.distance=pad.end-X;
  game.feet=pad.y;
  game.tap();
  for(let i=0;i<240;i++){
    if(i===20||i===40)game.tap();
    game.step();
    if(target.items.some(item=>item.type===type&&item.taken))return game;
  }
  assert.fail('Unable to reach '+type);
}
test('A high double flap enters the secret track, earns coins and reconnects safely',()=>{
  const game=flyThrough('portal'),dest=game.secret.dest;
  assert.equal(game.secrets,1);
  advanceUntil(game,()=>!game.secret);
  assert.equal(game.pad,dest);
  assert.ok(game.coins>5 && game.heart);
  assert.equal(game.feet,game.pad.y);
});
test('Five seconds of flight protect Mimi and end with a safe landing',()=>{
  const game=flyThrough('flight'),t=game.time;
  assert.equal(game.flightUntil-t,5);
  game.tap();game.plunge();
  advanceUntil(game,()=>!game.flying);
  assert.ok(Math.abs(game.time-t-5)<=STEP+.00001);
  advanceUntil(game,()=>!!game.pad);
  assert.equal(game.heart,true);
  assert.equal(game.pad.kind,'solid');
});
test('A shield saves one fall before spending the heart',()=>{
  const game=flyThrough('shield');
  assert.equal(game.shield,true);
  game.miss();
  assert.ok(game.heart && !game.shield);
  advanceUntil(game,()=>!!game.pad);
  assert.ok(!game.pad.gate && !game.pad.broken);
  game.miss();
  assert.equal(game.heart,false);
});
test('Costumes can be equipped again at no cost and invalid data is harmless',()=>{
  const bag=inventory('{"coins":8,"owned":[999],"active":-1}');
  assert.deepEqual(bag,{coins:8,owned:[0],active:0});
  assert.equal(equip(bag,4),false);
  assert.ok(equip(bag,1));
  assert.equal(bag.coins,0);
  const restored=inventory(JSON.stringify(bag));
  assert.equal(restored.active,1);
  assert.ok(equip(restored,0) && equip(restored,1));
  assert.equal(restored.coins,0);
  assert.deepEqual(inventory('wrong'),inventory(null));
});
