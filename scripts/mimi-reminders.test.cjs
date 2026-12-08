const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const timeSource = fs.readFileSync(path.join(__dirname,'../mon-mimi/mimi-time.js'),'utf8');
const place = {id:'paris',city:'Paris',timezone:'Europe/Paris',latitude:48.86,longitude:2.35};
function timetable({isha='19:00',failFrom='9999',expectedZone=place.timezone}={}) {
  const calls = [];
  const ctx = {Intl,Date,Map,URL,AbortController,setTimeout,clearTimeout,fetch:async(url,request)=>{
    assert.equal(url,'/api/prayer-times');
    const body=JSON.parse(request.body);
    const date=body.date;
    calls.push(date);
    assert.equal(body.method,'mwl');
    if(date>=failFrom)return {ok:false};
    return {ok:true,json:async()=>({code:200,data:{
      date:{gregorian:{date:date.split('-').reverse().join('-')}},
      meta:{timezone:expectedZone},
      timings:{Fajr:'05:30',Sunrise:'07:00',Dhuhr:'12:00',Asr:'15:15',Maghrib:'18:30',Isha:isha}
    }})};
  }};
  vm.runInNewContext(timeSource,ctx);
  return {time:ctx.MimiTime,calls};
}

test('reminders reuse verified prayer starts through DST, skip sunrise, and only schedule the future',async()=>{
  const {time,calls}=timetable();
  const now=Date.parse('2026-03-28T03:00:00Z');
  const times=await time.reminderTimes(place,now);
  assert.equal(times.length,60);
  assert.equal(new Set(times.map(t=>t.id)).size,60);
  assert.ok(times.every((t,i)=>t.at>now && (!i || t.at>times[i-1].at) && !t.id.includes('Sunrise')));
  assert.equal(times[0].at,Date.parse('2026-03-28T04:30:00Z'));
  assert.equal(times[5].at,Date.parse('2026-03-29T03:30:00Z'));
  const current=await time.load(place,now);
  for(const start of current.starts.filter(s=>s.startsAt>now)){
    assert.equal(times.find(t=>t.id===start.date+'.'+start.key).at,start.startsAt);
  }
  assert.equal(new Set(calls).size,calls.length);
});

test('a late Isha keeps the previous prayer date and an unavailable future day ends the verified range',async()=>{
  const {time}=timetable({isha:'01:00',failFrom:'2026-12-10'});
  const slots=await time.reminderTimes(place,Date.parse('2026-12-07T23:30:00Z'));
  assert.equal(slots[0].id,'2026-12-07.Isha');
  assert.equal(slots[0].at,Date.parse('2026-12-08T00:00:00Z'));
  assert.equal(slots.at(-1).id,'2026-12-09.Isha');
  await assert.rejects(timetable({expectedZone:'Asia/Tokyo'}).time.reminderTimes(place,Date.parse('2026-12-08T15:00:00Z')));
});
