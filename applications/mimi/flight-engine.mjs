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
  // metres, horizontal distance per physics second, width, gap, rise, motion, pace
  [0,   120, 214,  52, 18,  0, 1],
  [45,  137, 171,  74, 25,  6, 1.025],
  [95,  151, 143,  98, 36, 11, 1.10],
  [175, 166, 125, 119, 43, 15, 1.18],
  [300, 180, 112, 140, 50, 19, 1.27],
  [500, 193, 102, 156, 53, 23, 1.35],
  [800, 205,  94, 166, 56, 26, 1.42],
  [1200,211,  88, 174, 58, 28, 1.46]
];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export function difficulty(distance) {
  const m=Math.max(0,distance/METRE);
  let stage=0;
  while(stage+1<levels.length && m>=levels[stage+1][0])stage++;
  const a=levels[stage],b=levels[stage+1]||a;
  const t=a===b?0:(m-a[0])/(b[0]-a[0]);
  const mix=i=>a[i]+(b[i]-a[i])*t;
  // Continue increasing pressure past the last medal without ever requiring
  // a faster reaction than the narrowest tested passage.
  const tail=1-Math.exp(-Math.max(0,m-levels.at(-1)[0])/1100);
  const pace=mix(6)+.09*tail;
  const stride=mix(1)+6*tail;
  return {stage,t,pace,stride,speed:stride*pace,width:mix(2)-6*tail,
    gap:mix(3)+5*tail,rise:mix(4),motion:mix(5),pressure:clamp(m/800,0,1)};
}
const cloudLife=m=>Math.max(.34,.55-m*.00028);

// Introduce each gesture on its own. Later runs use short, shuffled sequences.
// Never put a high gate directly after a moving or crumbling takeoff.
function pattern(prev,m,n,random) {
  if(prev.kind==='spring')return 'springJump';
  const intro=['','plain','spark','long','moving','cloud','rest','storm','spring','springJump','high','plain','rest','wind','storm'];
  if(n<intro.length)return intro[n];
  if(n%7===0)return 'rest';
  const r=random(), hard=m>=360;
  if(prev.kind==='cloud' || prev.motion)return 'spark';
  if(m-prev.lastStorm>(hard?75:95))return 'storm';
  if(m-prev.lastHigh>(hard?78:110))return hard && prev.lastDouble+125<m?'double':'high';
  if(prev.crossing==='storm')return r<.42?'long':r<.7?'moving':'spark';
  if(n%7!==6 && m-prev.lastSpring>200 && r>.58)return 'spring';
  if(m-prev.lastWind>205 && r<.5)return 'wind';
  if(r<.16)return 'cloud';
  if(r<.32)return 'moving';
  if(r<.52)return 'long';
  if(r<.71)return 'spark';
  if(r<.86)return 'storm';
  return hard && r>.93?'double':'high';
}
export function nextPad(prev,random){
  const n=prev.n+1;
  const d=difficulty(prev.end-X),v=d.stride,m=(prev.end-X)/METRE;
  const plan=pattern(prev,m,n,random);
  const rest=plan==='rest';
  const kind=plan==='cloud'||plan==='spring'?plan:'solid';
  const crossing=plan==='springJump'?'spring':
    ['spark','long','wind','storm','high','double'].includes(plan)?plan:'plain';
  const motion=plan==='moving'?d.motion:0;
  const base=clamp(prev.base+(n===1?-14:(random()*2-1)*d.rise),370,500);
  const level=['long','wind','storm','high','double','spring'].includes(crossing);
  const y=level?prev.base:Math.max(base,prev.base+prev.motion+motion-52);
  const rise=prev.base+prev.motion-y+motion;
  const air=(JUMP+Math.sqrt(JUMP*JUMP-2*GRAVITY*rise))/GRAVITY;
  // Keep the first jump familiar. Redistribute part of each landing strip
  // into its gap, capped by the flight time at the highest possible landing.
  const margin=n===1?21:kind==='cloud' && m<150?18:Math.max(1,15-d.stage*4);
  const reach=v*air-margin;
  const span=d.gap*(1+(random()-.5)*(m<60?.15:.46));
  let gap=Math.min(reach,span*(n===1?1:1.13));
  let width=Math.max(80,d.width*(.90+.2*random())-Math.min(11,Math.max(0,gap-span)));
  let gate=0,lane=0,room=0;
  const up=crossing==='high'||crossing==='double';
  if(rest){gap*=.88;width=Math.max(width+38,140)}
  if(crossing==='long'){
    gap=v*(1.105+.084*d.pressure+random()*.038);
    width=Math.max(width-10,125-18*d.pressure);
  }
  if(crossing==='wind'){gap=v*1.05;width=Math.max(width,130)}
  if(crossing==='spring'){gap=v*.963;width=Math.max(width,125)}
  if(crossing==='storm'){
    gap=v*(.37+random()*(.09+.11*d.pressure));
    width=v*(.86-.12*d.pressure);
    gate=prev.end+gap+v*(.42-.08*d.pressure);
  }
  if(up){
    const twice=crossing==='double';
    gap=v*(twice?1.35:1.04)+random()*10;
    width=Math.max(width,132-19*d.pressure);
    gate=prev.end+v*((twice?.765:.665)+random()*.075);
    lane=y-(twice?131:86);
    room=(twice?29:36)-9*d.pressure;
  }
  if(kind==='cloud')width=v*(cloudLife(m)+.07);
  if(prev.kind==='cloud'){
    gap=Math.max(.4*v,Math.min(gap,v*(air-.21)));
    width=Math.max(width,128);
  }
  if(kind==='spring')width=Math.max(width,144);
  const x=prev.end+gap;
  const p={n,x,width,end:x+width,base:y,y,motion,phase:random()*Math.PI*2,
    rest,kind,crossing,items:[],breakAt:Infinity,broken:false,gate,lane,room,
    lastStorm:crossing==='storm'?m:prev.lastStorm,lastHigh:up?m:prev.lastHigh,
    lastDouble:crossing==='double'?m:prev.lastDouble,
    lastWind:crossing==='wind'?m:prev.lastWind,lastSpring:kind==='spring'?m:prev.lastSpring};
  const item=(type,x,y)=>p.items.push({type,x,y,taken:false});
  if(crossing==='spark'){
    // Keep the entire hazard in the gap, below the normal jump arc.
    p.spark={x:prev.end+gap*.54,y:Math.max(prev.base+prev.motion,y)-13-10*d.pressure};
    item('coin',p.spark.x,prev.base-105);
  }else if(crossing==='storm'){
    item('coin',x+v*.16,y-36);
    item('coin',gate,y-36);
  }else if(up){
    item('coin',gate,lane-39);
  }else if(crossing!=='plain'){
    const lift=crossing==='long'?145:crossing==='spring'?151:130;
    for(let i=1;i<=3;i++)item('coin',prev.end+gap*i/4,y-42-lift*.77*Math.sin(Math.PI*i/4));
  }else if(n===1 || n%3!==0)item('coin',x+width*.48,y-40);
  // Space out free rides. A single pickup must never carry an entire section.
  if(rest && (n===12 || n%42===14 && n>14))item('portal',x+width*.4,y-167);
  else if(rest && n%42===28)item('flight',x+width*.44,y-163);
  else if((n===4 || n%42===35) && !p.gate)item('shield',x+width*.48,y-149);
  return p;
}
export function centreRadius(p){return Math.min(31,.19*p.width)}
export class Flight {
  constructor({random=Math.random,emit=()=>{},best=0}={}) {
    this.emit=emit;
    this.random=random;
    this.best=best;
    this.state='ready';
    this.distance=this.time=this.clock=this.stage=this.world=0;
    this.speed=levels[0][1];this.pace=1;this.warned=0;
    this.feet=486;
    this.vy=0;
    this.start={n:0,x:-45,end:320,width:365,base:486,y:486,motion:0,phase:0,kind:'solid',
      crossing:'plain',items:[],lastSpring:0,lastWind:0,lastHigh:0,lastDouble:0,lastStorm:0};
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
    if(p.lane){
      if(this.pad)return p.crossing==='double'?'Saute et vole deux fois !':'Vise le passage !';
      if(p.crossing==='double' && this.flaps===this.capacity-1)return 'Encore une fois ↑';
      if(this.flaps===this.capacity && this.vy>=-165)return 'Vole ↑';
    }
    if(p.crossing==='long'){
      if(this.pad)return 'Grand saut !';
      if(this.flaps===this.capacity && this.vy>=-105)return 'Touche encore !';
    }
    if(p.crossing==='storm' && this.x<p.gate && !this.dive){
      // Give a little lead time for the swipe, without inviting a dive into the gap.
      if(this.pad)return 'Saute puis plonge !';
      if(this.x>p.x-this.speed*.22)return 'Glisse vers le bas ↓';
      return 'Prépare-toi à plonger !';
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
      if(!this.flaps){this.bufferUntil=this.time+Math.max(.035,.1-this.metres*.00022);return}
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
      p.breakAt=this.time+cloudLife(this.metres)/this.pace;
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
    if(this.dive && perfect && p.rest && !this.next?.gate){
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
    const dest=this.pads.find(q=>q.n>=p.n+2 && q.kind==='solid' && !q.motion && (!q.gate || q.lane));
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
    // A short recovery still lands on the first reachable pad, before the next hazard.
    const dest=this.pads.find(p=>p.n>this.last.n && !p.broken && (!p.gate || p.lane) &&
      p.kind==='solid' && p.x+p.width*.25>=this.x+10);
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
      if(this.pad.broken || this.x>this.pad.end+Math.max(5,FOOT-this.metres*.04)){
        this.pad=null;
        this.vy=15;
        this.lateUntil=this.time+Math.max(.035,.125-this.metres*.00038);
      }
    }else{
      const before=this.feet;
      const wind=next?.crossing==='wind' && this.x>=this.last.end-22 && this.x<next.x;
      this.vy+= (wind && !this.dive?510:GRAVITY)*dt;
      this.feet+=this.vy*dt;
      if(this.feet<204){this.feet=204;this.vy=Math.max(0,this.vy)}
      if(this.vy>=0) {
        const reach=Math.max(8,FOOT-this.metres*.022);
        const p=this.pads.find(p=>!p.broken && this.x+reach>=p.x && this.x-reach<=p.end &&
          before<=p.y+1.5 && this.feet>=p.y);
        if(p)this.land(p);
        else if(this.feet>Math.max(544,this.last.y+90)){
          this.miss(this.last.broken?'cloud':next?.crossing==='long'?'long':'fall');
          return;
        }
      }
    }
    for(const p of this.pads){
      if(p.gate && p.n>this.warned && p.gate>this.x && p.gate-this.x<1.07*this.speed){
        this.warned=p.n;this.emit(p.lane?'up':'down');
      }
      if(p.gate && Math.abs(p.gate-this.x)<(p.lane?17:28)){
        if(p.lane ? Math.abs(this.feet-p.lane)>p.room : this.feet<p.y-17){
          this.miss(p.crossing);return;
        }
      }
      if(p.spark && Math.abs(p.spark.x-this.x)<37 &&
          Math.hypot(p.spark.x-this.x,p.spark.y-this.feet+39)<35){
        this.miss('spark');return;
      }
    }
    this.collect();
  }
  step(dt=STEP){
    if(this.state!=='running')return;
    this.time+=dt;
    const d=difficulty(this.distance);
    this.pace=d.pace;this.speed=d.speed;this.stage=d.stage;
    this.clock+=dt*this.pace;
    this.cover(1050);
    for(const p of this.pads){
      if(p.motion)p.y=p.base+p.motion*Math.sin(2.1*this.clock+p.phase);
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
      }else this.move(dt*this.pace);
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
