(()=>{'use strict';
const C=window.KMArabicJourney,$=id=>document.getElementById(id),params=new URLSearchParams(location.search),guest=params.get('guest')==='1'||window.KM_GUEST_MODE===true||(()=>{try{return sessionStorage.getItem('km-guest-mode')==='1'}catch{return false}})(),limit=guest?3:28,SLUG='colorie-ecris-apprends';
let profile={};try{profile=JSON.parse(localStorage.getItem('km-active-profile-v2')||'{}')||{}}catch{}
// Keep existing child and guest keys. Never assign old, anonymous "default"
// drawings to the first parent signing in on this device.
const profileId=guest?'discovery':profile.type==='parent'?
  (profile.ownerId?'parent:'+profile.ownerId:null):(profile.id||profile.child_id||null);
const stateKey=profileId?'km-arabic-journey-v2:'+profileId:null;
let state;try{state=stateKey?C.parseState(localStorage.getItem(stateKey),limit):C.fresh()}catch{state=C.fresh()}
const temporaryDrawings=new Map();
let letter=state.resume?.letter??C.suggestion(state,limit),step=state.resume?.step??0,view='home',previousView='home',reviewOnly=false,heard=false,quiz=null,epoch=0,storageOk=true,reviewRun=null;
const audio=new Audio();audio.preload='auto';let audioEpoch=0;
let memoryRun=false;
let drawKey='',drawMode='',drawReady=false,tool='fill',color='#dc6796',undo=[],saveTimer=0,pendingSave=Promise.resolve(),drawMeta={changed:false,paper:false};
const canvas=$('drawingCanvas'),ctx=canvas.getContext('2d'),paint=document.createElement('canvas'),paintCtx=paint.getContext('2d',{willReadFrequently:true}),base=document.createElement('canvas'),baseCtx=base.getContext('2d',{willReadFrequently:true});paint.width=paint.height=base.width=base.height=768;let letterRegion=null;
const palette=[['Rose','#dc6796'],['Bleu','#508fc7'],['Vert','#4b9b7b'],['Jaune','#f0c348'],['Violet','#9a78bd'],['Orange','#e99a55']];
const date=()=>new Date().toISOString(),item=()=>C.letterState(state,letter),asset=n=>'../brand/books/'+SLUG+'/page-'+String(n).padStart(3,'0')+'.webp';
function shuffle(values){
  const copy=[...values];
  for(let i=copy.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}
function announce(text){$('appStatus').textContent=text}
function persist(){if(!stateKey)return;try{localStorage.setItem(stateKey,JSON.stringify(state));if(!storageOk){storageOk=true;announce('La sauvegarde est de nouveau disponible.')}}catch{storageOk=false;announce('La sauvegarde des progrès est indisponible dans ce navigateur. Garde cette page ouverte pour conserver la séance.')}}
function remember(){state.resume={letter,step,assisted:(step===1||step===4||reviewRun)&&!!quiz?.assisted};if(reviewRun)state.resume.review={...reviewRun,assisted:!!quiz?.assisted};persist()}
function stopAudio(){audioEpoch++;audio.pause();audio.currentTime=0;try{speechSynthesis.cancel()}catch{}$('listenName').textContent='Écouter son nom';$('quizAudio').textContent='Écouter la lettre'}
function enableQuizChoices(){
  quiz.ready=true;
  $('quizHint').disabled=false;
  $('quizChoices').querySelectorAll('button').forEach(button=>button.disabled=false);
}
function showQuizModel(){
  if(!quiz||quiz.solved)return;
  quiz.assisted=true;
  $('modelGlyph').textContent=C.LETTERS[letter][0];
  $('modelCue').textContent=C.LETTERS[letter][1]+' · '+C.SHAPE_CUES[letter];
  $('quizModel').hidden=false;
  $('visualQuiz').hidden=true;
  $('lessonTitle').textContent='Retrouve '+C.LETTERS[letter][1];
  $('instruction').textContent='Regarde le modèle, puis touche la même lettre.';
  $('quizFeedback').textContent='';
  enableQuizChoices();
  remember();
}
async function playName(context){
  stopAudio();
  const token=audioEpoch;
  audio.src='../brand/books/'+SLUG+'/audio/letter-'+String(letter+1).padStart(2,'0')+'.mp3?v=eleven-v3-salma-6';
  try {
    await audio.play();
    if(token!==audioEpoch)return;
    if(context==='listen'){
      heard=true;
      item().seen=true;
      persist();
      $('listenName').textContent='Réécouter son nom';
      $('visualListen').hidden=true;
      $('continueStep').disabled=false;
    }else if(quiz&&!quiz.solved){
      $('quizAudio').textContent='Réécouter la lettre';
      enableQuizChoices();
    }
  }catch{
    if(token!==audioEpoch)return;
    const message='Le son est indisponible. Tu peux réessayer ou regarder la lettre.';
    if(context==='listen')$('instruction').textContent=message;
    else if(context==='memory')$('traceFeedback').textContent='Le son est indisponible. Écris la lettre demandée.';
    else $('quizFeedback').textContent=message;
  }
}
function readerMode(active){if(parent!==window)parent.postMessage({type:'km-reader-mode',active},location.origin)}
function showView(next){board.cancel();resetTouch();stopAudio();epoch++;view=next;for(const name of ['home','lesson','parents'])$(name+'View').hidden=name!==next;readerMode(next==='lesson');$('appStatus').textContent='';if(next==='home')renderHome();if(next==='parents')renderParents();(bookIsTurned() ? document.body : window).scrollTo({top:0,behavior:'instant'})}
function goToLesson(i,stage){
  reviewRun=null;
  letter=i;
  step=stage;
  heard=false;
  quiz=null;
  showView('lesson');
  renderLesson();
}
async function startLetter(i,fromResume=false,stage=0){
  if(!Number.isInteger(i) || i<0 || i>=limit)return;
  await flushDrawing();
  if(!fromResume)state.resume=null;
  memoryRun=stage===4 || (fromResume && state.resume?.step===4);
  goToLesson(i,fromResume?state.resume?.step??0:stage);
}
function report(){
  const done=C.writtenCount(state,limit);
  const review=C.stats(state,limit).review;
  const i=nextTarget();
  const solo=state.resume?.step===4 || (!state.resume || state.resume.step===5) && state.letters[i]?.guidedAt;
  const next=done===limit?'Revoir mes lettres':(solo?'Écrire de mémoire · ':'Tracer ')+C.LETTERS[i][1];
  window.KMArabicPath?.report('write',{done,total:28,next,review,locked:guest && done===limit});
}
function nextTarget(){
  if(state.resume && state.resume.step<5)return state.resume.letter;
  const weak=Array.from({length:limit},(_,i)=>i).find(i=>state.letters[i]?.writingReview);
  return weak??C.nextWriter(state,limit);
}
function letterButton(i){
  const row=state.letters[i],locked=i>=limit;
  const b=document.createElement('button');
  b.type='button';
  b.className='letter-card';
  const flag=locked?'locked':C.needsReview(row)?'review':row?.memoryAt?'memory':row?.guidedAt?'guided':'';
  b.dataset.status=flag;
  const g=document.createElement('span');
  g.className='arabic';g.lang='ar';g.dir='rtl';g.textContent=C.LETTERS[i][0];
  const n=document.createElement('span');n.textContent=C.LETTERS[i][1];
  const status=document.createElement('small');
  status.textContent=({locked:'Famille',review:'À revoir',memory:'De mémoire ✓',guided:'Tracée ✓'})[flag] || '';
  b.setAttribute('aria-label',n.textContent+(locked?' · abonnement Famille':status.textContent?' · '+status.textContent:''));
  b.append(g,n,status);
  b.onclick=()=>locked?showParents(true):startLetter(i,false,row?.guidedAt && !row.writingReview?4:0);
  return b;
}
function renderHome(){
  if(!stateKey)$('storageNote').textContent='Sans profil, tes dessins et tes progrès restent ici jusqu’à la fermeture de cette page.';
  const saved=state.resume;
  const review=C.planSession(state,limit,date()).reviews;
  const resume=saved && saved.step<5;
  const index=nextTarget();
  const name=C.LETTERS[index][1];
  const done=C.writtenCount(state,limit);
  const solo=resume?saved.step===4:!review.length && !!state.letters[index]?.guidedAt;
  $('continueButton').textContent=resume?'Reprendre · '+name+' →':review.length?'Réviser mes lettres →':(solo?'Écrire ':'Tracer ')+name+' →';
  $('memoryButton').textContent=solo?'Revoir le geste':'Écrire de mémoire';
  $('memoryButton').onclick=()=>startLetter(index,false,solo?2:4);
  $('resumeHint').textContent=resume?C.STEPS[saved.step]+' · '+name:
    done===limit?'Prêt à revoir les lettres qui se ressemblent ?':'Observe le geste, puis écris sans modèle.';
  $('accessNote').textContent=guest?'Alif, Bâ et Tâ offertes':'';
  $('homeProgress').textContent=done+' / '+limit+' de mémoire';
  $('writingMeter').max=limit;
  $('writingMeter').value=done;
  const grid=$('letterGrid');
  grid.replaceChildren();
  for(let i=0;i<28;i++)if(!reviewOnly || i<limit && C.needsReview(state.letters[i]))grid.append(letterButton(i));
  $('reviewNotice').textContent=reviewOnly && !grid.children.length?'Tu peux choisir une nouvelle lettre.':'';
  $('allLettersButton').hidden=true;
  $('reviewButton').textContent=reviewOnly?'Toutes les lettres':'À revoir';
  report();
}
async function goHome(){
  await flushDrawing();
  showView('home');
}
function renderProgress(){
  const ol=$('stepProgress');
  ol.replaceChildren();
  const order=step===3?[0,1,2,3,4]:[0,1,2,4];
  const row=state.letters[letter];
  const passed=[row?.listen||row?.visual,row?.checks?.length,row?.guidedAt||row?.write,row?.color,row?.memoryAt];
  for(const i of order){
    const li=document.createElement('li');
    li.textContent=C.STEPS[i];
    if(i===step)li.setAttribute('aria-current','step');
    if(i!==step && passed[i])li.className='done';
    ol.append(li);
  }
  $('stageLabel').textContent=step<5?C.STEPS[step]:'Séance terminée';
}
function renderLesson(){
  board.cancel();
  resetTouch();
  if(reviewRun){renderReview();return;}
  stopAudio();
  const currentEpoch=++epoch;
  renderProgress();
  $('lessonView').dataset.step=step;
  $('lessonPosition').textContent='Lettre '+(letter+1)+' sur '+limit;
  $('lessonFooter').hidden=step===5;
  $('previousStep').hidden=step===0 || step===4;
  $('previousStep').textContent='‹ Retour';
  $('continueStep').disabled=true;
  $('continueStep').textContent=['Je la reconnais →','Je trace →','De mémoire →','De mémoire →','Vérifier'][step]||'Continuer →';
  $('speakInstruction').hidden=step===5;
  for(const id of ['listenStage','recognizeStage','drawStage','finishStage'])$(id).hidden=true;
  const [glyph,name]=C.LETTERS[letter];
  const coach=document.querySelector('.coach');
  coach.src=step===5?'../mon-mimi/happy.webp':'../mon-mimi/welcome.webp';
  coach.dataset.mood=step===5?'done':'guide';
  if(step===0){
    $('listenStage').hidden=false;
    $('visualListen').hidden=heard;
    $('shapeCue').textContent=C.SHAPE_CUES[letter];
    $('lessonTitle').textContent='Voici '+name;
    $('instruction').textContent='Écoute son nom et observe sa forme.';
    $('letterArt').src=asset(letter+1);
    $('letterGlyph').textContent=glyph;
    $('letterName').textContent=name;
    $('continueStep').disabled=!heard;
    item().seen=true;
  }else if(step===1){
    $('recognizeStage').hidden=false;
    $('lessonTitle').textContent='Quelle lettre ?';
    $('instruction').textContent='Écoute puis touche la bonne lettre.';
    setupQuiz();
  }else if(step<5){
    const coloring=step===3;
    $('drawStage').hidden=false;
    $('lessonTitle').textContent=step===2?'Je trace '+name:coloring?'Je colorie '+name:'Écris '+name;
    $('instruction').textContent=step===2?'Pars du rond vert.':coloring?'Choisis une couleur et touche la lettre.':'Écris la lettre sans modèle.';
    $('colorTools').hidden=!coloring;
    $('colorLetter').hidden=step!==2;
    $('writeTools').hidden=coloring;
    $('demoStroke').hidden=step!==2;
    $('hearTarget').hidden=step!==4;
    $('traceFeedback').hidden=coloring;
    $('traceFeedback').textContent='';
    $('drawingHint').textContent=coloring?'Remplis une zone ou dessine au crayon.':'';
    $('paperComplete').checked=false;
    $('paperComplete').parentElement.hidden=true;
    $('paperButton').hidden=step===4;
    $('saveStatus').textContent='';
    $('zoomBar').hidden=true;
    $('showZoom').setAttribute('aria-expanded','false');
    $('legacyDrawing').hidden=true;
    drawMeta={changed:false,paper:false,submitted:false};
    initDrawing(coloring?'color':step===4?'memory':'guide',currentEpoch);
  }else{
    $('finishStage').hidden=false;
    $('lessonTitle').textContent='Bravo !';
    $('instruction').textContent='';
    $('finishGlyph').textContent=glyph;
    $('finishTitle').textContent=item().writingReview?name+' avec un coup de pouce':name+' de mémoire';
    $('finishSummary').textContent=item().writingReview?'Tu as corrigé le geste. Retente-le sur une page blanche.':C.SHAPE_CUES[letter];
    const next=C.nextWriter(state,limit,letter);
    $('nextLetter').textContent=item().writingReview?'Réessayer sans aide':C.writtenCount(state,limit)===limit?'Revoir mes lettres':'Passer à '+C.LETTERS[next][1]+' →';
  }
  remember();
  if(step===5)report();
  focusLesson();
}

function focusLesson(){
  $('lessonTitle').focus({preventScroll:true});
  (bookIsTurned()?document.body:window).scrollTo({top:0,behavior:'instant'});
}
function setupQuiz(){quiz={assisted:!!(reviewRun?.assisted||(state.resume?.letter===letter&&state.resume?.step===step&&state.resume?.assisted)),solved:false,wrong:0,ready:false};$('visualQuiz').hidden=false;$('quizModel').hidden=true;$('quizHint').hidden=false;$('quizHint').disabled=true;$('quizFeedback').textContent='';$('quizChoices').replaceChildren();C.recognitionChoices(state,letter,limit,shuffle).forEach(i=>{const b=document.createElement('button');b.type='button';b.className='quiz-choice'+(reviewRun&&item().checks.filter(c=>c.kind==='review').length%2===1?' variant':'');b.lang='ar';b.dir='rtl';b.textContent=C.LETTERS[i][0];b.dataset.letter=i;b.disabled=true;b.setAttribute('aria-label','Lettre '+C.LETTERS[i][1]);b.onclick=()=>answer(i,b);$('quizChoices').append(b)})}
function answer(i,button){
  if(quiz.solved || !quiz.ready)return;
  if(i!==letter){
    quiz.assisted=true;
    quiz.wrong++;
    C.recordConfusion(state,letter,i);
    item().pendingReview=true;
    item().lastAt=date();
    remember();
    button.classList.add('wrong');
    const chosen=C.LETTERS[i][1],expected=C.LETTERS[letter][1];
    $('quizFeedback').textContent='Tu as choisi '+chosen+'. '+C.SHAPE_CUES[i]+' Pour '+expected+', '+C.SHAPE_CUES[letter].toLocaleLowerCase('fr');
    if(quiz.wrong>=2)hint();
    return;
  }
  quiz.solved=true;
  $('visualQuiz').hidden=true;
  item().pendingReview=false;
  button.classList.add('correct');
  $('quizFeedback').textContent='Oui, c’est '+C.LETTERS[letter][1]+' !';
  document.querySelector('.coach').dataset.mood='done';
  document.querySelector('.coach').src='../mon-mimi/happy.webp';
  $('quizChoices').querySelectorAll('button').forEach(b=>b.disabled=true);
  $('quizHint').disabled=true;
  if(reviewRun)C.recordProbe(state,letter,quiz.assisted,date());
  else C.recordCheck(state,letter,step,quiz.assisted,date());
  persist();
  $('continueStep').disabled=false;
}
function hint(){
  if(!quiz || quiz.solved || !quiz.ready)return;
  quiz.assisted=true;
  remember();
  $('quizChoices').querySelector('[data-letter="'+letter+'"]').classList.add('hinted');
  $('quizFeedback').textContent=C.SHAPE_CUES[letter]+' Regarde la lettre entourée.';
}
async function switchActivity(next){
  const current=epoch;
  await flushDrawing();
  if(current!==epoch)return;
  step=next;
  quiz=null;
  renderLesson();
}
async function nextStep(){
  if($('continueStep').disabled)return;
  if(step===4 && !board.snapshot().completed){
    board.checkMemory();
    return;
  }
  $('continueStep').disabled=true;
  if(reviewRun){advanceReview();return;}
  if(step===0){if(heard)item().listen=true;C.markLesson(state,letter,date());}
  if(step===2 || step===3){
    const which=step===2?'write':'color';
    item()[which]=true;
    item()[which+'Source']=$('paperComplete').checked && (step===2?!board.snapshot().completed:!drawMeta.changed)?'paper':'screen';
  }
  if(step===2 || step===4){
    drawMeta.submitted=true;
    queueSave();
  }
  if(step===4){
    item().sessions++;
    item().lastAt=date();
    C.markLesson(state,letter,date());
    state.sessions++;
  }
  await switchActivity(step===2?4:step+1);
}

async function startAdaptive(){await flushDrawing();const saved=state.resume;if(saved?.review){reviewRun={...saved.review};letter=reviewRun.queue[reviewRun.index];step=1;showView('lesson');renderReview();return}if(saved&&saved.step<5){startLetter(saved.letter,true);return}const plan=C.planSession(state,limit,date());if(!plan.reviews.length){const target=nextTarget();startLetter(target,false,state.letters[target]?.guidedAt?4:0);return}reviewRun={queue:plan.reviews,index:0,focus:plan.focus,assisted:false};letter=reviewRun.queue[0];step=1;quiz=null;showView('lesson');renderReview()}
function renderReview(){document.querySelector('.coach').dataset.mood='guide';document.querySelector('.coach').src='../mon-mimi/welcome.webp';$('lessonView').dataset.step='review';$('speakInstruction').hidden=false;stopAudio();epoch++;for(const id of ['listenStage','drawStage','finishStage'])$(id).hidden=true;$('recognizeStage').hidden=false;$('lessonFooter').hidden=false;$('previousStep').hidden=true;$('lessonPosition').textContent='Une petite révision';$('stageLabel').textContent='ON SE SOUVIENT';$('lessonTitle').textContent='Tu la reconnais ?';$('instruction').textContent='Écoute, puis retrouve une lettre que tu as déjà découverte.';$('stepProgress').replaceChildren();const chip=document.createElement('li');chip.className='review-chip';chip.textContent='Révision '+(reviewRun.index+1)+' sur '+reviewRun.queue.length;$('stepProgress').append(chip);$('continueStep').textContent='Continuer →';$('continueStep').disabled=true;setupQuiz();remember();focusLesson()}
function advanceReview(){reviewRun.index++;reviewRun.assisted=false;quiz=null;if(reviewRun.index<reviewRun.queue.length){letter=reviewRun.queue[reviewRun.index];renderReview()}else{const focus=reviewRun.focus;reviewRun=null;state.resume=null;startLetter(focus)}}
function openReviewCards(){const grid=$('reviewCards');grid.replaceChildren();const learned=Array.from({length:limit},(_,i)=>i).filter(i=>state.letters[i]?.listen||state.letters[i]?.visual);for(const i of (learned.length?learned:Array.from({length:Math.min(limit,3)},(_,i)=>i))){const card=document.createElement('div');card.className='print-letter';const g=document.createElement('span');g.className='arabic';g.lang='ar';g.dir='rtl';g.textContent=C.LETTERS[i][0];card.append(g);grid.append(card)}$('reviewCardsDialog').showModal()}
// Drawings are stored separately from progress: an unfinished drawing cannot
// mark a letter as recognized. IndexedDB avoids filling localStorage with PNGs.
let dbPromise;
function database(){if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{if(!window.indexedDB)return reject(Error('storage'));const request=indexedDB.open('km-arabic-journey-drawings',1);request.onupgradeneeded=()=>request.result.createObjectStore('drawings');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);request.onblocked=()=>reject(Error('blocked'))});return dbPromise}
async function loadDrawing(key){const db=await database();return new Promise((resolve,reject)=>{const t=db.transaction('drawings','readonly'),r=t.objectStore('drawings').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function storeDrawing(key,value){const db=await database();return new Promise((resolve,reject)=>{const t=db.transaction('drawings','readwrite');t.objectStore('drawings').put(value,key);t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)})}
function png(){return new Promise(resolve=>paint.toBlob(resolve,'image/png'))}
const board=createArabicBoard({
  canvas,feedback:$('traceFeedback'),coach:document.querySelector('.coach'),
  advance({completed,canCheck,canUndo}){
    $('undoDrawing').disabled=!canUndo;
    $('clearDrawing').disabled=!canUndo;
    $('continueStep').disabled=!(completed || canCheck || drawMeta.paper);
    $('continueStep').textContent=step===4?(completed?'Terminer →':'Vérifier'):'De mémoire →';
    $('demoStroke').disabled=completed;
    if(completed && step===4){
      const {helped}=board.snapshot();
      if(!helped)item().memoryAt=date();
      item().writingReview=helped;
      item().write=true;
      item().writeSource='screen';
      persist();
      report();
    }
    if(completed && step===2){
      item().guidedAt=date();
      item().write=true;
      item().writeSource='screen';
      persist();
    }
  },
  requestedReview(){item().writingReview=true;persist();},
  save(){changed();}
});
function queueSave(){
  clearTimeout(saveTimer);
  saveTimer=0;
  if(!drawKey || !drawReady)return pendingSave;
  const key=drawKey;
  const entry={...drawMeta};
  const blob=drawMode==='color'?png():null;
  if(!blob)Object.assign(entry,board.snapshot());
  pendingSave=pendingSave.catch(()=>{}).then(async()=>{
    if(blob){
      entry.blob=await blob;
      if(!entry.blob)throw Error('image');
    }
    if(profileId)await storeDrawing(key,entry);
    else temporaryDrawings.set(key,entry);
    if(key===drawKey)$('saveStatus').textContent='';
  }).catch(()=>{
    if(key===drawKey)$('saveStatus').textContent='Ce dessin ne peut pas être enregistré sur cet appareil.';
  });
  return pendingSave;
}
async function flushDrawing(){if(saveTimer)queueSave();await pendingSave}
function changed(){
  drawMeta.changed=true;
  drawMeta.paper=$('paperComplete').checked;
  if(drawMode==='color'){$('continueStep').disabled=false;$('clearDrawing').disabled=false;}
  clearTimeout(saveTimer);
  saveTimer=setTimeout(queueSave,450);
}
function snapshot(){
  undo.push({image:paintCtx.getImageData(0,0,768,768),changed:drawMeta.changed});
  if(undo.length>12)undo.shift();
  $('undoDrawing').disabled=false;
}
function compose(){
  if(drawMode==='color'){
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,768,768);
    ctx.drawImage(paint,0,0);
  }else if(drawReady)board.paint();
  if(stroke && !stroke.fill)ctx.drawImage(draft,0,0);
  if(drawMode==='color')ctx.drawImage(base,0,0);
}
async function imageFrom(source){const image=new Image();image.src=source;await image.decode();return image}
let legacyURL='';
async function initDrawing(mode,currentEpoch){
  drawReady=false;
  resetTouch();
  setView(1,0,0);
  drawKey='';
  drawMode=mode;
  undo=[];
  $('undoDrawing').disabled=true;
  $('clearDrawing').disabled=true;
  $('canvasLoading').hidden=false;
  $('canvasLoading').textContent='La fiche se prépare…';
  ctx.clearRect(0,0,768,768);
  paintCtx.clearRect(0,0,768,768);
  baseCtx.clearRect(0,0,768,768);
  letterRegion=null;
  if(legacyURL){URL.revokeObjectURL(legacyURL);legacyURL='';}
  const prefix=profileId+':'+letter+':';
  const key=prefix+mode;
  $('paperLink').href=asset(letter+1+(mode==='color'?56:28));
  $('guidedTool').setAttribute('aria-pressed',String(mode==='guide'));
  $('soloTool').setAttribute('aria-pressed',String(mode==='memory'));
  try{
    if(mode==='color'){
      const image=await imageFrom(asset(letter+57));
      if(currentEpoch!==epoch)return;
      baseCtx.drawImage(image,0,0,768,768);
      const ink=baseCtx.getImageData(0,0,768,768);
      const boundary=new Uint8Array(768*768);
      for(let i=0;i<boundary.length;i++){
        const p=i*4,min=Math.min(ink.data[p],ink.data[p+1],ink.data[p+2]);
        boundary[i]=min<180?1:0;
        ink.data[p]=ink.data[p+1]=ink.data[p+2]=0;
        ink.data[p+3]=255-min;
      }
      letterRegion=KMPaint.regions(768,768,i=>boundary[i]);
      baseCtx.putImageData(ink,0,0);
    }
    let saved,legacy;
    try{
      saved=profileId?await loadDrawing(key):temporaryDrawings.get(key);
      if(mode==='guide' && profileId)legacy=await loadDrawing(prefix+'write');
    }catch{
      $('saveStatus').textContent='La sauvegarde du dessin est indisponible.';
    }
    if(currentEpoch!==epoch)return;
    if(legacy?.blob){
      legacyURL=URL.createObjectURL(legacy.blob);
      $('legacyImage').src=legacyURL;
      $('legacyDrawing').hidden=false;
    }
    if(mode==='color' && saved?.blob){
      const url=URL.createObjectURL(saved.blob);
      try{
        const previous=await imageFrom(url);
        if(currentEpoch!==epoch)return;
        paintCtx.drawImage(previous,0,0,768,768);
        drawMeta.changed=!!saved.changed;
      }finally{URL.revokeObjectURL(url);}
    }
    drawKey=key;
    drawReady=true;
    $('canvasLoading').hidden=true;
    if(mode!=='memory'){
      drawMeta.paper=!!(saved?.paper??legacy?.paper);
      $('paperComplete').checked=drawMeta.paper;
      $('paperComplete').parentElement.hidden=!drawMeta.paper;
    }
    if(mode==='color'){
      $('continueStep').disabled=!drawMeta.changed&&!drawMeta.paper;
      $('clearDrawing').disabled=!drawMeta.changed;
      compose();setTool(tool);
    }else board.init(letter,mode==='memory',saved);
  }catch{
    if(currentEpoch!==epoch)return;
    $('canvasLoading').textContent='La fiche n’a pas pu se charger.';
    const retry=document.createElement('button');
    retry.type='button';retry.className='secondary';retry.textContent='Réessayer';
    retry.onclick=()=>initDrawing(mode,epoch);
    $('canvasLoading').append(document.createElement('br'),retry);
  }
}

function setTool(value){tool=value;$('fillTool').setAttribute('aria-pressed',String(value==='fill'));$('penTool').setAttribute('aria-pressed',String(value==='pen'));$('rubTool').setAttribute('aria-pressed',String(value==='rub'))}
function bookIsTurned() {
  return document.documentElement.classList.contains('km-landscape-page') && matchMedia('screen and (orientation: portrait)').matches;
}
function zone(p){
  const area=letterRegion?.(p.x,p.y);
  if(!area || area.edge){
    $('saveStatus').textContent='Touche l’intérieur de la lettre.';
    return null;
  }
  return area;
}
const brush=(ctx,area)=>KMPaint.paint(ctx,{color,effect:$('letterEffect').value},area);
function flood(p){
  const area=zone(p);
  if(!area)return;
  snapshot();
  paintCtx.save();
  paintCtx.clip(area.path);
  paintCtx.clearRect(0,0,768,768);
  paintCtx.fillStyle=brush(paintCtx,area);
  paintCtx.fillRect(0,0,768,768);
  paintCtx.restore();
  compose();changed();
}
const wrap=$('canvasWrap'),contacts=new Map();
const draft=document.createElement('canvas'),ink=draft.getContext('2d');
draft.width=paint.width;draft.height=paint.height;
let scale=1,offsetX=0,offsetY=0,hand=false,moving=false,gripStart=null,stroke=null;

function localPoint(event){
  const r=wrap.getBoundingClientRect();
  const x=(event.clientX-r.left)/r.width,y=(event.clientY-r.top)/r.height;
  return {x:(bookIsTurned()?y:x)*wrap.offsetWidth-wrap.clientLeft,
          y:(bookIsTurned()?1-x:y)*wrap.offsetHeight-wrap.clientTop};
}
function paperPoint(p){
  return {x:(p.x-offsetX)*canvas.width/(scale*canvas.clientWidth),
          y:(p.y-offsetY)*canvas.height/(scale*canvas.clientHeight)};
}
function setView(level,x,y){
  scale=Math.max(1,Math.min(4,level));
  offsetX=Math.max((1-scale)*canvas.clientWidth,Math.min(0,x));
  offsetY=Math.max((1-scale)*canvas.clientHeight,Math.min(0,y));
  canvas.style.transform=scale===1?'':`translate(${offsetX}px,${offsetY}px) scale(${scale})`;
  $('sheetZoomOut').disabled=scale<=1;
  $('sheetZoomIn').disabled=scale>=4;
  $('sheetFit').textContent=Math.round(scale*100)+' %';
  $('sheetFit').disabled=scale<=1;
  if(scale<=1)hand=false;
  $('sheetPan').disabled=scale<=1;
  $('sheetPan').setAttribute('aria-pressed',String(hand));
  canvas.style.cursor=hand?'grab':'crosshair';
}
function zoomCenter(level){
  const next=Math.max(1,Math.min(4,level)),ratio=next/scale;
  const x=canvas.clientWidth/2,y=canvas.clientHeight/2;
  setView(next,x-(x-offsetX)*ratio,y-(y-offsetY)*ratio);
}
function grip(){
  const [a,b]=contacts.values();
  return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}:{x:a.x,y:a.y,d:0};
}
function rebase(){gripStart=contacts.size?{p:grip(),scale,x:offsetX,y:offsetY}:null}
function discardStroke(){
  if(!stroke)return;
  if(stroke.clipped)ink.restore();
  stroke=null;ink.clearRect(0,0,draft.width,draft.height);compose();
}
function resetTouch(){discardStroke();contacts.clear();moving=false;gripStart=null}
function beginStroke(p){
  board.cancel();
  stroke={fill:drawMode==='color'&&tool==='fill',at:p,points:[[p.x,p.y]]};
  if(stroke.fill)return;
  if(drawMode==='color'){
    const area=zone(p);
    if(!area){stroke=null;return;}
    ink.save();ink.clip(area.path);stroke.clipped=true;
    stroke.erase=tool==='rub';ink.strokeStyle=stroke.erase?'#fff':brush(ink,area);
  }else ink.strokeStyle='#884666';
  ink.fillStyle=ink.strokeStyle;ink.lineWidth=20;
  ink.lineCap='round';ink.lineJoin='round';
  ink.beginPath();ink.arc(p.x,p.y,ink.lineWidth/2,0,Math.PI*2);ink.fill();
  ink.beginPath();ink.moveTo(p.x,p.y);compose();
}
function extendStroke(p){
  if(!stroke||stroke.fill)return;
  if(drawMode!=='color'){
    const last=stroke.points.at(-1);
    if(Math.hypot(last[0]-p.x,last[1]-p.y)>2)stroke.points.push([p.x,p.y]);
  }
  ink.lineTo(p.x,p.y);ink.stroke();ink.beginPath();ink.moveTo(p.x,p.y);
}
function finishStroke(p){
  if(!stroke)return;
  if(stroke.fill){const start=stroke.at;stroke=null;flood(start);return}
  extendStroke(p);
  if(drawMode!=='color'){
    const points=stroke.points;
    discardStroke();
    board.accept(points);
    return;
  }
  snapshot();paintCtx.save();
  if(stroke.erase)paintCtx.globalCompositeOperation='destination-out';
  paintCtx.drawImage(draft,0,0);paintCtx.restore();discardStroke();changed();
}
canvas.addEventListener('pointerdown',event=>{
  if(!drawReady||event.button!==0)return;
  event.preventDefault();
  const p=localPoint(event);
  contacts.set(event.pointerId,p);
  try{canvas.setPointerCapture(event.pointerId)}catch{}
  if(contacts.size>1||hand){
    moving=true;discardStroke();rebase();
  }else if(!moving)beginStroke(paperPoint(p));
});
canvas.addEventListener('pointermove',event=>{
  if(!contacts.has(event.pointerId))return;
  event.preventDefault();
  contacts.set(event.pointerId,localPoint(event));
  if(moving&&gripStart){
    const p=grip(),g=gripStart,ratio=g.p.d&&contacts.size>1?p.d/g.p.d:1;
    const level=Math.max(1,Math.min(4,g.scale*ratio)),r=level/g.scale;
    setView(level,p.x-(g.p.x-g.x)*r,p.y-(g.p.y-g.y)*r);
  }else if(stroke&&!stroke.fill){
    const samples=event.getCoalescedEvents?.();
    for(const e of samples?.length?samples:[event])extendStroke(paperPoint(localPoint(e)));
    compose();
  }
});
function releaseContact(event){
  if(!contacts.has(event.pointerId))return;
  if(!moving&&event.type==='pointerup')finishStroke(paperPoint(localPoint(event)));else discardStroke();
  contacts.delete(event.pointerId);
  if(!contacts.size)moving=false;
  rebase();
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,releaseContact);
for(const type of ['touchstart','touchmove'])canvas.addEventListener(type,event=>{
  if(event.touches.length>1&&event.cancelable)event.preventDefault();
},{passive:false});
$('sheetZoomIn').onclick=()=>zoomCenter(scale+.5);
$('sheetZoomOut').onclick=()=>zoomCenter(scale-.5);
$('sheetFit').onclick=()=>setView(1,0,0);
$('sheetPan').onclick=()=>{hand=!hand;setView(scale,offsetX,offsetY)};
canvas.addEventListener('keydown',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey)return;
  const delta={ArrowLeft:[40,0],ArrowRight:[-40,0],ArrowUp:[0,40],ArrowDown:[0,-40]}[event.key];
  if(delta&&scale>1)setView(scale,offsetX+delta[0],offsetY+delta[1]);
  else if(['+','=','-','0'].includes(event.key))zoomCenter(event.key==='0'?1:scale+(event.key==='-'?-.5:.5));
  else return;
  event.preventDefault();
});
if(window.ResizeObserver)new ResizeObserver(()=>{
  if(wrap.clientWidth&&wrap.clientHeight){resetTouch();setView(scale,offsetX,offsetY)}
}).observe(wrap);
window.addEventListener('blur',resetTouch);
function undoDrawing(){
  if(!drawReady)return;
  if(drawMode!=='color'){board.undo();return;}
  if(!undo.length)return;
  const previous=undo.pop();
  paintCtx.putImageData(previous.image,0,0);
  drawMeta.changed=previous.changed;
  $('undoDrawing').disabled=!undo.length;
  $('clearDrawing').disabled=!drawMeta.changed;
  $('continueStep').disabled=!drawMeta.changed&&!drawMeta.paper;
  compose();
  queueSave();
}
function showParents(subscription=false){previousView=view;flushDrawing().then(()=>{showView('parents');$('subscriptionPanel').hidden=!guest;$('parentsTitle').focus({preventScroll:true});if(subscription)$('subscriptionPanel').scrollIntoView({block:'center'})})}
function renderParents(){const stats=C.stats(state,limit),spaced=C.reviewStats(state,limit);$('profileLabel').textContent=guest?'Profil découverte · sur cet appareil':profile.name?'Profil sélectionné : '+profile.name:'Profil sélectionné · sur cet appareil';$('parentStats').replaceChildren();for(const [value,label,note] of [[stats.discovered,'Je découvre','Lettres écoutées, observées ou déjà tracées.'],[C.writtenCount(state,limit),'J’écris de mémoire','Lettres écrites sans le modèle avec les bons gestes et les points.'],[stats.review,'Je m’entraîne','Des lettres à reprendre tranquillement, ensemble.'],[spaced.confirmed,'Je m’en souviens','Réussites sans aide lors de révisions sur plusieurs jours.']]){const d=document.createElement('div');d.className='stat';const labelNode=document.createElement('span');labelNode.className='stat-label';labelNode.textContent=label;const n=document.createElement('strong');n.textContent=value;const explanation=document.createElement('span');explanation.className='stat-note';explanation.textContent=note;d.append(labelNode,n,explanation);$('parentStats').append(d)}$('parentOverviewTitle').textContent=stats.discovered?'Déjà '+stats.discovered+' lettre'+(stats.discovered>1?'s':'')+' découverte'+(stats.discovered>1?'s':''):'Tout commence par une lettre';$('parentOverviewHint').textContent=stats.discovered?'Retrouvez les gestes réussis et les lettres à revoir.':'Faites une première séance ensemble. Ses découvertes apparaîtront ici, à son rythme.';renderParentCards();const next=C.planSession(state,limit,date()).focus;$('parentSuggestion').textContent=C.needsReview(state.letters[next])?'Reprenez '+C.LETTERS[next][1]+' ensemble : écoutez son nom, cherchez sa forme, puis tracez-la en suivant les flèches.':'Découvrez '+C.LETTERS[next][1]+', puis laissez votre enfant retrouver sa forme avant de l’aider.';const current=state.letters[next];const mix=Object.entries(current?.confusions||{}).filter(([i,n])=>Number.isInteger(Number(i))&&Number(i)>=0&&Number(i)<limit&&Number(n)>0).sort((a,b)=>b[1]-a[1])[0];$('parentEvidence').textContent=mix?'Confusion observée en exercice : '+C.LETTERS[next][1]+' et '+C.LETTERS[Number(mix[0])][1]+'. Cherchez ce qui change, notamment les points.':'Les réponses avec un indice restent distinguées des réussites sans aide. Une confirmation demande des révisions sur des jours différents.';const rows=$('parentRows');rows.replaceChildren();for(let i=0;i<limit;i++){const row=state.letters[i],tr=document.createElement('tr'),label=document.createElement('td'),g=document.createElement('span');g.className='arabic';g.lang='ar';g.dir='rtl';g.textContent=C.LETTERS[i][0];label.append(g,document.createTextNode(' '+C.LETTERS[i][1]));tr.append(label);const latest=row?.checks?.at(-1);for(const value of [row?.listen?'Écoute effectuée':row?.visual?'Modèle observé sans son':'Pas encore',row?.pendingReview?'À reprendre : dernier essai non terminé':latest?(latest.assisted?'Retrouvée avec aide':'Retrouvée sans indice'):'Pas encore évaluée',(row?.memoryAt?'De mémoire':row?.guidedAt?'Geste guidé':row?.write?'Écriture réalisée'+(row.writeSource==='paper'?' sur papier':''):'Écriture à faire')+' · '+(row?.color?'Coloriage réalisé'+(row.colorSource==='paper'?' sur papier':''):'Coloriage facultatif')]){const td=document.createElement('td');td.textContent=value;tr.append(td)}const evidence=document.createElement('td');const probes=(row?.checks||[]).filter(c=>c.kind==='review');const latestProbe=probes.at(-1);evidence.textContent=C.confirmed(row)?'Confirmée sur plusieurs jours':latestProbe?(latestProbe.assisted?'Révision avec aide':'Révision sans indice'):'Pas encore revue à distance';if(latestProbe)evidence.append(document.createElement('br'),document.createTextNode(new Date(latestProbe.date).toLocaleDateString('fr-FR')));if(row?.nextReview)evidence.append(document.createElement('br'),document.createTextNode('À proposer dès le '+row.nextReview.split('-').reverse().join('/')));tr.append(evidence);const td=document.createElement('td'),button=document.createElement('button');button.className='text-button';button.textContent=row?.manualReview?'Retirer':'À revoir';button.setAttribute('aria-pressed',String(!!row?.manualReview));button.setAttribute('aria-label',(row?.manualReview?'Ne plus signaler ':'Signaler à revoir ')+C.LETTERS[i][1]);button.onclick=()=>{const entry=C.letterState(state,i);entry.manualReview=!entry.manualReview;persist();report();renderParents()};td.append(button);tr.append(td);rows.append(tr)}$('subscriptionPanel').hidden=!guest}
function renderParentCards(){const grid=$('parentLetterCards');grid.replaceChildren();for(let i=0;i<limit;i++){const row=state.letters[i],card=document.createElement('article');card.className='parent-letter-card';const confirmed=C.confirmed(row),review=C.needsReview(row);card.dataset.status=review?'review':confirmed?'confirmed':'discovery';const heading=document.createElement('div');heading.className='letter-heading';const glyph=document.createElement('span');glyph.className='arabic';glyph.lang='ar';glyph.dir='rtl';glyph.textContent=C.LETTERS[i][0];const title=document.createElement('h3');title.textContent=C.LETTERS[i][1];heading.append(glyph,title);const badge=document.createElement('span');badge.className='status-badge';badge.textContent=review?'À revoir':row?.memoryAt?'Écrite de mémoire':row?.guidedAt?'Geste guidé':confirmed?'Confirmée en révision':C.recognized(row)?'Retrouvée sans indice':row?.listen||row?.visual?'Une lettre découverte':'À découvrir';const description=document.createElement('p');const last=row?.checks?.at(-1);description.textContent=last?(last.assisted?'Retrouvée avec un peu d’aide.':'Retrouvée sans indice en exercice.')+' Dernier essai le '+new Date(last.date).toLocaleDateString('fr-FR')+'.':row?.listen?'Son nom a été écouté. La reconnaissance reste à observer.':row?.visual?'Son modèle a été observé sans son.':'Écouter, retrouver, puis tracer la lettre.';if(row?.writingReview)description.textContent='Geste à revoir. '+C.SHAPE_CUES[i];
else if(row?.memoryAt)description.textContent='Écrite sans modèle. '+C.SHAPE_CUES[i];
else if(row?.guidedAt)description.textContent='Geste suivi avec le modèle. À essayer de mémoire.';
const action=document.createElement('button');action.type='button';action.className='text-button';action.setAttribute('aria-pressed',String(!!row?.manualReview));action.textContent=row?.manualReview?'Retirer de « À revoir »':'Signaler à revoir';action.setAttribute('aria-label',(row?.manualReview?'Retirer des lettres à revoir : ':'Signaler à revoir : ')+C.LETTERS[i][1]);action.onclick=()=>{const e=C.letterState(state,i);e.manualReview=!e.manualReview;persist();report();renderParents()};card.append(heading,badge,description,action);grid.append(card)}}
async function backToChild(){if(previousView==='lesson'){showView('lesson');renderLesson()}else{showView('home')}}
function speak(){stopAudio();if(!('speechSynthesis' in window)){announce('La lecture des consignes n’est pas disponible dans ce navigateur.');return}const message=new SpeechSynthesisUtterance((step===2 || step===4)?$('traceFeedback').textContent:$('instruction').textContent);message.lang='fr-FR';message.rate=.9;speechSynthesis.speak(message)}
function wire(){$('parentStartSession').onclick=startAdaptive;$('printReviewCards').onclick=openReviewCards;$('closeReviewCards').onclick=()=>{document.body.classList.remove('printing-cards');$('reviewCardsDialog').close()};$('printCardsNow').onclick=()=>{document.body.classList.add('printing-cards');window.print()};addEventListener('afterprint',()=>document.body.classList.remove('printing-cards'));palette.forEach(([name,hex],i)=>{const b=document.createElement('button');b.type='button';b.className='swatch';b.style.background=hex;b.setAttribute('aria-label',name);b.setAttribute('aria-pressed',String(i===0));b.textContent=i===0?'✓':'';b.onclick=()=>{if(tool==='rub')setTool('pen');color=hex;$('palette').querySelectorAll('button').forEach(node=>{node.setAttribute('aria-pressed',String(node===b));node.textContent=node===b?'✓':''})};$('palette').append(b)});
$('continueButton').onclick=startAdaptive;
$('reviewButton').onclick=()=>{reviewOnly=!reviewOnly;renderHome();};
$('homeLink').onclick=e=>{e.preventDefault();goHome();};
$('backHome').onclick=$('finishHome').onclick=goHome;
$('parentsButton').onclick=()=>{if(view!=='parents')showParents();};
$('parentsBack').onclick=backToChild;
$('listenName').onclick=()=>playName('listen');
$('visualListen').onclick=()=>{
  if(step===0 && !heard){
    item().visual=true;
    $('continueStep').disabled=false;
    nextStep();
  }
};
$('visualQuiz').onclick=showQuizModel;
$('quizAudio').onclick=()=>playName('quiz');
$('quizHint').onclick=hint;
$('continueStep').onclick=nextStep;
$('previousStep').onclick=()=>switchActivity(step===4?2:Math.max(0,step-1));
$('speakInstruction').onclick=speak;
$('guidedTool').onclick=()=>{if(step!==2)switchActivity(2);};
$('soloTool').onclick=()=>{if(step!==4)switchActivity(4);};
$('demoStroke').onclick=()=>{if(drawReady){resetTouch();setView(1,0,0);board.demo();}};
$('hearTarget').onclick=()=>playName('memory');
$('colorLetter').onclick=()=>switchActivity(3);
$('showZoom').onclick=()=>{
  $('zoomBar').hidden=!$('zoomBar').hidden;
  $('showZoom').setAttribute('aria-expanded',String(!$('zoomBar').hidden));
  if($('zoomBar').hidden)setView(1,0,0);
};
$('legacyDrawing').onclick=()=>$('legacyDialog').showModal();
$('closeLegacy').onclick=()=>$('legacyDialog').close();
$('fillTool').onclick=()=>setTool('fill');
$('penTool').onclick=()=>setTool('pen');
$('rubTool').onclick=()=>setTool('rub');
$('letterEffect').onchange=()=>{if(tool==='rub')setTool('pen')};
$('undoDrawing').onclick=undoDrawing;
$('clearDrawing').onclick=()=>$('clearDialog').showModal();
$('cancelClear').onclick=()=>$('clearDialog').close();
$('confirmClear').onclick=()=>{
  if(drawReady && drawMode==='color'){
    snapshot();
    paintCtx.clearRect(0,0,768,768);
    compose();
    drawMeta.changed=false;
    $('continueStep').disabled=!drawMeta.paper;
    $('clearDrawing').disabled=true;
    queueSave();
  }else if(drawReady)board.reset();
  $('clearDialog').close();
};
$('paperButton').onclick=()=>$('paperDialog').showModal();
$('paperLink').onclick=()=>{$('paperComplete').parentElement.hidden=false;};
$('closePaper').onclick=()=>$('paperDialog').close();
$('paperComplete').onchange=()=>{
  if(step!==2 && step!==3)return;
  drawMeta.paper=$('paperComplete').checked;
  const screen=step===2?board.snapshot().completed:drawMeta.changed;
  $('continueStep').disabled=!screen&&!drawMeta.paper;
  if(drawReady)queueSave();
  persist();
};
$('nextLetter').onclick=()=>{
  if(item().writingReview)return startLetter(letter,false,4);
  if(C.writtenCount(state,limit)===limit)return goHome();
  const next=C.nextWriter(state,limit,letter);
  return startLetter(next,false,memoryRun?4:0);
};

const fromLibrary=params.get('from')==='library';
const exitApp=$('exitApp');
exitApp.href=(fromLibrary?'../Bibliotheque%20Kawaii%20Muslim.dc.html':'../Applications.dc.html')+(guest?'?guest=1':'')+(fromLibrary?'':'#mon-coin-arabe');
if(fromLibrary)exitApp.textContent='← Bibliothèque';
$('exitApp').onclick=()=>{stopAudio();queueSave();readerMode(false)};
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopAudio();queueSave()}});document.addEventListener('km-app-inactive',()=>{stopAudio();queueSave()});addEventListener('pagehide',()=>{stopAudio();queueSave()});addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.key==='z'&&view==='lesson'&&[2,3,4].includes(step)){event.preventDefault();undoDrawing()}});}
function boot(){document.body.classList.toggle('arabic-guest',guest);wire();const requested=Number(params.get('letter'));if(params.has('letter')&&Number.isInteger(requested)&&requested>=0&&requested<limit){const mode=params.get('mode');memoryRun=mode==='memory';goToLesson(requested,mode==='write'?2:mode==='color'?3:memoryRun?4:0);report()}else{showView('home');if(params.get('view')==='parents')showParents()}}
// The existing subscription gate must finish before any paid lesson is mounted.
if(document.documentElement.style.visibility==='hidden'){const observer=new MutationObserver(()=>{if(document.documentElement.style.visibility!=='hidden'){observer.disconnect();if(document.getElementById('homeView'))boot()}});observer.observe(document.documentElement,{attributes:true,attributeFilter:['style']})}else boot();
})();
