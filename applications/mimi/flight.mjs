import { Flight, X, METRE, STEP, centreRadius } from './flight-engine.mjs?v=4';
import { home, portrait, scenery, crossing, surface, pickup, sprite, ribbon } from './adventure-art.mjs?v=4';
import { wardrobe } from './wardrobe.mjs?v=4';

const $ = id => document.getElementById(id);
const world = $('world');
const ctx = world.getContext('2d',{alpha:false});
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const read = key => { try {return localStorage.getItem(key)} catch {return null} };
const save = (key,n) => { try {localStorage.setItem(key,String(n))} catch {} };
const bestKey = 'mimi-distance-normal';
function savedBest() {
  const value = Number(read(bestKey));
  return Number.isFinite(value) && value>0 ? value : 0;
}
let best = savedBest();
let g = new Flight({emit,best});
let paused = false, previous = 0, accumulated = 0, idle = 0, ended = 0;
let width, height, scale, baseline, offset, dpr;
let noteUntil = 0, shownWings = '', lastScore = -1;
const closet=wardrobe({read,save,draw,best:()=>best,chime});
const metres = distance => Math.floor(distance/METRE) + ' m';
const wing = '<svg aria-hidden="true" viewBox="0 0 22 24"><path d="M3 19C0 7 11 8 19 2Q21 8 13 12L18 11Q18 15 11 16L14 17Q11 22 3 19Z"/></svg>';
const params = new URLSearchParams(location.search);
const inWorld = ['apps','today'].includes(params.get('from')) ||
  document.referrer.startsWith(location.origin+'/');
const exit = inWorld && $('kmGameExit');
if (exit) {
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
// The HUD stays out of the way. Only teach new gestures while they are useful.
let message='';
function note(text,seconds) {
  message=text;
  noteUntil=g.time+seconds;
}
function emit(type) {
  switch(type) {
    case 'up': chime(480,725);break;
    case 'down': chime(510,295);break;
    case 'jump': chime(g.flaps===g.capacity?423:638);break;
    case 'dive': chime(238);break;
    case 'land': vibrate(10);break;
    case 'perfect': chime(680,906);vibrate();break;
    case 'gold': note('Aile bonus !',.95);chime(523,659,784,1047);vibrate(24);break;
    case 'bounce': chime(580,840);break;
    case 'coin': closet.earn();chime(925);break;
    case 'shield': chime(590,863);break;
    case 'flight': chime(523,659,784,1047);break;
    case 'secret': chime(659,784,1047);break;
    case 'glide': note('Prépare-toi !',g.rescue.duration);break;
    case 'spring': chime(370,650,940);vibrate();break;
    case 'protected': chime(659,784);break;
    case 'medal': chime(523,659,784,1047);break;
    case 'rescue': note('Mimi se rattrape !',g.rescue.duration);chime(330,440,660);vibrate(25);break;
    case 'record': chime(587,784,988);break;
    case 'finish':
      ended=performance.now();
      best=Math.max(best,savedBest(),g.distance);
      save(bestKey,best);chime(523,392);vibrate(26);view();break;
  }
}
function view() {
  const mode=paused?'pause':g.state;
  const running=mode==='running';
  $('game').dataset.view=mode;
  $('pause').hidden=$('tools').hidden=$('score').hidden=!running;
  $('card').hidden=$('best').hidden=$('settings').hidden=running;
  $('exit').hidden=running || !exit || !!window.webkit?.messageHandlers?.kmShell || matchMedia('(display-mode:standalone)').matches;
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
    $('subtitle').textContent=g.metres>Math.floor(g.best/METRE)?'Nouveau record !':left<=20?'Encore '+left+' m !':'Joli vol !';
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
  if(!running)draw();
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
    noteUntil=0;message='';lastScore=-1;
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
function sky(){
  const scroll=g.distance*scale;
  const blend=g.world?Math.min(1,(g.distance/METRE-g.world*250)/16):1;
  if(blend<1)scenery(ctx,width,height,g.world-1,scroll,1);
  scenery(ctx,width,height,g.world,scroll,blend);
}
function landing(p){
  const px=p.x-g.distance;
  if(px>width/scale||px+p.width<-offset/scale)return;
  surface(ctx,p,px,g.time,centreRadius(p));
}
function drawBird(){
  const t=reduced.matches?0:g.time;
  ctx.save();
  ctx.translate(X,g.feet-34);
  if(g.shield || g.rescue || g.flying) {
    ctx.beginPath();ctx.arc(0,0,42,0,Math.PI*2);
    ctx.fillStyle='#fffef64a';ctx.fill();
    ctx.strokeStyle=g.shield?'#57b8bd':'#ffb576';ctx.lineWidth=2;ctx.stroke();
    if(g.flying){
      ctx.beginPath();ctx.arc(0,0,42,-Math.PI/2,Math.PI*2*(g.flightUntil-g.time)/5-Math.PI/2);
      ctx.strokeStyle='#ffed85';ctx.lineWidth=4;ctx.stroke();
    }
  }
  if(!reduced.matches && !g.pad)ctx.rotate(Math.max(-.16,Math.min(.24,g.vy*.00052)));
  const run=!g.pad||reduced.matches?0:Math.sin(g.clock*19);
  ctx.translate(0,-Math.abs(run)*1.7);
  sprite(ctx,!g.pad,reduced.matches?.18:(g.pad?g.clock*3:t*3.35),closet.active,81);
  ctx.restore();
}
function lesson(){
  if(g.rescue||g.secret||g.flying)return '';
  const bestMetres=g.best/METRE;
  if(g.cue && bestMetres<50)return 'Saute !';
  if(!g.hint)return '';
  if(g.pad?.kind==='cloud' && bestMetres<150 && g.last.n===5)return 'Vite, saute !';
  const p=g.next;
  if(!p)return '';
  if(p.crossing==='storm' && g.metres<320 && bestMetres<340){
    return g.pad?'Saute puis plonge':g.hint.includes('Glisse')?'Glisse vers le bas ↓':'';
  }
  if(p.crossing==='high' && bestMetres<340 && g.metres<260)return g.pad?'Vise le passage':g.hint;
  if(p.crossing==='double' && g.metres<620 && bestMetres<650)return g.pad?'Saute et vole deux fois':g.hint;
  if(p.crossing==='long' && g.metres<90 && bestMetres<120)return g.pad?'Grand saut !':g.hint;
  return '';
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
  const current=lesson() || (g.time<noteUntil?message:'');
  const notice=$('notice');
  if(current && notice.textContent!==current)notice.textContent=current;
  if(notice.hidden !== !current)notice.hidden=!current;
}
function menu(){
  const wide=width>height, t=reduced.matches?0:idle;
  home(ctx,width,height,t);
  const size=wide?Math.min(height*.49,width*.29):Math.min(height*.272,width*.55,256);
  const x=width*(wide?.217:.5);
  const y=height*(wide?.47:.415);
  portrait(ctx,x,y,size,t,closet.active,g.state==='over' && g.metres>Math.floor(g.best/METRE));
}
function draw(){
  if(!scale)return;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  if(paused || g.state!=='running'){menu();return}
  sky();
  ctx.translate(offset,baseline);ctx.scale(scale,scale);
  const showItems=g.state==='running'&&!g.secret&&!g.flying;
  for(let i=0;i<g.pads.length;i++){
    const p=g.pads[i];
    landing(p);
    if(p.x-g.distance>width/scale+400 || !showItems)continue;
    const time=reduced.matches?0:g.time;
    crossing(ctx,p,g.pads[i-1],g.distance,time);
    for(const item of p.items)pickup(ctx,item,g.distance,time);
  }
  if(g.secret)ribbon(ctx,g,width/scale);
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
  } else if(!reduced.matches && !$('closet').open){
    idle+=delta;
    if(Math.floor(idle*30)!==Math.floor((idle-delta)*30))draw();
  }
  requestAnimationFrame(frame);
}
new ResizeObserver(resize).observe(world);
resize();view();
$('play').disabled=false;
requestAnimationFrame(frame);
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
