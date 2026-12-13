(() => {
 'use strict';
 const screen=document.querySelector('#screen'), lesson=document.querySelector('#aya-premium');
 const top=document.querySelector('.top'), back=document.querySelector('#home');
 const catalog=document.querySelector('#catalog'),book=document.querySelector('#book');
 const {topics}=window.AyaVocabulary;
 const order=Object.keys(topics);
 let releaseVideo=null;
 const storage='kmw-aya-watch-v2';
 const read=()=>{try{return JSON.parse(window.KMActivityProgress.storage.getItem(storage))||{};}catch{return {};}};
 const write=value=>{try{window.KMActivityProgress.storage.setItem(storage,JSON.stringify(value));}catch{}};
 function mode(value){document.body.dataset.ayaView=value;}
 function leave(){
  releaseVideo?.();releaseVideo=null;
  window.AyaQuestionAudio.stop();
  dispatchEvent(new Event('aya:leave'));
 }
 function show(key,title){
  if(key!=='carnet')window.KMActivityProgress.remember('/applications/aya-chansons/?lecon='+key);
  leave();mode('lesson');screen.hidden=key!=='colors'&&key!=='carnet';lesson.hidden=!screen.hidden;
  catalog.hidden=true;book.hidden=true;back.hidden=false;back.textContent='← Mes chansons';back.setAttribute('aria-label','Retour aux chansons');
  top.dataset.lesson=title;screen.replaceChildren();document.querySelector('#premium-content').replaceChildren();
  if(history.state?.ayaLesson!==key){if(history.state?.ayaLesson)history.replaceState({ayaLesson:key},'', '#'+key);else history.pushState({ayaLesson:key},'', '#'+key);}
  window.scrollTo(0,0);
 }
 function renderHome(){
  leave();mode('home');lesson.hidden=true;screen.hidden=false;catalog.hidden=false;book.hidden=false;
  top.dataset.lesson='';back.hidden=true;
  const cards=order.map(key=>{
   const topic=topics[key];
   return `<article class="song-entry entry-${key}">
      <button type="button" class="listen-song" data-song="${key}" aria-label="Écouter la chanson · ${topic.name}">
        <span class="album-art"><img src="media/themes/${key}.webp" width="160" height="160" alt=""><span aria-hidden="true">▶</span></span>
        <span class="entry-text"><strong>${topic.name}</strong><small>${key==='colors'?'Gratuit':'Famille'}</small></span>
      </button>
      <button type="button" class="study-song" data-questions="${key}" aria-label="Jouer · ${topic.name}">Jouer <span aria-hidden="true">›</span></button>
    </article>`;
  });
  screen.innerHTML=`<section class="sing-start"><div><h1>L’arabe en chansons</h1>
   <p id="song-suggestion"></p><button class="primary" type="button" id="start-song"></button></div>
   <div class="singing-aya" aria-hidden="true"><img src="media/aya.webp" alt=""><i>♪</i><i>♫</i></div></section>
   <section class="song-shelf" aria-label="Mes chansons">${cards.join('')}</section>`;
  screen.querySelectorAll('[data-song]').forEach(b=>b.onclick=()=>open(b.dataset.song));
  screen.querySelectorAll('[data-questions]').forEach(b=>b.onclick=()=>open(b.dataset.questions,'questions'));
  updateHomeAction();
  screen.querySelector('h1').tabIndex=-1;screen.querySelector('h1').focus({preventScroll:true});window.scrollTo(0,0);
 }
 function updateHomeAction(){
  const button=screen.querySelector('#start-song');
  if(!button)return;
  const saved=read(),last=saved.last;
  const resume=Object.hasOwn(topics,last) && Number(saved[last])>0;
  const action=resume ? {hint:topics[last].name,label:'Reprendre la chanson',start:()=>open(last)} : window.AyaStudy.recommend();
  screen.querySelector('#song-suggestion').textContent=action.hint;
  button.textContent=action.label+' →';
  button.onclick=action.start;
  for(const key of order){
   const count=window.AyaStudy.count(key);
   const detail=screen.querySelector('[data-song="'+key+'"] small');
   detail.textContent=(key==='colors'?'Gratuit':'Famille')+' · '+count+'/'+topics[key].words.length+' mots';
  }
  window.AyaStudy.report();
 }
 function home(){if(history.state?.ayaLesson){history.back();}else renderHome();}
 function open(key,destination='video',selected){
  if(!Object.hasOwn(topics,key))return;
  if(key!=='colors'){window.AyaPremium.open(key,destination);return;}
  show(key,topics[key].name);
  if(destination==='video'){
    video(screen,key,topics[key].name,'media/couleurs.mp4?v=complete-2','media/couleurs.webp',()=>window.AyaStudy.start(screen,key,'discover'));
  }else window.AyaStudy.start(screen,key,destination,selected);
 }
 function next(key){open(order[(order.indexOf(key)+1)%order.length]);}
 function video(root,key,title,src,poster,game){
  mode('video');const saved=read();saved.last=key;write(saved);
  root.innerHTML=`<section class="watch-screen" aria-label="${title}"><div class="watch-title"><div><h1>${title}</h1><p class="watch-next-hint">Écoute, puis joue avec les mots.</p></div><button class="nav" type="button" id="expand-video" aria-label="Afficher la vidéo en plein écran">⛶ <span>Plein écran</span></button></div><div class="watch-stage"><video controls autoplay controlslist="nofullscreen nodownload noremoteplayback" disablepictureinpicture playsinline preload="metadata" poster="${poster}" aria-label="${title}"></video></div><div class="watch-actions"><div class="watch-companion"><img src="media/aya.webp" alt="" width="48" height="60"><p>À toi de répéter !</p></div><button type="button" class="primary" id="watch-questions">Découvrir les mots →</button></div><p class="watch-error" role="status" hidden>La vidéo n’a pas chargé. <button type="button" class="quiet" id="watch-retry">Réessayer</button></p></section>`;
  const player=root.querySelector('video'),expand=root.querySelector('#expand-video');
  root.querySelector('h1').tabIndex=-1;root.querySelector('h1').focus({preventScroll:true});
  const listeners=new AbortController(), options={signal:listeners.signal};
  player.src=src;let lastSaved=-1, movedOn=false;
  const persist=()=>{
    if(movedOn||player.readyState<1||!Number.isFinite(player.currentTime))return;
    const data=read();data.last=key;data[key]=player.ended?0:player.currentTime;write(data);
  };
  function closePlayer(){
    persist();
    movedOn=true;
    listeners.abort();
    player.pause();
    player.removeAttribute('src');
    player.load();
    releaseVideo=null;
  }
  releaseVideo=closePlayer;
  function learnWords(){
    if(movedOn)return;
    movedOn=true;
    const data=read();data.last=key;data[key]=0;write(data);
    closePlayer();mode('game');game();
  }
  player.addEventListener('loadedmetadata',()=>{const at=Number(read()[key]);if(Number.isFinite(at)&&at>0&&at<player.duration-3)player.currentTime=at;},options);
  player.addEventListener('timeupdate',()=>{const tick=Math.floor(player.currentTime/3);if(tick!==lastSaved){lastSaved=tick;persist();}},options);
  player.addEventListener('pause',persist,options);
  const videoError=root.querySelector('.watch-error');
  player.addEventListener('error',()=>{videoError.hidden=false;},options);
  player.addEventListener('ended',()=>{
   persist();if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});if(player.webkitDisplayingFullscreen)player.webkitExitFullscreen?.();
   learnWords();
  },options);
  root.querySelector('#watch-questions').onclick=learnWords;
  root.querySelector('#watch-retry').onclick=()=>{root.querySelector('.watch-error').hidden=true;player.load();player.play().catch(()=>{});};
  player.play().catch(()=>{ /* Mobile browsers may require touching the native play control. */ });
  expand.onclick=()=>{const shell=root.querySelector('.watch-screen');if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});else if(shell.requestFullscreen)shell.requestFullscreen().catch(()=>shell.classList.toggle('expanded'));else shell.classList.toggle('expanded');};
 }
 back.onclick=home;
 function restore(){
  const key=history.state?.ayaLesson;
  if(key==='carnet')window.AyaStudy.carnet();
  else if(Object.hasOwn(topics,key))open(key);
  else renderHome();
 }
 addEventListener('popstate',restore);
 addEventListener('pagehide',leave);
 addEventListener('pageshow',event=>{
  if(!event.persisted)return;
  restore();
 });
 window.AyaFlow={home,show,mode,open,next,video,updateHomeAction,init(){
  const key=new URLSearchParams(location.search).get('lecon')||location.hash.slice(1);
  history.replaceState({ayaHome:true},'',location.pathname+location.search+'#home');renderHome();if(Object.hasOwn(topics,key))open(key);
 }};
})();
