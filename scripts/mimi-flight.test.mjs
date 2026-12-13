import test from 'node:test';
import assert from 'node:assert/strict';
import {inventory,equip} from '../applications/mimi/wardrobe.mjs';
import {Flight, difficulty, METRE, STEP, X} from '../applications/mimi/flight-engine.mjs';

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
test('Pace keeps climbing after 2000 m with enough time left to react',()=>{
  let prev = difficulty(0);
  for(let m=1; m<=5000; m++) {
    const next = difficulty(m*METRE);
    assert.ok(next.speed>=prev.speed && next.speed-prev.speed<1);
    assert.ok(next.width<=prev.width && next.gap>=prev.gap);
    prev=next;
  }
  assert.ok(difficulty(800*METRE).speed>2*difficulty(0).speed);
  assert.ok(prev.speed>difficulty(2000*METRE).speed);
  assert.ok(difficulty(100000*METRE).speed<340);
});
function travel(n, vary, stop=3000){
  const events=[];
  const game=new Flight({random:seed(n),emit:type=>events.push(type)});
  let start=0, action=0, plungeAt=0;
  game.tap();
  for(let i=0;i<stop*.2/STEP && game.metres<stop && game.state==='running';i++){
    // The varied run must succeed independently of pickups and rescues.
    if(vary)for(const p of game.pads)if(p.items.length)p.items.length=0;
    if(game.pad){
      if((!vary || game.pad.kind!=='spring') &&
         (game.x>=game.pad.end || (vary && game.pad.breakAt-game.time<.05))){
        plungeAt=(game.next.x-game.pad.end)*game.pace/game.speed+.025;
        start=game.clock;
        action=0;
        game.tap();
      }
    }else if(vary){
      const kind=game.next?.crossing, air=game.clock-start;
      if(kind==='storm' && action===0 && air>=plungeAt){game.plunge();action++}
      if(kind==='long' && action===0 && air>=.55){game.tap();action++}
      if(kind==='high' && action===0 && air>=.40){game.tap();action++}
      if(kind==='double' && action<2 && air>=(action===0?.257:.538)){game.tap();action++}
    }
    game.step();
  }
  return {game,events};
}
test('Timing the jumps, flaps and dives clears 80 courses without pickups or rescues',()=>{
  for(let n=0;n<80;n++){
    const {game,events}=travel(n,true);
    assert.equal(game.heart,true,'missed on course '+n+' at '+game.metres+' m');
    assert.equal(game.metres,3000);
    assert.equal(game.coins,0);
    assert.equal(events.filter(e=>e==='medal').length,5);
    assert.equal(events.filter(e=>e==='world').length,12);
    assert.ok(['dive','spring','up','down'].every(e=>events.includes(e)));
    assert.ok(game.pads.length<14);
  }
});
test('A 50 km run keeps generating obstacles after all medals without accumulating platforms',()=>{
  const {game,events}=travel(37,true,50000);
  assert.equal(game.metres,50000);
  assert.equal(game.state,'running');
  assert.equal(game.heart,true);
  assert.equal(game.world,200);
  assert.equal(events.filter(e=>e==='medal').length,5);
  assert.ok(game.pads.length<14 && game.next && game.next.n>1500);
});
test('Repeated edge jumps work at first, then the low storm demands a dive',()=>{
  for(let n=0;n<80;n++){
    const {game}=travel(n,false,1000);
    assert.ok(game.metres>=100 && game.metres<250,'seed '+n+' reached '+game.metres+' m');
    assert.equal(game.cause,'storm');
    assert.equal(game.state,'over');
  }
});
test('Tapping to a fixed beat cannot carry a run to 1000 m',()=>{
  for(const period of [.12,.25,.41,.5,.75,1,1.4,1.8]){
    for(let n=0;n<15;n++){
      const game=new Flight({random:seed(n)});
      game.tap();
      let next=period;
      while(game.state==='running' && game.metres<1000 && game.time<150){
        if(game.time>=next){game.tap();next+=period}
        game.step();
      }
      assert.equal(game.state,'over','period '+period+', seed '+n);
      assert.ok(game.metres<1000);
    }
  }
});
test('Introduce visible danger early, then mix low, single-flap and double-flap passages',()=>{
  for(let n=0;n<100;n++){
    const game=new Flight({random:seed(n)});
    game.cover(12800);
    for(const [key,min,max] of [['spark',38,48],['long',65,80],['motion',85,105],
      ['cloud',105,125],['storm',140,165],['spring',155,185],['high',200,230],
      ['wind',265,310],['double',360,600]]){
      const debut=game.pads.find(p=>p.kind===key||p.crossing===key||(key==='motion'&&p.motion));
      const m=((debut.gate||debut.spark?.x||debut.x)-X)/METRE;
      assert.ok(m>=min&&m<max,'seed '+n+' '+key+' at '+m);
    }
    for(const p of game.pads.filter(p=>p.gate)){
      const prev=game.pads[p.n-1];
      assert.ok(!prev.motion && prev.kind==='solid');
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
  assert.equal(game.cause,'spark');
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
  game.cover(11000);
  const target=game.pads.find(p=>p.items.some(item=>item.type===type));
  const pad=game.pads[target.n-1];
  game.pad=game.last=pad;
  game.distance=pad.end-X;
  game.feet=pad.y;
  game.tap();
  for(let i=0;i<240;i++){
    if(i===20||i===50)game.tap();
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
