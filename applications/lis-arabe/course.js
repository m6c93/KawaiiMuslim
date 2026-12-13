(()=>{'use strict';
const C=window.KMCurriculum,D=window.ReadArabic,L=D.letters,A=document.getElementById('app'),S=window.KMCourseState,units=[...C.units,...window.KMReadingTexts];
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const missions=units.flatMap(u=>u.missions.map(m=>({...m,unit:u.id}))),byId=new Map(missions.map(m=>[m.id,m]));
const owner=window.KMActivityProgress, key='kmw-read-course-v2';
try {
 if(new URLSearchParams(location.search).get('guest')==='1'||sessionStorage.getItem('km-guest-mode')==='1'){
  $('courseBack').href='/Applications.dc.html?guest=1#mon-coin-arabe';
 }
} catch {}
let raw;
try {
 let data=owner.storage.getItem(key);
 // Older child records include the owning child's ID. Other legacy records are unattributed.
 if (!data && owner.scope?.startsWith('child:')) data=localStorage.getItem(key+':'+owner.scope.slice(6));
 raw=JSON.parse(data);
} catch {}
let state=S.createState(raw,missions.map(m=>m.id)),view='home',unitShown=0,current=null,session=null,tasks=[],step=0,answered=false,attemptBad=false,playingId=0,noticeTimer;
const requested=new URLSearchParams(location.search).get('etape');
let stage=requested!==null && /^\d+$/.test(requested) && units[Number(requested)] ? Number(requested):null;
if(!units[state.start])state.start=0;
const levels=[
 {from:0,to:6,name:'Débutant',goal:'Des lettres aux premiers mots',sample:'بَ'},
 {from:6,to:14,name:'En route',goal:'Formes et sons',sample:'بَاب'},
 {from:14,to:17,name:'Autonome',goal:'Mots et phrases',sample:'هٰذَا بَيْتٌ.'},
 {from:17,to:20,name:'Confirmé',goal:'Récits et déductions',sample:'بَعْدَ ذٰلِكَ'}
];
const levelOf=index=>levels.find(level=>index>=level.from && index<level.to);
const access=()=>window.KMArabicAccess||{full:false,status:'guest'},allowed=m=>m.unit===0||access().full;
const audio=new Audio();audio.id='pronunciationAudio';audio.preload='none';audio.hidden=true;document.body.append(audio);
const vowels=window.KMVowels, dictation=window.KMDictee;
let nextSound,dictationPad;
const alphabet=missions.filter(m=>m.unit<2);
const introduced=m=>info(m.id).passed||info(m.id).audioLater;
const learned=()=>alphabet.filter(introduced).map(m=>m.tasks[0].letter);
const firstSteps=()=>alphabet.filter(m=>m.unit===0);
const firstPending=()=>firstSteps().find(m=>!introduced(m));
// A stale prompt from the old three-letter quiz must not reappear after an update.
for(const m of alphabet){
  const result=info(m.id);
  if(result.contrast&&!vowels.safeContrast(m,{known:learned()},result.contrast))result.contrast=null;
}
const bookmark=state.resume;
const savedLetter=byId.get(bookmark?.id);
if(savedLetter?.unit<2&&bookmark.edition<7){
  const old=S.sequence(savedLetter,bookmark,info(savedLetter.id))[bookmark.step];
  bookmark.edition=7;
  bookmark.known=learned();
  bookmark.contrast=null;
  const revised=S.sequence(savedLetter,bookmark,info(savedLetter.id));
  const same=revised.findIndex(t=>t.id===old?.id);
  // Keep a started dictation and any already completed syllable work. Restart
  // the sound model for removed quizzes instead of jumping to an unknown item.
  bookmark.step=bookmark.review?0:old?.kind==='dictation'&&bookmark.pen&&same>=0?same:
    old?.kind==='card'?0:old?.kind==='vowels'?1:old?.vowel&&same>=0?same:1;
}
const V=window.KMVoix, stories=window.KMHistoires.stories;
const icon=window.KMLagoon.speaker;
const oralLabels={confirmed:'Lecture autonome confirmée par un adulte',solo:'Lecture en solo, à faire écouter',help:'Lecture avec aide',retry:'Lecture à reprendre'};
const nameIndex=value=>L.findIndex(([,name])=>name===value);
const isAr=value=>/^[\u0600-\u06ff\s.]+$/u.test(value);
// The printed cues are French transliterations. They must not be read by
// the French voice (notably the nasal vowels in « an » and « in »).
const phonetic=new Map(Object.entries({
  a:'أَ',i:'إِ',ou:'أُ',â:'آ',î:'إِي',oû:'أُو',an:'أَنْ',in:'إِنْ',oun:'أُنْ',
  'wal-bâb':'وَالْبَاب','wa al-bâb':'وَ، أَلْبَاب','wa bâb':'وَ بَاب',
  'wal-qamar':'وَالْقَمَر','wa-al-qamar':'وَ، أَلْقَمَر','wa-qamar':'وَ قَمَر',
  'al-bâb':'الْبَاب','l-bâb':'لْبَاب','bâb':'بَاب',
  'wal-kitâb':'وَالْكِتَاب','wa-al-kitâb':'وَ، أَلْكِتَاب','wa-kitâb':'وَ كِتَاب',
  'wa-anâ':'وَأَنَا','wanâ':'وَنَا','anâ':'أَنَا',
  'al-bayt':'الْبَيْت','l-bayt':'لْبَيْت','bayt':'بَيْت',
  'hâdhâ':'هَاذَا','hidhâ':'هِذَا','houdhou':'هُذُ','dhâ':'ذَا','dhi':'ذِ','dhou':'ذُ'
}));
// Preserve case. Bâ is a letter name, bâ a long syllable and ba a short one.
L.forEach((_,n)=>{
  for(const s of vowels.soundsFor(n)){
    phonetic.set(s.phon,s.ar);
    phonetic.set(s.longPhon,s.extended);
  }
});
function voiceButton(value,label){
  const n=nameIndex(value);
  const sound=phonetic.get(value)||value;
  const dataset=n!==-1?'data-audio="'+n+'"':isAr(sound)?'data-pronounce="'+esc(sound)+'"':'data-french="'+esc(value)+'"';
  return `<button class="voice-key" ${dataset} aria-label="${esc(label)}">${icon}</button>`;
}
function instructions(t){
  if(t.kind==='vowels'){
    const sound=t.sounds.find(s=>s.key===session.vowelLast);
    return sound.clue+'. Touche la carte, écoute et répète le son.';
  }
  if(t.kind==='longSounds')return session.stretch%2
    ? 'Touche la carte et tiens la voyelle pendant deux temps.'
    : 'Touche la carte et répète le son en un temps.';
  if(t.kind==='dictation'&&!answered)return t.explain;
  if(t.kind==='vowelFish'&&!answered)return 'Touche le haut-parleur, puis pêche le poisson qui porte le son que tu as entendu.';
  if(t.kind==='vowelMark'&&!answered)return 'Écoute, puis touche le signe qui donne ce son à la lettre.';
  if(t.nameAndSound)return 'Touche la première carte pour entendre le nom de la lettre. Touche la deuxième pour entendre le son avec la voyelle.';
  if(t.kind==='oral' && answered)return oralLabels[session.transfer]+'. Tu peux réécouter et relire.';
  if(answered && t.kind!=='card')return 'Bien joué. Touche le grand bouton pour continuer.';
  if(t.kind==='oral')return 'Lis à haute voix, puis choisis si tu es seul ou si un adulte peut t’écouter.';
  if(t.kind==='card' && t.letter!==undefined)return 'Touche la voile et répète le nom de la lettre. '+t.text.split('.')[0]+'.';
  if(t.kind==='fish')return t.audioOnly?'Touche le haut-parleur sous la mer. Trouve la lettre que tu entends sur un des poissons.':t.title+'. Touche le poisson qui porte cette lettre.';
  if(t.kind==='build'||t.kind==='door')return t.title+'. Touche les lettres dans le bon ordre, en commençant à droite.';
  if(t.kind==='vowelquiz')return 'Écoute le son, puis touche le signe qui convient.';
  if(t.kind==='contrast')return (A.querySelector('.review-question')?.textContent||'Observe les deux réponses que tu avais confondues.')+' Écoute-les puis réessaie sans aide.';
  if(t.kind==='blend')return 'Commence à droite. Écoute le modèle et répète chaque son.';
  if(t.kind==='decode'||t.kind==='compare')return A.querySelector('[data-try-reading]')?'Commence à droite. Lis à haute voix. Ensuite, touche le grand bouton pour vérifier.':'Écoute les sons, choisis et vérifie ta réponse.';
  if(A.querySelector('[data-reveal-reading]'))return 'Essaie de lire tout seul, de droite à gauche. Puis touche le bouton pour continuer.';
  if(t.kind==='card')return t.title+'. '+(t.text||'Lis de droite à gauche.').replace(/[\u0600-\u06ff]+/gu,'');
  return t.title+(t.audio?' Touche le haut-parleur puis choisis une réponse.':'');
}
function choices(t){
  const listening=!!t.audio;
  return shuffle(t.options).map((value,index)=>{
    const choice=`<button class="choice-tile ${t.latin?'':'arabic'}" ${t.latin?'':'lang="ar"'} data-choice="${esc(value)}" ${listening?'disabled data-listen-first':''}>${esc(value)}</button>`;
    return t.latin?`<div class="spoken-choice">${voiceButton(value,'Écouter la réponse '+(index+1))}${choice}</div>`:choice;
  }).join('');
}
function focusValue(value){
  const n=nameIndex(value);
  return n<0?'<bdi '+(isAr(value)?'lang="ar"':'')+'>'+esc(value)+'</bdi>':
    '<span class="letter-pair"><bdi lang="ar">'+L[n][0]+'</bdi> '+esc(value)+'</span>';
}
function contrastMarkup(pair){
  return `<div class="contrast-pair">${[pair.expected,pair.chosen].map((value,i)=>`<div>
    <small>${i?'Ton choix':'Réponse attendue'}</small>${focusValue(value)}
    ${voiceButton(value,'Écouter '+value)}</div>`).join('')}</div>`;
}
function contrast(root,task){
  const source=task.prompt && window.KMReadingPractice.tasksFor(current,task.variant).find(t=>t.id===task.prompt);
  let context='',clue='';
  if(source && source.answer===task.expected){
    context='<p class="review-question">'+esc(source.title)+'</p>';
    if(source.ar && nameIndex(source.answer)<0){
      const text='<p lang="ar" dir="rtl" class="arabic review-text">'+esc(source.vocalized||source.ar)+'</p>';
      context+=source.ar.length>70?'<details><summary>Relire le passage</summary>'+text+'</details>':text;
    }
    if(source.explain)clue='<p>'+esc(source.explain)+'</p>';
  }
  root.innerHTML=context+contrastMarkup(task)+(clue||'<p>Compare les deux, puis réessaie sans modèle.</p>')+
    '<button class="primary" data-contrast>Je suis prêt →</button>';
  root.querySelector('[data-contrast]').onclick=()=>{answered=true;step++;showTask()};
}
function rememberError(difference){
  if (!difference || tasks[step].kind==='oral')return;
  const {expected,chosen}=difference;
  if (typeof expected!=='string'||typeof chosen!=='string'||expected===chosen||
      !expected.trim()||!chosen.trim()||Math.max(expected.length,chosen.length)>120)return;
  const old=session.contrast||info(current.id).contrast;
  const repeated=old && old.expected===expected && old.chosen===chosen;
  if (!session.contrast || repeated) {
    session.contrast={expected,chosen,count:repeated?old.count+1:1};
    if(tasks[step].kind==='choice'){
      session.contrast.prompt=tasks[step].id;
      session.contrast.variant=session.variant;
    }
  }
}
function focusNote(pair){
  return `<div class="focus-note"><strong>À distinguer${pair.count>1?' · '+pair.count+' fois':''}</strong>
    <span>${focusValue(pair.expected)} et ${focusValue(pair.chosen)}</span></div>`;
}
function shelf(){
  const done=stories.filter(story=>state.stories[story.id]).length;
  return `<button class="mission-card shelf" data-stories>
    <span class="book-mark">${window.KMLagoon.portrait}</span>
    <span><strong>Les histoires d’Aya et Mimi</strong><small>${done?done+' sur '+stories.length+' lues':'Des premiers récits aux enquêtes'}</small></span>
    <span aria-hidden="true">${access().full?'›':'🔒'}</span></button>`;
}
function library(){
  if(!access().full){preview('stories');return}
  A.innerHTML=`<button class="secondary" data-nav="home">‹ Parcours</button><h1>Je lis une histoire</h1>
    <p>Choisis un récit. Lis chaque phrase à voix haute avant de l’écouter.</p>
    <div class="mission-list">${stories.map(({title,id,unit},i)=>{
      const result=state.stories[id];
      return `<button class="mission-card" data-story="${id}">
        <span class="mission-number">${i+1}</span><span><strong>${esc(title)}</strong>
        <small>${result?result.correct+' / '+result.total+' du premier coup':esc(units[unit].title)}</small></span>
        <span aria-hidden="true">›</span></button>`;
    }).join('')}</div>`;
}
function readStory(story){
  if(!access().full || !story)return;
  cleanup();
  view='story';document.body.dataset.mode='story';
  window.dispatchEvent(new CustomEvent('km-arabic-view',{detail:{view}}));
  window.KMHistoires.render(A,story,{listen:V.ar,stop,back:()=>route('library'),finish:(correct,total)=>{
    stop();
    state.stories[story.id]={correct,total};
    persist();
    const next=stories[stories.indexOf(story)+1];
    A.innerHTML=`<section class="study finish"><h1>${esc(story.title)}</h1><div class="panel">
      <strong>Histoire terminée !</strong><p>${correct} / ${total} du premier coup</p>
      ${meter(correct,total)}<p>${correct===total?'Tu as retrouvé les deux indices.':'Relis l’histoire pour retrouver les indices.'}</p>
      </div><button class="primary" ${correct<total?'data-story="'+story.id+'"':next?'data-story="'+next.id+'"':'data-nav="home"'}>${correct<total?'Relire':next?'Histoire suivante':'Mon parcours'} →</button>
      <button class="quiet-link" data-stories>Choisir une histoire</button></section>`;
    window.scrollTo(0,0);
  }});
}
function progressDetails(){
  const observed=missions.filter(m=>allowed(m) && info(m.id).transfer);
  const confirmed=observed.filter(m=>info(m.id).transfer==='confirmed').length;
  const revisit=observed.filter(m=>info(m.id).transfer!=='confirmed');
  const focus=missions.filter(m=>allowed(m)&&info(m.id).contrast)
    .sort((a,b)=>info(b.id).contrast.count-info(a.id).contrast.count);
  const oralDetail=observed.length?`<div class="panel reading-report">
    <strong>Lecture à voix haute</strong><p>Lectures sans aide confirmées par un adulte · ${confirmed} / ${observed.length}</p>
    ${revisit.length?`<details><summary>${revisit.length} à réécouter ensemble</summary>${revisit.map(m=>`<button class="quiet-link" data-oral-review="${m.id}">${esc(m.title)} · ${oralLabels[info(m.id).transfer]}</button>`).join('')}</details>`:''}</div>`:'';
  return oralDetail+(focus.length?`<div class="panel reading-report"><strong>Mes confusions</strong>
    ${focus.slice(0,3).map(m=>`<button data-focus-review="${m.id}">${focusNote(info(m.id).contrast)}<span aria-hidden="true">›</span></button>`).join('')}</div>`:'');
}
function oralReview(id){
  const m=byId.get(id);
  if(!m || !allowed(m) || !info(id).transfer)return;
  const task=window.KMOral.task(m,info(id).variant?0:1);
  if(!task)return;
  cleanup();view='oral-review';document.body.dataset.mode='oral-review';
  A.innerHTML=`<button class="secondary" data-nav="progress">‹ Mes progrès</button><h1>${esc(task.title)}</h1>
  <div class="panel task-content"></div>`;
  window.KMOral.render(A.querySelector('.task-content'),task,{listen:V.ar,finish:status=>{
    state.results[id].transfer=status;
    persist();
    A.insertAdjacentHTML('beforeend','<button class="primary" data-nav="progress">Retour au bilan</button>');
  }});
  window.scrollTo(0,0);
}

V.connect({stop,play,notify});
function persist(){try{owner.storage.setItem(key,JSON.stringify(state))}catch{notify('La progression ne peut pas être enregistrée sur cet appareil.')}}
function notify(s){$('audioStatus').textContent=s;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('audioStatus').textContent='',6000)}
let playingButton;
function releaseButton(){
  playingButton?.classList.remove('voice-active');
  playingButton=null;
}
audio.addEventListener('ended',releaseButton);
audio.addEventListener('error',releaseButton);
function stop(){V.cancel();releaseButton();playingId++;audio.pause();audio.removeAttribute('src');audio.load();$('audioStatus').textContent=''}
function play(file,button,events={}){
  if(!file)return;
  stop();
  playingButton=button;
  button?.classList.add('voice-active');
  const notice=A.querySelector('.sound-notice');
  if(notice)notice.hidden=true;
  const id=playingId;
  audio.src='audio/mama-v4/'+file+'.mp3?v=ar2';
  audio.play().then(()=>{
    if(id!==playingId)return;
    events.start?.();
    if(view!=='lesson' || audioFor(tasks[step]||{})!==file)return;
    A.querySelectorAll('[data-listen-first]').forEach(b=>{b.disabled=false;b.removeAttribute('data-listen-first')});
    A.querySelector('.listen-needed')?.setAttribute('hidden','');
  }).catch(e=>{
    if(id!==playingId)return;
    releaseButton();
    if(events.fail){events.fail();return}
    if(notice){
      notice.hidden=false;
      notice.textContent='Son indisponible. Tu peux continuer.';
    }else if(e.name!=='AbortError')notify('Le son ne démarre pas. Réessaie ou utilise l’aide sans son.');
  });
}
function letterAudio(n){return 'letter-'+String(n+1).padStart(2,'0')}
function soundFile(n,m){return 'sound-'+String(n+1).padStart(2,'0')+'-'+['a','i','u'][['َ','ِ','ُ'].indexOf(m)]}
function shuffle(a){const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
function info(id){return state.results[id]||{seen:false,passed:false}}

function due(){
  return missions.filter(m=>allowed(m) && info(m.id).seen && (!info(m.id).passed || info(m.id).due<=Date.now()))
    .sort((a,b)=>info(a.id).due-info(b.id).due);
}
function recommendation(){
  const saved=byId.get(state.resume?.id);
  if(saved && (stage===null || saved.unit===stage) && (allowed(saved)||stage!==null||access().status==='checking')){
    return {mission:saved,resume:true,review:state.resume.review};
  }
  return S.plan(missions,due(),state,stage);
}
function actionFor(plan){
  const m=plan.mission;
  if(plan.resume)return 'Reprendre '+m.title;
  if(plan.review)return 'Revoir '+m.title;
  if(m.letters)return 'Découvrir '+L[m.letters[0]][1];
  return m.title;
}
function report(){
  const plan=recommendation();
  if(access().status==='checking')return;
  window.KMArabicPath?.report('read',{
    done:missions.filter(m=>info(m.id).passed).length,
    total:missions.length, next:actionFor(plan), stage:plan.mission.unit,
    review:due().length, locked:!allowed(plan.mission), reviewing:!!plan.review,
    reviewAt:(!plan.resume && (!state.lastReview || plan.complete)) ?
      Math.min(...missions.filter(m=>allowed(m) && info(m.id).passed && info(m.id).due>Date.now()).map(m=>info(m.id).due)) : null
  });
}
function status(m){
  if(state.resume?.id===m.id)return 'Reprendre';
  const r=info(m.id);
  if(!r.seen && m.tasks[0].letter!==undefined)return 'Je découvre ses sons, puis j’écris.';
  if(!r.seen)return m.minutes;
  return r.passed && r.due>Date.now()?'Réussi':'À revoir';
}
function cleanup(){window.KMPlay?.cleanup();stop();document.querySelectorAll('.course-modal').forEach(x=>x.close())}
function route(v,i){cleanup();view=v;document.body.dataset.mode=v;document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.nav===v));if(v==='home')home();else if(v==='unit'){unitShown=i;unitPage(i)}else if(v==='progress')progress();else if(v==='workshop')workshop();else if(v==='library')library();window.scrollTo({top:0,behavior:'instant'});window.dispatchEvent(new CustomEvent('km-arabic-view',{detail:{view}}));}

function meter(done,total){
  return `<progress value="${done}" max="${total}" aria-label="${done} sur ${total}"></progress>`;
}
function home(){
  const plan=recommendation(), next=plan.mission, level=levelOf(next.unit);
  const result=info(next.id), locked=!allowed(next);
  const letter=next.tasks[0].letter;
  const title=letter!==undefined?L[letter][1]:next.title;
  const alphabetDone=missions.filter(m=>m.unit<2 && info(m.id).passed).length;
  const goal=letter===undefined?next.goal:
    'J’écoute '+title+', je répète ses sons courts et longs, puis j’écris.';
  const stageName=plan.resume?'Reprendre':plan.complete?'Parcours terminé':plan.review?'Révision':level.name;
  let action=letter!==undefined?'Découvrir '+title:'Commencer';
  if(plan.review)action=result.audioLater?'Reprendre l’écoute':result.missed?.length?'Reprendre mes erreurs':'Réviser';
  if(plan.resume)action='Reprendre';
  if(locked)action=access().status==='checking'?'Vérification…':'Voir l’accès Famille';
  const unitMissions=missions.filter(m=>m.unit===next.unit);
  const count=unitMissions.filter(m=>info(m.id).passed).length;
  const model=next.tasks[0];
  const artwork=model.ar?.split(' ')[0] || model.forms?.[0].shapes[2];
  const startAt=plan.resume?state.resume.step+1:null;
  const total=plan.resume?S.sequence(next,state.resume,result).length:0;
  A.innerHTML=`<section class="next-reading">
    <div class="next-copy"><strong class="eyebrow">${stageName} · ${startAt?'Étape '+Math.min(startAt,total)+' sur '+total:next.minutes}</strong>
      <h1 dir="auto">${esc(title)}</h1>
      <p>${esc(goal)}</p>
    </div>
    ${letter!==undefined?window.KMLagoon.vignette(esc(artwork)):`<div class="reading-art" aria-hidden="true">
      <span class="paper-sample arabic ${letter!==undefined?'single':next.unit>=15 || artwork.length>6?'phrase':''}" lang="ar">${esc(artwork)}</span>
      <span class="mimi-sprite"></span>
    </div>`}
    <button class="primary" data-resume ${locked&&access().status==='checking'?'disabled':''}>${esc(action)} <span aria-hidden="true">→</span></button>
    ${locked?'<button class="quiet-link" data-free>Revoir les lettres gratuites</button>':''}
  </section>
  <div class="path-heading"><h2>${letter!==undefined?'Mon alphabet':'Mon étape'}</h2><span>${letter!==undefined?alphabetDone+' / 28 lettres':count+' / '+unitMissions.length+' réussies'}</span></div>
  ${letter!==undefined?meter(alphabetDone,28):meter(count,unitMissions.length)}
  <div class="levels">${levels.map(l=>`
    <details class="reading-level" ${level===l?'open':''} name="reading-level">
      <summary><span class="level-mark arabic" lang="ar">${esc(l.sample)}</span><span><strong>${l.name}</strong><small>${l.goal}</small></span></summary>
      ${units.slice(l.from,l.to).map(unit=>{
        const done=unit.missions.filter(m=>info(m.id).passed).length;
        const closed=unit.id>0&&!access().full;
        return `<button data-unit="${unit.id}" ${unit.id===next.unit?'aria-current="step"':''}>
          <span>${esc(unit.id===0?'Mes premières lettres':unit.id===1?'Les 25 lettres suivantes':unit.title)}</span><small>${closed?'<span aria-label="Famille">🔒</span>':done===unit.missions.length?'✓':done+' / '+unit.missions.length}</small>
        </button>`;
      }).join('')}
    </details>`).join('')}</div>
    ${next.unit>=14 && access().full?shelf():''}
    <button class="quiet-link" data-parents>Comment apprendre et réviser ?</button>`;
  report();
}
function unitPage(i){
  const u=units[i];
  if(!u)return route('home');
  if(i>0&&!access().full)return preview(i);
  const inProgress=u.missions.find(m=>m.id===state.resume?.id);
  const next=inProgress || u.missions.find(m=>!introduced(m)) || u.missions[0];
  const visible=i===0?u.missions.filter(m=>introduced(m)&&m!==next):u.missions;
  if(i===0){
    const [glyph,name]=L[next.tasks[0].letter];
    A.innerHTML=`<button class="secondary" data-nav="home">‹ Parcours</button>
      <section class="next-reading first-letter">
        <div class="next-copy"><strong class="eyebrow">${introduced(next)?'Je révise':['Ma première lettre','Ma deuxième lettre','Ma troisième lettre'][u.missions.indexOf(next)]}</strong>
          <h1>${esc(name)}</h1><p>Écoute, répète, puis écris avec Mimi.</p></div>
        ${window.KMLagoon.vignette(glyph)}
        <button class="primary" data-mission="${next.id}" aria-current="step">${inProgress?'Reprendre':introduced(next)?'Revoir':'Découvrir'} ${esc(name)} →</button>
      </section>
      ${visible.length?`<details class="panel"><summary>Revoir mes lettres</summary>
        <div class="mission-list">${visible.map(m=>`<button class="mission-card" data-mission="${m.id}"><strong>${esc(m.title)}</strong><span>›</span></button>`).join('')}</div></details>`:''}`;
    return;
  }
  A.innerHTML=`<button class="secondary" data-nav="home">‹ Parcours</button>
    <h1>${esc(i===1?'Les 25 lettres suivantes':u.title)}</h1>
    <p>${esc(u.goal)}</p>
    <div class="mission-list">${visible.map((m,j)=>`
      <button class="mission-card" data-mission="${m.id}" ${m===next?'aria-current="step"':''}>
        <span class="mission-number">${info(m.id).passed?'✓':j+1}</span>
        <span><strong dir="auto">${esc(m.title)}</strong><small>${status(m)}</small></span>
        <span aria-hidden="true">›</span>
      </button>`).join('')}</div>`;
}
function openMission(id,resume=false,review=false){
  const mission=byId.get(id);
  if(!mission)return;
  if(!allowed(mission)){preview(mission.unit);return}
  owner.remember('/applications/lis-arabe/');
  window.KMArabicPath?.startedReading?.();
  if(stage!==null){
    const url=new URL(location.href);
    url.searchParams.delete('etape');
    history.replaceState(history.state,'',url);
  }
  cleanup();
  current=mission;
  view='lesson';
  const previous=info(id);
  const saved=resume && state.resume?.id===id && state.resume.review===review;
  session=saved?state.resume:{
    id,step:0,review,answers:{},mistakes:{},oral:null,edition:7,known:learned(),modelPosition:0,silent:[],seed:Math.floor(Math.random()*1e8),
    variant:previous.seen && !previous.variant ? 1:0
  };
  tasks=S.sequence(mission,session,previous);
  if(!review && !previous.passed)state.start=mission.unit;
  stage=null;
  if(session.step>=tasks.length){complete();return}
  step=session.step;
  state.resume=session;
  report();
  showTask();
}
function audioFor(t){if(t.kind==='fish')return letterAudio(t.n);if(t.kind==='vowelquiz')return soundFile(t.n,t.m);return t.audio||null}
function playTask(t,button){
  const file=audioFor(t);
  if(file)play(file,button);
  else if(t.w?.ar)V.ar(t.w.ar,button);
}
function audioButton(t,label='Écouter'){
  const file=audioFor(t);
  const text=t.vocalized||t.ar||t.forms?.[0]?.shapes[0];
  if(!file&&!(t.kind==='card'&&text))return '';
  return `<button class="secondary task-audio" ${file?'data-file="'+file+'"':'data-pronounce="'+esc(text)+'"'}>${icon} ${label}</button>`;
}
function showTask(fromNext=false){
nextSound=null;dictationPad=null;
window.KMPlay?.cleanup();stop();document.body.dataset.mode='lesson';const t=tasks[step];answered=t.kind==='card'||!!t.nameAndSound;attemptBad=!!session.mistakes[t.id];session.step=step;state.resume=session;persist();let body='';
if(['blend','decode','compare','oral','contrast','vowels','longSounds','vowelFish','vowelMark','dictation'].includes(t.kind)){
 body='';
}else if(t.kind==='card'){
 if(t.letter!==undefined)body=`${window.KMPlay.raft(t.letter)}<p class="teach-text">${esc(t.text)}</p>`;
 else body=`${t.ar?`<div class="arabic lesson-example ${t.ar.length>45?'reading-passage':t.oral || t.ar.length>13?'sentence-example':''}" lang="ar" dir="rtl">${esc(t.ar)}</div>`:''}${t.forms?`<div class="form-explorer">${t.forms.map(f=>`<div class="forms-row"><strong>${esc(f.name)}</strong><div dir="rtl">${f.shapes.map((s,i)=>`<span><b class="arabic" lang="ar">${esc(s)}</b><small>${['Seule','Début','Milieu','Fin'][i]}</small></span>`).join('')}</div></div>`).join('')}</div>`:''}<p class="teach-text">${esc(t.text)}</p>${t.parts&&!t.oral?`<div class="reading-parts" dir="rtl" aria-label="Morceaux dans le sens de lecture">${t.parts.map(p=>`<span class="arabic" lang="ar">${esc(p)}</span>`).join('')}</div>`:''}${audioButton(t)}${t.phon?`<button class="quiet-link" data-phon>Voir l’aide de lecture</button><p class="phon-help" hidden>${esc(t.phon)}<small>Repère approximatif : les sons arabes ne se notent pas tous en français.</small></p>`:''}${t.oral?'<div class="oral-controls"><button class="secondary" data-oral="alone">J’ai essayé de lire seul</button><button class="secondary" data-oral="help">J’ai lu avec de l’aide</button></div>':''}`;
}else if(t.kind==='choice'){const listening=!!t.audio;body=`${t.ar?`<div class="arabic lesson-example ${t.ar.length>45?'reading-passage':t.ar.length>13?'sentence-example':''}" lang="ar" dir="rtl">${esc(t.ar)}</div>`:''}${audioButton(t, 'Écouter')}<div class="choice-grid ${t.latin?'latin-choices':t.options.some(x=>x.length>7)?'long-choices':''}" role="group" aria-label="Réponses">${choices(t)}</div>${listening?'<p class="listen-needed">Écoute d’abord, puis choisis.</p><button class="quiet-link" data-silent>Besoin d’une aide sans son ?</button>':''}`;
}else{const pt={...t,kind:t.kind==='fish'?'quiz':t.kind,audio:t.audioOnly,audioAvailable:!!(audioFor(t)||t.w?.ar),guided:false};body=window.KMPlay.markup(pt);}
A.innerHTML=`<section class="study lesson-screen course-lesson" data-kind="${t.kind}"><div class="lesson-top"><button class="secondary" data-exit aria-label="Faire une pause et retrouver ma mission">← Pause</button><span class="lesson-count">${step+1} / ${tasks.length}</span><button class="help-button" data-help aria-label="Demander un indice">${window.KMLagoon.portrait}Aide</button></div><div class="bar" role="progressbar" aria-label="Avancement de la mission" aria-valuemin="0" aria-valuemax="${tasks.length}" aria-valuenow="${step+1}"><i style="width:${(step+1)/tasks.length*100}%"></i></div><div class="mission-stage">${t.kind==='dictation'?'Dictée':t.kind==='vowels'?'Je répète':t.kind==='longSounds'?'Sons longs':t.mixed?'Je révise':t.kind==='oral'?'À voix haute':session.review?'Révision':t.check?'Sans modèle':t.kind==='card'?'Découverte':'Entraînement'}<button data-instruction aria-label="Écouter la consigne">${icon} Consigne</button></div><h1>${esc(t.title)}</h1><div class="panel task-panel"><div class="task-content">${body}</div><div id="feedback" class="feedback" aria-live="polite"></div></div><div class="actions"><button class="primary" id="next" data-next ${answered?'':'disabled hidden'}>${answered?'Continuer →':'Continuer'}</button></div></section>`;
if(['fish','vowelquiz','build','door'].includes(t.kind)){const pt={...t,kind:t.kind==='fish'?'quiz':t.kind,audio:t.audioOnly,audioAvailable:!!(audioFor(t)||t.w?.ar),guided:false};window.KMPlay.mount(A,pt,{complete:solve,wrong:markWrong,listen:n=>play(letterAudio(n)),speak:()=>playTask(t)});if(t.kind==='fish'&&t.audioOnly){A.querySelectorAll('[data-token]').forEach(b=>{b.disabled=true;b.setAttribute('data-listen-first','')});const p=document.createElement('button');p.className='quiet-link';p.dataset.silent='';p.textContent='Besoin d’une aide sans son ?';A.querySelector('.task-content').append(p);}}
const content=A.querySelector('.task-content');
if(t.lengthCheck){
  for(const key of content.querySelectorAll('[data-choice]'))key.replaceChildren(vowels.glyph(key.dataset.choice));
}
const upcoming=tasks[step+1];
if(upcoming?.kind==='vowels')$('next').textContent='Écouter « '+upcoming.sounds[0].phon+' » →';
if(t.kind==='vowels'||t.kind==='longSounds'){
  vowels.discover(content,t,{session,save:persist,fromNext,ready:(done,label,advance)=>{
    const next=$('next');
    nextSound=advance;
    answered=done;
    next.textContent=label;
    next.hidden=false;
    next.disabled=false;
  }});
}
if(t.kind==='vowelFish')vowels.fish(content,t,{solve,wrong:markWrong,fromNext,withoutSound:()=>{
  if(!attemptBad && !answered)session.silent.push(t.id);
  markWrong();
}});
if(t.kind==='vowelMark')vowels.mark(content,t,{solve,wrong:markWrong,shuffle,fromNext});
if(t.kind==='dictation'){
  dictationPad=dictation.render(content,t,{
    progress:session.pen,save:pen=>{session.pen=pen;persist()},listen:dictate,stop,auto:fromNext,
    finish:score=>{
      state.dictations[t.id]=score;
      session.pen={keyboard:session.pen?.keyboard===true};
      solve();
    }
  });
}
if(t.kind==='contrast')contrast(content,t);
if(t.kind==='oral')window.KMOral.render(content,t,{
  listen:V.ar,finish:status=>{session.transfer=status;solve();}
});
if(tasks[step+1]?.nameAndSound)$('next').textContent='Écouter le son « ba » →';
if(t.kind==='blend'){
  window.KMDecoding.model(content,t,{
    play,solve,stop,position:session.modelPosition,
    remember:index=>{session.modelPosition=index;persist()}
  });
  if(t.nameAndSound){
    $('next').textContent='Passer à la pêche →';
    // Only the explicit “Écouter” gesture starts playback, never a resume.
    if(fromNext)play(t.model[1][3],content.querySelector('.sound-example:last-child'));
  }
}
if(t.kind==='compare') window.KMDecoding.compare(content,t,{shuffle,play,solve,wrong:markWrong});
if(t.kind==='decode') window.KMDecoding.test(content,t,{shuffle,play,solve,wrong:markWrong});
if(session.edition>=4 && t.ar){
  const readFirst=current.unit>=14 && t.kind==='card' && (t.oral || current.unit===14);
  const unseen=current.unit>=15 && t.check && t.kind==='choice' && tasks[step-1]?.ar!==t.ar;
  if(readFirst || unseen)window.KMDecoding.firstRead(content,t);
}
if(t.gloss || t.vocalized){
  const support=document.createElement('button');
  support.className='quiet-link';
  support.dataset.readingAid='';
  support.textContent=t.vocalized?'Voir les voyelles et les mots utiles':'Voir les mots utiles';
  support.onclick=()=>{
    markWrong();
    const passage=A.querySelector('.lesson-example');
    if(t.vocalized)passage.textContent=t.vocalized;
    support.outerHTML=`<div class="reading-aid"><p>${esc(t.gloss)}</p>${t.check?'<small>Cette question sera à revoir sans aide.</small>':''}</div>`;
    if(t.vocalized && passage.getBoundingClientRect().top<0)passage.scrollIntoView({block:'start'});
  };
  A.querySelector('.lesson-example')?.after(support);
}
window.scrollTo({top:0,behavior:'instant'});window.dispatchEvent(new CustomEvent('km-arabic-view',{detail:{view:'lesson',task:t.letter!==undefined?{kind:'learn',n:t.letter}:t}}));}
function markWrong(difference){
  if(answered)return;
  const t=tasks[step];
  if(difference){
    const asRead=value=>{
      if(t.spoken?.[value])return t.spoken[value];
      if(t.kind==='compare'){
        const file=t.clips[t.options.indexOf(value)];
        return C.syllables.flatMap(row=>row.forms).find(s=>V.recording(s)===file)||value;
      }
      return value;
    };
    rememberError({chosen:asRead(difference.chosen),expected:asRead(difference.expected)});
  }
  attemptBad=true;session.mistakes[tasks[step].id]=true;persist()}

function solve(){
  if(answered)return;
  answered=true;
  const task=tasks[step];
  if(task.check)session.answers[task.id]=!attemptBad;
  session.step=step+1;
  persist();
  const next=$('next');
  next.hidden=false;
  next.disabled=false;
  const upcoming=tasks[step+1];
  next.textContent=!upcoming?'Voir le bilan →':upcoming.kind==='longSounds'?'J’allonge les sons →':
    upcoming.mixed&&!task.mixed?'Je réunis mes lettres →':upcoming.kind==='dictation'?
    (upcoming.letters.length===1?'Écouter la dictée →':'Dictée de '+upcoming.letters.length+' lettres →'):'Continuer →';
  const feedback=$('feedback');
  feedback.dataset.state='correct';
  feedback.textContent=attemptBad && task.check?'Tu as trouvé ! On reverra ce point.':'Bravo !';
  if(['oral','blend','dictation'].includes(task.kind))feedback.textContent='';
  if(task.explain && task.kind==='choice' && !attemptBad)feedback.textContent+=' '+task.explain;
  A.querySelector('[data-silent]')?.remove();
  A.querySelector('[data-reading-aid]')?.remove();
  window.dispatchEvent(new CustomEvent('km-arabic-answer',{detail:{correct:true}}));
  if(next.getBoundingClientRect().bottom>innerHeight)next.scrollIntoView({block:'nearest'});
}
function answer(value,btn){
  if(answered)return;
  const t=tasks[step];
  if(t.lengthCheck)V.ar(value,btn,{fail:()=>{}});
  if(value===t.answer){
    btn.classList.add('answer-correct');
    A.querySelectorAll('[data-choice]').forEach(b=>b.disabled=true);
    solve();
  }else{
    markWrong({chosen:value,expected:t.answer});
    btn.classList.add('answer-try');
    btn.disabled=true;
    const feedback=$('feedback');
    feedback.dataset.state='retry';
    feedback.textContent=t.explain+' Essaie encore.';
    if(feedback.getBoundingClientRect().bottom>innerHeight)feedback.scrollIntoView({block:'nearest'});
  }
}
function complete(){
  const checks=tasks.filter(t=>t.check),previous=info(current.id);
  state.results[current.id]=S.result(previous,checks,session.answers,Date.now(),session.oral||previous.oral,session.variant,session.silent);
  const result=state.results[current.id];
  result.transfer=session.transfer||previous.transfer||null;
  result.contrast=session.contrast||(result.passed?null:previous.contrast)||null;
  state.resume=null;
  state.lastReview=session.review || previous.passed;
  persist();
  cleanup();
  view='finish';
  window.dispatchEvent(new CustomEvent('km-arabic-view',{detail:{view}}));
  document.body.dataset.mode='finish';
  const r=info(current.id),plan=recommendation();
  const reading=checks.find(t=>t.kind==='decode');
  const success=reading && session.answers[reading.id]===true;
  const summaries=tasks.filter(t=>t.kind==='dictation').map(t=>state.dictations[t.id]).filter(Boolean);
  const book=stories.find(book=>book.unit===current.unit && !state.stories[book.id]);
  const follow=plan.complete?'Voir mes progrès':!allowed(plan.mission)?'Découvrir la suite 🔒':actionFor(plan);
  const missed=checks.find(t=>r.missed.includes(t.id));
  const proceed=r.passed || (r.audioLater && plan.mission.id!==current.id);
  const training=r.audioLater?'Tu peux continuer. L’écoute reste à revoir dans Progrès.':missed?.explain || 'Relis le modèle, puis essaie sans indice.';
  A.innerHTML=`<section class="study finish">
    ${current.tasks[0].letter!==undefined?window.KMLagoon.vignette(esc(current.tasks[0].ar)):'<div class="finish-mimi mimi-sprite" aria-hidden="true"></div>'}
    <h1>${r.passed?'Bien joué !':'Tu progresses !'}</h1>
    <div class="panel">
      <strong class="result-goal">${esc(current.title)}</strong>
      ${success?'<div class="read-proof">Sons retrouvés sans aide<div dir="rtl" lang="ar">'+esc(reading.ar)+'</div></div>':''}
      <p>${r.score} / ${r.total} ${r.total===1?'réponse':'réponses'} sans erreur ni indice</p>
      ${meter(r.score,r.total)}
      ${summaries.map(r=>'<p class="dict-results">'+dictationLabel(r)+'</p>').join('')}
      ${session.transfer?'<p class="oral-summary">'+oralLabels[session.transfer]+'</p>':''}
      ${r.contrast?focusNote(r.contrast):''}
      <p>${r.passed?'Révision dans '+[1,3,7,14][r.streak-1]+(r.streak===1?' jour.':' jours.'):esc(training)}</p>
    </div>
    <button class="primary" ${proceed?'data-follow':'data-retry'}>${proceed?esc(follow):'Revoir '+r.missed.length+(r.missed.length===1?' point':' points')} →</button>
    ${r.audioLater && proceed?'<button class="secondary" data-retry>Réessayer avec le son</button>':''}
    ${book && r.passed && access().full?`<button class="secondary" data-story="${book.id}">Lire « ${esc(book.title)} »</button>`:''}
    <button class="quiet-link" data-nav="home">Retour au parcours</button></section>`;
  window.scrollTo(0,0);
  report();
}
function modal(title,body){const d=document.createElement('dialog');d.className='lesson-help course-modal';d.setAttribute('aria-label',title);d.innerHTML=`<button class="secondary modal-x" data-close aria-label="Fermer">×</button><h2>${esc(title)}</h2>${body}`;document.body.append(d);d.showModal();d.querySelector('[data-close]').onclick=()=>d.close();d.addEventListener('close',()=>d.remove());return d}
function help(){if(!current||view!=='lesson')return;
  if(tasks[step].kind==='dictation'){dictationPad?.guide();return}
  markWrong();const t=tasks[step];modal('Le petit indice',`<p>${esc(t.explain||t.text||current.goal)}</p>${t.answer?`<div class="${t.latin?'':'arabic'} help-answer" ${t.latin?'':'lang="ar"'}>${esc(t.answer)}</div>`:''}${t.kind==='fish'?`<div class="arabic help-answer" lang="ar">${L[t.n][0]}</div>`:''}${t.w?`<div class="arabic help-answer" lang="ar">${t.w.ar}</div><p>${t.w.phon}</p>`:''}${audioButton(t)}<p class="hint">Une réponse avec indice reste un entraînement.</p>`)}

function parents(){
  modal('Apprendre à lire',`<p>Choisissez un niveau, puis une leçon. Le parcours continue à partir de cette étape. Les étapes précédentes restent disponibles.</p>
    <p>Chaque lettre se travaille seule. Écoutez un son à la fois, puis les prolongations sur deux temps. Les jeux entre lettres et la première lecture de mot arrivent après la dictée individuelle de la troisième lettre.</p>
    <p>La dictée demande d’écrire une lettre isolée à la fois, de droite à gauche. L’ardoise vérifie les tracés, leur sens et les points selon le cahier J’écris. Le clavier vérifie la lettre choisie. Le modèle et les essais corrigés sont distingués des réponses justes du premier coup. Le dessin ne quitte pas l’appareil.</p>
    <p>Faites d’abord lire le mot à voix haute, puis touchez les sons dans l’ordre où vous les prononcez. Les lettres latines donnent un repère approximatif.</p>
    <p>Lisez de droite à gauche. Touchez la carte pour écouter, puis répétez. Comptez un temps pour une voyelle courte et deux pour une voyelle longue.</p>
    <p>Les 28 noms de lettres, 69 sons courts, 69 sons longs et 4 mots ont leur propre fichier audio. Les syllabes utilisent une voix de synthèse arabe. Pour les 15 autres paires et les textes, la voix arabe de l’appareil peut prendre le relais. Sa prononciation peut varier.</p>
    <p>En lecture autonome, cherchez les indices dans le texte avant de dévoiler les mots utiles ou les voyelles.</p>
    <p>Une erreur ou un indice pendant la vérification déclenche une reprise ciblée. Les vérifications réussies reviennent après 1, 3, 7 puis 14 jours.</p>
    <p>Le score mesure les réponses aux exercices. Pour la prononciation, faites-vous écouter par une personne arabophone.</p>
    <p>Dans les trente dernières missions, faites lire un nouvel exemple. Vous pouvez confirmer la lecture ou signaler une difficulté. L’essai en solo est compté séparément. Aucun son n’est enregistré.</p>
    <h3>Ressources de lecture</h3><ul>${C.sources.map(s=>`<li><a href="${s.url}" target="_blank" rel="noopener noreferrer">${esc(s.title)} ↗</a></li>`).join('')}</ul>`);
}
function preview(i){cleanup();if(view==='unit'){view='home';home();document.body.dataset.mode='home'}const libraryPreview=i==='stories';
const u=libraryPreview?{title:'Les histoires d’Aya et Mimi',sample:stories[0].pages[0][0],
  goal:'Lis à voix haute, écoute le modèle et retrouve les indices dans chaque histoire.'}:units[i];
const d=modal(u.title,`<div class="arabic preview-sample" lang="ar">${esc(u.sample)}</div><p>${esc(u.goal)}</p><div class="preview-benefits">${libraryPreview?'6 histoires · 12 défis de lecture':u.missions.length+' petites missions · Découverte · Entraînement · Vérification'}</div><p>La première étape est offerte. La suite fait partie de l’abonnement KMW.</p>${access().status==='checking'?'<p>Vérification de ton accès…</p>':access().status==='error'?'<p>Ton accès n’a pas pu être vérifié.</p><button class="secondary" data-refresh>Réessayer</button>':'<a class="primary" target="_top" href="https://www.kawaiimuslimworld.com/Compte.dc.html?abonnement=requis">Découvrir l’abonnement Famille →</a>'}<a class="member-link" target="_top" href="https://www.kawaiimuslimworld.com/Connexion.dc.html?next=%2Fapplications%2Flis-arabe%2F">Déjà abonné ? Je me connecte</a><button class="secondary" data-free>Mes premières lettres</button>`);d.classList.add('escale-preview');d.dataset.unitPreview=i;}

function progress(){
  const passed=missions.filter(m=>info(m.id).passed);
  const review=due(),letters=new Set(passed.flatMap(m=>m.letters||[]));
  A.innerHTML=`<h1>Mes progrès</h1>
    <div class="panel">
      <strong>${letters.size} / 28 lettres reconnues</strong>
      ${meter(letters.size,28)}
      <p>${passed.length} / ${missions.length} missions réussies sans aide</p>
      <small>Les réponses écrites sont vérifiées. Pour la prononciation, demande à une personne arabophone de t’écouter.</small>
    </div>
    ${review.length?`<h2>À revoir</h2><button class="primary" data-review>Revoir ${esc(review[0].title)} →</button>`:''}
    ${progressDetails()}
    ${dictationReport()}
    ${access().full?shelf():''}
    <h2>Mon parcours</h2>
    <div class="mission-list">${units.map(unit=>{
      const done=unit.missions.filter(m=>info(m.id).passed).length;
      return `<button class="mission-card" data-unit="${unit.id}"><span><strong>${esc(unit.id===0?'Mes premières lettres':unit.id===1?'Les 25 lettres suivantes':unit.title)}</strong>${meter(done,unit.missions.length)}</span><small>${done} / ${unit.missions.length}</small></button>`;
    }).join('')}</div>
    <button class="quiet-link" data-parents>Comprendre les progrès</button>`;
}
function dictate(n,button,events){
  play(letterAudio(n),button,events);
}
function dictationLabel(r){
  if(!r.pen&&r.total===1&&!r.first)return 'Dictée au clavier · Réussie avec aide';
  const method=!r.pen?'au clavier':r.pen===r.total?'au doigt':'au doigt et au clavier';
  return 'Dictée '+method+' · '+r.first+' / '+r.total+' du premier coup';
}
function dictationReport(){
  const rows=missions.filter(m=>m.unit<2&&allowed(m)).flatMap(m=>
    [1,3,5].map(k=>({m,k,r:state.dictations[m.id+':dict-'+k]}))).filter(row=>row.r);
  if(!rows.length)return '';
  return `<details class="panel reading-report"><summary>Mes dictées · ${rows.length}</summary>
    ${rows.map(({m,r})=>'<p><strong>'+esc(m.title)+'</strong> · '+dictationLabel(r)+'</p>').join('')}</details>`;
}
function practiceDictation(count){
  const pool=practiceLetters();
  if(![1,3,5].includes(count)||count>pool.length)return;
  const task=dictation.practice(pool,count);
  cleanup();view='dictation';document.body.dataset.mode=view;
  A.innerHTML=`<div class="dict-top"><button class="secondary" data-nav="workshop">‹ Atelier</button>
      <button class="secondary" data-dict-prompt>${icon} Consigne</button></div>
    <section class="study dict-panel"><h1>${task.title}</h1>
    <div class="panel task-content"></div></section>`;
  const root=A.querySelector('.task-content');
  dictation.render(root,task,{save:()=>{},listen:dictate,stop,auto:true,finish:score=>{
    root.insertAdjacentHTML('beforeend','<button class="primary" data-dict-size="'+score.total+'">Nouvelle dictée →</button>');
  }});
  window.scrollTo(0,0);
}
function practiceLetters(){
  return alphabet.filter(m=>allowed(m)&&introduced(m)).map(m=>m.tasks[0].letter);
}
function dictationMenu(){
  const pool=practiceLetters();
  if(!pool.length)return `<section class="panel dict-panel">
    <h2>Ma première dictée</h2><p>Découvre Bâ avec Mimi. Tu l’écriras à la fin de la leçon.</p>
    <button class="primary" data-mission="letter-1">${state.resume?.id==='letter-1'?'Reprendre':'Découvrir'} Bâ →</button></section>`;
  const lengths=[1,3,5].filter(n=>n<=pool.length);
  return `<section class="panel dict-panel"><h2>Je fais une dictée</h2>
    <p>${pool.length<3?'Encore '+(3-pool.length)+(pool.length===1?' lettres':' lettre')+' à découvrir avant la dictée de trois.':'Écoute, écris, puis vérifie.'}</p>
    <div class="dict-sizes">${lengths.map(k=>'<button class="secondary" data-dict-size="'+k+'">'+k+(k===1?' lettre':' lettres')+'</button>').join('')}</div></section>`;
}
function workshop(){
  const pool=practiceLetters();
  const pending=firstPending();
  const known=alphabet.filter(m=>allowed(m)&&(introduced(m)||m===pending));
  const letterButton=m=>{
    const n=m.tasks[0].letter;
    return `<button data-letter="${n}"><span class="arabic" lang="ar">${L[n][0]}</span><small>${L[n][1]} ${allowed(m)?'':'🔒'}</small></button>`;
  };
  const row=n=>`<div><strong>${esc(L[n][1])}${allowed(byId.get('letter-'+n))?'':' 🔒'}</strong>
    ${vowels.soundsFor(n).map(sound=>`<button class="secondary arabic" lang="ar" data-syllable="${esc(sound.ar)}" data-base-index="${n}">${esc(sound.ar)}</button>`).join('')}</div>`;
  A.innerHTML=`<span class="eyebrow">Je retrouve mes repères</span><h1>Mon atelier de lecture</h1>
    ${dictationMenu()}
    <p>Touche une lettre pour l’écouter et jouer avec elle.</p>
    <div class="alphabet" dir="rtl">${known.map(letterButton).join('')}</div>
    ${pool.length?`<section class="panel"><h2>Je retrouve mes sons</h2>
      <div class="sound-workshop">${pool.map(row).join('')}</div></section>`:''}
    <details class="panel syllabary-details"><summary>Explorer tout l’alphabet</summary>
      <div class="alphabet" dir="rtl">${L.map((_,n)=>letterButton(byId.get('letter-'+n))).join('')}</div>
      <div class="full-syllabary">${L.map((_,i)=>row(i)).join('')}</div>
    </details>${shelf()}
    <section class="panel"><h2>Les signes de lecture</h2><div class="rule-cards">${C.units.slice(6,14).map(u=>`<button class="secondary" data-unit="${u.id}"><b class="arabic" lang="ar">${esc(u.sample)}</b><span>${esc(u.title)} ${!access().full?'🔒':''}</span></button>`).join('')}</div></section><button class="secondary" data-nav="home">Retour au parcours</button>`;}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.hasAttribute('data-dict-size')){practiceDictation(+b.dataset.dictSize);return}
 if(b.hasAttribute('data-dict-prompt')){V.fr('Écoute la lettre, écris-la avec ton doigt, puis touche Vérifier.',b);return}
 if(b.hasAttribute('data-instruction')){V.fr(instructions(tasks[step]),b);return}
 if(b.hasAttribute('data-stories')){if(!access().full)preview('stories');else route('library');return}
 if(b.dataset.story){readStory(stories.find(s=>s.id===b.dataset.story));return}
 if(b.dataset.oralReview){oralReview(b.dataset.oralReview);return}
 if(b.dataset.focusReview){openMission(b.dataset.focusReview,false,true);return}
 if(b.dataset.syllable){if(!allowed(byId.get('letter-'+b.dataset.baseIndex)))preview(1);else V.ar(b.dataset.syllable,b);return}
 if(b.dataset.pronounce){V.ar(b.dataset.pronounce,b);return}
 if(b.dataset.french){V.fr(b.dataset.french,b);return}
 if(b.hasAttribute('data-file')){play(b.dataset.file,b);return}if(b.hasAttribute('data-audio')){play(letterAudio(+b.dataset.audio),b);return}if(b.hasAttribute('data-speak')){playTask(tasks[step]||{},b);return}
 if(b.dataset.nav){route(b.dataset.nav);return}if(b.hasAttribute('data-resume')){
  const plan=recommendation();
  openMission(plan.mission.id,!!plan.resume,!!plan.review);
  return
 }
 if(b.hasAttribute('data-unit')){const i=+b.dataset.unit;if(i>0&&!access().full)preview(i);else route('unit',i);return}
 if(b.dataset.mission){const saved=state.resume?.id===b.dataset.mission;openMission(b.dataset.mission,saved,saved&&state.resume.review);return}
 if(b.hasAttribute('data-choice')){answer(b.dataset.choice,b);return}if(b.hasAttribute('data-next')){if(nextSound){nextSound();return}if(!answered || b.hidden)return;session.modelPosition=0;if(++step<tasks.length)showTask(true);else complete();return}
 if(b.hasAttribute('data-help')){help();return}if(b.hasAttribute('data-exit')){route('home');return}if(b.hasAttribute('data-parents')){parents();return}
 if(b.hasAttribute('data-follow')){
  const plan=recommendation();
  if(plan.complete)route('progress');else openMission(plan.mission.id,false,!!plan.review);
  return
 }
 if(b.hasAttribute('data-retry')){openMission(current.id,false,true);return}
 if(b.hasAttribute('data-review')){const m=due()[0];if(m)openMission(m.id,false,true);return}
 if(b.hasAttribute('data-phon')){A.querySelector('.phon-help').hidden=false;b.hidden=true;return}if(b.hasAttribute('data-oral')){session.oral=b.dataset.oral;persist();b.textContent='✓ '+b.textContent;A.querySelectorAll('[data-oral]').forEach(x=>x.disabled=true);return}
 if(b.hasAttribute('data-silent')){
   if(!attemptBad && !answered)session.silent.push(tasks[step].id);
   markWrong();A.querySelector('.listen-needed')?.setAttribute('hidden','');const t=tasks[step];A.querySelectorAll('[data-listen-first]').forEach(x=>{x.disabled=false;x.removeAttribute('data-listen-first')});$('feedback').textContent=t.kind==='fish'?'Trouve '+L[t.n][1]+'. Cette réponse sera comptée avec aide.':t.explain+' Cette réponse sera comptée avec aide.';b.hidden=true;return}
 if(b.hasAttribute('data-free')){b.closest('dialog')?.close();route('unit',0);return}if(b.hasAttribute('data-refresh')){b.closest('dialog')?.close();window.KMArabicRefresh?.();return}
 if(b.hasAttribute('data-letter')){
  const n=Number(b.dataset.letter),m=byId.get('letter-'+n);
  if(!m)return;
  if(!allowed(m)){preview(m.unit);return}
  const letter=L[n],d=modal(letter[1],`<div class="workshop-glyph arabic" lang="ar">${letter[0]}</div>
    <p>${esc(m.tasks[0].text)}</p>
    <button class="secondary" data-file="${letterAudio(n)}">Réécouter ${esc(letter[1])}</button>
    <button class="primary" data-mission="${m.id}">${state.resume?.id===m.id?'Reprendre ma mission':'Jouer avec '+esc(letter[1])} →</button>`);
  d.classList.add('letter-detail');play(letterAudio(n));return
 }

});
window.addEventListener('km-arabic-access',()=>{
 const previewDialog=document.querySelector('.escale-preview');
 if(previewDialog){
  const value=previewDialog.dataset.unitPreview;
  const i=value==='stories'?value:Number(value);
  previewDialog.close();
  if(!access().full)preview(i);
  else if(i==='stories')route('library');
  else route('unit',i);
  return;
 }
 if(view==='dictation'){if(!access().full&&access().status==='member-checked')route('workshop');return}
 if(['library','story','oral-review'].includes(view)){if(!access().full)route('home');return}
 if(view==='lesson'||view==='finish'){if(current&&!allowed(current))route('home');return}
 if(view==='unit'){if(unitShown>0&&!access().full)route('home');return}
 if(['home','workshop','progress'].includes(view)){
  // An access refresh can finish while the child is reading a letter or a parent guide.
  const detail=document.querySelector('.letter-detail');
  if(detail&&!allowed(byId.get(detail.querySelector('[data-mission]').dataset.mission)))detail.close();
  if(view==='home')home();else if(view==='workshop')workshop();else progress();
 }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
window.addEventListener('pagehide',stop);route('home');
})();
