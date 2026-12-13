(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[974],{1567:(e,t,l)=>{"use strict";l.r(t),l.d(t,{default:()=>w});var a=l(2595),i=l(7347),r=l(6115),n=l(118);let s="#fffaf1",o="#161311",f="#ef80ad",c="#91c9b6",d="#f7c76d",h=["ا","ب","ت","ث","ج","ح","خ","د","ذ","ر","ز","س","ش","ص","ض","ط","ظ","ع","غ","ف","ق","ك","ل","م","ن","ه","و","ي"];let buzzOn=true;
try{buzzOn=localStorage.getItem("mimi-buzz")!=="off"}catch{}
function bridge(){
 try{if(r.Ii.isNativePlatform() && r.Ii.isPluginAvailable("Haptics"))return n.dn;
 const host=window.top?.Capacitor;
 if(host?.isNativePlatform?.()&&host.isPluginAvailable?.("Haptics"))return host.Plugins?.Haptics;
 }catch{}
}
function pulse(method,options,pattern){
 if(!buzzOn)return;
 const fallback=()=>{try{if(buzzOn)navigator.vibrate?.(pattern)}catch{}};
 try{const plugin=bridge();if(plugin)Promise.resolve(plugin[method](options)).catch(fallback);else fallback()}catch{fallback()}
}
function u(style,t){pulse("impact",{style},t)}
function m(type,t){pulse("notification",{type},t)}
// Persistence is optional, especially in embedded and private browsers.
const flightStore = {
 get(key){try{return window.localStorage.getItem(key)}catch{return null}},
 put(key,value){try{window.localStorage.setItem(key,value)}catch{}}
};
function g(e){return"normal"===e?"mimi-fly-best":"mimi-fly-best-letters"}function p(e){return"normal"===e?"mimi-fly-high-scores":"mimi-fly-high-scores-letters"}function x(e,t){try{let l=JSON.parse(window.localStorage.getItem(p(t))??"[]"),a=Array.isArray(l)?l.filter(e=>Number.isFinite(e)&&e>=0):[];return[...new Set(e>0?[...a,e]:a)].sort((e,t)=>t-e).slice(0,5)}catch{return e>0?[e]:[]}}function y(e,t=[],l="normal"){let a=function(){let e=new Date().toISOString().slice(0,10),t=0;try{let l=JSON.parse(window.localStorage.getItem("mimi-fly-daily")??"{}");l?.key===e&&Number.isFinite(l?.attempts)&&(t=Math.min(3,Math.max(0,l.attempts)))}catch{}let l=[...e].reduce((e,t)=>31*e+t.charCodeAt(0),17);return{key:e,attempts:t,dailySeed:l}}(),i=function(){try{let e=JSON.parse(window.localStorage.getItem("mimi-fly-alphabet")??"{}");return{index:Number.isInteger(e?.index)&&h[e.index]?e.index:0,rounds:Number.isSafeInteger(e?.rounds)&&e.rounds>0?e.rounds:0}}catch{return{index:0,rounds:0}}}();return{status:"ready",mode:l,y:424,previousY:424,velocityY:0,grounded:!0,score:0,best:e,distance:0,flag:Number(flightStore.get("mimi-distance-"+l))||0,peak:20,...{platforms:[{x:-40,y:486,baseY:486,width:330},{x:360,y:448,baseY:448,width:210},{x:645,y:492,baseY:492,width:235},{x:955,y:408,baseY:408,width:220}]},particles:[],boostZones:[],letterPickups:"letters"===l?[{x:430,y:390,letter:h[i.index],collected:!1,phase:0}]:[],alphabetIndex:i.index,alphabetRounds:i.rounds,collectedCount:0,allowDecoy:false,edgeUntil:0,letterSpawnDelay:.75,section:4,timeLeft:20,timerDangerAlerted:!1,endReason:"fall",landings:0,perfectStreak:0,bonus:0,time:0,flapsRemaining:2,wingTier:0,highScores:t,lastRank:-1,rushTime:0,rushBonus:0,lastCountdownTier:0,recordGap:0,dailyKey:a.key,dailyAttempts:a.attempts,dailySeed:a.dailySeed,lastFrame:performance.now(),flap:0,land:0,shake:0,flash:0,callout:"",calloutLife:0}}function b(e,t,l,a,i,r=1){for(let n=0;n<i;n+=1){let s=2*Math.PI*n/i+.5*Math.random();e.particles.push({x:t,y:l,vx:Math.cos(s)*(26+50*Math.random())*r,vy:Math.sin(s)*(26+50*Math.random())*r,life:.35+.3*Math.random(),color:a,size:2+3*Math.random()})}}function S(e,t){return 118+Math.min(Math.max(e/70,.524*t),262)}function M(e){return Math.min(.14*e.width,26)}// Canvas adapter for the iPhone immersive presentation. Physics remain in the
// original 360 × 640 world; extra screen space reveals more sky and terrain.
function createMimiViewport(canvas, context) {
  const viewport = { immersive: false, width: 360, height: 640, worldY: 0, worldX: 0, hudY: 0 };
  function resize() {
    viewport.immersive = document.documentElement.classList.contains('km-mimi');
    const bounds = canvas.getBoundingClientRect();
    const scale = viewport.immersive ? Math.min(bounds.width / 360, bounds.height / 640) : bounds.width / 360;
    if (!(scale > 0)) return;
    const density = Math.min(devicePixelRatio || 1, 2);
    viewport.width = viewport.immersive ? bounds.width / scale : 360;
    viewport.height = viewport.immersive ? bounds.height / scale : 640;
    viewport.worldY = (viewport.height - 640) / 2;
    viewport.worldX = viewport.immersive ? (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--km-safe-left')) || 0) / scale : 0;
    viewport.hudY = viewport.immersive ? Math.max(((parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--km-safe-top')) || 0) + 68) / scale, viewport.worldY) : 0;
    canvas.width = Math.round(viewport.width * scale * density);
    canvas.height = Math.round(viewport.height * scale * density);
    context.setTransform(scale * density, 0, 0, scale * density, 0, 0);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  window.addEventListener('resize', resize);
  resize();
  viewport.dispose = () => { observer.disconnect(); window.removeEventListener('resize', resize); };
  viewport.begin = (distance, image) => {
    context.fillStyle = '#fffaf1';
    context.fillRect(-10, -10, viewport.width + 20, viewport.height + 20);
    if (image?.complete && image.naturalWidth > 0) {
      const tileHeight = viewport.height + 20;
      const tileWidth = image.naturalWidth * tileHeight / image.naturalHeight;
      const offset = (distance * .075) % (tileWidth * 2);
      for (let index = -1; index * tileWidth - offset < viewport.width + 10; index++) {
        context.save();
        context.translate(index * tileWidth - offset, -10);
        if (Math.abs(index % 2) === 1) { context.translate(tileWidth, 0); context.scale(-1, 1); }
        context.drawImage(image, 0, 0, tileWidth, tileHeight);
        context.restore();
      }
    }
  };
  return viewport;
}

function letterName(glyph){
 return window.ReadArabic?.letters?.[h.indexOf(glyph)]?.[1] || glyph;
}
function drawButton(ctx,top,title) {
 ctx.save();
 ctx.beginPath();ctx.roundRect(67,top+3,226,44,16);
 ctx.fillStyle="#533650";ctx.fill();
 ctx.beginPath();ctx.roundRect(67,top,226,44,16);
 ctx.fillStyle="#f8b8cf";ctx.fill();
 ctx.lineWidth=2;ctx.strokeStyle="#533650";ctx.stroke();
 ctx.fillStyle="#40223a";ctx.textAlign="center";ctx.font="900 16px Arial, sans-serif";
 ctx.fillText(title,180,top+28);
 ctx.restore();
}
function drawStart(ctx,game,viewport) {
 const letters=game.mode==="letters";
 ctx.save();
 // Wide, short phones have room to enlarge the instructions horizontally.
 if(viewport.immersive && viewport.height<=641 && viewport.width>640){
   ctx.translate(180,286);ctx.scale(1.34,1.34);ctx.translate(-180,-286);
 }
 ctx.fillStyle="rgba(255,250,241,0.96)";
 ctx.beginPath();ctx.roundRect(31,184,298,211,18);ctx.fill();
 ctx.strokeStyle=o;ctx.lineWidth=2.2;ctx.stroke();
 ctx.fillStyle=o;ctx.textAlign="center";ctx.font="900 35px Arial, sans-serif";
 ctx.fillText("MIMI FLY",180,231);
 ctx.font="800 13px Arial, sans-serif";ctx.fillStyle="#a13561";
 ctx.fillText(letters?"MODE LETTRES · 20 SECONDES":"MODE NORMAL · SCORE INFINI",180,255);
 drawButton(ctx,271,"TOUCHE POUR PARTIR");
 ctx.font="700 14px Arial, sans-serif";ctx.fillStyle="#584754";
 ctx.fillText("Touche pour sauter et voler.",180,347);
 ctx.fillText(letters?"Bonne lettre +5 s  ·  Erreur −2 s":"Glisse vers le bas pour plonger.",180,370);
 ctx.restore();
}
function drawTimer(ctx,game) {
 const seconds=Math.ceil(game.timeLeft);
 const color=game.timeLeft<=5?"#a5274a":"#136553";
 ctx.save();
 ctx.fillStyle="#fffaf1";ctx.beginPath();ctx.roundRect(228,2,114,54,18);ctx.fill();
 ctx.fillStyle="#e1cfdb";ctx.fillRect(287,12,1.5,34);
 ctx.fillStyle=color;ctx.font="bold 19px Arial";ctx.fillText(seconds+" s",258,36,52);
 ctx.restore();
}
function drawFeedback(ctx,game,viewport) {
 if(game.calloutLife<=0 || !game.callout)return;
 ctx.save();
 if(!viewport.immersive && game.mode==="letters")ctx.translate(0,49);
 ctx.globalAlpha=Math.min(1,game.calloutLife*5);
 ctx.font="800 16px Arial, sans-serif";
 const width=Math.min(278,ctx.measureText(game.callout).width+28);
 ctx.fillStyle="#fffaf1";ctx.beginPath();ctx.roundRect(180-width/2,80,width,33,15);ctx.fill();
 ctx.strokeStyle="#6c4761";ctx.lineWidth=1.5;ctx.stroke();
 ctx.fillStyle="#493543";ctx.fillText(game.callout,180,102,width-16);
 ctx.restore();
}
function dive(game){
 if(game?.status==="running"&&!game.grounded){if(!game.dive)u(n.kn.Light,16);game.edgeUntil=0;game.dive=true;game.velocityY=610;game.flap=0}
}
function w(){const [buzz,setBuzz]=i.useState(null);i.useEffect(()=>{if(bridge()||typeof navigator.vibrate==="function")setBuzz(buzzOn)},[]);let e=(0,i.useRef)(null),t=(0,i.useRef)(null),l=(0,i.useRef)(null),r=(0,i.useRef)(null),w=(0,i.useRef)(null),T=(0,i.useRef)(null),[A,v]=(0,i.useState)("ready"),[k,I]=(0,i.useState)("normal"),[R,P]=(0,i.useState)(0),[L,E]=(0,i.useState)(0),N=(0,i.useCallback)((e,t=.045,l="sine")=>{try{let a=window.AudioContext||window.webkitAudioContext;if(!a)return;let i=T.current??new a;T.current=i;let r=i.createOscillator(),n=i.createGain();r.type=l,r.frequency.value=e,n.gain.setValueAtTime(.035,i.currentTime),n.gain.exponentialRampToValueAtTime(1e-4,i.currentTime+t),r.connect(n).connect(i.destination),r.start(),r.stop(i.currentTime+t)}catch{}},[]),O=(0,i.useCallback)((e=!1,l=k)=>{let a=Number(flightStore.get(g(l)))||0,i=y(a,x(a,l),l);e&&(i.status="running"),t.current=i,v(i.status),P(0),E(a)},[k]),C=(0,i.useCallback)(e=>{I(e),O(!1,e),N("letters"===e?620:440,.06,"triangle")},[O,N]),Y=(0,i.useCallback)(()=>{
 let e=t.current;
 if(!e)return;
 if(e.status==="over"){O(false);e=t.current}
 if(e.status==="ready"){e.status="running";v("running")}
 // A late tap within 120 ms of walking off an edge still counts as a jump.
 const l=e.grounded || e.time<e.edgeUntil;
 e.edgeUntil=0;
 if(l&&(e.flapsRemaining=2+e.wingTier),!l){if(e.flapsRemaining<=0)return void N(170,.025,"triangle");e.flapsRemaining-=1}e.dive=false;e.grounded=!1;let a=Math.min(e.distance/6200,1);e.velocityY=l?-(326+10*a):Math.max(e.velocityY-(112+10*a),-(370+10*a)),e.flap=.15,b(e,92,e.y+35,e.section%2==0?f:c,l?5:3,.75),N(l?390:540,.04,"triangle"),u(n.kn.Light,6)},[O,N]);return(0,i.useEffect)(()=>{let e;if(!t.current){let l=Number(flightStore.get(g("normal")))||0;t.current=y(l,x(l,"normal"),"normal"),e=window.setTimeout(()=>E(l),0)}navigator.serviceWorker?.register("/applications/mimi/sw.js").catch(()=>void 0);let a=new Image;a.src="/applications/mimi/assets/mimi-flight-cycle-8f.webp",l.current=a;let i=new Image;i.src="/applications/mimi/assets/mimi-waddle-cycle-8f.webp",r.current=i;let n=new Image;n.src="/applications/mimi/assets/mimi-world-parallax-background.webp",w.current=n;let s=e=>{if(e.repeat||e.target?.closest?.("button,a"))return;if(e.code==="ArrowDown"){e.preventDefault();dive(t.current)}("Space"===e.code||"ArrowUp"===e.code)&&(e.preventDefault(),Y())};return window.addEventListener("keydown",s),()=>{void 0!==e&&window.clearTimeout(e),window.removeEventListener("keydown",s)}},[Y]),(0,i.useEffect)(()=>{let a=e.current,i=a?.getContext("2d");if(!a||!i)return;const viewport=createMimiViewport(a,i);let y=0,T=(e,t="fall")=>{"over"!==e.status&&(flightStore.put("mimi-distance-"+e.mode,String(Math.max(e.flag,e.distance))),e.status="over",e.shake=.3,e.flash=.18,e.endReason=t,e.newRecord=e.score>e.best,e.recordGap=Math.max(0,e.best-e.score),e.best=Math.max(e.best,e.score),b(e,105,e.y+28,o,16,1.4),e.highScores=[...new Set([...e.highScores,e.score])].sort((e,t)=>t-e).slice(0,5),e.lastRank=e.highScores.indexOf(e.score),flightStore.put(g(e.mode),String(e.best)),E(e.best),v("over"),flightStore.put(p(e.mode),JSON.stringify(e.highScores)),e.dailyAttempts<3&&(e.dailyAttempts+=1,flightStore.put("mimi-fly-daily",JSON.stringify({key:e.dailyKey,attempts:e.dailyAttempts}))),N(135,.2,"sawtooth"),m(n._n.Error,[35,25,55]))},A=e=>{const frameTime=e;let a=t.current;if(a){let t=Math.min((e-a.lastFrame)/1e3,.034);a.lastFrame=e,((e,t)=>{for(let l of(e.flap=Math.max(0,e.flap-t),e.land=Math.max(0,e.land-t),e.shake=Math.max(0,e.shake-t),e.flash=Math.max(0,e.flash-t),e.calloutLife=Math.max(0,e.calloutLife-t),e.rushTime=Math.max(0,e.rushTime-t),e.particles))l.life-=t,l.x+=l.vx*t,l.y+=l.vy*t,l.vy+=110*t;if(e.particles=e.particles.filter(e=>e.life>0),"running"!==e.status)return;if(e.time+=t,"letters"===e.mode){if(e.timeLeft=Math.max(0,e.timeLeft-t),e.timeLeft<=0)return T(e,"time");e.timeLeft<=5&&!e.timerDangerAlerted&&(e.timerDangerAlerted=!0,e.callout="PLUS QUE 5 SECONDES !",e.calloutLife=1.15,m(n._n.Warning,[18,25,18]))}let l=S(e.distance,e.score)*(e.rushTime>0?1.12:1);if(e.fastUntil>e.time) l*=1.32;
e.distance+=l*t;
if(e.flag && !e.passed && e.distance>e.flag){
 e.passed=true;m(n._n.Success,[22,45,38]); N(988,.18); b(e,102,233,d,12);
}
e.rushTime>0&&(e.rushBonus+=l*t/45);let a=Math.floor(e.distance/45)+e.bonus+Math.floor(e.rushBonus),i=e.wingTier+1;a>=100*i-40&&a<100*i&&e.lastCountdownTier<i&&(e.lastCountdownTier=i,e.callout="Bientôt une aile en plus !",e.calloutLife=1.25,N(610,.07,"triangle"));let r=Math.floor(a/100);if(r>e.wingTier){let t=r-e.wingTier;e.wingTier=r,e.flapsRemaining+=t,e.callout=1===t?"AILE +1 !":`AILES +${t} !`,e.calloutLife=1,N(880,.1,"triangle")}for(let i of(a!==e.score&&(e.score=a,P(a)),e.platforms))i.x-=l*t;for(let a of e.boostZones)a.x-=l*t;for(let a of e.letterPickups)a.x-=l*t;for(let t of e.platforms)t.moveAmount&&(t.y=t.baseY+Math.sin(1.35*e.time+(t.movePhase??0))*t.moveAmount);if(e.platforms=e.platforms.filter(e=>e.x+e.width>-50),e.boostZones=e.boostZones.filter(e=>e.x+e.width>-50),e.letterPickups=e.letterPickups.filter(e=>!e.collected&&e.x>-45),"letters"===e.mode)if(0===e.letterPickups.length){if(e.letterSpawnDelay-=t,e.letterSpawnDelay<=0){
 // Aim at the surface below the pickup, not the next high platform beyond it.
 const platform=e.platforms.find(p=>!p.upper && p.x+p.width>=402)??e.platforms.at(-1);
 const wave=Math.abs(Math.sin(17.31*e.section+2.7*e.time+5.9*e.alphabetIndex));
 const decoy=e.collectedCount>=2 && e.allowDecoy && wave<.4;
 const index=decoy?(e.alphabetIndex+3+Math.floor(23*wave))%h.length:e.alphabetIndex;
 e.allowDecoy=false;
 e.letterPickups.push({x:402,y:Math.max(165,Math.min(445,platform.y-82)),letter:h[index],collected:false,phase:wave*Math.PI*2});
 e.letterSpawnDelay=.85;
 }}else e.letterSpawnDelay=.85;
 for(;e.platforms[e.platforms.length-1].x+e.platforms[e.platforms.length-1].width<Math.max(880,viewport.width+300);)!function(e){var t;let l,a,i=e.platforms[e.platforms.length-1],r=i.x+i.width,n=Math.min(e.section/30,1),s=(Math.sin((e.section+1e-4*e.dailySeed)*91.73)+1)*.5,o=Math.max(88,238-92*n-28*s-10*e.wingTier),f=e.section<9?[420,468,505]:[338,382,426,470,512],c=f[(3*e.section+Math.floor(5*s))%f.length],d=c-i.baseY,h=82+18*e.wingTier,u=120+14*e.wingTier;d<-h&&(c=i.baseY-h),d>u&&(c=i.baseY+u);let m=e.wingTier>=2?2:3,g=n>.16&&e.section%m==0?10+16*n+3*Math.min(e.wingTier,4):0,p=Math.min(72+72*n+28*s+34*e.wingTier,(t=c,l=S(e.distance,e.score),a=2+e.wingTier,Math.max(118,Math.min(128+28*a-.42*Math.max(0,i.baseY+(i.moveAmount??0)-(t-g)),235-.14*Math.max(0,l-180)))));// Keep the ground platform last for terrain generation.
if(e.section%4===0){
 o=Math.max(o,205); g=0;
 e.platforms.push({x:r+p+42,y:c-155,baseY:c-155,width:122,upper:true});
}
e.platforms.push({x:r+p,y:c,baseY:c,width:o,movePhase:s*Math.PI*2,moveAmount:g}),e.section>=8&&e.section%6==0&&e.boostZones.push({x:r+.5*p-22,width:44,direction:c<i.baseY?"up":"down",triggered:!1}),e.section+=1}(e);e.previousY=e.y;let s=14+Math.min(6,Math.max(0,l-220)/27);if(e.grounded){e.flapsRemaining=2+e.wingTier;let t=e.platforms.find(t=>129+s>t.x&&82-s<t.x+t.width&&14>Math.abs(e.y+62-t.y));t?e.y=t.y-62:(e.grounded=!1,e.edgeUntil=e.time+.12,e.velocityY=22)}if(!e.grounded){let l=Math.min(e.distance/6200,1);e.velocityY+=(795-18*l)*t,e.y+=e.velocityY*t;let a=e.boostZones.find(t=>134>t.x&&70<t.x+t.width&&e.y+62>120&&e.y<520);if(a&&(a.triggered||(a.triggered=!0,e.callout="up"===a.direction?"PROPULSION ↑":"PLONG\xc9E ↓",e.calloutLife=.72,u(n.kn.Heavy,30)),e.velocityY="up"===a.direction?Math.max(e.velocityY-690*t,-440):Math.min(e.velocityY+620*t,470)),e.velocityY>=0){let t=e.previousY+62,l=e.y+62,a=e.platforms.find(e=>129+s>e.x&&82-s<e.x+e.width&&t<=e.y+10&&l>=e.y-4);if(a){e.edgeUntil=0,e.y=a.y-62,e.velocityY=0,e.grounded=!0,e.flapsRemaining=2+e.wingTier,e.land=.14,e.landings+=1,b(e,102,a.y,e.landings%2==0?f:c,7,.58),N(290+8*Math.min(e.landings,8),.03,"triangle");let t=M(a);
const shortcut=a.upper&&!a.used, bounce=e.dive&&Math.abs(102-a.x-a.width/2)<=t;
if(shortcut){u(n.kn.Heavy,35);a.used=true;e.fastUntil=e.time+1.15;e.bonus+=5;N(880,.12)}
if(e.dive && Math.abs(102-a.x-a.width/2)<=t){
 e.velocityY=-645;e.grounded=false;e.flap=.2;
}
e.dive=false;Math.abs(102-(a.x+a.width/2))<=t?(e.perfectStreak+=1,e.bonus+=2+Math.min(e.perfectStreak,8),e.perfectStreak%5==0?(e.rushTime=5,e.callout="MIMI RUSH !",e.calloutLife=1.2,!shortcut&&m(n._n.Success,[22,18,45])):(e.callout=e.perfectStreak>1?`PARFAIT \xd7${e.perfectStreak}`:"PARFAIT !",e.calloutLife=.82),e.flash=.08,b(e,102,a.y-8,"#f7c76d",12,.9),N(690+55*Math.min(e.perfectStreak,6),.07,"triangle"),!shortcut&&e.perfectStreak%5!==0&&u(bounce?n.kn.Heavy:n.kn.Medium,bounce?32:24)):(e.perfectStreak=0,e.landings>0&&e.landings%7==0&&(e.callout="PLUS VITE !",e.calloutLife=.8))}}}let o=e.y+7,g=e.y+62-5;for(let t of e.letterPickups){
 const radius=t.letter===h[e.alphabetIndex]?23:19;
 const center=t.y+4*Math.sin(.004*frameTime+t.phase);
 if(t.collected || t.x+radius<80 || t.x-radius>128 || center+radius<o || center-radius>g)continue;
 t.collected=true;
 const target=h[e.alphabetIndex];
 if(t.letter===target){
   window.dispatchEvent(new CustomEvent("mimi-fly-caught",{detail:e.alphabetIndex}));
   e.collectedCount++;
   e.allowDecoy=true;
   e.alphabetIndex+=1;
   e.bonus+=8,e.timeLeft+=5,e.timeLeft>5&&(e.timerDangerAlerted=!1),b(e,t.x,t.y,d,14,.9),e.alphabetIndex>=h.length?(e.alphabetRounds+=1,e.alphabetIndex=0,e.bonus+=150,e.timeLeft+=10,e.callout="Alphabet complet !  +15 s",e.calloutLife=1.8,e.flash=.18,N(980,.18,"triangle"),m(n._n.Success,[30,35,80])):(e.callout=letterName(t.letter)+"  +5 s",e.calloutLife=1.05,N(720+8*e.alphabetIndex,.08,"triangle"),u(n.kn.Medium,18));
 }else if(e.timeLeft=Math.max(0,e.timeLeft-2),e.callout="Cherche "+letterName(target)+"   −2 s",e.calloutLife=1.05,e.shake=Math.max(e.shake,.13),b(e,t.x,t.y,"#ef7d91",10,.75),N(180,.08,"square"),m(n._n.Warning,[25,30,25]),e.timeLeft<=0)return void T(e,"time");flightStore.put("mimi-fly-alphabet",JSON.stringify({index:e.alphabetIndex,rounds:e.alphabetRounds}))}e.y<18&&(e.y=18,e.velocityY=Math.max(35,e.velocityY)),e.y>664&&T(e)})(a,t),((e,t)=>{for(let l of(i.save(),viewport.immersive&&viewport.begin(e.distance,w.current),i.translate(viewport.worldX,viewport.worldY),e.shake>0&&i.translate(Math.sin(.13*t)*e.shake*15,Math.cos(.17*t)*e.shake*9),((e,t)=>{if(viewport.immersive)return;i.fillStyle=s,i.fillRect(-10,-10,380,660);let l=w.current;if(l?.complete&&l.naturalWidth>0){let t=640/l.naturalHeight,a=l.naturalWidth*t,r=.075*e.distance%a;i.save(),i.globalAlpha=.96,i.drawImage(l,-r,0,a,640),i.save(),i.translate(2*a-r,0),i.scale(-1,1),i.drawImage(l,0,0,a,640),i.restore(),i.restore()}let a=Math.min(e.distance/7200,1);a>.2&&(i.save(),a<.62?i.fillStyle=`rgba(247,145,137,${(a-.2)/.42*.15})`:i.fillStyle=`rgba(55,42,112,${.06+(a-.62)/.38*.2})`,i.fillRect(0,0,360,640),i.restore()),i.save(),i.strokeStyle=e.rushTime>0?"#d48a00":"#3f3561",i.lineCap="round";let r=("running"===e.status?1:.25)*(e.rushTime>0?1.8:1),n=Math.min(e.distance/6200,1);for(let l=0;l<17;l+=1){let a=35+34*l+9*Math.sin(2.13*l),s=(e.distance*(.4+l%3*.13)+61*l)%240,o=15+42*n+l%5*8;i.globalAlpha=(.025+.055*n+l%3*.01)*r,i.lineWidth=l%6==0?2:.8,i.beginPath(),i.moveTo(360-s,a),i.lineTo(360-s-o,a+2*Math.sin(.003*t+l)),i.stroke()}i.restore()})(e,t),e.boostZones))!function(e,t,l){let a="up"===t.direction?"#5dbbea":"#ef7d91",i="up"===t.direction?-1:1;e.save(),e.strokeStyle=a,e.fillStyle=a,e.lineCap="round";for(let a=0;a<5;a+=1){let r=t.x+6+8*a,n=((.08*l+17*a)%24-12)*i;e.globalAlpha=.25+.09*a,e.lineWidth=a%2==0?2.5:1.4,e.beginPath(),e.moveTo(r,135+n),e.lineTo(r+3*Math.sin(2.1*a),505+n),e.stroke()}e.globalAlpha=.9,e.font="900 20px Arial, sans-serif",e.textAlign="center",e.fillText("up"===t.direction?"↑":"↓",t.x+t.width/2,382),e.restore()}(i,l,t);if(e.flag){
 const x=102+e.flag-e.distance;
 if(x>-60&&x<viewport.width){
 i.save();i.translate(x,218);i.fillStyle="#493357";i.fillRect(0,0,3,225);
 i.fillStyle=e.passed?"#ffce58":"#e76c9d";i.beginPath();i.moveTo(3,0);i.lineTo(e.passed?54:31,14);i.lineTo(3,28);i.fill();
 i.fillStyle="white";i.font="14px Arial";i.textAlign="left";i.fillText("★",5,19);i.restore()
 }
}
for(let t=0;t<e.platforms.length;t+=1)!function(e,t,l){
 if(t.upper){
 e.save();e.fillStyle="#ffd975";e.strokeStyle="#493357";e.lineWidth=2;
 e.beginPath();e.roundRect(t.x,t.y,t.width,20,10);e.fill();e.stroke();
 e.fillStyle="#493357";e.font="bold 20px Arial";e.textAlign="center";e.fillText("»»",t.x+t.width/2,t.y+16);e.restore();return
 }
 let a=["#f3aac4","#98d1bd","#aebdf2","#f7c76d"];e.save(),e.fillStyle=a[l%a.length],e.strokeStyle=o,e.lineWidth=3,e.beginPath(),e.roundRect(t.x,t.y-4,t.width,22,9),e.fill(),e.stroke();let i=M(t),r=t.x+t.width/2-i;e.fillStyle="#fff0a1",e.strokeStyle="#7b5d25",e.lineWidth=2,e.beginPath(),e.roundRect(r,t.y-6,2*i,12,5),e.fill(),e.stroke(),e.fillStyle="#ffffff",e.beginPath(),e.arc(t.x+t.width/2,t.y,2.3,0,2*Math.PI),e.fill(),e.globalAlpha=.2,e.fillStyle=o;for(let l=t.x+12;l<t.x+t.width-8;l+=18)e.beginPath(),e.arc(l,t.y+7,2,0,2*Math.PI),e.fill();e.restore()}(i,e.platforms[t],e.section+t);if("letters"===e.mode)for(let l of e.letterPickups)!function(e,t,l){let a=4*Math.sin(.004*l+t.phase);e.save(),e.translate(t.x,t.y+a),e.shadowColor="rgba(73,61,118,.28)",e.shadowBlur=8,e.fillStyle="rgba(255,250,241,.96)",e.strokeStyle=o,e.lineWidth=2.5,e.beginPath(),e.arc(0,0,23,0,2*Math.PI),e.fill(),e.stroke(),e.shadowBlur=0,e.fillStyle="#493d76",e.font="900 28px 'Noto Naskh Arabic', 'Segoe UI', Arial, sans-serif",e.textAlign="center",e.textBaseline="middle",e.fillText(t.letter,0,1),e.restore()}(i,l,t);for(let t of e.particles)i.globalAlpha=Math.min(1,2.2*t.life),i.fillStyle=t.color,i.fillRect(Math.round(t.x),Math.round(t.y),t.size,t.size);i.globalAlpha=1;let companion=window.KMCompanion?.player(),a=companion||(e.grounded?r.current:l.current);if(a?.complete&&a.naturalHeight>0){let l=Math.floor(t/(e.grounded?72:e.flap>0?54:76))%8,r=a.naturalHeight,n=e.grounded?2.4*Math.abs(Math.sin(.034*t)):1.2*Math.sin(.012*t),s=e.land>0?e.land/.14:0,o=e.land>0?1+.12*Math.sin(s*Math.PI):1,f=e.land>0?1-.09*Math.sin(s*Math.PI):1,c=e.grounded?.025*Math.sin(.023*t):Math.max(-.13,Math.min(.1,e.velocityY/1800));i.save(),i.imageSmoothingEnabled=!1,i.translate(Math.round(102),Math.round(e.y+62-40-n)),e.rushTime>0&&(i.shadowColor="#f7b72d",i.shadowBlur=22,i.fillStyle="rgba(255,225,92,0.22)",i.beginPath(),i.arc(0,0,39+3*Math.sin(.02*t),0,2*Math.PI),i.fill()),i.rotate(c),i.scale(o,f),i.drawImage(a,companion?0:l*r,0,r,r,-40,-40,80,80),i.restore()}i.save(),i.translate((viewport.width-360)/2-viewport.worldX,viewport.hudY-viewport.worldY),i.textAlign="center";
if(e.status==="running"){
 i.fillStyle=o;i.strokeStyle="#fffaf1";i.lineWidth=5;i.font="900 32px Arial";
 i.strokeText(String(e.score),180,41,85);i.fillText(String(e.score),180,41,85);
 const count=2+e.wingTier;
 for(let j=0;j<count;j++){
 i.save();i.translate(15+j*Math.min(17,110/count),38);
 i.fillStyle=j<e.flapsRemaining?(e.rushTime?d:f):"#eee6ed";i.strokeStyle="#594467";i.lineWidth=1.3;
 i.beginPath();i.moveTo(1,0);i.quadraticCurveTo(-4,-14,12,-20);i.quadraticCurveTo(15,-5,1,0);i.fill();i.stroke();
 i.beginPath();i.moveTo(-1,4);i.lineTo(8,-13);i.stroke();i.restore()
 }
 if(e.mode==="letters"){
 e.peak=Math.max(e.peak,e.timeLeft);
 drawTimer(i,e);

 i.fillStyle=o;i.font="bold 32px Arial";i.fillText(h[e.alphabetIndex],315,38);
 i.fillStyle="#ded4e1";i.fillRect(233,61,104,5);
 i.fillStyle=e.timeLeft<=5?"#c63459":"#238673";i.fillRect(233,61,104*e.timeLeft/e.peak,5)
 }
 drawFeedback(i,e,viewport);
}
i.restore(),i.save(),i.translate((viewport.width-360)/2-viewport.worldX,0),"ready"===e.status&&drawStart(i,e,viewport),"over"===e.status&&(i.fillStyle="#fffaf1",i.beginPath(),i.roundRect(35,135,290,387,18),i.fill(),i.strokeStyle=o,i.lineWidth=2,i.stroke(),i.fillStyle=o,i.textAlign="center",i.font="900 29px Arial, sans-serif",i.fillText("time"===e.endReason?"TEMPS \xc9COUL\xc9 !":"PLOUF !",180,171),i.font="900 21px Arial, sans-serif",i.fillText(`SCORE ${e.score}`,180,204),i.font="900 11px Arial, sans-serif",i.fillStyle=e.recordGap>0?"#635462":"#a13561",i.fillText(e.recordGap>0?`PLUS QUE ${e.recordGap} POUR TON RECORD`:e.newRecord?"NOUVEAU RECORD !":"RECORD ÉGALÉ !",180,227),i.font="900 12px Arial, sans-serif",i.fillStyle="#634858",i.fillText(e.collectedCount>1?"Touche tes lettres pour les écouter":"MEILLEURS SCORES",180,250),(e.highScores.length>0?e.highScores:[e.score]).forEach((t,l)=>{let a=261+36*l;l===e.lastRank&&(i.fillStyle="rgba(239,128,173,0.2)",i.beginPath(),i.roundRect(67,a,226,31,9),i.fill()),i.fillStyle=l===e.lastRank?"#a13561":o,i.textAlign="left",i.font="900 14px Arial, sans-serif",i.fillText(`${l+1}.`,82,a+21),i.textAlign="right",i.font="900 17px Arial, sans-serif",i.fillText(String(t),278,a+22)}),i.textAlign="center",i.font="800 12px Arial, sans-serif",i.fillStyle="#914268",i.fillText(`DÉFI DU JOUR · ${e.dailyAttempts}/3`,180,450),drawButton(i,461,"TOUCHE POUR REJOUER")),i.restore(),e.flash>0&&(i.fillStyle=`rgba(247,183,45,${.55*e.flash})`,i.fillRect(-viewport.worldX,-viewport.worldY,viewport.width,viewport.height)),i.restore()})(a,e)}y=requestAnimationFrame(A)};return y=requestAnimationFrame(A),()=>{cancelAnimationFrame(y);viewport.dispose()}},[N]),(0,a.jsx)("main",{className:"page-shell",children:(0,a.jsxs)("section",{className:"game-column","aria-labelledby":"game-title",children:[(0,a.jsxs)("header",{className:"game-header",children:[(0,a.jsxs)("div",{children:[(0,a.jsx)("p",{className:"eyebrow",children:"Manga mini-game"}),(0,a.jsx)("h1",{id:"game-title",children:"Mimi Fly"})]}),(0,a.jsxs)("div",{className:"record","aria-live":"polite",children:[(0,a.jsx)("span",{children:"Record"}),(0,a.jsx)("strong",{children:Math.max(L,R)})]})]}),(0,a.jsxs)("div",{className:"mode-picker","aria-label":"Choisir le mode de jeu",children:[(0,a.jsxs)("button",{className:"normal"===k?"active":"",type:"button",onClick:()=>C("normal"),children:[(0,a.jsx)("span",{children:"Mode"}),(0,a.jsx)("strong",{children:"Normal"})]}),(0,a.jsxs)("button",{className:"letters"===k?"active letters":"letters",type:"button",onClick:()=>C("letters"),children:[(0,a.jsx)("span",{children:"Mode"}),(0,a.jsx)("strong",{children:"Lettres"})]})]}),(0,a.jsx)("div",{className:`game-frame status-${A}`,role:"application",tabIndex:0,"aria-label":A==="over"?"Mimi Fly. Score "+R+". Touche ou appuie sur espace pour rejouer.":A==="ready"?"Mimi Fly. Touche ou appuie sur espace pour partir.":"Mimi Fly. Touche pour voler, glisse vers le bas pour plonger.",style:{touchAction:"none"},
onPointerDown:e=>{
 if(!e.isPrimary||e.button!==0)return;
 e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
 const game=t.current;
 if(!game)return;
 if(game.status!=="running"||game.grounded){Y();return}
 game.touch={id:e.pointerId,y:e.clientY};
},
onPointerMove:e=>{
 const game=t.current;
 if(game?.touch?.id===e.pointerId&&e.clientY-game.touch.y>=24){
 game.touch=null;dive(game);
 }
},
onPointerUp:e=>{
 const game=t.current;
 if(game?.touch?.id===e.pointerId){
 const dy=e.clientY-game.touch.y;game.touch=null;
 if(game.status==="running"){if(dy>=24)dive(game);else Y()}
 }
},
onLostPointerCapture:e=>{if(t.current?.touch?.id===e.pointerId)t.current.touch=null},children:[(0,a.jsx)("canvas",{ref:e,"aria-hidden":"true"},"game"),buzz!==null&&A==="ready"&&(0,a.jsx)("button",{
 type:"button","data-buzz":"1","aria-label":"Vibrations","aria-pressed":buzz,
 style:{position:"absolute",zIndex:3,border:"1px solid #624e67",borderRadius:24,background:"#fffaf1",color:"#493357",padding:"0 15px",minHeight:44,font:"bold 13px sans-serif",whiteSpace:"nowrap"},
 onPointerDown:event=>event.stopPropagation(),
 onClick:event=>{event.stopPropagation();buzzOn=!buzzOn;setBuzz(buzzOn);
 try{localStorage.setItem("mimi-buzz",buzzOn?"on":"off");if(!buzzOn)navigator.vibrate?.(0)}catch{}
 if(buzzOn)u(n.kn.Light,15)},
 children:buzz?"Vibrations ✓":"Vibrations désactivées"
},"buzz")]}),(0,a.jsxs)("div",{className:"instructions",children:[(0,a.jsx)("span",{className:"tap-mark","aria-hidden":"true",children:"↑"}),(0,a.jsx)("p",{children:"letters"===k?(0,a.jsxs)(a.Fragment,{children:[(0,a.jsx)("strong",{children:"Contre la montre."})," Bonne lettre +5 secondes, mauvaise lettre −2 secondes."]}):(0,a.jsxs)(a.Fragment,{children:[(0,a.jsx)("strong",{children:"Mode classique."})," Touche pour sauter ou monter, rel\xe2che pour redescendre."]})})]})]})})}},8883:(e,t,l)=>{Promise.resolve().then(l.bind(l,1567))}},e=>{e.O(0,[118,240,938,358],()=>e(e.s=8883)),_N_E=e.O()}]);