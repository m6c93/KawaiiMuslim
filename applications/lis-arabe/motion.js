(()=>{'use strict';
const app=document.getElementById('app'),root=document.documentElement,media=matchMedia('(prefers-reduced-motion: reduce)');
let choice='system',idleTimer,task=null,journey=null,serial=0,playing=false;
try{choice=localStorage.getItem('km-arabic-motion')||'system'}catch{}
const toggle=document.createElement('button');toggle.type='button';toggle.className='motion-toggle';document.querySelector('header').append(toggle);
function reduced(){return choice==='reduce'||media.matches}
function sync(){
 const paused=reduced();
 root.classList.toggle('motion-reduced',paused);
 toggle.textContent=paused?'▷ Animer':'Ⅱ Animations';
 toggle.setAttribute('aria-label',paused?'Activer les animations':'Réduire les animations');
 toggle.hidden=media.matches;
 if(paused)document.getAnimations().forEach(a=>a.cancel());
}
toggle.addEventListener('click',()=>{choice=reduced()?'full':'reduce';try{localStorage.setItem('km-arabic-motion',choice)}catch{}sync()});media.addEventListener('change',sync);sync();
const bird='<span class="mimi-sprite" aria-hidden="true"></span>';
function say(text,mood='calm'){const box=app.querySelector('.mimi-guide');if(!box)return;box.dataset.mood=mood;box.querySelector('.mimi-message').textContent=text}
function clearAttention(){clearTimeout(idleTimer);app.querySelectorAll('.mimi-target').forEach(e=>e.classList.remove('mimi-target'))}
function idle(){clearAttention();if(!task||document.hidden||playing)return;const token=serial;idleTimer=setTimeout(()=>{if(token!==serial||playing||document.hidden)return;const next=app.querySelector('#next:not(:disabled)'),audio=app.querySelector('[data-audio],[data-speak]'),answer=app.querySelector('[data-answer],[data-part]');const seed=app.querySelector('.letter-seed:not([hidden])'),target=seed||next||audio||answer;if(!target)return;target.classList.add('mimi-target');say(seed?'Touche le coquillage pour découvrir la lettre.':next?'Tu peux continuer ici ↓':audio?'Touche « Écouter » pour entendre la voix.':'Choisis une réponse. Tu peux essayer !','help')},12000)}
function guide(){idle()}
function letterArt(n){const letter=window.ReadArabic.letters[n][0],data=window.KMLetterArt[letter],box=app.querySelector('.big-letter');if(!box||!data)return;box.classList.add('letter-stage');box.innerHTML=`<svg class="letter-build" viewBox="${data.box.join(' ')}" role="img" aria-label="${letter}"><g transform="scale(1,-1)"><path class="letter-body" d="${data.body}"/>${data.points.map((d,i)=>`<path class="letter-dot" style="--dot:${i}" d="${d}"/>`).join('')}</g></svg>`}

function vowel(){const box=app.querySelector('.big-letter');if(!box)return;const full='ب'+task.m;box.classList.add('vowel-stage');box.setAttribute('aria-label',full);box.innerHTML=`<span class="vowel-base" aria-hidden="true">ب</span><span class="vowel-falling ${task.m==='ِ'?'below':''}" aria-hidden="true">${task.m}</span><span class="vowel-final" aria-hidden="true">${full}</span>`}
function word(){app.querySelector('.word-discovery')?.classList.add('word-assembly')}
function finish(detail){clearAttention();task=null;playing=false;root.classList.remove('voice-playing');if(detail.reviewing)return;journey=detail;const target=app.querySelector('.finish');if(!target)return;const stage=document.createElement('div');stage.className='journey-crossing';const last=detail.complete;stage.innerHTML=`<div class="journey-shores" aria-hidden="true"><span>🌴</span><span>🌴</span></div><div class="crossing-route" aria-hidden="true"></div><div class="crossing-boat" aria-hidden="true">${detail.boat}</div><div class="arrival-light" aria-hidden="true">✧</div><div class="journey-labels"><span>Escale ${detail.from+1} réussie</span><strong>${last?'Voyage terminé !':'Cap sur l’escale '+(detail.to+1)}</strong></div><div class="mimi-arrival">${bird}<span>${last?'Bravo, tu as exploré les 16 escales !':'Bravo ! Une nouvelle découverte t’attend.'}</span></div>`;target.querySelector('.celebrate')?.replaceWith(stage)}
function mapArrival(){if(!journey||journey.complete)return;const from=app.querySelector(`[data-lesson="${journey.from}"]`),to=app.querySelector(`[data-lesson="${journey.to}"]`),boat=to?.querySelector('.map-boat');to?.closest('.island')?.classList.add('island-arrival');if(from&&boat&&!reduced()){const a=from.getBoundingClientRect(),b=to.getBoundingClientRect();if(Math.abs(a.y-b.y)<innerHeight){boat.animate([{transform:`translate(${a.x-b.x}px,${a.y-b.y}px)`},{transform:'translate(0,0)'}],{duration:1600,easing:'ease-in-out'})}}journey=null}
window.addEventListener('km-arabic-view',e=>{serial++;clearAttention();task=e.detail.task||null;root.classList.remove('voice-playing');if(task){guide();if(task.kind==='learn')letterArt(task.n);if(task.kind==='vowel')vowel();if(task.kind==='word')word()}else if(e.detail.view==='home')mapArrival()});
window.addEventListener('km-arabic-finish',e=>{serial++;finish(e.detail)});
window.addEventListener('km-arabic-answer',e=>{clearAttention();if(e.detail.correct){say('Bien joué ! Tu peux continuer ↓','happy');app.querySelector('#built')?.classList.add('word-complete')}else{say('Prends ton temps. Je peux te montrer un indice.','gentle')}idle()});
const player=document.getElementById('pronunciationAudio');
function quiet(){playing=false;root.classList.remove('voice-playing');app.querySelectorAll('.sound-active').forEach(e=>e.classList.remove('sound-active'));idle()}
player.addEventListener('playing',()=>{playing=true;clearAttention();root.classList.add('voice-playing');const active=app.querySelector('.big-letter,.joined-word,#workSound')||app.querySelector('[data-audio].last-listened');active?.classList.add('sound-active');const letterBox=app.querySelector('.letter-stage');if(letterBox){letterBox.classList.remove('letter-stage');void letterBox.offsetWidth;letterBox.classList.add('letter-stage')}const vowelBox=app.querySelector('.vowel-stage');if(vowelBox){vowelBox.classList.remove('vowel-stage');void vowelBox.offsetWidth;vowelBox.classList.add('vowel-stage')}say('Écoute… puis répète doucement.');});['ended','pause','error','emptied'].forEach(type=>player.addEventListener(type,quiet));
app.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.matches('[data-audio]')){app.querySelectorAll('.last-listened').forEach(x=>x.classList.remove('last-listened'));b.classList.add('last-listened')}idle()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearAttention();player.pause();root.classList.remove('voice-playing')}else idle()});
})();
