(()=>{'use strict';
const C=window.KMArabicJourney,$=id=>document.getElementById(id),params=new URLSearchParams(location.search),guest=params.get('guest')==='1'||window.KM_GUEST_MODE===true||(()=>{try{return sessionStorage.getItem('km-guest-mode')==='1'}catch{return false}})(),limit=guest?3:28,SLUG='colorie-ecris-apprends';
let profile={};try{profile=JSON.parse(localStorage.getItem('km-active-profile-v2')||'{}')||{}}catch{}
const profileId=guest?'discovery':String(profile.id||profile.child_id||'default'),stateKey='km-arabic-journey-v2:'+profileId;
let state;try{state=C.parseState(localStorage.getItem(stateKey),limit)}catch{state=C.fresh()}
let letter=state.resume?.letter??C.suggestion(state,limit),step=state.resume?.step??0,view='home',previousView='home',reviewOnly=false,heard=false,quiz=null,epoch=0,storageOk=true,reviewRun=null;
const audio=new Audio();audio.preload='auto';let audioEpoch=0;
let drawKey='',drawMode='',drawReady=false,guided=true,tool='fill',color='#dc6796',undo=[],saveTimer=0,pendingSave=Promise.resolve(),drawMeta={changed:false,paper:false};
const canvas=$('drawingCanvas'),ctx=canvas.getContext('2d'),paint=document.createElement('canvas'),paintCtx=paint.getContext('2d',{willReadFrequently:true}),base=document.createElement('canvas'),baseCtx=base.getContext('2d',{willReadFrequently:true});paint.width=paint.height=base.width=base.height=768;let boundary=null;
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
function persist(){try{localStorage.setItem(stateKey,JSON.stringify(state));if(!storageOk){storageOk=true;announce('La sauvegarde est de nouveau disponible.')}}catch{storageOk=false;announce('La sauvegarde des progrès est indisponible dans ce navigateur. Garde cette page ouverte pour conserver la séance.')}}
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
    else $('quizFeedback').textContent=message;
  }
}
function readerMode(active){if(parent!==window)parent.postMessage({type:'km-reader-mode',active},location.origin)}
function showView(next){resetTouch();stopAudio();epoch++;view=next;for(const name of ['home','lesson','parents'])$(name+'View').hidden=name!==next;readerMode(next==='lesson');$('appStatus').textContent='';if(next==='home')renderHome();if(next==='parents')renderParents();(bookIsTurned() ? document.body : window).scrollTo({top:0,behavior:'instant'})}
function letterButton(i){const row=state.letters[i],locked=i>=limit,b=document.createElement('button');b.type='button';b.className='letter-card'+(locked?' locked':'');b.setAttribute('aria-label',C.LETTERS[i][1]+(locked?' — abonnement, espace parents':''));const g=document.createElement('span');g.className='arabic';g.lang='ar';g.dir='rtl';g.textContent=C.LETTERS[i][0];const n=document.createElement('span');n.textContent=C.LETTERS[i][1];const status=document.createElement('small');status.textContent=locked?'Abonnement':C.needsReview(row)?'À revoir':C.confirmed(row)?'Confirmée en révision':C.recognized(row)?'Retrouvée en séance':row?.listen||row?.visual?'Découverte':'À découvrir';b.append(g,n,status);b.onclick=()=>locked?showParents(true):startLetter(i);return b}
function showNextSession(){
  const saved=state.resume;
  const plan=C.planSession(state,limit,date());
  const resume=saved&&saved.step<5;
  const review=resume?saved.review:plan.reviews.length>0;
  const i=resume?saved.letter:plan.focus;
  $('continueButton').textContent=review?(resume?'Reprendre ma révision →':'Revoir mes lettres →'):
    (resume?'Continuer avec ':state.letters[i]?.sessions?'Revoir ':'Découvrir ')+C.LETTERS[i][1]+' →';
  $('resumeHint').textContent=review?'Écoute et retrouve une lettre déjà rencontrée.':
    resume?'Prochaine étape · '+C.STEPS[saved.step]:'Écoute son nom, puis cherche sa forme.';
}
function renderHome(){const progress=C.stats(state,limit);$('parentEntryHint').textContent=progress.discovered?progress.discovered+' lettre'+(progress.discovered>1?'s':'')+' découverte'+(progress.discovered>1?'s':'')+' · retrouvez ses progrès et les idées pour l’aider.':'Ses découvertes, ses lettres à revoir et vos moments ensemble.';showNextSession();$('accessNote').textContent=guest?'Alif, Bâ et Tâ offertes · sans compte':'28 lettres · une séance à la fois';$('homeProgress').textContent=progress.discovered+' lettre'+(progress.discovered>1?'s':'')+' découverte'+(progress.discovered>1?'s':'')+' · '+state.sessions+' séance'+(state.sessions>1?'s':'')+' terminée'+(state.sessions>1?'s':'');const grid=$('letterGrid');grid.replaceChildren();let count=0;for(let i=0;i<28;i++)if(!reviewOnly||i<limit&&C.needsReview(state.letters[i])){grid.append(letterButton(i));count++}$('reviewNotice').textContent=reviewOnly?(count?'Voici les lettres à reprendre tranquillement.':'Aucune lettre signalée à revoir pour le moment.'):'';$('allLettersButton').hidden=!reviewOnly;$('reviewButton').textContent=reviewOnly?'Toutes les lettres':'Mes lettres à revoir'}
async function goHome(){await flushDrawing();showView('home')}
async function startLetter(i,fromResume=false){await flushDrawing();reviewRun=null;letter=Math.max(0,Math.min(limit-1,i));step=fromResume?state.resume?.step??0:0;if(step>=5)step=0;if(!fromResume)state.resume=null;heard=false;quiz=null;showView('lesson');renderLesson();remember()}
function renderProgress(){const ol=$('stepProgress');ol.replaceChildren();C.STEPS.forEach((name,i)=>{const li=document.createElement('li');li.textContent=(i+1)+' · '+name;if(i===step)li.setAttribute('aria-current','step');if(i<step)li.className='done';ol.append(li)})}
function renderLesson(){resetTouch();if(reviewRun){renderReview();return}stopAudio();const currentEpoch=++epoch;renderProgress();$('lessonPosition').textContent='Lettre '+(letter+1)+' sur '+limit;$('stageLabel').textContent=step<5?'ÉTAPE '+(step+1)+' SUR 5':'SÉANCE TERMINÉE';$('lessonFooter').hidden=step===5;$('previousStep').hidden=step===0;$('continueStep').disabled=true;$('continueStep').textContent=['Retrouver la lettre →','Tracer la lettre →','Colorier la lettre →','Retrouver la lettre →','Terminer ma séance →'][step]||'Continuer →';for(const id of ['listenStage','recognizeStage','drawStage','finishStage'])$(id).hidden=true;
const name=C.LETTERS[letter][1],glyph=C.LETTERS[letter][0];
if(step===0){$('listenStage').hidden=false;$('visualListen').hidden=heard;$('shapeCue').textContent=C.SHAPE_CUES[letter];$('lessonTitle').textContent='Je découvre '+name;$('instruction').textContent='Touche le bouton pour écouter le nom de cette lettre.';$('letterArt').src=asset(letter+1);$('letterGlyph').textContent=glyph;$('letterName').textContent=name;$('continueStep').disabled=!heard;item().seen=true;persist()}
else if(step===1||step===4){$('recognizeStage').hidden=false;$('lessonTitle').textContent=step===1?'Quelle lettre entends-tu ?':'Tu la retrouves encore ?';$('instruction').textContent='Écoute, puis touche la lettre que tu reconnais.';setupQuiz();}
else if(step===2||step===3){$('drawStage').hidden=false;$('lessonTitle').textContent=step===2?'Je trace '+name:'Je colorie '+name;$('instruction').textContent=step===2?'Suis le point de départ et les flèches du modèle. Les points font aussi partie de la lettre.':letter===1?'Colorie le corps de Bâ, puis cherche son point en dessous.':letter===2?'Colorie le corps de Tâ, puis cherche ses deux points au-dessus.':'Choisis une couleur, puis touche l’intérieur de la lettre.';$('colorTools').hidden=step===2;$('writeTools').hidden=step!==2;$('drawingHint').textContent=step===2?'Avec modèle, puis sans modèle si tu en as envie. Le tracé n’est pas noté automatiquement.':'Remplir pour colorier une zone fermée · Crayon pour dessiner librement.';$('paperComplete').checked=false;drawMeta={changed:false,paper:false};$('saveStatus').textContent='';initDrawing(step===2?'write':'color',currentEpoch)}
else{$('finishStage').hidden=false;$('lessonTitle').textContent='Ta séance avec '+name;$('instruction').textContent='Tu as terminé ta séance.';$('finishGlyph').textContent=glyph;const latest=item().checks.at(-1);$('finishSummary').textContent=latest?.assisted?'Tu as retrouvé '+name+' avec un peu d’aide. On pourra la revoir ensemble.':'Tu as retrouvé '+name+' sans indice dans le dernier exercice.';$('nextLetter').textContent=letter+1<limit?'Découvrir '+C.LETTERS[letter+1][1]+' →':guest?'Rejouer avec mes trois lettres':'Revenir à mes lettres'}
remember();focusLesson()}
function focusLesson(){
  $('lessonTitle').focus({preventScroll:true});
  (bookIsTurned()?document.body:window).scrollTo({top:0,behavior:'instant'});
}
function setupQuiz(){quiz={assisted:!!(reviewRun?.assisted||(state.resume?.letter===letter&&state.resume?.step===step&&state.resume?.assisted)),solved:false,wrong:0,ready:false};$('visualQuiz').hidden=false;$('quizModel').hidden=true;$('quizHint').hidden=false;$('quizHint').disabled=true;$('quizFeedback').textContent='';$('quizChoices').replaceChildren();C.recognitionChoices(state,letter,limit,shuffle).forEach(i=>{const b=document.createElement('button');b.type='button';b.className='quiz-choice'+(reviewRun&&item().checks.filter(c=>c.kind==='review').length%2===1?' variant':'');b.lang='ar';b.dir='rtl';b.textContent=C.LETTERS[i][0];b.dataset.letter=i;b.disabled=true;b.setAttribute('aria-label','Lettre '+C.LETTERS[i][1]);b.onclick=()=>answer(i,b);$('quizChoices').append(b)})}
function answer(i,button){if(quiz.solved||!quiz.ready)return;if(i!==letter){quiz.assisted=true;quiz.wrong++;C.recordConfusion(state,letter,i);item().pendingReview=true;item().lastAt=date();remember();button.classList.add('wrong');$('quizFeedback').textContent=C.SHAPE_CUES[letter]+' Essaie encore.';const spare=[...$('quizChoices').querySelectorAll('button')].find(b=>Number(b.dataset.letter)!==letter&&Number(b.dataset.letter)!==i&&!b.hidden);if(spare)spare.hidden=true;if(quiz.wrong>=2)hint();return}quiz.solved=true;$('visualQuiz').hidden=true;item().pendingReview=false;button.classList.add('correct');$('quizFeedback').textContent='Oui, c’est '+C.LETTERS[letter][1]+' !';$('quizChoices').querySelectorAll('button').forEach(b=>b.disabled=true);$('quizHint').disabled=true;if(reviewRun)C.recordProbe(state,letter,quiz.assisted,date());else C.recordCheck(state,letter,step,quiz.assisted,date());persist();$('continueStep').disabled=false}
function hint(){if(!quiz||quiz.solved||!quiz.ready)return;quiz.assisted=true;remember();$('quizChoices').querySelector('[data-letter="'+letter+'"]').classList.add('hinted');$('quizFeedback').textContent=C.SHAPE_CUES[letter]+' Regarde la lettre entourée.'}
async function nextStep(){if($('continueStep').disabled)return;$('continueStep').disabled=true;if(reviewRun){advanceReview();return}if(step===0){if(heard)item().listen=true;C.markLesson(state,letter,date())}if(step===2||step===3){const which=step===2?'write':'color';item()[which]=true;item()[which+'Source']=$('paperComplete').checked&&!drawMeta.changed?'paper':'screen';await flushDrawing()}if(step===4){item().sessions++;item().lastAt=date();C.markLesson(state,letter,date());state.sessions++}step++;quiz=null;renderLesson()}
async function startAdaptive(){await flushDrawing();const saved=state.resume;if(saved?.review){reviewRun={...saved.review};letter=reviewRun.queue[reviewRun.index];step=1;showView('lesson');renderReview();return}if(saved&&saved.step<5){startLetter(saved.letter,true);return}const plan=C.planSession(state,limit,date());if(!plan.reviews.length){startLetter(plan.focus);return}reviewRun={queue:plan.reviews,index:0,focus:plan.focus,assisted:false};letter=reviewRun.queue[0];step=1;quiz=null;showView('lesson');renderReview()}
function renderReview(){stopAudio();epoch++;for(const id of ['listenStage','drawStage','finishStage'])$(id).hidden=true;$('recognizeStage').hidden=false;$('lessonFooter').hidden=false;$('previousStep').hidden=true;$('lessonPosition').textContent='Une petite révision';$('stageLabel').textContent='ON SE SOUVIENT';$('lessonTitle').textContent='Tu la reconnais ?';$('instruction').textContent='Écoute, puis retrouve une lettre que tu as déjà découverte.';$('stepProgress').replaceChildren();const chip=document.createElement('li');chip.className='review-chip';chip.textContent='Révision '+(reviewRun.index+1)+' sur '+reviewRun.queue.length;$('stepProgress').append(chip);$('continueStep').textContent='Continuer →';$('continueStep').disabled=true;setupQuiz();remember();focusLesson()}
function advanceReview(){reviewRun.index++;reviewRun.assisted=false;quiz=null;if(reviewRun.index<reviewRun.queue.length){letter=reviewRun.queue[reviewRun.index];renderReview()}else{const focus=reviewRun.focus;reviewRun=null;state.resume=null;startLetter(focus)}}
function openReviewCards(){const grid=$('reviewCards');grid.replaceChildren();const learned=Array.from({length:limit},(_,i)=>i).filter(i=>state.letters[i]?.listen||state.letters[i]?.visual);for(const i of (learned.length?learned:Array.from({length:Math.min(limit,3)},(_,i)=>i))){const card=document.createElement('div');card.className='print-letter';const g=document.createElement('span');g.className='arabic';g.lang='ar';g.dir='rtl';g.textContent=C.LETTERS[i][0];card.append(g);grid.append(card)}$('reviewCardsDialog').showModal()}
// Drawings are stored separately from progress: an unfinished drawing cannot
// mark a letter as recognized. IndexedDB avoids filling localStorage with PNGs.
let dbPromise;
function database(){if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{if(!window.indexedDB)return reject(Error('storage'));const request=indexedDB.open('km-arabic-journey-drawings',1);request.onupgradeneeded=()=>request.result.createObjectStore('drawings');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);request.onblocked=()=>reject(Error('blocked'))});return dbPromise}
async function loadDrawing(key){const db=await database();return new Promise((resolve,reject)=>{const t=db.transaction('drawings','readonly'),r=t.objectStore('drawings').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function storeDrawing(key,value){const db=await database();return new Promise((resolve,reject)=>{const t=db.transaction('drawings','readwrite');t.objectStore('drawings').put(value,key);t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)})}
function png(){return new Promise(resolve=>paint.toBlob(resolve,'image/png'))}
function queueSave(){clearTimeout(saveTimer);saveTimer=0;if(!drawKey||!drawReady)return pendingSave;const key=drawKey,changed=drawMeta.changed,paper=drawMeta.paper,blob=png();$('saveStatus').textContent='Sauvegarde du dessin…';pendingSave=pendingSave.catch(()=>{}).then(async()=>{const image=await blob;if(!image)throw Error('image');await storeDrawing(key,{blob:image,changed,paper});if(key===drawKey)$('saveStatus').textContent='Dessin enregistré sur cet appareil.'}).catch(()=>{if(key===drawKey)$('saveStatus').textContent='Sauvegarde du dessin indisponible. Garde cette page ouverte ; tes progrès restent séparés du dessin.'});return pendingSave}
async function flushDrawing(){if(saveTimer)queueSave();await pendingSave}
function changed(){drawMeta.changed=true;drawMeta.paper=$('paperComplete').checked;$('continueStep').disabled=false;$('saveStatus').textContent='Sauvegarde du dessin…';clearTimeout(saveTimer);saveTimer=setTimeout(queueSave,600)}
function snapshot(){undo.push(paintCtx.getImageData(0,0,768,768));if(undo.length>12)undo.shift();$('undoDrawing').disabled=false}
function compose(){ctx.fillStyle='#fff';ctx.fillRect(0,0,768,768);if(drawMode==='write'&&guided){ctx.globalAlpha=.48;ctx.drawImage(base,0,0);ctx.globalAlpha=1}else if(drawMode==='write'){ctx.strokeStyle='#ddd5dd';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(55,580);ctx.lineTo(713,580);ctx.stroke()}ctx.drawImage(paint,0,0);if(stroke&&!stroke.fill)ctx.drawImage(draft,0,0);if(drawMode==='color')ctx.drawImage(base,0,0)}
async function imageFrom(source){const image=new Image();image.src=source;await image.decode();return image}
async function initDrawing(mode,currentEpoch){drawReady=false;resetTouch();setView(1,0,0);drawKey='';drawMode=mode;undo=[];$('undoDrawing').disabled=true;$('paperComplete').checked=false;$('canvasLoading').hidden=false;$('canvasLoading').textContent='La fiche se prépare…';ctx.clearRect(0,0,768,768);paintCtx.clearRect(0,0,768,768);baseCtx.clearRect(0,0,768,768);boundary=null;const key=profileId+':'+letter+':'+mode;try{const image=await imageFrom(asset(letter+1+(mode==='write'?28:56)));if(currentEpoch!==epoch)return;
if(mode==='write'){const sample=document.createElement('canvas');sample.width=image.naturalWidth;sample.height=image.naturalHeight;const s=sample.getContext('2d',{willReadFrequently:true});s.drawImage(image,0,0);const pixels=s.getImageData(0,0,sample.width,sample.height).data;let x1=sample.width,y1=sample.height,x2=0,y2=0;for(let y=0;y<sample.height;y+=2)for(let x=0;x<sample.width*.49;x+=2){const p=(y*sample.width+x)*4;if(pixels[p]<185&&pixels[p+1]<185&&pixels[p+2]<185){x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y)}}if(x2>x1&&y2>y1){const w=x2-x1+30,h=y2-y1+30,scale=Math.min(640/w,640/h);baseCtx.drawImage(image,Math.max(0,x1-15),Math.max(0,y1-15),w,h,(768-w*scale)/2,(768-h*scale)/2,w*scale,h*scale)}else baseCtx.drawImage(image,0,0,768,768)}else{baseCtx.drawImage(image,0,0,768,768);const ink=baseCtx.getImageData(0,0,768,768);boundary=new Uint8Array(768*768);for(let i=0;i<boundary.length;i++){const p=i*4,min=Math.min(ink.data[p],ink.data[p+1],ink.data[p+2]);boundary[i]=min<180?1:0;ink.data[p]=ink.data[p+1]=ink.data[p+2]=0;ink.data[p+3]=255-min}baseCtx.putImageData(ink,0,0)}
let saved;try{saved=await loadDrawing(key)}catch{$('saveStatus').textContent='Le navigateur ne permet pas de sauvegarder les dessins.'}if(currentEpoch!==epoch)return;if(saved?.blob){const url=URL.createObjectURL(saved.blob);try{const previous=await imageFrom(url);if(currentEpoch!==epoch)return;paintCtx.drawImage(previous,0,0,768,768);drawMeta={changed:!!saved.changed,paper:!!saved.paper}}finally{URL.revokeObjectURL(url)}}if(currentEpoch!==epoch)return;drawKey=key;drawReady=true;$('canvasLoading').hidden=true;$('paperComplete').checked=drawMeta.paper;$('continueStep').disabled=!drawMeta.changed&&!drawMeta.paper;compose();setGuided(guided);setTool(tool);$('paperLink').href=asset(letter+1+(mode==='write'?28:56));
}catch{if(currentEpoch!==epoch)return;$('canvasLoading').textContent='La fiche n’a pas pu se charger.';const retry=document.createElement('button');retry.type='button';retry.className='secondary';retry.textContent='Réessayer';retry.onclick=()=>initDrawing(mode,epoch);$('canvasLoading').append(document.createElement('br'),retry);$('paperLink').href=asset(letter+1+(mode==='write'?28:56));}}
function setGuided(value){guided=value;$('guidedTool').setAttribute('aria-pressed',String(value));$('soloTool').setAttribute('aria-pressed',String(!value));if(drawReady)compose()}
function setTool(value){tool=value;$('fillTool').setAttribute('aria-pressed',String(value==='fill'));$('penTool').setAttribute('aria-pressed',String(value==='pen'))}
function bookIsTurned() {
  return document.documentElement.classList.contains('km-landscape-page') && matchMedia('screen and (orientation: portrait)').matches;
}
function flood(p){if(!boundary)return;const region=C.closedRegion(boundary,768,768,p.x,p.y);if(!region||!region.length){$('saveStatus').textContent='Touche l’intérieur d’une zone fermée de la lettre.';return}snapshot();const pixels=paintCtx.getImageData(0,0,768,768),rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));for(const index of region){const i=index*4;pixels.data[i]=rgb[0];pixels.data[i+1]=rgb[1];pixels.data[i+2]=rgb[2];pixels.data[i+3]=255}paintCtx.putImageData(pixels,0,0);compose();changed()}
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
  stroke=null;ink.clearRect(0,0,draft.width,draft.height);compose();
}
function resetTouch(){discardStroke();contacts.clear();moving=false;gripStart=null}
function beginStroke(p){
  stroke={fill:drawMode==='color'&&tool==='fill',at:p};
  if(stroke.fill)return;
  ink.strokeStyle=drawMode==='write'?'#813e73':color;
  ink.fillStyle=ink.strokeStyle;ink.lineWidth=drawMode==='write'?13:20;
  ink.lineCap='round';ink.lineJoin='round';
  ink.beginPath();ink.arc(p.x,p.y,ink.lineWidth/2,0,Math.PI*2);ink.fill();
  ink.beginPath();ink.moveTo(p.x,p.y);compose();
}
function extendStroke(p){
  if(!stroke||stroke.fill)return;
  ink.lineTo(p.x,p.y);ink.stroke();ink.beginPath();ink.moveTo(p.x,p.y);
}
function finishStroke(p){
  if(!stroke)return;
  if(stroke.fill){stroke=null;flood(p);return}
  extendStroke(p);snapshot();paintCtx.drawImage(draft,0,0);discardStroke();changed();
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
function undoDrawing(){if(!undo.length||!drawReady)return;paintCtx.putImageData(undo.pop(),0,0);$('undoDrawing').disabled=!undo.length;compose();changed()}
function showParents(subscription=false){previousView=view;flushDrawing().then(()=>{showView('parents');$('subscriptionPanel').hidden=!guest;$('parentsTitle').focus({preventScroll:true});if(subscription)$('subscriptionPanel').scrollIntoView({block:'center'})})}
function renderParents(){const stats=C.stats(state,limit),spaced=C.reviewStats(state,limit);$('profileLabel').textContent=guest?'Profil découverte · sur cet appareil':profile.name?'Profil sélectionné : '+profile.name:'Profil sélectionné · sur cet appareil';$('parentStats').replaceChildren();for(const [value,label,note] of [[stats.discovered,'Je découvre','Lettres rencontrées en écoutant leur nom ou en observant leur modèle.'],[stats.independent,'Je retrouve','Retrouvées sans indice au dernier exercice.'],[stats.review,'Je m’entraîne','Des lettres à reprendre tranquillement, ensemble.'],[spaced.confirmed,'Je m’en souviens','Réussites sans aide lors de révisions sur plusieurs jours.']]){const d=document.createElement('div');d.className='stat';const labelNode=document.createElement('span');labelNode.className='stat-label';labelNode.textContent=label;const n=document.createElement('strong');n.textContent=value;const explanation=document.createElement('span');explanation.className='stat-note';explanation.textContent=note;d.append(labelNode,n,explanation);$('parentStats').append(d)}$('parentOverviewTitle').textContent=stats.discovered?'Déjà '+stats.discovered+' lettre'+(stats.discovered>1?'s':'')+' découverte'+(stats.discovered>1?'s':''):'Son aventure commence ici';$('parentOverviewHint').textContent=stats.discovered?'Les petits pas comptent : retrouvez ci-dessous ce qu’il a essayé et ce qui mérite d’être revu.':'Faites une première séance ensemble. Ses découvertes apparaîtront ici, à son rythme.';renderParentCards();const next=C.planSession(state,limit,date()).focus;$('parentSuggestion').textContent=C.needsReview(state.letters[next])?'Reprenez '+C.LETTERS[next][1]+' ensemble : écoutez son nom, cherchez sa forme, puis tracez-la en suivant les flèches.':'Découvrez '+C.LETTERS[next][1]+', puis laissez votre enfant retrouver sa forme avant de l’aider.';const current=state.letters[next];const mix=Object.entries(current?.confusions||{}).filter(([i,n])=>Number.isInteger(Number(i))&&Number(i)>=0&&Number(i)<limit&&Number(n)>0).sort((a,b)=>b[1]-a[1])[0];$('parentEvidence').textContent=mix?'Confusion observée en exercice : '+C.LETTERS[next][1]+' et '+C.LETTERS[Number(mix[0])][1]+'. Cherchez ce qui change, notamment les points.':'Les réponses avec un indice restent distinguées des réussites sans aide. Une confirmation demande des révisions sur des jours différents.';const rows=$('parentRows');rows.replaceChildren();for(let i=0;i<limit;i++){const row=state.letters[i],tr=document.createElement('tr'),label=document.createElement('td'),g=document.createElement('span');g.className='arabic';g.lang='ar';g.dir='rtl';g.textContent=C.LETTERS[i][0];label.append(g,document.createTextNode(' '+C.LETTERS[i][1]));tr.append(label);const latest=row?.checks?.at(-1);for(const value of [row?.listen?'Écoute effectuée':row?.visual?'Modèle observé sans son':'Pas encore',row?.pendingReview?'À reprendre : dernier essai non terminé':latest?(latest.assisted?'Retrouvée avec aide':'Retrouvée sans indice'):'Pas encore évaluée',(row?.write?'Écriture réalisée'+(row.writeSource==='paper'?' sur papier':''):'Écriture à faire')+' · '+(row?.color?'Coloriage réalisé'+(row.colorSource==='paper'?' sur papier':''):'Coloriage à faire')]){const td=document.createElement('td');td.textContent=value;tr.append(td)}const evidence=document.createElement('td');const probes=(row?.checks||[]).filter(c=>c.kind==='review');const latestProbe=probes.at(-1);evidence.textContent=C.confirmed(row)?'Confirmée sur plusieurs jours':latestProbe?(latestProbe.assisted?'Révision avec aide':'Révision sans indice'):'Pas encore revue à distance';if(latestProbe)evidence.append(document.createElement('br'),document.createTextNode(new Date(latestProbe.date).toLocaleDateString('fr-FR')));if(row?.nextReview)evidence.append(document.createElement('br'),document.createTextNode('À proposer dès le '+row.nextReview.split('-').reverse().join('/')));tr.append(evidence);const td=document.createElement('td'),button=document.createElement('button');button.className='text-button';button.textContent=row?.manualReview?'Retirer':'À revoir';button.setAttribute('aria-pressed',String(!!row?.manualReview));button.setAttribute('aria-label',(row?.manualReview?'Ne plus signaler ':'Signaler à revoir ')+C.LETTERS[i][1]);button.onclick=()=>{const entry=C.letterState(state,i);entry.manualReview=!entry.manualReview;persist();renderParents()};td.append(button);tr.append(td);rows.append(tr)}$('subscriptionPanel').hidden=!guest}
function renderParentCards(){const grid=$('parentLetterCards');grid.replaceChildren();for(let i=0;i<limit;i++){const row=state.letters[i],card=document.createElement('article');card.className='parent-letter-card';const confirmed=C.confirmed(row),review=C.needsReview(row);card.dataset.status=review?'review':confirmed?'confirmed':'discovery';const heading=document.createElement('div');heading.className='letter-heading';const glyph=document.createElement('span');glyph.className='arabic';glyph.lang='ar';glyph.dir='rtl';glyph.textContent=C.LETTERS[i][0];const title=document.createElement('h3');title.textContent=C.LETTERS[i][1];heading.append(glyph,title);const badge=document.createElement('span');badge.className='status-badge';badge.textContent=review?'On la revoit ensemble':confirmed?'Confirmée en révision':C.recognized(row)?'Retrouvée sans indice':row?.listen||row?.visual?'Une lettre découverte':'À découvrir';const description=document.createElement('p');const last=row?.checks?.at(-1);description.textContent=last?(last.assisted?'Retrouvée avec un peu d’aide.':'Retrouvée sans indice en exercice.')+' Dernier essai le '+new Date(last.date).toLocaleDateString('fr-FR')+'.':row?.listen?'Son nom a été écouté. La reconnaissance reste à observer.':row?.visual?'Son modèle a été observé sans son.':'Une petite séance pour écouter, retrouver, tracer et colorier.';const action=document.createElement('button');action.type='button';action.className='text-button';action.setAttribute('aria-pressed',String(!!row?.manualReview));action.textContent=row?.manualReview?'Retirer de « À revoir »':'Signaler à revoir';action.setAttribute('aria-label',(row?.manualReview?'Retirer des lettres à revoir : ':'Signaler à revoir : ')+C.LETTERS[i][1]);action.onclick=()=>{const e=C.letterState(state,i);e.manualReview=!e.manualReview;persist();renderParents()};card.append(heading,badge,description,action);grid.append(card)}}
async function backToChild(){if(previousView==='lesson'){showView('lesson');renderLesson()}else{showView('home')}}
function speak(){stopAudio();if(!('speechSynthesis' in window)){announce('La lecture des consignes n’est pas disponible dans ce navigateur.');return}const message=new SpeechSynthesisUtterance($('instruction').textContent);message.lang='fr-FR';message.rate=.9;speechSynthesis.speak(message)}
function wire(){$('parentHomeEntry').onclick=()=>showParents();$('parentStartSession').onclick=startAdaptive;$('printReviewCards').onclick=openReviewCards;$('closeReviewCards').onclick=()=>{document.body.classList.remove('printing-cards');$('reviewCardsDialog').close()};$('printCardsNow').onclick=()=>{document.body.classList.add('printing-cards');window.print()};addEventListener('afterprint',()=>document.body.classList.remove('printing-cards'));palette.forEach(([name,hex],i)=>{const b=document.createElement('button');b.type='button';b.className='swatch';b.style.background=hex;b.setAttribute('aria-label',name);b.setAttribute('aria-pressed',String(i===0));b.textContent=i===0?'✓':'';b.onclick=()=>{color=hex;$('palette').querySelectorAll('button').forEach(node=>{node.setAttribute('aria-pressed',String(node===b));node.textContent=node===b?'✓':''})};$('palette').append(b)});
$('continueButton').onclick=startAdaptive;$('chooseButton').onclick=()=>$('letterCatalog').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});$('reviewButton').onclick=()=>{reviewOnly=!reviewOnly;renderHome()};$('allLettersButton').onclick=()=>{reviewOnly=false;renderHome()};$('homeLink').onclick=e=>{e.preventDefault();goHome()};$('backHome').onclick=$('pauseButton').onclick=$('finishHome').onclick=goHome;$('parentsButton').onclick=()=>{if(view!=='parents')showParents()};$('parentsBack').onclick=backToChild;$('listenName').onclick=()=>playName('listen');$('visualListen').onclick=()=>{if(step===0&&!heard){item().visual=true;$('continueStep').disabled=false;nextStep()}};$('visualQuiz').onclick=showQuizModel;$('quizAudio').onclick=()=>playName('quiz');$('quizHint').onclick=hint;$('continueStep').onclick=nextStep;$('previousStep').onclick=async()=>{await flushDrawing();step=Math.max(0,step-1);renderLesson()};$('speakInstruction').onclick=speak;$('guidedTool').onclick=()=>setGuided(true);$('soloTool').onclick=()=>setGuided(false);$('fillTool').onclick=()=>setTool('fill');$('penTool').onclick=()=>setTool('pen');$('undoDrawing').onclick=undoDrawing;$('clearDrawing').onclick=()=>$('clearDialog').showModal();$('cancelClear').onclick=()=>$('clearDialog').close();$('confirmClear').onclick=()=>{if(drawReady){snapshot();paintCtx.clearRect(0,0,768,768);compose();changed()}$('clearDialog').close()};$('paperButton').onclick=()=>$('paperDialog').showModal();$('closePaper').onclick=()=>$('paperDialog').close();$('paperComplete').onchange=()=>{drawMeta.paper=$('paperComplete').checked;$('continueStep').disabled=!drawMeta.changed&&!drawMeta.paper;if(drawReady){clearTimeout(saveTimer);saveTimer=setTimeout(queueSave,100)}persist()};$('nextLetter').onclick=()=>letter+1<limit?startLetter(letter+1):goHome();
const fromLibrary=params.get('from')==='library';
const exitApp=$('exitApp');
exitApp.href=(fromLibrary?'../Bibliotheque%20Kawaii%20Muslim.dc.html':'../Applications.dc.html')+(guest?'?guest=1':'')+(fromLibrary?'':'#mon-coin-arabe');
if(fromLibrary)exitApp.textContent='← Bibliothèque';
$('exitApp').onclick=()=>{stopAudio();queueSave();readerMode(false)};
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopAudio();queueSave()}});document.addEventListener('km-app-inactive',()=>{stopAudio();queueSave()});addEventListener('pagehide',()=>{stopAudio();queueSave()});addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.key==='z'&&view==='lesson'&&(step===2||step===3)){event.preventDefault();undoDrawing()}});}
function boot(){document.body.classList.toggle('arabic-guest',guest);wire();const requested=Number(params.get('letter'));if(params.has('letter')&&Number.isInteger(requested)&&requested>=0&&requested<limit){letter=requested;step=params.get('mode')==='write'?2:params.get('mode')==='color'?3:0;showView('lesson');renderLesson()}else{showView('home');if(params.get('view')==='parents')showParents()}}
// The existing subscription gate must finish before any paid lesson is mounted.
if(document.documentElement.style.visibility==='hidden'){const observer=new MutationObserver(()=>{if(document.documentElement.style.visibility!=='hidden'){observer.disconnect();if(document.getElementById('homeView'))boot()}});observer.observe(document.documentElement,{attributes:true,attributeFilter:['style']})}else boot();
})();
