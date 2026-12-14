import { Flight, X, METRE, STEP, centreRadius } from './flight-engine.mjs?v=6';
import { outfits, scenery, crossing, surface, pickup, sprite, ribbon } from './adventure-art.mjs?v=family-1';
import { bestKey, savedBest, metres } from './flight-record.mjs?v=1';
import { wardrobe } from './wardrobe.mjs?v=family-1';

const $ = id => document.getElementById(id);
const world = $('world');
const ctx = world.getContext('2d',{alpha:false});
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const load = name => {
  const img = new Image();
  img.src = 'assets/mimi-' + name + '.webp';
  img.addEventListener('load', () => draw());
  return img;
};
const background = load('world-parallax-background');
const run = load('waddle-cycle-8f');
const fly = load('flight-cycle-8f');
const read = key => { try {return localStorage.getItem(key)} catch {return null} };
const save = (key,n) => { try {localStorage.setItem(key,String(n))} catch {} };
let best = savedBest();
let g = new Flight({emit,best});
let paused = false, previous = 0, accumulated = 0, idle = 0, ended = 0;
let width, height, scale, baseline, offset, dpr;
let particles = [], noteUntil = 0, shownWings = '', lastScore = -1;
const closet=wardrobe({sheet:fly,read,save,draw,best:()=>best,chime});
const wing = '<svg aria-hidden="true" viewBox="0 0 22 24"><path d="M3 19C0 7 11 8 19 2Q21 8 13 12L18 11Q18 15 11 16L14 17Q11 22 3 19Z"/></svg>';
const params = new URLSearchParams(location.search);
const inWorld = ['apps','today'].includes(params.get('from')) ||
  document.referrer.startsWith(location.origin+'/');
const exit = inWorld && $('kmGameExit');
const fromRoom = params.get('from') === 'mon-mimi';
if (fromRoom) {
  const room = new URL('/mon-mimi/', location.origin);
  room.searchParams.set('from', params.get('roomFrom') === 'apps' ? 'apps' : 'today');
  for (const key of ['guest', 'preview']) {
    if (params.get(key) === '1') room.searchParams.set(key, '1');
  }
  const theme = params.get('theme');
  if (theme === 'boy' || theme === 'girl') room.searchParams.set('theme', theme);
  $('exit').href = room.href;
  $('exit').setAttribute('aria-label', 'Retour à Mon Mimi');
  $('exit').querySelector('span').textContent = 'Mon Mimi';
} else if (exit) {
  $('exit').href=exit.href;
  $('exit').setAttribute('aria-label',exit.getAttribute('aria-label'));
}
let sound = read('mimi-sound')!=='off', buzz = (read('mimi-fly-buzz') ?? read('mimi-buzz'))!=='off', audio;
function haptics() {
  try {return (window.Capacitor || parent.Capacitor)?.Plugins?.Haptics} catch {return null}
}
function vibrate(ms=12){
  if(!buzz) return;
  try {
    const device = haptics();
    if(device) device.impact({style:ms>20?'MEDIUM':'LIGHT'}).catch(()=>{});
    else navigator.vibrate?.(ms);
  } catch {}
}
function enableAudio() {
  if(!sound) return;
  try {
    audio ??= new (window.AudioContext||window.webkitAudioContext)();
    if(audio.state!=='running') audio.resume().catch(()=>{});
  } catch {}
}
function chime(...tones) {
  if(!sound || !audio) return;
  tones.forEach((hz,i)=>{
    const start=audio.currentTime+i*.078;
    const oscillator=audio.createOscillator(), gain=audio.createGain();
    oscillator.type='sine';
    oscillator.frequency.setValueAtTime(hz,start);
    oscillator.frequency.exponentialRampToValueAtTime(hz*1.14,start+.085);
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.exponentialRampToValueAtTime(.06,start+.009);
    gain.gain.exponentialRampToValueAtTime(.0001,start+.12);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start+.13);
  });
}
function settings(){
  $('sound').setAttribute('aria-pressed',String(sound));
  $('buzz').hidden = !navigator.vibrate && !haptics();
  $('buzz').setAttribute('aria-pressed',String(buzz));
}
$('sound').onclick=()=>{
  sound=!sound;save('mimi-sound',sound?'on':'off');
  enableAudio();chime(570,780);settings();
};
$('buzz').onclick=()=>{
  buzz=!buzz;save('mimi-fly-buzz',buzz?'on':'off');
  vibrate(24);settings();
};
let message='',kindShown='';
function note(text,kind,seconds=1.05) {
  message=text;kindShown=kind;
  $('notice').textContent=text;
  $('notice').dataset.kind=kind;
  $('notice').hidden=false;
  noteUntil=g.time+seconds;
}
function burst(count, color) {
  if(reduced.matches) return;
  for(let i=0;i<count;i++){
    particles.push({x:g.x+(Math.random()-.5)*36,y:g.feet-10,t:g.time,
      dx:(Math.random()-.35)*175,dy:-50-Math.random()*130,color:i%2?color:'#fffdf5'});
  }
}
function emit(type) {
  switch(type) {
    case 'up': chime(480,725);break;
    case 'down': chime(510,295);break;
    case 'jump': chime(g.flaps===g.capacity?423:638);break;
    case 'dive': chime(238);break;
    case 'land': vibrate(10);break;
    case 'perfect':
      burst(3,'#ffd546');chime(680,906);vibrate();break;
    case 'gold':
      note('Aile bonus !',type,1.3);burst(5,'#ffce46');chime(523,659,784,1047);vibrate(24);break;
    case 'bounce': chime(580,840);break;
    case 'coin':
      closet.earn();chime(925);break;
    case 'shield':
      note('Bouclier !',type);burst(5,'#8de6ed');chime(590,863);break;
    case 'flight':
      note('Super vol · 5 s',type);burst(5,'#ffd23e');chime(523,659,784,1047);break;
    case 'secret':
      note('Passage secret !',type);burst(5,'#ffa9df');chime(659,784,1047);break;
    case 'glide':
      note('Prépare-toi !',type,g.rescue.duration);break;
    case 'spring': burst(5,'#93ffda');chime(370,650,940);vibrate();break;
    case 'protected':
      note('Bouclier utilisé !','shield',g.rescue.duration);chime(659,784);break;
    case 'world': break;
    case 'medal':
      note('★  '+g.medal+' m !',type,.9);
      burst(5,'#ffce46');chime(523,659,784,1047);break;
    case 'rescue':
      note('Mimi se rattrape !',type,g.rescue.duration+.25);chime(330,440,660);vibrate(25);break;
    case 'record':
      if(g.state==='running' && !g.rescue && (kindShown!=='medal'||g.time>=noteUntil)) {
        note('Record battu !',type,1.25);burst(5,'#ffce46');chime(587,784,988);
      }
      break;
    case 'finish': {
      ended=performance.now();
      best=Math.max(best,savedBest(),g.distance);
      // Only a completed flight from the room feeds that child's play meter.
      const profile=window.KMActivityProgress;
      if(fromRoom && profile?.scope && profile.isCurrent()){
        save('kmw.monmimi.profile:'+profile.scope+':care.play.v1', Date.now());
      }
      save(bestKey,best);chime(523,392);vibrate(26);view();break;
    }
  }
}
function view() {
  const mode=paused?'pause':g.state;
  const running=mode==='running';
  $('game').dataset.view=mode;
  $('pause').hidden=$('tools').hidden=$('score').hidden=!running;
  $('card').hidden=$('best').hidden=$('settings').hidden=running;
  // The iOS app supplies its own back control above the game.
  $('exit').hidden=running || !!window.webkit?.messageHandlers?.kmShell ||
    (!fromRoom && (!exit || matchMedia('(display-mode:standalone)').matches));
  $('notice').hidden=!running || g.time>=noteUntil;
  $('record').textContent=metres(best);
  if(running) {
    lastScore=-1;
    hud();
    world.focus({preventScroll:true});
  } else if(mode==='pause') {
    $('heading').textContent='Pause';
    $('subtitle').textContent=metres(g.distance)+(g.coins?' · '+g.coins+(g.coins>1?' pièces':' pièce'):'');
    $('play').querySelector('span').textContent='Reprendre';
    $('tip').textContent='Glisse vers le bas pour plonger.';
  } else if(mode==='over') {
    const left=Math.floor(best/METRE)+1-g.metres;
    $('heading').textContent=metres(g.distance);
    $('subtitle').textContent=g.metres>Math.floor(g.best/METRE)?'Nouveau record !':left<=20?'À '+left+' m du prochain record !':'Joli vol !';
    $('play').querySelector('span').textContent='Rejouer';
    const tips={
      cloud:'Saute avant que le nuage disparaisse !',
      spark:'Saute au-dessus des éclairs !',
      high:'Touche au sommet pour passer entre les nuages.',
      double:'Bats deux fois des ailes pour monter plus haut.',
      storm:'Glisse vers le bas pour passer sous l’orage.',
      long:'Touche encore en haut du saut !'
    };
    $('tip').textContent=tips[g.cause] || (g.metres<65?'Saute juste avant le bord.':
      g.metres<250?'Vole dans l’anneau arc-en-ciel !':'Trois centres de suite donnent une aile bonus.');
    if(g.coins)$('subtitle').textContent+='  ·  +'+g.coins+(g.coins===1?' pièce':' pièces');
  }
  settings();
  previous=accumulated=0;
}
function play(){
  if($('closet').open)return;
  pointer=null;
  if(g.state==='over' && performance.now()-ended<280) return;
  enableAudio();
  if(paused) paused=false;
  else {
    best=Math.max(best,savedBest());
    g=new Flight({emit,best});
    particles=[];noteUntil=0;lastScore=-1;
    g.tap();
  }
  view();
}
function pause(){
  if(g.state!=='running'||paused) return;
  paused=true;
  pointer=null;
  view();
}
$('pause').onclick=pause;
$('play').onclick=play;
addEventListener('pagehide',pause);
addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
addEventListener('message',e=>{
  if(parent!==window && e.source===parent && e.origin===location.origin && e.data?.type==='mimi-fly-replay') {
    paused=false;ended=0;play();
  }
});
let pointer=null;
world.addEventListener('pointerdown',e=>{
  if(!e.isPrimary || e.button!==0 || paused) return;
  e.preventDefault();
  if(g.state==='ready'){play();return}
  if(g.state!=='running' || g.rescue) return;
  world.setPointerCapture(e.pointerId);
  pointer={id:e.pointerId,y:e.clientY,air:!g.pad && g.time>=g.lateUntil};
  if(!pointer.air)g.tap();
});
world.addEventListener('pointermove',e=>{
  if(!paused && pointer?.id===e.pointerId && e.clientY-pointer.y>Math.max(20,25*scale)){
    g.plunge();pointer=null;
  }
});
world.addEventListener('pointerup',e=>{
  if(pointer?.id!==e.pointerId) return;
  if(!paused && pointer.air) {
    if(e.clientY-pointer.y>Math.max(20,25*scale)) g.plunge();
    else g.tap();
  }
  pointer=null;
});
world.addEventListener('lostpointercapture',()=>{pointer=null});
addEventListener('keydown',e=>{
  if($('closet').open)return;
  if(e.code==='Escape'||e.code==='KeyP'){
    if(!e.repeat) paused?play():pause();
    return;
  }
  if(!['Space','ArrowUp','ArrowDown'].includes(e.code))return;
  if(e.code==='Space' && e.target.closest?.('button,a'))return;
  e.preventDefault();
  if(e.repeat) return;
  if(e.code==='ArrowDown'){if(!paused)g.plunge();return}
  if(paused || g.state!=='running')play();
  else g.tap();
});

function resize(){
  width=world.clientWidth;height=world.clientHeight;
  dpr=Math.min(2,window.devicePixelRatio || 1);
  world.width=Math.round(width*dpr);world.height=Math.round(height*dpr);
  const wide=width>height;
  scale=Math.min(width/360,height/(wide?500:640));
  baseline=height*.765-486*scale;
  offset=wide?Math.max(0,width*.17-X*scale):0;
  g.cover(width/scale);
  draw();
}
const colors=['#f9aac9','#a3e4d3','#ffcf9c','#c9bbff'];
function sky(){
  const span=Math.max(height*1.5,width);
  const scroll=g.distance*.075*scale;
  if(background.naturalWidth){
    for(let i=Math.floor(scroll/span);i*span-scroll<width;i++){
      ctx.save();
      ctx.translate(Math.floor(i*span-scroll)+(i%2?span:0),0);
      if(i%2)ctx.scale(-1,1);
      ctx.drawImage(background,0,0,span+1,span/1.5);
      ctx.restore();
    }
  } else {ctx.fillStyle='#d5b6fb';ctx.fillRect(0,0,width,height)}
  const time=reduced.matches?0:g.state==='ready'?idle:g.time;
  const blend=g.world?Math.min(1,(g.distance/METRE-g.world*250)/16):1;
  const familySky=outfits[closet.active].sky;
  const stage=index=>familySky && index%2===0 ? familySky : index%6;
  if(blend<1)scenery(ctx,width,height,stage(g.world-1),scroll,time,1-blend);
  scenery(ctx,width,height,stage(g.world),scroll,time,blend);
  // Soften the scenery directly behind the flight path. Leave the sprites untouched.
  if(g.state==='running'){
    const mist=ctx.createLinearGradient(0,height*.31,0,height);
    mist.addColorStop(0,'#fff7fa00');
    mist.addColorStop(.59,'#fff7fa45');
    mist.addColorStop(1,'#fff7fa12');
    ctx.fillStyle=mist;ctx.fillRect(0,0,width,height);
  }
}
function rounded(x,y,w,h,r,fill,line=2){
  ctx.beginPath();
  if(ctx.roundRect) ctx.roundRect(x,y,w,h,r);
  else {
    ctx.moveTo(x+r,y);
    ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
    ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
  }
  ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle='#352134';ctx.lineWidth=line;ctx.stroke();
}
function star(x,y,r,fill){
  ctx.fillStyle=fill;ctx.beginPath();
  for(let i=0;i<8;i++){
    const angle=Math.PI*i/4, len=i%2?r*.38:r;
    ctx.lineTo(x+Math.sin(angle)*len,y-Math.cos(angle)*len);
  }
  ctx.closePath();ctx.fill();
}
function platform(p){
  const px=p.x-g.distance;
  if(px>width/scale||px+p.width<-offset/scale)return;
  if(p.kind==='cloud'){surface(ctx,p,px,g.time);return}
  const color=p.kind==='spring'?'#86edc1':colors[p.n%colors.length];
  const r=centreRadius(p), mid=px+p.width/2;
  const y=p.y;
  rounded(px,y,p.width,23,9,color,3);
  ctx.fillStyle='#fff7';ctx.fillRect(px+6,y+2,p.width-12,3);
  rounded(mid-r,y-2,r*2,13,6,'#ffe390',1.8);
  star(mid,y+4.5,5,'#fff');
  surface(ctx,p,px,g.time);
}
function dotShield(t){
  ctx.beginPath();ctx.arc(0,0,44+Math.sin(t*4),0,Math.PI*2);
  ctx.strokeStyle='#356b93';ctx.lineWidth=5;ctx.stroke();
  ctx.strokeStyle='#bafaf8';ctx.lineWidth=3;ctx.stroke();
  ctx.fillStyle='#98ffff38';ctx.fill();
  star(-32,-26,9,'white');
}
function drawBird(){
  if(g.state==='over'){
    if(fly.naturalWidth){
      const x=width>height?X:(width/2-offset)/scale;
      const y=(height*.74-baseline)/scale;
      ctx.save();ctx.translate(x,y);sprite(ctx,fly,true,2,closet.active,86);ctx.restore();
      star(x-45,y-12,9,'#fff7b2');
      star(x+41,y+7,7,'white');
    }
    return;
  }
  const resting=g.state==='ready';
  const clock=resting?idle:g.time, t=clock*(resting?6:11);
  const sheet=g.pad?run:fly;
  const frame=resting && reduced.matches?0:Math.floor(t)%8;
  ctx.save();
  ctx.translate(X,g.feet-40);
  if(g.shield){
    dotShield(clock);
  }
  if(g.flying || g.secret){
    for(let i=0;i<5;i++){
      ctx.strokeStyle=['#fd90c8','#ffd778','#fff4ba','#79f3c1','#bba8ff'][i];
      ctx.lineWidth=5;ctx.beginPath();
      for(let j=0;j<=12;j++)ctx.lineTo(-j*10,(i-2)*4.6+7*Math.sin(clock*5-j*.35));
      ctx.stroke();
    }
    if(g.flying){
      ctx.beginPath();ctx.arc(0,0,45,-Math.PI/2,Math.PI*2*(g.flightUntil-g.time)/5-Math.PI/2);
      ctx.strokeStyle='#ffea69';ctx.lineWidth=4;ctx.stroke();
    }
  }
  if(g.gold || g.rescue){
    const glow=ctx.createRadialGradient(0,0,3,0,0,53);
    glow.addColorStop(0,g.gold?'#fff764':'#ffb6d6');glow.addColorStop(1,'#ffffff00');
    ctx.fillStyle=glow;ctx.fillRect(-53,-53,106,106);
  }
  if(!reduced.matches){
    if(!g.pad)ctx.rotate(Math.max(-.22,Math.min(.4,g.vy*.00065)));
    const squash=Math.max(0,1-(g.time-g.landAt)/.14);
    ctx.translate(0,5*squash);ctx.scale(1+.1*squash,1-.125*squash);
  }
  sprite(ctx,sheet,!g.pad,frame,closet.active);
  ctx.restore();
}
function hud(){
  if(paused || g.state!=='running')return;
  if(lastScore!==g.metres){
    $('score').textContent=metres(g.distance);
    lastScore=g.metres;
  }
  const key=[g.heart,g.flaps,g.capacity].join('/');
  if(key!==shownWings){
    shownWings=key;
    $('heart').classList.toggle('empty',!g.heart);
    $('heart').setAttribute('aria-label',g.heart?'Un cœur de secours':'Cœur utilisé');
    const wings=$('wings'), count=Math.max(g.capacity,g.flaps);
    wings.innerHTML=wing.repeat(count);
    wings.classList.toggle('gold',count>2);
    wings.setAttribute('aria-label',g.flaps+' battements disponibles');
    [...wings.children].forEach((el,i)=>el.classList.toggle('used',i>=g.flaps));
  }
  // One short cue at a time. Experienced players can follow the arrows.
  const hint=g.cue && g.best<70*METRE?'Saute !':
    (g.metres<300 || g.next?.crossing==='double' && g.metres<600)?g.hint:'';
  const current=hint || (g.time<noteUntil?message:'');
  const notice=$('notice');
  if(current && notice.textContent!==current){
    notice.textContent=current;
    notice.dataset.kind=hint?'hint':kindShown;
  }
  if(notice.hidden !== !current) notice.hidden=!current;
}
function draw(){
  if(!scale)return;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  sky();
  ctx.translate(offset,baseline);ctx.scale(scale,scale);
  const showItems=g.state==='running'&&!g.secret&&!g.flying;
  for(let i=0;i<g.pads.length;i++){
    const p=g.pads[i];
    platform(p);
    if(p.x-g.distance>width/scale+400 || !showItems)continue;
    const time=reduced.matches?0:g.time;
    crossing(ctx,p,g.pads[i-1],g.distance,time);
    for(const item of p.items)pickup(ctx,item,g.distance,time);
  }
  if(g.secret)ribbon(ctx,g,width/scale);
  particles=particles.filter(p=>g.time-p.t<.51);
  for(const p of particles){
    const t=g.time-p.t;
    star(p.x-g.distance+p.dx*t,p.y+p.dy*t+250*t*t,6*(1-t/.51),p.color);
  }
  drawBird();hud();
}
function frame(now){
  const delta=previous?Math.min(.10,(now-previous)/1000):0;
  previous=now;
  if(!paused && g.state==='running'){
    accumulated+=delta;
    while(accumulated>=STEP && g.state==='running'){
      accumulated-=STEP;
      g.step();
    }
    g.cover(width/scale);
    draw();
  } else if(g.state==='ready' && !reduced.matches){
    idle+=delta;
    if(Math.floor(idle*6)!==Math.floor((idle-delta)*6))draw();
  }
  requestAnimationFrame(frame);
}
new ResizeObserver(resize).observe(world);
resize();view();
$('play').disabled=false;
requestAnimationFrame(frame);
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
