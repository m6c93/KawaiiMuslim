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
