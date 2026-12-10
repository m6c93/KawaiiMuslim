const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const cue = require('../mon-mimi/mimi-prayer-cue.js');

const minute = 60000;
const start = Date.UTC(2026, 11, 10, 13, 36);
const prayer = {key:'Asr', name:'Asr', date:'2026-12-10', startsAt:start, endsAt:start + 2 * 3600000};

test('the advance bubble gives way to the at-time bubble exactly at the start', () => {
  assert.equal(cue.at(start - 10 * minute - 1, null, prayer), null);
  const warning = 'Attention, c’est bientôt l’heure d’Asr !';
  assert.equal(cue.at(start - 10 * minute, null, prayer).line, warning);
  assert.equal(cue.at(start - 1, null, prayer).line, warning);
  assert.equal(cue.at(start, prayer, null).line, 'C’est l’heure d’Asr !');
  assert.equal(cue.at(start + 20 * minute, prayer, null), null);
  assert.equal(cue.at(start + minute, {...prayer, endsAt:start + minute}, null), null);
  assert.equal(cue.at(start, null, null), null);
  assert.equal(cue.at(null, prayer, null), null);
  assert.equal(cue.boundary(start - 11 * minute, null, prayer), start - 10 * minute);
  assert.equal(cue.boundary(start - minute, null, prayer), start);
});

test('the room switches at the scheduled boundary even after dismissing the advance reminder', async () => {
  const script=fs.readFileSync(path.join(__dirname,'../mon-mimi/mimi-room-prayer.js'),'utf8');
  let now=start-11*minute, done=false, timerId=0;
  const timers=new Map(), saved=new Map(), elements=new Map(), calls=[];
  const place={id:'city',timezone:'Europe/Paris'};
  const get=id=>{
    if(!elements.has(id))elements.set(id,{hidden:true,setAttribute(){},focus(){}});
    return elements.get(id);
  };
  const ctx={MimiPrayerCue:cue, section:'home',document:{hidden:false,querySelector:()=>null,addEventListener(){}},
    window:{addEventListener(){}}, get, openPrayerMat(){}, setInterval(){},
    setTimeout:(fn,delay)=>{timers.set(++timerId,{fn,at:now+delay});return timerId;},clearTimeout:id=>timers.delete(id),
    MimiBedtime:{asleep:()=>false}, MimiRoom:{enter(){},callToPrayer:c=>calls.push(c.line)},
    meeting:{place,schedule:{date:prayer.date,placeId:place.id}},mimiProgress:{has:()=>done},
    MimiClock:{estimate:()=>now},MimiTime:{localDate:()=>prayer.date,current:()=>({active:now>=start?prayer:null,next:now<start?prayer:null})},
    mimiStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)}};
  vm.createContext(ctx);
  const room=vm.runInContext(script+'\nMimiRoomPrayer',ctx);
  room.bind(); await room.check();
  assert.equal(room.visible(),false);
  async function fireNext(){
    const [id,t]=[...timers][0]; timers.delete(id); now=t.at; await t.fn();
  }
  await fireNext();
  assert.equal(now,start-10*minute);assert.equal(calls.length,1);
  get('mimi-prayer-later').onclick();await room.check();assert.equal(room.visible(),false);
  await fireNext();
  assert.equal(now,start);assert.equal(calls.at(-1),'C’est l’heure d’Asr !');
  await room.check();assert.equal(calls.length,2);
  done=true;await room.check();assert.equal(room.visible(),false);
});
