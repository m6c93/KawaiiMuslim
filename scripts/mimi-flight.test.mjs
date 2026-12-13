import test from 'node:test';
import assert from 'node:assert/strict';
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
test('Every stage is reachable with ordinary edge jumps, without boosts, flaps or rescue',()=>{
  for (let n=0; n<40; n++) {
    const game=new Flight({random:seed(n)});
    game.tap();
    for(let i=0; i<180/STEP && game.metres<1650; i++) {
      if(game.pad && game.x>=game.pad.end) game.tap();
      game.step();
      assert.equal(game.heart,true,'missed on course '+n+' at '+game.metres+' m');
    }
    assert.equal(game.metres,1650);
    assert.ok(game.pads.length<14);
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
