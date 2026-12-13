// Fixed 360 × 640 playing field. A wider screen reveals more terrain, never
// changes a jump. Distances use the same world units as the old record flag.
export const METRE = 12;
export const X = 100;
export const STEP = 1 / 120;
const GRAVITY = 795;
const JUMP = 332;
const FOOT = 16;
export const levels = [
  // metres, speed, width, gap, max height change, motion, sky
  [0,   120, 233,  52, 18,  0, 'Aube'],
  [45,  132, 210,  68, 28,  0, 'Matin'],
  [100, 148, 185,  85, 34,  0, 'Azur'],
  [180, 169, 167, 107, 40,  6, 'Plein soleil'],
  [300, 190, 149, 130, 45,  8, 'Ciel rose'],
  [450, 210, 135, 150, 48, 10, 'Crépuscule'],
  [650, 229, 121, 171, 49, 12, 'Clair de lune'],
  [900, 245, 108, 192, 50, 13, 'Aurore boréale']
];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export function difficulty(distance) {
  const m = distance / METRE;
  let stage = 0;
  while (stage + 1 < levels.length && m >= levels[stage + 1][0]) stage++;
  const a = levels[stage], b = levels[stage + 1] || a;
  const t = a === b ? 0 : (m - a[0]) / (b[0] - a[0]);
  const mix = i => a[i] + (b[i] - a[i]) * t;
  return {stage, t, speed:mix(1), width:mix(2), gap:mix(3), rise:mix(4), motion:mix(5)};
}
export function nextPad(prev, random) {
  const n = prev.n + 1;
  const d = difficulty(prev.end - X);
  const rest = n % 6 === 0;
  const motion = n % 4 === 3 && !rest && d.stage >= 3 ? d.motion : 0;
  const base = clamp(prev.base + (n === 1 ? -14 : n === 2 ? 18 : (random()*2-1)*d.rise), 355, 500);
  // Even when two platforms are furthest apart vertically, a normal takeoff
  // near the edge must suffice. Never depend on a boost or a perfect landing.
  const maxRise = Math.min(54, prev.base + prev.motion - base + motion);
  const safeBase = Math.max(base, prev.base + prev.motion + motion - 54);
  const air = (JUMP + Math.sqrt(JUMP*JUMP - 2*GRAVITY*maxRise)) / GRAVITY;
  const margin = 31 - Math.min(22, d.stage * 3.5);
  const reach = d.speed * air - margin;
  const gap = Math.min(reach, d.gap + (random()-.5)*d.gap*.16) * (rest ? .76 : 1);
  const width = Math.max(104, d.width * (.94 + random()*.12) + (rest ? 46 : 0));
  const x = prev.end + gap;
  return {n,x,width,end:x+width,base:safeBase,y:safeBase,motion,phase:random()*6.28,rest};
}
export function centreRadius(p) { return Math.min(31, .19*p.width); }
export class Flight {
  constructor({random=Math.random, emit=()=>{}, best=0}={}) {
    this.emit=emit;
    this.random=random;
    this.best=best;
    this.state='ready';
    this.distance=0;
    this.time=0;
    this.stage=0;
    this.speed=levels[0][1];
    this.feet=486;
    this.vy=0;
    this.start={n:0,x:-45,end:320,width:365,base:486,y:486,motion:0,phase:0};
    this.pad=this.start;
    this.last=this.pad;
    this.pads=[this.pad];
    this.cover(1050);
    this.heart=true;
    this.rescue=null;
    this.flaps=2;
    this.dive=false;
    this.combo=0;
    this.goldUntil=0;
    this.lateUntil=0;
    this.bufferUntil=0;
    this.landings=0;
    this.perfects=0;
    this.passed=false;
    this.flapAt=-1;
    this.landAt=-1;
  }
  get x(){ return this.distance+X; }
  get metres(){ return Math.floor(this.distance / METRE); }
  get gold(){ return this.time < this.goldUntil; }
  get capacity(){ return this.gold ? 3 : 2; }
  get cue(){
    return this.state==='running' && this.pad && this.last.n<3 &&
      (this.pad.end-this.x)/this.speed<.39;
  }
  cover(width){
    const limit=this.distance+width+370;
    while(this.pads.at(-1).end < limit) this.pads.push(nextPad(this.pads.at(-1),this.random));
    while(this.pads[0].end < this.distance-70) this.pads.shift();
  }
  tap(){
    if(this.state==='ready') this.state='running';
    if(this.state!=='running' || this.rescue) return;
    if(this.pad || this.time<this.lateUntil){
      this.pad=null;
      this.lateUntil=0;
      this.vy=-JUMP;
      this.flaps=this.capacity;
    } else {
      if(!this.flaps){this.bufferUntil=this.time+.11;return}
      this.flaps--;
      this.vy=clamp(this.vy-153,-375,-183);
    }
    this.bufferUntil=0;
    this.dive=false;
    this.flapAt=this.time;
    this.emit('jump');
  }
  plunge(){
    if(this.state!=='running'||this.pad||this.rescue||this.dive) return;
    this.vy=555;
    this.lateUntil=this.bufferUntil=0;
    this.dive=true;
    this.emit('dive');
  }
  land(p, rescued=false){
    this.pad=this.last=p;
    this.feet=p.y;
    this.vy=0;
    this.landAt=this.time;
    this.lateUntil=0;
    const fresh=p.n>this.landings;
    this.landings=Math.max(this.landings,p.n);
    const perfect=fresh && !rescued && Math.abs(this.x-(p.x+p.width/2))<=centreRadius(p);
    if(fresh){
      this.combo=perfect ? this.combo+1 : 0;
      if(perfect) this.perfects++;
      if(this.combo>=3){
        this.goldUntil=this.time+6;
        this.combo=0;
        this.emit('gold');
      }else if(perfect) this.emit('perfect');
      else if(!rescued) this.emit('land');
    }
    this.flaps=this.capacity;
    if(this.dive && perfect) {
      this.vy=-437;
      this.pad=null;
      this.flapAt=this.time;
      this.emit('bounce');
    }
    this.dive=false;
    if(this.pad && this.time<this.bufferUntil) this.tap();
    this.bufferUntil=0;
  }
  miss(){
    if(!this.heart){
      this.state='over';
      this.emit('finish');
      return;
    }
    // A single, automatic flight back to the first reachable landing.
    const dest=this.pads.find(p=>p.n>this.last.n && p.x+p.width*.30>=this.x+36);
    if(!dest){this.cover(1080);return}
    // Land early on the pad so there is time to jump again.
    const advance=dest.x+dest.width*.30-this.x;
    this.rescue={dest, start:this.time, from:this.feet, distance:this.distance,
      advance, duration:clamp(advance/this.speed,.74,1.35)};
    this.pad=null;
    this.heart=false;
    this.dive=false;
    this.combo=0;
    this.lateUntil=this.bufferUntil=0;
    this.vy=0;
    this.emit('rescue');
  }
  step(dt=STEP){
    if(this.state!=='running') return;
    this.time+=dt;
    const d=difficulty(this.distance);
    this.speed=d.speed;
    if(d.stage!==this.stage){this.stage=d.stage;this.emit('level')}
    this.cover(1050);
    for(const p of this.pads) if(p.motion) p.y=p.base+p.motion*Math.sin(1.6*this.time+p.phase);
    if(this.rescue){
      const r=this.rescue, k=clamp((this.time-r.start)/r.duration,0,1);
      this.distance=r.distance+r.advance*k;
      this.feet=r.from+(r.dest.y-r.from)*k-112*4*k*(1-k);
      if(k>=1){this.rescue=null;this.land(r.dest,true)}
    }else{
      this.distance+=this.speed*dt;
      if(this.pad){
        this.feet=this.pad.y;
        this.flaps=this.capacity;
        if(this.x>this.pad.end+FOOT){
          this.pad=null;
          this.vy=15;
          this.lateUntil=this.time+.125;
        }
      }else{
        const before=this.feet;
        this.vy+=GRAVITY*dt;
        this.feet+=this.vy*dt;
        if(this.vy>=0) {
          const p=this.pads.find(p=>this.x+FOOT>=p.x && this.x-FOOT<=p.end &&
            before<=p.y+1.5 && this.feet>=p.y);
          if(p) this.land(p);
          else if(this.feet>Math.max(544,this.last.y+90)) this.miss();
        }
      }
    }
    if(this.state==='running' && this.best>0 && !this.passed && this.metres > Math.floor(this.best/METRE)){
      this.passed=true;
      this.emit('record');
    }
  }
}
