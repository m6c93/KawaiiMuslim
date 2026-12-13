// Fixed world coordinates and a fixed physics step on all screen sizes.
export const METRE = 12;
export const X = 100;
export const STEP = 1 / 120;
const GRAVITY = 795;
const JUMP = 332;
const FOOT = 16;
export const medals = [100,300,500,1000,2000];
export const worlds = ['Sakura','Soleil couchant','Nuit étoilée','Aurore boréale','Ciel de cristal','Aube dorée'];
export const levels = [
  // metres, speed, width, target gap, height change, motion
  [0,   120, 233,  52, 18,  0],
  [100, 145, 193,  82, 27,  0],
  [250, 178, 153, 113, 40, 10],
  [400, 197, 138, 139, 45, 14],
  [600, 213, 122, 160, 50, 17],
  [800, 228, 115, 176, 55, 20],
  [1000,240, 110, 190, 56, 22],
  [1500,252, 103, 200, 57, 25],
  [2000,262,  98, 210, 58, 28]
];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export function difficulty(distance) {
  const m = Math.max(0,distance / METRE);
  let stage = 0;
  while (stage + 1 < levels.length && m >= levels[stage + 1][0]) stage++;
  const a = levels[stage], b = levels[stage + 1] || a;
  const t = a === b ? 0 : (m - a[0]) / (b[0] - a[0]);
  const mix = i => a[i] + (b[i] - a[i]) * t;
  return {stage,t,speed:mix(1),width:mix(2),gap:mix(3),rise:mix(4),motion:mix(5)};
}

// A crossing belongs to the space BEFORE a pad. A surface (cloud, spring)
// belongs to the pad itself. Leave room both to recognise a cue and to act.
const cloudLife=m=>Math.max(.36,.54-(m-400)*.00014);
export function nextPad(prev, random) {
  const n=prev.n+1;
  const d=difficulty(prev.end-X), v=d.speed;
  const m=(prev.end-X)/METRE, expert=m>=1000;
  const portal=n%18===6;
  const rest=n%6===0;
  const calm=rest || prev.rest || prev.crossing==='storm';
  const roll=random();
  let crossing='plain';
  if(prev.kind==='spring') crossing='spring';
  else if(!prev.motion && prev.kind==='solid' && !rest && m>=800 && (prev.lastStorm===0 || (m<1000 && m-prev.lastStorm>=82))) crossing='storm';
  else if(!prev.motion && prev.kind==='solid' && !rest && m>=600 && prev.lastWind===0) crossing='wind';
  else if(!prev.motion && prev.kind==='solid' && !rest && m>=475 && m-prev.lastLong>170 && m<800) crossing='long';
  else if(!calm && !prev.motion && prev.kind==='solid' &&
          (prev.crossing==='plain' || expert)){
    if(m>=800 && (m-prev.lastStorm>115 || (expert && roll<.22))) crossing='storm';
    else if(m>=600 && (m-prev.lastWind>205 || (expert && roll<.36))) crossing='wind';
    else if(m>=280 && (m-prev.lastLong>(expert?135:185) || roll<.32)) crossing='long';
  }
  let kind='solid', motion=0;
  const reserve=(m>=580 && !prev.lastWind) || (m>=780 && m<980 && m-prev.lastStorm>65);
  if(!rest && !reserve && crossing==='plain'){
    if(m>=600 && n%6!==5 && (m-prev.lastSpring>190 || (expert && roll>.87))) kind='spring';
    else if(m>=400 && (m-prev.lastCloud>160 || roll<.24)) kind='cloud';
    else if(m>=250 && !prev.motion && (m-prev.lastMove>130 || roll>.52)) motion=d.motion;
  }
  const base=clamp(prev.base+(n===1?-14:n===2?18:(random()*2-1)*d.rise),365,502);
  const y=crossing==='plain'?Math.max(base,prev.base+prev.motion+motion-54):prev.base;
  const rise=prev.base+prev.motion-y+motion;
  const air=(JUMP+Math.sqrt(JUMP*JUMP-2*GRAVITY*rise))/GRAVITY;
  const margin=d.stage<2?24:Math.max(1,18-d.stage*2.4);
  const variation=m<100?.15:.52;
  let gap=Math.min(v*air-margin,d.gap*(1+(random()-.5)*variation));
  let width=Math.max(94,d.width*(.87+.26*random()));
  if(rest){gap*=.76;width+=72}
  if(portal)width=Math.max(width,205);
  // Long arcs require an extra flap near the apex. Air currents and springs
  // have dedicated exits. A low cloud always stands over a wide, flat runway.
  if(crossing==='long'){
    gap=v*(1.015+Math.min(.15,(m-280)/5500)+random()*.045);
    width=Math.max(width,expert?132:155);
  }
  if(crossing==='wind'){gap=v*.925;width=Math.max(width,154)}
  if(crossing==='spring'){gap=v*.86;width=Math.max(width,159)}
  if(crossing==='storm'){gap=v*.40;width=v*.84}
  // A cloud can vanish before its far edge. Allow a normal takeoff from
  // its crumbling surface even on the first frame of an early landing.
  if(kind==='cloud')width=v*(cloudLife(m)+.075);
  if(prev.kind==='cloud'){
    gap=Math.max(.42*v,Math.min(gap,v*(air-.23)));
    width=Math.max(width,138);
  }
  if(kind==='spring')width=Math.max(width,148);
  const x=prev.end+gap;
  const p={n,x,width,end:x+width,base:y,y,motion,phase:random()*Math.PI*2,
    rest,kind,crossing,items:[],breakAt:Infinity,broken:false,gate:0,
    lastStorm:crossing==='storm'?m:prev.lastStorm,
    lastWind:crossing==='wind'?m:prev.lastWind,
    lastLong:crossing==='long'?m:prev.lastLong,
    lastSpring:kind==='spring'?m:prev.lastSpring,
    lastCloud:kind==='cloud'?m:prev.lastCloud,
    lastMove:motion?m:prev.lastMove};
  const item=(type,x,y)=>p.items.push({type,x,y,taken:false});
  if(crossing==='storm'){
    p.gate=x+.36*v;
    item('coin',x+v*.16,y-36);
    item('coin',x+v*.35,y-36);
  } else if(crossing!=='plain'){
    const lift=crossing==='long'?145:crossing==='spring'?151:130;
    for(let i=1;i<=3;i++)item('coin',prev.end+gap*i/4,y-42-lift*.77*Math.sin(Math.PI*i/4));
  } else if(n===1 || n%3!==0){
    item('coin',x+width*.48,y-40);
  }
  if(portal)item('portal',x+width*.4,y-168);
  else if(n%18===12)item('flight',x+width*.44,y-163);
  else if((n%18===3) && !p.gate)item('shield',x+width*.48,y-149);
  return p;
}
export function centreRadius(p){return Math.min(31,.19*p.width)}
export class Flight {
  constructor({random=Math.random,emit=()=>{},best=0}={}) {
    this.emit=emit;
    this.random=random;
    this.best=best;
    this.state='ready';
    this.distance=this.time=this.stage=this.world=0;
    this.speed=levels[0][1];
    this.feet=486;
    this.vy=0;
    this.start={n:0,x:-45,end:320,width:365,base:486,y:486,motion:0,phase:0,kind:'solid',
      crossing:'plain',items:[],lastMove:125,lastCloud:240,lastSpring:410,lastWind:0,lastLong:100,lastStorm:0};
    this.pad=this.last=this.start;
    this.pads=[this.pad];
    this.cover(1050);
    this.heart=true;
    this.rescue=null;
    this.flaps=2;
    this.dive=this.shield=false;
    this.combo=this.coins=this.secrets=0;
    this.flightUntil=this.goldUntil=this.lateUntil=this.bufferUntil=0;
    this.landings=this.perfects=0;
    this.passed=false;
    this.flapAt=this.landAt=-1;
    this.secret=null;
    this.medal=0;
    this.cause='';
  }
  get x(){return this.distance+X}
  get metres(){return Math.floor(this.distance/METRE)}
  get gold(){return this.time<this.goldUntil}
  get capacity(){return this.gold?3:2}
  get flying(){return this.flightUntil>0}
  get cue(){
    return this.state==='running' && this.pad && this.last.n<3 &&
      (this.pad.end-this.x)/this.speed<.39;
  }
  get next(){return this.pads.find(p=>p.n===this.last.n+1)}
  get hint(){
    if(this.state!=='running'||this.flying||this.rescue||this.secret)return '';
    if(this.pad?.kind==='cloud')return 'Vite, saute !';
    if(this.pad?.kind==='spring')return 'Rebond automatique';
    const p=this.next;
    if(!p || this.x<this.last.end-this.speed*.75) return '';
    if(p.crossing==='long'){
      if(this.pad)return 'Grand saut !';
      if(this.flaps===this.capacity && this.vy>=-105)return 'Touche encore !';
    }
    if(p.crossing==='storm' && this.x<p.gate && !this.dive){
      return this.pad?'Saute puis plonge !':'Glisse vers le bas ↓';
    }
    if(p.crossing==='wind') return 'Courant ascendant';
    return '';
  }
  cover(width){
    const limit=this.distance+width+370;
    while(this.pads.at(-1).end<limit)this.pads.push(nextPad(this.pads.at(-1),this.random));
    while(this.pads[0].end<this.distance-70)this.pads.shift();
  }
  tap(){
    if(this.state==='ready') this.state='running';
    if(this.state!=='running'||this.rescue||this.flying||this.secret)return;
    const spring=this.pad?.kind==='spring';
    if(this.pad || this.time<this.lateUntil){
      this.pad=null;
      this.lateUntil=0;
      this.vy=spring?-458:-JUMP;
      this.flaps=this.capacity;
    }else{
      if(!this.flaps){this.bufferUntil=this.time+.11;return}
      this.flaps--;
      this.vy=clamp(this.vy-153,-375,-183);
    }
    this.bufferUntil=0;
    this.dive=false;
    this.flapAt=this.time;
    this.emit(spring?'spring':'jump');
  }
  plunge(){
    if(this.state!=='running'||this.pad||this.rescue||this.dive||this.flying||this.secret)return;
    this.vy=555;
    this.lateUntil=this.bufferUntil=0;
    this.dive=true;
    this.emit('dive');
  }
  land(p,rescued=false){
    this.pad=this.last=p;
    this.feet=p.y;
    this.vy=0;
    this.landAt=this.time;
    this.lateUntil=0;
    if(p.kind==='cloud' && !Number.isFinite(p.breakAt)){
      p.breakAt=this.time+cloudLife(this.metres);
    }
    const fresh=p.n>this.landings;
    this.landings=Math.max(this.landings,p.n);
    const perfect=fresh && !rescued && Math.abs(this.x-(p.x+p.width/2))<=centreRadius(p);
    if(fresh){
      this.combo=perfect ? this.combo+1 : 0;
      if(perfect)this.perfects++;
      if(this.combo>=3){
        this.goldUntil=this.time+6;
        this.combo=0;
        this.emit('gold');
      }else if(perfect)this.emit('perfect');
      else if(!rescued)this.emit('land');
    }
    this.flaps=this.capacity;
    if(this.dive && perfect && !p.gate && p.kind==='solid'){
      this.vy=-437;
      this.pad=null;
      this.flapAt=this.time;
      this.emit('bounce');
    }
    this.dive=false;
    if(this.pad && this.time<this.bufferUntil)this.tap();
    this.bufferUntil=0;
  }
  // An optional upper road crosses several gaps. Its gentle descending
  // ramp leads back to the middle of a safe platform on the normal route.
  openSecret(p){
    this.cover(2000);
    const dest=this.pads.find(q=>q.n>=p.n+3 && q.kind==='solid' && !q.motion && !q.gate);
    if(!dest)return;
    const start=this.x, end=dest.x+dest.width*.34, y=Math.max(240,p.y-103);
    this.secret={start,end,y,dest,items:[]};
    for(let x=start+54;x<end-65;x+=52){
      this.secret.items.push({type:'coin',x,y:this.road(x)-39,taken:false});
    }
    this.secrets++;
    this.pad=null;
    this.vy=0;
    this.feet=y;
    this.combo=0;
    this.emit('secret');
  }
  road(x){
    const {start,end,y,dest}=this.secret;
    const t=clamp((x-start)/(end-start),0,1);
    return y+(dest.y-y)*t*t;
  }
  collect(){
    const grab=item=>{
      if(item.taken || Math.abs(item.x-this.x)>30 || Math.abs(item.y-(this.feet-39))>32)return;
      item.taken=true;
      if(item.type==='coin'){this.coins++;this.emit('coin')}
      else if(item.type==='shield'){this.shield=true;this.emit('shield')}
      else if(item.type==='flight'){
        this.flightUntil=this.time+5;
        this.pad=null;this.vy=0;this.dive=false;this.combo=0;
        this.emit('flight');
      }
    };
    if(this.secret){this.secret.items.forEach(grab);return}
    for(const p of this.pads)for(const item of p.items){
      if(item.type!=='portal')grab(item);
      else if(!item.taken && Math.abs(item.x-this.x)<32 && Math.abs(item.y-(this.feet-39))<35){
        item.taken=true;this.openSecret(p);return;
      }
    }
  }
  recover(type){
    this.cover(1800);
    const dest=this.pads.find(p=>p.n>this.last.n && !p.broken && !p.gate &&
      p.kind==='solid' && p.x+p.width*.25>=this.x+36);
    const advance=dest.x+dest.width*.25-this.x;
    this.rescue={type,dest,start:this.time,from:this.feet,distance:this.distance,
      advance,duration:clamp(advance/this.speed,.7,1.55)};
    this.pad=null;
    this.dive=false;
    this.combo=this.lateUntil=this.bufferUntil=this.vy=0;
    this.emit(type);
  }
  miss(cause='fall'){
    this.cause=cause;
    if(this.shield){this.shield=false;this.recover('protected')}
    else if(this.heart){this.heart=false;this.recover('rescue')}
    else {this.state='over';this.emit('finish')}
  }
  move(dt){
    const next=this.next;
    if(this.pad){
      this.feet=this.pad.y;
      this.flaps=this.capacity;
      if(this.pad.kind==='spring' && this.x>=this.pad.end-22){this.tap();return}
      if(this.pad.broken || this.x>this.pad.end+FOOT){
        this.pad=null;
        this.vy=15;
        this.lateUntil=this.time+.125;
      }
    }else{
      const before=this.feet;
      const wind=next?.crossing==='wind' && this.x>=this.last.end-22 && this.x<next.x;
      this.vy+= (wind && !this.dive?510:GRAVITY)*dt;
      this.feet+=this.vy*dt;
      if(this.feet<204){this.feet=204;this.vy=Math.max(0,this.vy)}
      if(this.vy>=0) {
        const p=this.pads.find(p=>!p.broken && this.x+FOOT>=p.x && this.x-FOOT<=p.end &&
          before<=p.y+1.5 && this.feet>=p.y);
        if(p)this.land(p);
        else if(this.feet>Math.max(544,this.last.y+90)){
          this.miss(this.last.broken?'cloud':next?.crossing==='long'?'long':'fall');
          return;
        }
      }
    }
    const storm=this.pads.find(p=>p.gate && Math.abs(p.gate-this.x)<29 && this.feet<p.y-17);
    if(storm){this.miss('storm');return}
    this.collect();
  }
  step(dt=STEP){
    if(this.state!=='running')return;
    this.time+=dt;
    const d=difficulty(this.distance);
    this.speed=d.speed;this.stage=d.stage;
    this.cover(1050);
    for(const p of this.pads){
      if(p.motion)p.y=p.base+p.motion*Math.sin(1.95*this.time+p.phase);
      if(this.time>=p.breakAt)p.broken=true;
    }
    if(this.rescue){
      const r=this.rescue,k=clamp((this.time-r.start)/r.duration,0,1);
      this.distance=r.distance+r.advance*k;
      this.feet=r.from+(r.dest.y-r.from)*k-(r.type==='glide'?12:415)*k*(1-k);
      if(k>=1){this.rescue=null;this.land(r.dest,true)}
    }else{
      this.distance+=this.speed*dt;
      if(this.flying){
        this.feet+=(288+Math.sin(this.time*3)*25-this.feet)*dt*6;
        if(this.time>=this.flightUntil){this.flightUntil=0;this.recover('glide')}
      }else if(this.secret){
        this.feet=this.road(this.x);
        this.collect();
        if(this.x>=this.secret.end){
          const dest=this.secret.dest;
          this.secret=null;
          this.land(dest,true);
        }
      }else this.move(dt);
    }
    if(this.state!=='running')return;
    if(this.world!==Math.floor(this.metres/250)){
      this.world=Math.floor(this.metres/250);
      this.emit('world');
    }
    const milestone=medals.find(m=>m>this.medal && m<=this.metres);
    if(milestone){this.medal=milestone;this.emit('medal')}
    if(this.best>0 && !this.passed && this.metres>Math.floor(this.best/METRE)){
      this.passed=true;
      this.emit('record');
    }
  }
}
