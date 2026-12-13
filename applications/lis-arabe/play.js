(()=>{'use strict';
const letters=()=>window.ReadArabic.letters,esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let dispose=()=>{};
const bird='<span class="mimi-sprite" aria-hidden="true"></span>';
function scenery(){return `<div class="door-world" aria-hidden="true"><span class="play-sun"></span><span class="play-cloud cloud-one"></span><span class="play-cloud cloud-two"></span><div class="door-hill"></div><div class="magic-door"><div class="door-inside"><span>✦</span></div><div class="door-leaf leaf-left"><i></i></div><div class="door-leaf leaf-right"><i></i></div></div><span class="door-mimi">${bird}</span><span class="garden-spark spark-a">✦</span><span class="garden-spark spark-b">✧</span><span class="garden-spark spark-c">✦</span></div>`}
const raft=window.KMLagoon.raft;
function createBoard(parts,baseMatch=false){const placed=parts.map(()=>null),used=new Set();const normal=s=>baseMatch?String(s).replace(/[\u064B-\u065F\u0670]/g,''):String(s);return {placed,place(id,value,index){if(!Number.isInteger(index)||index!==placed.indexOf(null)||used.has(id)||normal(value)!==normal(parts[index]))return false;used.add(id);placed[index]={id,value:parts[index]};return true},get next(){return placed.indexOf(null)},get complete(){return placed.every(Boolean)}}}
function shuffle(a){const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
function markup(t){if(t.kind==='quiz'){const pool=shuffle(t.pool||[t.n,...shuffle(letters().map((_,i)=>i).filter(i=>i!==t.n)).slice(0,2)]);return window.KMLagoon.fishing(t,pool);}
if(t.kind==='vowelquiz')return `<div class="play-board vowel-play"><p class="play-instruction">Avec ${esc(letters()[t.n][1])}, fais le son « ${esc(t.p || ({'َ':'a','ِ':'i','ُ':'ou'})[t.m])} ».</p><button class="secondary" data-speak>Écouter le son</button><button class="vowel-drop drop-target" data-drop="0" aria-label="Déposer la voyelle sur ${letters()[t.n][1]}"><span class="arabic" lang="ar">${letters()[t.n][0]}</span><span class="vowel-marker ${t.m==='ِ'?'below':''}" aria-hidden="true">?</span></button><div class="token-bank" aria-label="Voyelles à déplacer">${shuffle(['َ','ِ','ُ']).map((v,i)=>`<button class="letter-token vowel-token" data-token="${i}" data-value="${v}" aria-label="${v==='َ'?'Fatḥa, son a':v==='ِ'?'Kasra, son i':'Ḍamma, son ou'}"><span class="arabic" lang="ar">ـ${v}</span></button>`).join('')}</div><p class="tap-tip">Touche la voyelle ou glisse-la sur la lettre.</p><button class="secondary play-listen" hidden data-speak="${letters()[t.n][0]}${t.m}">${window.KMLagoon.speaker} Réécouter</button></div>`;
const door=t.kind==='door';return `<div class="play-board word-play ${door?'door-play':''}">${door?scenery():`<div class="word-goal">${t.w.fr}<span aria-hidden="true">${{'Une porte':'🚪','Des mûres':'🫐','Un crayon':'✏️','Un livre':'📖'}[t.w.fr]||'✦'}</span></div>`}<p class="play-instruction">Touche les lettres dans l’ordre du mot.</p><div class="word-tray"><div class="drop-slots" dir="rtl" aria-label="Emplacements du mot">${t.w.parts.map((v,i)=>`<button class="drop-target ${i===0?'next-drop':''}" data-drop="${i}" aria-label="Emplacement ${i+1}, ${i===0?'à droite':i===t.w.parts.length-1?'à gauche':'au milieu'}"><span class="slot-model arabic" lang="ar">${!door&&!t.check || door&&t.guided?v:'·'}</span><small>${i+1}</small></button>`).join('')}</div><div class="joined-result arabic" lang="ar" hidden>${t.w.ar}</div></div><div class="token-bank" aria-label="Lettres à déplacer">${shuffle(t.w.parts.map((v,i)=>({v,i}))).map(x=>`<button class="letter-token" data-token="${x.i}" data-value="${x.v}" aria-label="Lettre ${letters().find(l=>l[0]===x.v[0])?.[1]||x.v}, pièce ${x.i+1}"><span class="arabic" lang="ar">${door?x.v.replace(/[\u064B-\u065F]/g,''):x.v}</span><span class="token-grip" aria-hidden="true">⠿</span></button>`).join('')}</div><p class="tap-tip">Commence à droite. Tu peux aussi glisser les lettres.</p><button class="secondary play-listen" hidden data-speak="${t.w.ar}">${window.KMLagoon.speaker} Réécouter le mot</button></div>`}
function mount(app,t,callbacks){dispose();const root=app.querySelector('.play-board');if(!root)return;const controller=new AbortController(),signal=controller.signal;let drag=null,ghost=null,suppressUntil=0,suppressNode=null,done=false;
const vowel=t.kind==='vowelquiz',fish=t.kind==='quiz',sounds=fish&&t.vowelFish;
const parts=fish?[sounds?t.answer:String(t.n)]:vowel?[t.m]:t.w.parts,board=createBoard(parts,t.kind==='door'),tokens=[...root.querySelectorAll('[data-token]')],targets=[...root.querySelectorAll('[data-drop]')],feedback=app.querySelector('#feedback');
function message(text){feedback.textContent=text}
function resetDrag(){ghost?.remove();ghost=null;if(drag){drag.token.classList.remove('is-dragging');try{drag.token.releasePointerCapture(drag.id)}catch{}}drag=null;targets.forEach(x=>x.classList.remove('drop-hover'))}
function place(token,target,drop){if(!token||done||token.disabled)return;const index=Number(target.dataset.drop);if(index!==board.next){message('Dépose ta lettre sur la place éclairée, ou touche simplement la lettre.');return}if(!board.place(token.dataset.token,token.dataset.value,index)){target.classList.remove('try-again');void target.offsetWidth;target.classList.add('try-again');callbacks.wrong?.(fish&&!sounds?{chosen:letters()[+token.dataset.value][0],expected:letters()[t.n][0]}:
  vowel?{chosen:letters()[t.n][0]+token.dataset.value,expected:letters()[t.n][0]+t.m}:
  {chosen:token.dataset.value,expected:parts[index]});if(fish){
  root.querySelector(".lag-game").dispatchEvent(new Event("lag-miss"));
  window.KMLagoon.compare(feedback,sounds?token.dataset.value:Number(token.dataset.value),t);
}else if(vowel){
  message(t.explain||'Cette voyelle donne un autre son. Essaie encore.');
}else{
  const expected=t.kind==='door'?parts[index][0]:parts[index];
  message((index===0?'Commence à droite avec ':'Continue vers la gauche avec ')+expected+'.');
}
if(feedback.getBoundingClientRect().bottom>innerHeight)feedback.scrollIntoView({block:'nearest'});
return}
if(fish)window.KMLagoon.caught(root,token,target,drop);
token.disabled=true;token.classList.add('token-used');target.classList.remove('next-drop');target.classList.add('filled');
if(sounds){
  done=true;
  target.setAttribute('aria-label','Syllabe pêchée, '+t.answer);
  target.replaceChildren(window.KMLagoon.syllable(t.answer));
  root.classList.add('play-complete');
  root.querySelector('.token-bank').hidden=true;
  feedback.replaceChildren();
  callbacks.complete();
  callbacks.speak(t.answer);
  app.querySelector('#next')?.focus({preventScroll:true});
  return;
}
target.setAttribute('aria-label','Emplacement '+(index+1)+' rempli');if(fish){target.innerHTML=`<span class="arabic" lang="ar">${letters()[t.n][0]}</span>`}else if(vowel){target.innerHTML=`<span class="arabic" lang="ar">${letters()[t.n][0]}${t.m}</span>`}else{target.innerHTML=`<span class="arabic" lang="ar">${parts[index]}</span><small>✓</small>`}
if(board.complete){done=true;root.classList.add('play-complete');if(!vowel&&!fish){root.querySelector('.drop-slots').hidden=true;root.querySelector('.joined-result').hidden=false}root.querySelector('.play-instruction').textContent=fish?'Tu as pêché '+letters()[t.n][1]+' !':vowel?'Écoute le nouveau son !':t.kind==='door'?'La porte s’ouvre !':'Les lettres forment un mot !';root.querySelector('.token-bank').hidden=true;root.querySelector('.tap-tip').hidden=true;root.querySelector('.play-listen').hidden=t.audioAvailable===false;callbacks.complete();if(fish)callbacks.listen(t.n);else callbacks.speak(vowel?letters()[t.n][0]+t.m:t.w.ar);if(t.audioAvailable!==false)root.querySelector('.play-listen').focus({preventScroll:true});else app.querySelector('#next')?.focus({preventScroll:true});}
else{targets[board.next].classList.add('next-drop');message('Bien placé ! Continue vers la gauche.');tokens.find(e=>!e.disabled)?.focus({preventScroll:true})}}
root.addEventListener('click',e=>{const token=e.target.closest('[data-token]'),target=e.target.closest('[data-drop]');if(token){e.preventDefault();e.stopPropagation();if(token===suppressNode&&Date.now()<suppressUntil)return;place(token,targets[board.next])}if(target){e.preventDefault();e.stopPropagation();if(!done)message(sounds?'Touche le poisson que tu choisis.':vowel?'Touche la voyelle que tu choisis.':'Touche la lettre que tu choisis.')}},{signal});
root.addEventListener('pointerdown',e=>{const token=e.target.closest('[data-token]');if(!token||token.disabled||done||e.button!==0||e.isPrimary===false)return;drag={token,id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};token.setPointerCapture(e.pointerId)},{signal});
root.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const d=drag;if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<7)return;if(!d.moved){d.moved=true;d.token.classList.add('is-dragging');if(fish){
  ghost=window.KMLagoon.fishCopy(d.token);
  ghost.classList.add('drag-ghost');
  ghost.style.width=d.token.offsetWidth+'px';
  ghost.style.height=d.token.offsetHeight+'px';
}else{ghost=document.createElement('div');ghost.className='drag-ghost arabic';ghost.lang='ar';ghost.setAttribute('aria-hidden','true');ghost.textContent=d.token.querySelector('.arabic').textContent;}document.body.append(ghost)}e.preventDefault();ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-drop]');targets.forEach(x=>x.classList.toggle('drop-hover',x===target))},{signal,passive:false});
root.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;const d=drag,target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-drop]');if(d.moved){suppressUntil=Date.now()+350;suppressNode=d.token;resetDrag();if(target&&root.contains(target))place(d.token,target,{x:e.clientX,y:e.clientY});else message(fish?'Glisse le poisson dans le filet ou touche-le.':'Dépose la lettre sur une place qui brille.')}else resetDrag()},{signal});
root.addEventListener('pointercancel',resetDrag,{signal});window.addEventListener('blur',resetDrag,{signal});document.addEventListener('visibilitychange',()=>{if(document.hidden)resetDrag()},{signal});
dispose=()=>{controller.abort();resetDrag()};}
window.KMPlay={markup,raft,mount,createBoard,cleanup(){dispose();dispose=()=>{}}};
})();
