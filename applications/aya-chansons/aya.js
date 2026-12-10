(() => {
  'use strict';
  const colors = {
    rouge: ['أَحْمَر','Ahmar','#e44661'],
    bleu: ['أَزْرَق','Azraq','#3380cf'],
    jaune: ['أَصْفَر','Asfar','#ffd24f'],
    vert: ['أَخْضَر','Akhdar','#318a60'],
    rose: ['وَرْدِيّ','Wardi','#ee91b4'],
    violet: ['بَنَفْسَجِيّ','Banafsaji','#8b5cb8'],
    blanc: ['أَبْيَض','Abyad','#fff'],
    noir: ['أَسْوَد','Aswad','#292737']
  };
  const packs = [
    {name:'Premiers crayons',keys:['rouge','bleu','jaune'],stamp:'🖍️'},
    {name:'De nouvelles couleurs',keys:['vert','rose','violet'],stamp:'🌷'},
    {name:'Mon arc-en-ciel',keys:['blanc','noir','bleu'],stamp:'🌈'}
  ];
  const key = 'kmw-aya-chansons-v1';
  let done = [];
  try {const data=JSON.parse(window.KMActivityProgress.storage.getItem(key)||'[]');if(Array.isArray(data))done=packs.map((_,i)=>i).filter(i=>data.includes(i));} catch {}
  const screen = document.querySelector('#screen');
  const clip = new Audio();
  let pack=0,step=0,questions=[],mistakes=0,answerFound=false;
  let missed=new Set(),soundRequest=0;
  document.addEventListener('km-activity-restored',event=>{
    if(event.detail.key!==key)return;
    done=packs.map((_,i)=>i).filter(i=>event.detail.value?.includes(i));
    refreshCarnet();
    window.AyaFlow?.updateHomeAction();
  });
  const nextPack=()=>packs.findIndex((_,i)=>!done.includes(i));
  const title=s=>s[0].toUpperCase()+s.slice(1);
  const shuffle=items=>{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  const button=(selector,run)=>screen.querySelector(selector)?.addEventListener('click',run);
  const stop=()=>{soundRequest++;window.AyaQuestionAudio?.stop();clip.pause();screen.querySelector('#colors-video')?.pause();};
  addEventListener('aya:pause-colors', stop);
  function render(markup,view){
    stop();window.AyaFlow.show('colors',view==='carnet'?'Mon carnet':'Les couleurs');screen.innerHTML=markup;window.scrollTo(0,0);
    const heading=screen.querySelector('h1');heading.tabIndex=-1;heading.focus({preventScroll:true});
  }
  function play(word){
    stop();
    const request=soundRequest;
    clip.src='media/'+word+'.mp3';
    clip.play().catch(()=>{if(request===soundRequest && clip.paused){const note=screen.querySelector('#sound-status');if(note)note.textContent='Réessaie en touchant Écouter.';}});
  }
  function word(key,showFrench=true){const [ar,latin]=colors[key];return `<div class="word-line"><span class="word" dir="rtl" lang="ar">${ar}</span><span>${latin}${showFrench?' · '+title(key):''}</span></div>`;}
  const progress=(n,total,label)=>`<div class="activity-bar"><span>${label}</span><div class="dots" aria-label="Étape ${n} sur ${total}">${Array.from({length:total},(_,i)=>`<i class="${i<n?'on':''}" aria-hidden="true"></i>`).join('')}</div></div>`;
  function home(){window.AyaFlow.home();}
  function colorsVideo(){window.AyaFlow.show('colors','Les couleurs');window.AyaFlow.video(screen,'colors','Les couleurs','media/couleurs.mp4?v=complete-2','media/couleurs.webp',startNext);}
  function beginQuestions(keys,review=false){
    step=0;
    questions=shuffle(keys);
    missed=new Set();
    question(review);
  }
  function directQuestions(){
    stop();
    pack=nextPack();
    if(pack<0){beginQuestions(shuffle(Object.keys(colors)).slice(0,3),true);return;}
    beginQuestions(packs[pack].keys);
  }
  function startNext(){const next=nextPack();if(next<0)directQuestions();else start(next);}
  function start(index){pack=index;step=0;discover();}
  function discover(){
    const {keys}=packs[pack], target=keys[step];
    render(`<section class="activity view">${progress(step+1,keys.length,'Les couleurs · J’écoute')}<h1>Répète avec Aya</h1><div class="lesson-image" style="--color:${colors[target][2]}" aria-hidden="true"></div>${word(target)}<button class="listen lesson-sound" type="button" id="listen">♫ Écouter</button><span id="sound-status" class="muted" role="status"></span><button class="primary" type="button" id="next">${step+1===keys.length?'À moi de jouer':'Mot suivant'} →</button></section>`,'discover');
    play(target);
    button('#listen',()=>play(target));
    button('#next',()=>{if(++step<keys.length)discover();else beginQuestions(keys);});
  }
  function question(review){
    mistakes=0;answerFound=false;
    const target=questions[step], shape=step===questions.length-1?'balloon':'crayon';
    const candidates=review?Object.keys(colors):packs[pack].keys;
    const choices=shuffle([target,...shuffle(candidates.filter(k=>k!==target)).slice(0,2)]);
    render(`<section class="activity view">${progress(step+1,questions.length,review?'Les couleurs · Je révise':'Les couleurs · Je joue')}<h1>${shape==='balloon'?'Trouve le ballon':'Choisis le crayon'}</h1>${word(target,false)}<div class="drop" id="box"><span>${shape==='balloon'?'✦ Touche le bon ballon':'▱ Dépose le crayon ici'}</span></div><div class="tray" aria-label="Choix de couleurs">${choices.map(k=>`<button type="button" class="choice" data-word="${k}" aria-label="${title(k)}" style="--color:${colors[k][2]}"><span class="shape ${shape}" aria-hidden="true"></span></button>`).join('')}</div><div class="feedback" id="feedback" role="status" aria-live="polite">${shape==='balloon'?'':'Tu peux aussi toucher un crayon.'}</div><div class="step-next"><button class="quiet" type="button" id="hint-audio" data-question-audio>🔊 Écouter la question</button><button class="primary" id="continue" type="button" hidden>${step===questions.length-1?'Terminer':'Continuer'} →</button></div></section>`,'quiz');
    const box=screen.querySelector('#box'), feedback=screen.querySelector('#feedback'), next=screen.querySelector('#continue'), listen=screen.querySelector('#hint-audio');
    const tiles=[...screen.querySelectorAll('.choice')], correct=tiles.find(t=>t.dataset.word===target);
    const hint=()=>{feedback.textContent='C’est '+target+'. Touche la couleur entourée.';correct.classList.add('hint');};
    window.AyaQuestionAudio.attach(screen,target);
    function choose(tile){
      if(answerFound)return;
      if(tile!==correct){missed.add(target);++mistakes;tile.classList.add('try');feedback.textContent='Essaie une autre couleur.';if(mistakes>=2)hint();return;}
      answerFound=true;tiles.forEach(t=>{t.classList.remove('try','hint');t.setAttribute('aria-disabled','true');});tile.classList.add('correct');box.classList.add('done');box.textContent='✓ Bien trouvé !';feedback.textContent=title(target)+' !';play(target);listen.hidden=true;next.hidden=false;next.focus({preventScroll:true});
    }
    for(const tile of tiles){
      let pointer=null,dragged=false,cancelClick=false,x=0,y=0;
      tile.addEventListener('click',()=>{if(!cancelClick)choose(tile);cancelClick=false;});
      if(shape!=='crayon')continue;
      tile.addEventListener('pointerdown',e=>{if(answerFound||!e.isPrimary||e.button!==0)return;pointer=e.pointerId;x=e.clientX;y=e.clientY;dragged=false;cancelClick=false;tile.setPointerCapture(pointer);});
      tile.addEventListener('pointermove',e=>{if(e.pointerId!==pointer)return;const dx=e.clientX-x,dy=e.clientY-y;if(Math.hypot(dx,dy)>8)dragged=true;if(!dragged)return;tile.classList.add('is-drag');tile.style.setProperty('--dx',dx+'px');tile.style.setProperty('--dy',dy+'px');box.classList.toggle('over',inBox(e));});
      function inBox(e){const {left,right,top,bottom}=box.getBoundingClientRect();return e.clientX>=left-10&&e.clientX<=right+10&&e.clientY>=top-10&&e.clientY<=bottom+10;}
      function reset(e){if(e.pointerId!==pointer)return false;pointer=null;box.classList.remove('over');tile.classList.remove('is-drag');cancelClick=dragged;return true;}
      tile.addEventListener('pointerup',e=>{if(reset(e)&&dragged&&inBox(e))choose(tile);});
      tile.addEventListener('pointercancel',reset);tile.addEventListener('lostpointercapture',reset);
    }
    next.addEventListener('click',()=>{if(++step<questions.length)question(review);else reward(review);});
  }
  function reward(review){
    if(!review&&!done.includes(pack)){done.push(pack);try{window.KMActivityProgress.storage.setItem(key,JSON.stringify(done));}catch{}}
    const next=nextPack();
    const practice=[...missed];
    const label=practice.length?'Rejouer les couleurs à revoir':next>=0?'Découvrir la série suivante':'Ouvrir mon carnet';
    render(`<section class="reward view"><img src="media/aya-bravo.webp" alt=""><h1>Tu as retrouvé les couleurs !</h1><p>${review?'Voici les mots de ton jeu.':'Tu gagnes l’autocollant '+packs[pack].name+' !'}</p><div class="word-recap" aria-label="Réécouter mes couleurs">${questions.map(k=>`<button type="button" class="listen" data-replay="${k}" aria-label="Réécouter ${k}"><i style="--swatch:${colors[k][2]}" aria-hidden="true"></i><span lang="ar" dir="rtl">${colors[k][0]}</span><span>${title(k)}</span></button>`).join('')}</div><span id="sound-status" role="status"></span><button class="primary" id="reward-next" type="button">${label} →</button>${practice.length&&next>=0?'<button class="quiet" type="button" id="more-colors">Découvrir les couleurs suivantes</button>':''}<button class="text-back" type="button" id="back-home">Retour à la maison</button></section>`,'reward');
    screen.querySelectorAll('[data-replay]').forEach(b=>b.onclick=()=>play(b.dataset.replay));
    button('#reward-next',()=>practice.length?beginQuestions(practice,true):next>=0?start(next):carnet());
    button('#more-colors',()=>start(next));
    button('#back-home',home);
  }
  function allStickers(){
    return [...packs.map((pack,i)=>({...pack,earned:done.includes(i)})),...(window.AyaPremium?.stickers()||[])];
  }
  function refreshCarnet(){
    if(screen.hidden || !screen.querySelector('.carnet')) return;
    const collection=allStickers();
    for(const [i,sticker] of screen.querySelectorAll('.carnet .sticker').entries()){
      const {earned,name,stamp}=collection[i];
      sticker.classList.toggle('locked',!earned);
      sticker.setAttribute('aria-label',(earned?'Gagné':'À gagner')+' : '+name);
      sticker.textContent=earned?stamp:'☆';
    }
    screen.querySelector('[data-sticker-count]').textContent=collection.filter(item=>item.earned).length+' / '+collection.length+' autocollants';
    screen.querySelector('#carnet-play').textContent=(nextPack()<0?'Réviser les couleurs':'Jouer aux couleurs')+' →';
  }
  function carnet(){
    render(`<section class="carnet view"><p class="eyebrow">Mes chansons avec Aya</p><h1>Mon carnet</h1><div class="stickers">${allStickers().map(({name})=>`<div class="stamp"><span class="sticker" role="img"></span><small>${name}</small></div>`).join('')}</div><p data-sticker-count></p><button class="primary" type="button" id="carnet-play"></button><button class="text-back" type="button" id="carnet-back">Retour à Aya</button></section>`,'carnet');
    refreshCarnet();
    button('#carnet-play',startNext);button('#carnet-back',home);
  }
  
  document.querySelector('#book').addEventListener('click',()=>screen.querySelector('.carnet')?home():carnet());
  function catalogReturn(){
    const destination=new URL('/Applications.dc.html#mon-coin-arabe',location.origin);
    const params=new URLSearchParams(location.search);
    let source=null;
    try {
      const ref=new URL(document.referrer);
      if(ref.origin===location.origin)source=ref;
    } catch {}
    const preview=[params,source?.searchParams].some(p=>p?.get('preview')==='1');
    let guest=[params,source?.searchParams].some(p=>p?.get('guest')==='1');
    try {
      guest ||= sessionStorage.getItem('km-guest-mode')==='1';
      if(!guest&&!preview&&!source&&!window.webkit?.messageHandlers?.kmShell){
        const hasAccount=Object.keys(localStorage).some(k=>/^sb-[\w-]+-auth-token$/.test(k));
        guest=window.KMActivityProgress.scope==='guest'&&!hasAccount;
      }
    } catch {}
    if(guest)destination.searchParams.set('guest','1');
    if(preview)destination.searchParams.set('preview','1');
    const theme=params.get('theme')||source?.searchParams.get('theme');
    if(theme==='girl'||theme==='boy')destination.searchParams.set('theme',theme);
    return destination.href;
  }
  document.querySelector('#catalog').href=catalogReturn();
  function homeAction(){
    if(!done.length)return {label:'Commencer par les couleurs',start:colorsVideo};
    return {label:nextPack()<0?'Rejouer avec mes couleurs':'Continuer les couleurs',start:startNext};
  }
  window.AyaColors={video:colorsVideo,game:startNext,questions:directQuestions,homeAction,stop,refreshCarnet};
})();
