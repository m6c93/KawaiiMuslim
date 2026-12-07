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
function g(e){return"normal"===e?"mimi-fly-best":"mimi-fly-best-letters"}function p(e){return"normal"===e?"mimi-fly-high-scores":"mimi-fly-high-scores-letters"}function x(e,t){try{let l=JSON.parse(window.localStorage.getItem(p(t))??"[]"),a=Array.isArray(l)?l.filter(e=>Number.isFinite(e)&&e>=0):[];return[...new Set(e>0?[...a,e]:a)].sort((e,t)=>t-e).slice(0,5)}catch{return e>0?[e]:[]}}function y(e,t=[],l="normal"){let a=function(){let e=new Date().toISOString().slice(0,10),t=0;try{let l=JSON.parse(window.localStorage.getItem("mimi-fly-daily")??"{}");l?.key===e&&Number.isFinite(l?.attempts)&&(t=Math.min(3,Math.max(0,l.attempts)))}catch{}let l=[...e].reduce((e,t)=>31*e+t.charCodeAt(0),17);return{key:e,attempts:t,dailySeed:l}}(),i=function(){try{let e=JSON.parse(window.localStorage.getItem("mimi-fly-alphabet")??"{}");return{index:Math.min(h.length-1,Math.max(0,Number(e?.index)||0)),rounds:Math.max(0,Number(e?.rounds)||0)}}catch{return{index:0,rounds:0}}}();return{status:"ready",mode:l,y:424,previousY:424,velocityY:0,grounded:!0,score:0,best:e,distance:0,flag:Number(localStorage.getItem("mimi-distance-"+l))||0,peak:20,...{platforms:[{x:-40,y:486,baseY:486,width:330},{x:360,y:448,baseY:448,width:210},{x:645,y:492,baseY:492,width:235},{x:955,y:408,baseY:408,width:220}]},particles:[],boostZones:[],letterPickups:"letters"===l?[{x:430,y:390,letter:h[i.index],collected:!1,phase:0}]:[],alphabetIndex:i.index,alphabetRounds:i.rounds,letterSpawnDelay:.75,section:4,timeLeft:20,timerDangerAlerted:!1,endReason:"fall",landings:0,perfectStreak:0,bonus:0,time:0,flapsRemaining:2,wingTier:0,highScores:t,lastRank:-1,rushTime:0,rushBonus:0,lastCountdownTier:0,recordGap:0,dailyKey:a.key,dailyAttempts:a.attempts,dailySeed:a.dailySeed,lastFrame:performance.now(),flap:0,land:0,shake:0,flash:0,callout:"",calloutLife:0}}function b(e,t,l,a,i,r=1){for(let n=0;n<i;n+=1){let s=2*Math.PI*n/i+.5*Math.random();e.particles.push({x:t,y:l,vx:Math.cos(s)*(26+50*Math.random())*r,vy:Math.sin(s)*(26+50*Math.random())*r,life:.35+.3*Math.random(),color:a,size:2+3*Math.random()})}}function S(e,t){return 118+Math.min(Math.max(e/70,.524*t),262)}function M(e){return Math.min(.14*e.width,26)}// Canvas adapter for the iPhone immersive presentation. Physics remain in the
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

function dive(game){
 if(game?.status==="running"&&!game.grounded){if(!game.dive)u(n.kn.Light,16);game.dive=true;game.velocityY=610;game.flap=0}
}
// The static export supplies React, the existing viewport, alphabet and haptics.
function createLetterGame(React, createViewport, letters, pulse) {
  const el = React.createElement;
  const names = ['Alif','Bāʾ','Tāʾ','Thāʾ','Jīm','Ḥāʾ','Khāʾ','Dāl','Dhāl','Rāʾ','Zāy','Sīn','Shīn','Ṣād','Ḍād','Ṭāʾ','Ẓāʾ','ʿAyn','Ghayn','Fāʾ','Qāf','Kāf','Lām','Mīm','Nūn','Hāʾ','Wāw','Yāʾ'];
  const families = [[1,2,3,24,27],[4,5,6],[7,8],[9,10],[11,12],[13,14],[15,16],[17,18],[19,20],[0,22],[23,25,26],[21,22]];
  const hints = {1:'Un point en dessous',2:'Deux points au-dessus',3:'Trois points au-dessus',4:'Un point dans le creux',6:'Un point au-dessus',8:'Un point au-dessus',10:'Un point au-dessus',12:'Trois points au-dessus',14:'Un point au-dessus',16:'Un point au-dessus',18:'Un point au-dessus',19:'Un point au-dessus',20:'Deux points au-dessus',24:'Un point au-dessus',27:'Deux points en dessous'};
  const lanes = [260, 422];
  const middle = (lanes[0] + lanes[1]) / 2;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const validLetter = value => Number.isInteger(value) && value >= 0 && value < letters.length;
  const randomItem = items => items[Math.floor(Math.random() * items.length)];
  function read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }
  function write(key, data) { try { localStorage.setItem(key, JSON.stringify(data)); } catch {} }
  function savedFlight() {
    const profile = read('km-active-profile-v2');
    const key = 'mimi-letter-flight-v1:' + (profile?.id || profile?.child_id || 'default');
    const saved = read(key) || {};
    const old = read('mimi-fly-alphabet');
    const index = validLetter(saved.index) ? saved.index : validLetter(old?.index) ? old.index : 1;
    const stage = [0,1,2].includes(saved.stage) ? saved.stage : 0;
    const learned = [...new Set(Array.isArray(saved.learned) ? saved.learned.filter(validLetter) : [])];
    let collection = [];
    if (Array.isArray(saved.collection)) {
      collection = saved.collection.filter((item, at, all) =>
        validLetter(item?.index) && Number.isSafeInteger(item.count) && item.count > 0 &&
        all.findIndex(other => other?.index === item.index) === at);
    } else {
      // Earlier versions stored completed discoveries and captures in the current lesson.
      collection = learned.slice().reverse().map(index => ({index, count:3}));
      if (stage) {
        const previous = collection.find(item => item.index === index);
        collection = [{index, count:(previous?.count || 0) + stage}, ...collection.filter(item => item !== previous)];
      }
    }
    return {key, index, stage, learned, collection,
      best: Number.isInteger(saved.best) && saved.best > 0 ? saved.best : 0};
  }
  function persist(progress) {
    const {index, stage, learned, best, collection} = progress;
    write(progress.key, {index, stage, learned, best, collection});
  }
  function alternate(index, close) {
    const family = families.find(group => group.includes(index)) || [index];
    const options = close ? family.filter(value => value !== index) : letters.map((_, n) => n).filter(value => !family.includes(value));
    return randomItem(options);
  }
  function makeRound(game) {
    const solo = !game.speed && game.stage === 0;
    const lane = Math.random() < .5 ? 0 : 1;
    const otherLetter = alternate(game.target, game.speed || game.stage === 2);
    game.gates = solo ? [{index:game.target, y:lanes[lane]}] : lanes.map((y, n) => ({index:n === lane ? game.target : otherLetter, y}));
    game.phase = 'approach'; game.elapsed = 0; game.armed = false;
  }
  function glyph(ctx, char, x, y, size, color) {
    ctx.save(); ctx.font = `600 ${size}px 'Noto Naskh Arabic','Geeza Pro',Tahoma,Arial,sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = color;
    const m = ctx.measureText(char);
    ctx.fillText(char, x, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); ctx.restore();
  }
  function gate(ctx, x, y, char, selected) {
    ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = selected ? '#c38926' : '#6e647b';
    ctx.fillStyle = '#fffaf1'; ctx.beginPath(); ctx.arc(x, y, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.strokeStyle = selected ? '#eac060' : '#d7bfcc'; ctx.lineWidth = 2;
    ctx.arc(x, y, 29, Math.PI * .83, Math.PI * 1.67); ctx.stroke();
    glyph(ctx, char, x, y, 38, '#493548'); ctx.restore();
  }
  return function LetterGame({chooseNormal}) {
    const canvas = React.useRef(null), engine = React.useRef(null), progress = React.useRef(null);
    const tray = React.useRef(null), flyingLetter = React.useRef(null);
    if (!progress.current) progress.current = savedFlight();
    const [screen, setScreen] = React.useState('ready');
    const [albumOpen, setAlbumOpen] = React.useState(false);
    const [hud, setHud] = React.useState({});
    const [muted, setMuted] = React.useState(() => read('mimi-flight-muted') === true);
    const soundOff = React.useRef(muted);
    React.useEffect(() => {
      const surface = canvas.current, ctx = surface.getContext('2d');
      const view = createViewport(surface, ctx);
      const background = new Image(), sprite = new Image();
      background.src = '/applications/mimi/assets/mimi-world-parallax-background.webp';
      sprite.src = '/applications/mimi/assets/mimi-flight-cycle-8f.webp';
      const speaker = new Audio(); speaker.preload = 'auto';
      const reduce = matchMedia('(prefers-reduced-motion: reduce)');
      let game = null, frame, last = performance.now(), distance = 0, clock = 0, pointer = null;
      function say(index) {
        speaker.pause();
        if (soundOff.current) return;
        const path = `/applications/lis-arabe/audio/mama-v4/letter-${String(index+1).padStart(2,'0')}.mp3`;
        if (speaker.getAttribute('src') !== path) speaker.src = path;
        else speaker.currentTime = 0;
        speaker.play().catch(() => {});
      }
      function updateHud() {
        setHud({target:game.target, stage:game.stage, score:game.score, speed:game.speed,
          seconds:Math.ceil(game.left), hint:game.hint, completed:game.completed, delivery:game.delivery});
      }
      function start(speed) {
        const saved = progress.current;
        const target = speed ? randomItem(saved.learned) : saved.index;
        if (!validLetter(target)) return;
        game = {speed, target, stage:speed ? 0 : saved.stage, score:0, left:30, hint:false,
          y:middle, aim:middle, phase:'', elapsed:0, completed:false};
        setAlbumOpen(false); makeRound(game); say(target); updateHud(); setScreen('running');
        surface.focus({preventScroll:true}); last = performance.now();
      }
      function finish() {
        game.phase = 'over'; game.delivery = null; pointer = null; speaker.pause();
        if (game.speed) {progress.current.best = Math.max(progress.current.best, game.score); persist(progress.current);}
        updateHud(); setScreen('over');
      }
      function caught(selected) {
        game.captureX = gateX();
        game.captureY = selected.y; game.phase = 'capture'; game.elapsed = 0; game.score++;
        game.hint = false; pulse();
        const saved = progress.current;
        const previous = saved.collection.find(item => item.index === selected.index);
        game.delivery = {index:selected.index, before:previous?.count || 0};
        saved.collection = [{index:selected.index, count:game.delivery.before+1},
          ...saved.collection.filter(item => item !== previous)];
        if (!game.speed) {
          game.stage++;
          if (game.stage === 3) {
            game.completed = true; saved.stage = 0; saved.index = (game.target + 1) % letters.length;
            if (!saved.learned.includes(game.target)) saved.learned.push(game.target);
          } else saved.stage = game.stage;
        }
        persist(saved);
        updateHud();
      }
      function flyToTray() {
        const token = tray.current?.querySelector('[data-letter="' + game.target + '"]');
        const sprite = flyingLetter.current;
        if (!token || !sprite || reduce.matches || !sprite.animate) return;
        const box = surface.getBoundingClientRect(), end = token.getBoundingClientRect();
        const scaleX = box.width / view.width, scaleY = box.height / view.height;
        const x = birdX()*scaleX, y = (game.y+view.worldY)*scaleY;
        const tx = end.left+end.width/2-box.left, ty = end.top+end.height/2-box.top;
        const at = (x,y,scale) => 'translate('+x+'px,'+y+'px) translate(-50%,-50%) scale('+scale+')';
        sprite.textContent = letters[game.target];
        sprite.animate([
          {transform:at(x,y,.76),opacity:.9},
          {transform:at(x+(tx-x)*.56, y+(ty-y)*.65,1.05),opacity:1,offset:.55},
          {transform:at(tx,ty,.72),opacity:1}
        ], {duration:420,easing:'ease-in-out'});
      }
      function tick(dt) {
        if (!game || game.phase === 'over') return;
        game.y += (game.aim - game.y) * (1 - Math.exp(-10*dt));
        game.elapsed += dt;
        if (game.speed) {
          const before = Math.ceil(game.left); game.left = Math.max(0, game.left - dt);
          if (!game.left) { finish(); return; }
          if (before !== Math.ceil(game.left)) updateHud();
        }
        if (game.phase === 'approach') {
          const selected = game.gates.find(item => Math.abs(item.y - game.y) <= 48);
          const released = game.armed && selected && gateX() <= birdX()+108;
          if (released && selected.index === game.target) caught(selected);
          else if (released || game.elapsed >= approachTime()) {
            game.missedX = gateX(); game.phase = 'retry'; game.elapsed = 0;
            game.hint = released ? 'letter' : 'gesture'; updateHud();
          }
        } else if (game.phase === 'capture' && game.elapsed >= .34) {
          game.phase = 'gold'; game.elapsed = 0; flyToTray();
          if (reduce.matches) {game.delivery = null; updateHud();}
        } else if (game.phase === 'gold' && game.delivery && game.elapsed >= .42) {
          game.delivery = null; updateHud();
        } else if (game.phase === 'gold' && game.elapsed >= .78) {
          if (game.completed) {finish(); return;}
          if (game.speed) {
            const other = progress.current.learned.filter(index => index !== game.target);
            if (other.length) game.target = randomItem(other);
          }
          makeRound(game); say(game.target); updateHud();
        } else if (game.phase === 'retry' && game.elapsed >= .85) {
          makeRound(game); say(game.target); updateHud();
        }
      }
      function approachTime() { return game.speed ? 1.65 : game.stage === 0 ? 2.8 : 2.15; }
      function birdX() { return Math.min(view.width * .29, 290); }
      function gateX() {
        const start = Math.min(view.width + 36, birdX() + 570);
        return start + (birdX() + 32 - start) * Math.min(1, game.elapsed / approachTime());
      }
      function draw() {
        const width = view.width, bird = birdX(), y = game?.y ?? middle;
        ctx.save(); view.begin(distance, background); ctx.translate(0, view.worldY);
        const active = game && game.phase !== 'over';
        if (active) {
          const nearX = game.captureX;
          if (game.phase === 'approach' || game.phase === 'retry') {
            let x = gateX();
            if (game.phase === 'retry') {x = game.missedX - 210 * game.elapsed; ctx.globalAlpha = Math.max(0, 1-game.elapsed/.8);}
            game.gates.forEach(item => {
              const aiming = (pointer !== null || game.armed) && Math.abs(item.y-game.aim) <= 48 && game.phase === 'approach';
              gate(ctx, x, item.y, letters[item.index], aiming);
              if (aiming && x < bird+155) {
                ctx.save(); ctx.globalAlpha=.6; ctx.lineWidth=2; ctx.strokeStyle='#b69254';
                ctx.setLineDash([2,6]); ctx.beginPath(); ctx.moveTo(bird+25,y); ctx.lineTo(x-34,item.y); ctx.stroke(); ctx.restore();
              }
            }); ctx.globalAlpha = 1;
          }
          if (game.phase === 'capture') {
            const t = Math.min(1, game.elapsed/.34);
            ctx.strokeStyle = '#d39736'; ctx.lineWidth = 2; ctx.globalAlpha = 1-t;
            ctx.beginPath(); ctx.arc(nearX,game.captureY,34+12*t,0,Math.PI*2); ctx.stroke(); ctx.globalAlpha = 1;
            const x = nearX+(bird-nearX)*t, cy = game.captureY+(y-game.captureY)*t - (reduce.matches ? 0 : 16*Math.sin(Math.PI*t));
            glyph(ctx, letters[game.target], x, cy, 38-20*t, '#70442a');
          }
          if (game.phase === 'gold') {
            const opacity = Math.sin(Math.PI * Math.min(1, game.elapsed/.78));
            ctx.save(); ctx.globalAlpha = opacity; ctx.lineCap = 'round';
            for (const sign of [-1,1]) {
              ctx.lineWidth = 4; ctx.strokeStyle = '#e0ab43'; ctx.beginPath(); ctx.moveTo(-8,y+sign*24);
              ctx.quadraticCurveTo(bird,y+sign*10,width+10,y+sign*67); ctx.stroke();
            }
            ctx.restore();
          }
        }
        if (sprite.complete && sprite.naturalHeight) {
          const side = sprite.naturalHeight, cell = Math.floor(clock * (game?.phase === 'gold' ? 13 : 9)) % 8;
          ctx.drawImage(sprite, cell*side, 0, side, side, bird-43, y-43, 86, 86);
        }
        ctx.restore();
      }
      function animate(now) {
        const dt = document.hidden ? 0 : clamp((now-last)/1000,0,.05); last = now;
        clock += dt; tick(dt); distance += dt * (game?.phase === 'gold' && !reduce.matches ? 1100 : 230);
        draw(); frame = requestAnimationFrame(animate);
      }
      function aim(event) {
        const box = surface.getBoundingClientRect();
        game.aim = clamp((event.clientY-box.top)/box.height*view.height-view.worldY,lanes[0]-40,lanes[1]+40);
      }
      function down(event) {
        if (!game || game.phase==='over' || !event.isPrimary || event.button!==0) return;
        event.preventDefault(); surface.focus({preventScroll:true}); surface.setPointerCapture(event.pointerId); pointer=event.pointerId; game.armed=false; aim(event);
      }
      function move(event) {if (pointer===event.pointerId) aim(event);}
      function release(event) {
        if (pointer!==event.pointerId) return;
        aim(event); pointer=null;
        if (game.phase==='approach') game.armed=true;
      }
      function cancel(event) {if (pointer===event.pointerId) pointer=null;}
      function key(event) {
        if (!game || game.phase==='over') return;
        if (event.key==='ArrowUp' || event.key==='ArrowDown') {event.preventDefault(); game.aim = lanes[event.key==='ArrowUp' ? 0 : 1]; game.armed = event.type === 'keyup';}
      }
      function visibility() {last=performance.now(); if(document.hidden) speaker.pause();}
      engine.current = {start, say, replay:()=>{if(game) say(game.target);}, silence:()=>speaker.pause()};
      surface.addEventListener('pointerdown',down); surface.addEventListener('pointermove',move);
      surface.addEventListener('pointerup',release); surface.addEventListener('lostpointercapture',cancel);
      surface.addEventListener('keydown',key); surface.addEventListener('keyup',key);
      document.addEventListener('visibilitychange',visibility); frame=requestAnimationFrame(animate);
      return () => {cancelAnimationFrame(frame); view.dispose(); speaker.pause(); engine.current=null;
        surface.removeEventListener('pointerdown',down); surface.removeEventListener('pointermove',move);
        surface.removeEventListener('pointerup',release); surface.removeEventListener('lostpointercapture',cancel);
        surface.removeEventListener('keydown',key); surface.removeEventListener('keyup',key);
        document.removeEventListener('visibilitychange',visibility);};
    }, []);
    function toggleSound() {
      const off=!muted; soundOff.current=off; setMuted(off); write('mimi-flight-muted',off);
      if(off) engine.current?.silence(); else engine.current?.replay();
    }
    function play(label, speed, secondary=false) {
      return el('button',{type:'button',className:'lf-action'+(secondary?' lf-secondary':''),onClick:()=>engine.current?.start(speed)},label);
    }
    const saved=progress.current, running=screen==='running', over=screen==='over';
    const symbol=(index)=>el('span',{className:'lf-glyph',lang:'ar',dir:'rtl'},letters[index]);
    const modeButton=(name,action,active)=>el('button',{type:'button',className:active?'active letters':'',onClick:action},el('span',null,'Mode'),el('strong',null,name));
    const target=over?hud.target:saved.index;
    function collectionToken(item) {
      const waiting = hud.delivery?.index === item.index;
      const count = waiting ? hud.delivery.before : item.count;
      return el('span',{key:item.index,'data-letter':item.index,className:'lf-token'+(count?'':' lf-empty'),
        'aria-label':names[item.index]+', '+count+(count>1?' captures':' capture')},
        count>0 && symbol(item.index), count>1 && el('small',{dir:'ltr'},'×'+count));
    }
    return el('main',{className:'page-shell'},el('section',{className:'game-column','aria-label':'Mimi Fly'},
      el('header',{className:'game-header'},el('h1',null,'Mimi Fly')),
      el('div',{className:'mode-picker','aria-label':'Choisir le mode de jeu'},modeButton('Normal',chooseNormal,false),modeButton('Lettres',()=>{},true)),
      el('div',{className:'game-frame lf-frame status-'+screen},
        el('canvas',{ref:canvas,tabIndex:0,role:'application','aria-label':'Glisse ou utilise les flèches haut et bas. Relâche pour attraper la lettre.'}),
        running ? el('div',{className:'lf-hud'},
          el('button',{type:'button',className:'lf-cue','aria-label':'Réécouter '+names[hud.target],onClick:()=>{if(muted)toggleSound();else engine.current?.replay(); canvas.current?.focus({preventScroll:true});}},symbol(hud.target),el('span',null,names[hud.target]),el('span',{'aria-hidden':'true'},'↻')),
          el('div',{ref:tray,className:'lf-tray',dir:'rtl',role:'group','aria-label':'Lettres attrapées'},
            saved.collection.length ? saved.collection.slice(0,4).map(collectionToken) : el('span',{className:'lf-token lf-empty','aria-label':'Première lettre à attraper'}),
            saved.collection.length>4 && el('span',{className:'lf-more',dir:'ltr'},'+'+(saved.collection.length-4))),
          hud.speed && el('span',{className:'lf-count'},hud.score+' · '+hud.seconds+' s'),
          hud.hint && el('span',{className:'lf-hint',role:'status'},hud.hint==='gesture' ? 'Vise un anneau et relâche' : hints[hud.target] || 'Regarde la forme de '+names[hud.target])
        ) : albumOpen ? el('div',{className:'lf-card lf-album'},
          el('h2',null,'Mes lettres'),
          el('p',null,saved.collection.length+' / '+letters.length),
          el('div',{className:'lf-grid',dir:'rtl'},...saved.collection.slice().sort((a,b)=>a.index-b.index).map(item=>
            el('button',{key:item.index,type:'button','aria-label':'Écouter '+names[item.index]+', '+item.count+(item.count>1?' captures':' capture'),
              onClick:()=>{if(muted){soundOff.current=false;setMuted(false);write('mimi-flight-muted',false);}engine.current?.say(item.index);}},
              symbol(item.index),el('small',{dir:'ltr'},'×'+item.count)))),
          el('button',{type:'button',className:'lf-action',onClick:()=>{engine.current?.silence();setAlbumOpen(false);}},'Retour')
        ) : el('div',{className:'lf-card'},
          el('div',{className:'lf-sample'},symbol(target)),
          el('h2',null,over ? (hud.speed?'Défi terminé':names[target]+' attrapée !') : 'Le vol des lettres'),
          el('p',null,over ? (hud.speed ? `${hud.score} lettre${hud.score===1?'':'s'} · Record ${saved.best}` : 'Prochaine lettre · '+names[saved.index]) : 'Glisse pour viser l’anneau. Relâche pour attirer la lettre.'),
          play(over && !hud.speed?'Lettre suivante':'Vol découverte', false),
          saved.learned.length>0 && play('Défi vitesse · 30 s',true,true),
          saved.collection.length>0 && el('button',{type:'button',className:'lf-collection-link',onClick:()=>setAlbumOpen(true)},'Mes lettres · '+saved.collection.length+'/'+letters.length),
          el('button',{type:'button',className:'lf-sound','aria-pressed':!muted,onClick:toggleSound},muted?'Son désactivé':'Son activé')
        ),
        running && el('span',{ref:flyingLetter,className:'lf-flying-letter','aria-hidden':'true',lang:'ar'})
      )
    ));
  };
}

const Letters = createLetterGame(i, createMimiViewport, h, () => u(n.kn.Medium, 16));
function w() {
  const [letters, showLetters] = i.useState(false);
  i.useEffect(() => {
    if (new URLSearchParams(location.search).get("mode") === "letters") showLetters(true);
  }, []);
  return letters ? (0,a.jsx)(Letters,{chooseNormal:()=>showLetters(false)})
    : (0,a.jsx)(ClassicMode,{chooseLetters:()=>showLetters(true)});
}
function ClassicMode({chooseLetters}){const [buzz,setBuzz]=i.useState(null);i.useEffect(()=>{if(bridge()||typeof navigator.vibrate==="function")setBuzz(buzzOn)},[]);let e=(0,i.useRef)(null),t=(0,i.useRef)(null),l=(0,i.useRef)(null),r=(0,i.useRef)(null),w=(0,i.useRef)(null),T=(0,i.useRef)(null),[A,v]=(0,i.useState)("ready"),[k,I]=(0,i.useState)("normal"),[R,P]=(0,i.useState)(0),[L,E]=(0,i.useState)(0),N=(0,i.useCallback)((e,t=.045,l="sine")=>{try{let a=window.AudioContext||window.webkitAudioContext;if(!a)return;let i=T.current??new a;T.current=i;let r=i.createOscillator(),n=i.createGain();r.type=l,r.frequency.value=e,n.gain.setValueAtTime(.035,i.currentTime),n.gain.exponentialRampToValueAtTime(1e-4,i.currentTime+t),r.connect(n).connect(i.destination),r.start(),r.stop(i.currentTime+t)}catch{}},[]),O=(0,i.useCallback)((e=!1,l=k)=>{let a=Number(window.localStorage.getItem(g(l))??0),i=y(a,x(a,l),l);e&&(i.status="running"),t.current=i,v(i.status),P(0),E(a)},[k]),C=(0,i.useCallback)(e=>{I(e),O(!1,e),N("letters"===e?620:440,.06,"triangle")},[O,N]),Y=(0,i.useCallback)(()=>{let e=t.current;if(!e)return;if("over"===e.status){O(!0),N(520,.06,"triangle");return}"ready"===e.status&&(e.status="running",e.callout="GO !",e.calloutLife=.55,v("running"));let l=e.grounded;if(l&&(e.flapsRemaining=2+e.wingTier),!l){if(e.flapsRemaining<=0)return void N(170,.025,"triangle");e.flapsRemaining-=1}e.dive=false;e.grounded=!1;let a=Math.min(e.distance/6200,1);e.velocityY=l?-(326+10*a):Math.max(e.velocityY-(112+10*a),-(370+10*a)),e.flap=.15,b(e,92,e.y+35,e.section%2==0?f:c,l?5:3,.75),N(l?390:540,.04,"triangle"),u(n.kn.Light,6)},[O,N]);return(0,i.useEffect)(()=>{let e;if(!t.current){let l=Number(window.localStorage.getItem(g("normal"))??0);t.current=y(l,x(l,"normal"),"normal"),e=window.setTimeout(()=>E(l),0)}navigator.serviceWorker?.register("/applications/mimi/sw.js").catch(()=>void 0);let a=new Image;a.src="/applications/mimi/assets/mimi-flight-cycle-8f.webp",l.current=a;let i=new Image;i.src="/applications/mimi/assets/mimi-waddle-cycle-8f.webp",r.current=i;let n=new Image;n.src="/applications/mimi/assets/mimi-world-parallax-background.webp",w.current=n;let s=e=>{if(e.target?.dataset?.buzz)return;if(e.code==="ArrowDown"){e.preventDefault();dive(t.current)}("Space"===e.code||"ArrowUp"===e.code)&&(e.preventDefault(),Y())};return window.addEventListener("keydown",s),()=>{void 0!==e&&window.clearTimeout(e),window.removeEventListener("keydown",s)}},[Y]),(0,i.useEffect)(()=>{let a=e.current,i=a?.getContext("2d");if(!a||!i)return;const viewport=createMimiViewport(a,i);let y=0,T=(e,t="fall")=>{"over"!==e.status&&(localStorage.setItem("mimi-distance-"+e.mode,String(Math.max(e.flag,e.distance))),e.status="over",e.shake=.3,e.flash=.18,e.endReason=t,e.recordGap=Math.max(0,e.best-e.score),e.best=Math.max(e.best,e.score),b(e,105,e.y+28,o,16,1.4),e.highScores=[...new Set([...e.highScores,e.score])].sort((e,t)=>t-e).slice(0,5),e.lastRank=e.highScores.indexOf(e.score),window.localStorage.setItem(g(e.mode),String(e.best)),E(e.best),v("over"),window.localStorage.setItem(p(e.mode),JSON.stringify(e.highScores)),e.dailyAttempts<3&&(e.dailyAttempts+=1,window.localStorage.setItem("mimi-fly-daily",JSON.stringify({key:e.dailyKey,attempts:e.dailyAttempts}))),N(135,.2,"sawtooth"),m(n._n.Error,[35,25,55]))},A=e=>{let a=t.current;if(a){let t=Math.min((e-a.lastFrame)/1e3,.034);a.lastFrame=e,((e,t)=>{for(let l of(e.flap=Math.max(0,e.flap-t),e.land=Math.max(0,e.land-t),e.shake=Math.max(0,e.shake-t),e.flash=Math.max(0,e.flash-t),e.calloutLife=Math.max(0,e.calloutLife-t),e.rushTime=Math.max(0,e.rushTime-t),e.particles))l.life-=t,l.x+=l.vx*t,l.y+=l.vy*t,l.vy+=110*t;if(e.particles=e.particles.filter(e=>e.life>0),"running"!==e.status)return;if(e.time+=t,"letters"===e.mode){if(e.timeLeft=Math.max(0,e.timeLeft-t),e.timeLeft<=0)return T(e,"time");e.timeLeft<=5&&!e.timerDangerAlerted&&(e.timerDangerAlerted=!0,e.callout="PLUS QUE 5 SECONDES !",e.calloutLife=1.15,m(n._n.Warning,[18,25,18]))}let l=S(e.distance,e.score)*(e.rushTime>0?1.12:1);if(e.fastUntil>e.time) l*=1.32;
e.distance+=l*t;
if(e.flag && !e.passed && e.distance>e.flag){
 e.passed=true;m(n._n.Success,[22,45,38]); N(988,.18); b(e,102,233,d,12);
}
e.rushTime>0&&(e.rushBonus+=l*t/45);let a=Math.floor(e.distance/45)+e.bonus+Math.floor(e.rushBonus),i=e.wingTier+1;a>=100*i-40&&a<100*i&&e.lastCountdownTier<i&&(e.lastCountdownTier=i,e.callout="PLUS QUE 40 → AILE +1",e.calloutLife=1.25,N(610,.07,"triangle"));let r=Math.floor(a/100);if(r>e.wingTier){let t=r-e.wingTier;e.wingTier=r,e.flapsRemaining+=t,e.callout=1===t?"AILE +1 !":`AILES +${t} !`,e.calloutLife=1,N(880,.1,"triangle")}for(let i of(a!==e.score&&(e.score=a,P(a)),e.platforms))i.x-=l*t;for(let a of e.boostZones)a.x-=l*t;for(let a of e.letterPickups)a.x-=l*t;for(let t of e.platforms)t.moveAmount&&(t.y=t.baseY+Math.sin(1.35*e.time+(t.movePhase??0))*t.moveAmount);if(e.platforms=e.platforms.filter(e=>e.x+e.width>-50),e.boostZones=e.boostZones.filter(e=>e.x+e.width>-50),e.letterPickups=e.letterPickups.filter(e=>!e.collected&&e.x>-45),"letters"===e.mode)if(0===e.letterPickups.length){if(e.letterSpawnDelay-=t,e.letterSpawnDelay<=0){let t,l,a,i;t=e.platforms.find(e=>e.x>259.2)??e.platforms[e.platforms.length-1],a=Math.floor(10*(l=Math.abs(Math.sin(17.31*e.section+2.7*e.time+5.9*e.alphabetIndex))))%2==0,(i=(e.alphabetIndex+3+Math.floor(23*l))%h.length)===e.alphabetIndex&&(i=(i+5)%h.length),e.letterPickups.push({x:402,y:Math.max(165,Math.min(445,t.y-82)),letter:a?h[e.alphabetIndex]:h[i],collected:!1,phase:l*Math.PI*2}),e.letterSpawnDelay=.85}}else e.letterSpawnDelay=.85;for(;e.platforms[e.platforms.length-1].x+e.platforms[e.platforms.length-1].width<Math.max(880,viewport.width+300);)!function(e){var t;let l,a,i=e.platforms[e.platforms.length-1],r=i.x+i.width,n=Math.min(e.section/30,1),s=(Math.sin((e.section+1e-4*e.dailySeed)*91.73)+1)*.5,o=Math.max(88,238-92*n-28*s-10*e.wingTier),f=e.section<9?[420,468,505]:[338,382,426,470,512],c=f[(3*e.section+Math.floor(5*s))%f.length],d=c-i.baseY,h=82+18*e.wingTier,u=120+14*e.wingTier;d<-h&&(c=i.baseY-h),d>u&&(c=i.baseY+u);let m=e.wingTier>=2?2:3,g=n>.16&&e.section%m==0?10+16*n+3*Math.min(e.wingTier,4):0,p=Math.min(72+72*n+28*s+34*e.wingTier,(t=c,l=S(e.distance,e.score),a=2+e.wingTier,Math.max(118,Math.min(128+28*a-.42*Math.max(0,i.baseY+(i.moveAmount??0)-(t-g)),235-.14*Math.max(0,l-180)))));// Keep the ground platform last for terrain generation.
if(e.section%4===0){
 o=Math.max(o,205); g=0;
 e.platforms.push({x:r+p+42,y:c-155,baseY:c-155,width:122,upper:true});
}
e.platforms.push({x:r+p,y:c,baseY:c,width:o,movePhase:s*Math.PI*2,moveAmount:g}),e.section>=8&&e.section%6==0&&e.boostZones.push({x:r+.5*p-22,width:44,direction:c<i.baseY?"up":"down",triggered:!1}),e.section+=1}(e);e.previousY=e.y;let s=14+Math.min(6,Math.max(0,l-220)/27);if(e.grounded){e.flapsRemaining=2+e.wingTier;let t=e.platforms.find(t=>129+s>t.x&&82-s<t.x+t.width&&14>Math.abs(e.y+62-t.y));t?e.y=t.y-62:(e.grounded=!1,e.velocityY=22)}if(!e.grounded){let l=Math.min(e.distance/6200,1);e.velocityY+=(795-18*l)*t,e.y+=e.velocityY*t;let a=e.boostZones.find(t=>134>t.x&&70<t.x+t.width&&e.y+62>120&&e.y<520);if(a&&(a.triggered||(a.triggered=!0,e.callout="up"===a.direction?"PROPULSION ↑":"PLONG\xc9E ↓",e.calloutLife=.72,u(n.kn.Heavy,30)),e.velocityY="up"===a.direction?Math.max(e.velocityY-690*t,-440):Math.min(e.velocityY+620*t,470)),e.velocityY>=0){let t=e.previousY+62,l=e.y+62,a=e.platforms.find(e=>129+s>e.x&&82-s<e.x+e.width&&t<=e.y+10&&l>=e.y-4);if(a){e.y=a.y-62,e.velocityY=0,e.grounded=!0,e.flapsRemaining=2+e.wingTier,e.land=.14,e.landings+=1,b(e,102,a.y,e.landings%2==0?f:c,7,.58),N(290+8*Math.min(e.landings,8),.03,"triangle");let t=M(a);
const shortcut=a.upper&&!a.used, bounce=e.dive&&Math.abs(102-a.x-a.width/2)<=t;
if(shortcut){u(n.kn.Heavy,35);a.used=true;e.fastUntil=e.time+1.15;e.bonus+=5;N(880,.12)}
if(e.dive && Math.abs(102-a.x-a.width/2)<=t){
 e.velocityY=-645;e.grounded=false;e.flap=.2;
}
e.dive=false;Math.abs(102-(a.x+a.width/2))<=t?(e.perfectStreak+=1,e.bonus+=2+Math.min(e.perfectStreak,8),e.perfectStreak%5==0?(e.rushTime=5,e.callout="MIMI RUSH !",e.calloutLife=1.2,!shortcut&&m(n._n.Success,[22,18,45])):(e.callout=e.perfectStreak>1?`PARFAIT \xd7${e.perfectStreak}`:"PARFAIT !",e.calloutLife=.82),e.flash=.08,b(e,102,a.y-8,"#f7c76d",12,.9),N(690+55*Math.min(e.perfectStreak,6),.07,"triangle"),!shortcut&&e.perfectStreak%5!==0&&u(bounce?n.kn.Heavy:n.kn.Medium,bounce?32:24)):(e.perfectStreak=0,e.landings>0&&e.landings%7==0&&(e.callout="PLUS VITE !",e.calloutLife=.8))}}}let o=e.y+7,g=e.y+62-5;for(let t of e.letterPickups){if(t.collected||t.x+19<80||t.x-19>128||t.y+19<o||t.y-19>g)continue;t.collected=!0;let l=h[e.alphabetIndex];if(t.letter===l)e.alphabetIndex+=1,e.bonus+=8,e.timeLeft+=5,e.timeLeft>5&&(e.timerDangerAlerted=!1),b(e,t.x,t.y,d,14,.9),e.alphabetIndex>=h.length?(e.alphabetRounds+=1,e.alphabetIndex=0,e.bonus+=150,e.timeLeft+=10,e.callout="ALPHABET COMPLET \xb7 +10 S !",e.calloutLife=1.8,e.flash=.18,N(980,.18,"triangle"),m(n._n.Success,[30,35,80])):(e.callout=`${t.letter} ✓  +5 S \xb7 PROCHAINE ${h[e.alphabetIndex]}`,e.calloutLife=1.05,N(720+8*e.alphabetIndex,.08,"triangle"),u(n.kn.Medium,18));else if(e.timeLeft=Math.max(0,e.timeLeft-2),e.callout="MAUVAISE LETTRE \xb7 −2 S",e.calloutLife=1.05,e.shake=Math.max(e.shake,.13),b(e,t.x,t.y,"#ef7d91",10,.75),N(180,.08,"square"),m(n._n.Warning,[25,30,25]),e.timeLeft<=0)return void T(e,"time");window.localStorage.setItem("mimi-fly-alphabet",JSON.stringify({index:e.alphabetIndex,rounds:e.alphabetRounds}))}e.y<18&&(e.y=18,e.velocityY=Math.max(35,e.velocityY)),e.y>664&&T(e)})(a,t),((e,t)=>{for(let l of(i.save(),viewport.immersive&&viewport.begin(e.distance,w.current),i.translate(viewport.worldX,viewport.worldY),e.shake>0&&i.translate(Math.sin(.13*t)*e.shake*15,Math.cos(.17*t)*e.shake*9),((e,t)=>{if(viewport.immersive)return;i.fillStyle=s,i.fillRect(-10,-10,380,660);let l=w.current;if(l?.complete&&l.naturalWidth>0){let t=640/l.naturalHeight,a=l.naturalWidth*t,r=.075*e.distance%a;i.save(),i.globalAlpha=.96,i.drawImage(l,-r,0,a,640),i.save(),i.translate(2*a-r,0),i.scale(-1,1),i.drawImage(l,0,0,a,640),i.restore(),i.restore()}let a=Math.min(e.distance/7200,1);a>.2&&(i.save(),a<.62?i.fillStyle=`rgba(247,145,137,${(a-.2)/.42*.15})`:i.fillStyle=`rgba(55,42,112,${.06+(a-.62)/.38*.2})`,i.fillRect(0,0,360,640),i.restore()),i.save(),i.strokeStyle=e.rushTime>0?"#d48a00":"#3f3561",i.lineCap="round";let r=("running"===e.status?1:.25)*(e.rushTime>0?1.8:1),n=Math.min(e.distance/6200,1);for(let l=0;l<17;l+=1){let a=35+34*l+9*Math.sin(2.13*l),s=(e.distance*(.4+l%3*.13)+61*l)%240,o=15+42*n+l%5*8;i.globalAlpha=(.025+.055*n+l%3*.01)*r,i.lineWidth=l%6==0?2:.8,i.beginPath(),i.moveTo(360-s,a),i.lineTo(360-s-o,a+2*Math.sin(.003*t+l)),i.stroke()}i.restore()})(e,t),e.boostZones))!function(e,t,l){let a="up"===t.direction?"#5dbbea":"#ef7d91",i="up"===t.direction?-1:1;e.save(),e.strokeStyle=a,e.fillStyle=a,e.lineCap="round";for(let a=0;a<5;a+=1){let r=t.x+6+8*a,n=((.08*l+17*a)%24-12)*i;e.globalAlpha=.25+.09*a,e.lineWidth=a%2==0?2.5:1.4,e.beginPath(),e.moveTo(r,135+n),e.lineTo(r+3*Math.sin(2.1*a),505+n),e.stroke()}e.globalAlpha=.9,e.font="900 20px Arial, sans-serif",e.textAlign="center",e.fillText("up"===t.direction?"↑":"↓",t.x+t.width/2,382),e.restore()}(i,l,t);if(e.flag){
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
 let a=["#f3aac4","#98d1bd","#aebdf2","#f7c76d"];e.save(),e.fillStyle=a[l%a.length],e.strokeStyle=o,e.lineWidth=3,e.beginPath(),e.roundRect(t.x,t.y-4,t.width,22,9),e.fill(),e.stroke();let i=M(t),r=t.x+t.width/2-i;e.fillStyle="#fff0a1",e.strokeStyle="#7b5d25",e.lineWidth=2,e.beginPath(),e.roundRect(r,t.y-6,2*i,12,5),e.fill(),e.stroke(),e.fillStyle="#ffffff",e.beginPath(),e.arc(t.x+t.width/2,t.y,2.3,0,2*Math.PI),e.fill(),e.globalAlpha=.2,e.fillStyle=o;for(let l=t.x+12;l<t.x+t.width-8;l+=18)e.beginPath(),e.arc(l,t.y+7,2,0,2*Math.PI),e.fill();e.restore()}(i,e.platforms[t],e.section+t);if("letters"===e.mode)for(let l of e.letterPickups)!function(e,t,l){let a=4*Math.sin(.004*l+t.phase);e.save(),e.translate(t.x,t.y+a),e.shadowColor="rgba(73,61,118,.28)",e.shadowBlur=8,e.fillStyle="rgba(255,250,241,.96)",e.strokeStyle=o,e.lineWidth=2.5,e.beginPath(),e.arc(0,0,23,0,2*Math.PI),e.fill(),e.stroke(),e.shadowBlur=0,e.fillStyle="#493d76",e.font="900 28px 'Noto Naskh Arabic', 'Segoe UI', Arial, sans-serif",e.textAlign="center",e.textBaseline="middle",e.fillText(t.letter,0,1),e.restore()}(i,l,t);for(let t of e.particles)i.globalAlpha=Math.min(1,2.2*t.life),i.fillStyle=t.color,i.fillRect(Math.round(t.x),Math.round(t.y),t.size,t.size);i.globalAlpha=1;let a=e.grounded?r.current:l.current;if(a?.complete&&a.naturalHeight>0){let l=Math.floor(t/(e.grounded?72:e.flap>0?54:76))%8,r=a.naturalHeight,n=e.grounded?2.4*Math.abs(Math.sin(.034*t)):1.2*Math.sin(.012*t),s=e.land>0?e.land/.14:0,o=e.land>0?1+.12*Math.sin(s*Math.PI):1,f=e.land>0?1-.09*Math.sin(s*Math.PI):1,c=e.grounded?.025*Math.sin(.023*t):Math.max(-.13,Math.min(.1,e.velocityY/1800));i.save(),i.imageSmoothingEnabled=!1,i.translate(Math.round(102),Math.round(e.y+62-40-n)),e.rushTime>0&&(i.shadowColor="#f7b72d",i.shadowBlur=22,i.fillStyle="rgba(255,225,92,0.22)",i.beginPath(),i.arc(0,0,39+3*Math.sin(.02*t),0,2*Math.PI),i.fill()),i.rotate(c),i.scale(o,f),i.drawImage(a,l*r,0,r,r,-40,-40,80,80),i.restore()}i.save(),i.translate((viewport.width-360)/2-viewport.worldX,viewport.hudY-viewport.worldY),i.textAlign="center";
if(e.status==="running"){
 i.fillStyle=o;i.strokeStyle="#fffaf1";i.lineWidth=5;i.font="900 32px Arial";
 i.strokeText(String(e.score),180,41);i.fillText(String(e.score),180,41);
 const count=2+e.wingTier;
 for(let j=0;j<count;j++){
 i.save();i.translate(15+j*Math.min(17,110/count),38);
 i.fillStyle=j<e.flapsRemaining?(e.rushTime?d:f):"#eee6ed";i.strokeStyle="#594467";i.lineWidth=1.3;
 i.beginPath();i.moveTo(1,0);i.quadraticCurveTo(-4,-14,12,-20);i.quadraticCurveTo(15,-5,1,0);i.fill();i.stroke();
 i.beginPath();i.moveTo(-1,4);i.lineTo(8,-13);i.stroke();i.restore()
 }
 if(e.mode==="letters"){
 e.peak=Math.max(e.peak,e.timeLeft);
 i.fillStyle="#fffaf1";i.beginPath();i.roundRect(288,2,54,54,18);i.fill();
 i.fillStyle=o;i.font="bold 32px Arial";i.fillText(h[e.alphabetIndex],315,38);
 i.fillStyle="#ded4e1";i.fillRect(274,61,72,5);
 i.fillStyle=e.timeLeft<=5?"#c63459":"#238673";i.fillRect(274,61,72*e.timeLeft/e.peak,5)
 }
}
i.restore(),i.save(),i.translate((viewport.width-360)/2-viewport.worldX,0),"ready"===e.status&&(i.fillStyle="rgba(255,250,241,0.93)",i.fillRect(31,190,298,205),i.strokeStyle=o,i.lineWidth=2,i.strokeRect(31,190,298,205),i.fillStyle=o,i.textAlign="center",i.font="900 35px Arial, sans-serif",i.fillText("MIMI FLY",180,237),i.font="900 11px Arial, sans-serif",i.fillStyle=f,i.fillText("letters"===e.mode?"MODE LETTRES \xb7 20 SECONDES":"MODE NORMAL \xb7 SCORE INFINI",180,266),i.font="800 15px Arial, sans-serif",i.fillStyle=o,i.fillText("TOUCHE POUR PARTIR",180,307),i.font="600 12px Arial, sans-serif",i.fillStyle="#746b63","letters"===e.mode?(i.fillText("Glisse ↓ au centre pour rebondir.",180,339),i.fillText("Bonne lettre +5 s · Erreur −2 s",180,362)):(i.fillText("Glisse ↓ en vol et vise le centre.",180,339),i.fillText("Rebondis vers le raccourci doré »»",180,362))),"over"===e.status&&(i.fillStyle="rgba(255,250,241,0.96)",i.fillRect(35,128,290,388),i.strokeStyle=o,i.lineWidth=2,i.strokeRect(35,128,290,388),i.fillStyle=o,i.textAlign="center",i.font="900 29px Arial, sans-serif",i.fillText("time"===e.endReason?"TEMPS \xc9COUL\xc9 !":"PLOUF !",180,171),i.font="900 21px Arial, sans-serif",i.fillText(`SCORE ${e.score}`,180,204),i.font="900 11px Arial, sans-serif",i.fillStyle=e.recordGap>0?"#746b63":f,i.fillText(e.recordGap>0?`PLUS QUE ${e.recordGap} POUR TON RECORD`:"NOUVEAU RECORD !",180,227),i.font="900 12px Arial, sans-serif",i.fillStyle="#746b63",i.fillText("MEILLEURS SCORES",180,250),(e.highScores.length>0?e.highScores:[e.score]).forEach((t,l)=>{let a=261+36*l;l===e.lastRank&&(i.fillStyle="rgba(239,128,173,0.2)",i.beginPath(),i.roundRect(67,a,226,31,9),i.fill()),i.fillStyle=l===e.lastRank?f:o,i.textAlign="left",i.font="900 14px Arial, sans-serif",i.fillText(`${l+1}.`,82,a+21),i.textAlign="right",i.font="900 17px Arial, sans-serif",i.fillText(String(t),278,a+22)}),i.textAlign="center",i.font="800 10px Arial, sans-serif",i.fillStyle=f,i.fillText(`D\xc9FI DU JOUR \xb7 ${e.dailyAttempts}/3`,180,468),i.font="900 13px Arial, sans-serif",i.fillStyle=o,i.fillText("TOUCHE POUR REJOUER",180,493)),i.restore(),e.flash>0&&(i.fillStyle=`rgba(247,183,45,${.55*e.flash})`,i.fillRect(-viewport.worldX,-viewport.worldY,viewport.width,viewport.height)),i.restore()})(a,e)}y=requestAnimationFrame(A)};return y=requestAnimationFrame(A),()=>{cancelAnimationFrame(y);viewport.dispose()}},[N]),(0,a.jsx)("main",{className:"page-shell",children:(0,a.jsxs)("section",{className:"game-column","aria-labelledby":"game-title",children:[(0,a.jsxs)("header",{className:"game-header",children:[(0,a.jsxs)("div",{children:[(0,a.jsx)("p",{className:"eyebrow",children:"Manga mini-game"}),(0,a.jsx)("h1",{id:"game-title",children:"Mimi Fly"})]}),(0,a.jsxs)("div",{className:"record","aria-live":"polite",children:[(0,a.jsx)("span",{children:"Record"}),(0,a.jsx)("strong",{children:Math.max(L,R)})]})]}),(0,a.jsxs)("div",{className:"mode-picker","aria-label":"Choisir le mode de jeu",children:[(0,a.jsxs)("button",{className:"normal"===k?"active":"",type:"button",onClick:()=>C("normal"),children:[(0,a.jsx)("span",{children:"Mode"}),(0,a.jsx)("strong",{children:"Normal"})]}),(0,a.jsxs)("button",{className:"letters"===k?"active letters":"letters",type:"button",onClick:chooseLetters,children:[(0,a.jsx)("span",{children:"Mode"}),(0,a.jsx)("strong",{children:"Lettres"})]})]}),(0,a.jsx)("div",{className:`game-frame status-${A}`,role:"application",tabIndex:0,"aria-label":"Jeu Mimi Fly. Touchez, cliquez ou appuyez sur espace pour faire sauter ou voler Mimi.",style:{touchAction:"none"},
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
 style:{position:"absolute",left:"50%",top:"68%",transform:"translateX(-50%)",zIndex:3,border:"1px solid #624e67",borderRadius:24,background:"#fffaf1",color:"#493357",padding:"0 15px",minHeight:44,font:"bold 13px sans-serif",whiteSpace:"nowrap"},
 onPointerDown:event=>event.stopPropagation(),
 onClick:event=>{event.stopPropagation();buzzOn=!buzzOn;setBuzz(buzzOn);
 try{localStorage.setItem("mimi-buzz",buzzOn?"on":"off");if(!buzzOn)navigator.vibrate?.(0)}catch{}
 if(buzzOn)u(n.kn.Light,15)},
 children:buzz?"Vibrations ✓":"Vibrations désactivées"
},"buzz")]}),(0,a.jsxs)("div",{className:"instructions",children:[(0,a.jsx)("span",{className:"tap-mark","aria-hidden":"true",children:"↑"}),(0,a.jsx)("p",{children:"letters"===k?(0,a.jsxs)(a.Fragment,{children:[(0,a.jsx)("strong",{children:"Contre la montre."})," Bonne lettre +5 secondes, mauvaise lettre −2 secondes."]}):(0,a.jsxs)(a.Fragment,{children:[(0,a.jsx)("strong",{children:"Mode classique."})," Touche pour sauter ou monter, rel\xe2che pour redescendre."]})})]})]})})}},8883:(e,t,l)=>{Promise.resolve().then(l.bind(l,1567))}},e=>{e.O(0,[118,240,938,358],()=>e(e.s=8883)),_N_E=e.O()}]);