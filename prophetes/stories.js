(()=>{'use strict';
const byId=id=>document.getElementById(id),collection=byId('collection'),story=byId('story'),duaScreen=byId('dua');
let stories=[],selected=null,audio=null,playToken=0,busy=false,storyScroll=0,topicIndex=0;
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const icon=(name,cls='')=>{const span=document.createElement('span');span.className='material-symbols-rounded '+cls;span.setAttribute('aria-hidden','true');span.textContent=name;return span};
function stop(){playToken++;if(audio){audio.pause();audio.removeAttribute('src');audio.load();audio=null}byId('listen').replaceChildren(icon('headphones'),document.createTextNode(' Écouter le passage '),badge())}
function badge(){const b=document.createElement('span');b.className='pro-badge';b.textContent='Famille';b.hidden=access.allowed();return b}
function showScreen(target){[collection,story,duaScreen].forEach(el=>el.hidden=el!==target);byId('load-status').hidden=true;stop()}
function storyURL(id){
 const url=new URL(byId('back').href,location.href);
 url.searchParams.set('prophet',String(id));
 return url.href;
}
const progress=window.KMActivityProgress;
const access=KMFamilyAccess;
const note=byId('familyNote');
let catalogue=[],ready=false;
function explain(){
  if(access.status()==='unavailable' || access.allowed()){
    note.textContent='Connexion indisponible. Réessayer';
    note.onclick=()=>load(true);
    return;
  }
  window.KMDiscovery.openUnlock('prophets');
}
const bookmark='prophets.last.v1';
const aliases={2:'Nouh Noh Noé',5:'Abraham Ibrahîm',7:'Ismaël Ismaïl',8:'Isaac',9:'Yacoub Yaqoub Jacob',10:'Youssef Youssouf Joseph',13:'Moussa Moïse',14:'Haroun Aaron',15:'Daoud David',16:'Soulaymane Sulayman Salomon',20:'Younous Jonas',24:'Mohamed Mohammed Mouhammad'};
function read(key){
  try{const value=progress?.storage.getItem(key);return value==null?-1:Number(value);}catch{return -1}
}
function saveBookmark(){
  try{
    progress?.storage.setItem(bookmark,selected.id);
    progress?.storage.setItem('prophets.part.'+selected.id,topicIndex);
  }catch{}
}
function renderCollection(){
  showScreen(collection);
  document.title='Les prophètes — Kawaii Muslim World';
  const recent=stories[read(bookmark)];
  const last=recent?.bubbles ? recent : null;
  const start=byId('start-story');
  start.href=storyURL(last?.id??0);
  start.textContent=last?'Reprendre · '+last.name+' →':'Découvrir '+stories[0].name+' →';
  const query=normalize(byId('search').value.trim());
  start.hidden=Boolean(query);
  const grid=byId('story-grid');
  grid.replaceChildren();
  for(const s of stories){
    if(!normalize(s.name+' '+(aliases[s.id]||'')).includes(query))continue;
    const link=document.createElement('a');
    link.className='story-tile';link.href=storyURL(s.id);
    const image=document.createElement('img');image.src='assets/art-'+s.id+'.webp';image.alt='';image.loading='lazy';
    const heading=document.createElement('h2');heading.textContent=s.name;
    const hint=document.createElement('span');hint.textContent=s.bubbles?'Découvrir son histoire':'Famille · Avec un parent';
    if(!s.bubbles)hint.style.color='#87385d';
    link.append(image,heading,hint);grid.append(link);
  }
  byId('empty').hidden=grid.children.length>0;
}
function renderStory(){
  showScreen(story);
  const s=selected,topics=byId('topics');
  document.title=s.name+' — Les prophètes';byId('name').textContent=s.name;
  byId('hero').src=s.id===16?'assets/souleymane-hero.webp':'assets/art-'+s.id+'.webp';
  byId('original-image').src='assets/card-'+s.id+'.webp';
  byId('original-image').alt='Carte mentale originale de '+s.name;
  byId('original').open=false;setZoom(false);
  topics.replaceChildren();
  const symbols=['family_restroom','flutter_dash','favorite','auto_stories'];
  s.bubbles.forEach((b,i)=>{
    const item=document.createElement('details');item.className='topic';item.name='story-topics';item.open=i===topicIndex;
    const summary=document.createElement('summary');
    const circle=document.createElement('span');circle.className='topic-icon';circle.append(icon(symbols[i%symbols.length]));
    const title=document.createElement('span');title.textContent=s.id===16?["Sa famille","Ses dons","Sa gratitude","Ce que je retiens"][i]:b.title;
    summary.append(circle,title,icon('add','topic-toggle icon-open'),icon('remove','topic-toggle icon-close'));
    const number=document.createElement('small');number.className='part-number';number.textContent='Passage '+(i+1)+' sur '+s.bubbles.length;
    const text=document.createElement('p');text.textContent=b.body;
    item.append(summary,number,text);
    item.addEventListener('toggle',()=>{
      if(!item.open||!item.isConnected||story.hidden)return;
      topicIndex=i;updateNextTopic();saveBookmark();
      topics.querySelectorAll('details').forEach(other=>{if(other!==item)other.open=false});
    });
    topics.append(item);
  });
  updateNextTopic();saveBookmark();
  byId('story-source').textContent=s.refs;byId('open-dua').hidden=!s.dua;
  byId('open-dua').replaceChildren(document.createTextNode(s.id===24?'Découvrir l’invocation enseignée ':'Découvrir son invocation '),icon('arrow_forward'));
  byId('map-status').textContent='';
  for(const [id,delta] of [['previous',-1],['next',1]]){
    const link=byId(id),other=stories[s.id+delta];
    link.hidden=!other;
    if(!other)continue;
    link.href=storyURL(other.id);
    link.textContent=(delta<0?'← ':'')+other.name+(delta>0?' →':'');
    link.setAttribute('aria-label',(delta<0?'Prophète précédent : ':'Prophète suivant : ')+other.name);
  }
}
function updateNextTopic(){
  const next=byId('next-topic');
  const end=topicIndex>=selected.bubbles.length-1;
  next.textContent=end?'Choisir un autre prophète →':'Lire le passage suivant →';
}
byId('next-topic').onclick=()=>{
  if(topicIndex>=selected.bubbles.length-1){location.assign(byId('back').href);return;}
  const cards=[...byId('topics').children];
  topicIndex++;
  cards.forEach((card,i)=>card.open=i===topicIndex);
  saveBookmark();updateNextTopic();
  const summary=cards[topicIndex].querySelector('summary');
  summary.focus();summary.scrollIntoView({block:'start'});
};
function setZoom(large){
  byId('map-frame').classList.toggle('map-zoom',large);
  byId('zoom-card').setAttribute('aria-pressed',String(large));
  byId('zoom-card').textContent=large?'Réduire la carte':'Agrandir la carte';
  if(!large)byId('map-frame').scrollLeft=0;
}
byId('zoom-card').onclick=()=>setZoom(!byId('map-frame').classList.contains('map-zoom'));
function renderDua(){if(!selected?.dua)return;storyScroll=scrollY;showScreen(duaScreen);const d=selected.dua;byId('dua-title').textContent=selected.id===24?'L’invocation enseignée au Prophète':'L’invocation '+(/^[AEIOUÀÂÉÈÊÎÔÛ]/i.test(selected.name)?'d’':'de ')+selected.name;byId('dua-context').textContent=d.note;byId('dua-arabic').textContent=d.ar;byId('dua-phonetic').textContent=d.ph;byId('dua-translation').textContent=d.fr;byId('dua-source').textContent='Coran · '+d.surah+' · '+d.ref;byId('dua-source').href='https://quran.com/'+d.ref.replace(':','/');byId('dua-excerpt').textContent=d.excerpt?'Extrait du passage coranique. La source permet de lire les versets complets.':'';byId('dua-status').textContent='';scrollTo(0,0);byId('back-to-story').focus({preventScroll:true})}
byId('search').addEventListener('input',renderCollection);
byId('open-dua').addEventListener('click',()=>{history.pushState({fromProphetStory:true},'','#invocation');renderDua()});
byId('back-to-story').addEventListener('click',()=>{if(history.state?.fromProphetStory){history.back();return;}history.replaceState(null,'',location.pathname+location.search);renderStory();scrollTo(0,storyScroll);byId('open-dua').focus({preventScroll:true})});
window.addEventListener('popstate',()=>{if(!selected)return;if(location.hash==='#invocation')renderDua();else{renderStory();scrollTo(0,storyScroll);byId('open-dua').focus({preventScroll:true})}});
async function entitlement(){return await access.refresh(true)==='allowed'}
async function withPro(action,notice){if(busy||!selected)return;busy=true;const s=selected,screen=duaScreen.hidden?'story':'dua';const buttons=[byId('download-map'),byId('download-dua'),byId('listen')];buttons.forEach(b=>b.disabled=true);notice.textContent='Vérification de ton accès…';try{const allowed=await entitlement();if(s!==selected||screen!==(duaScreen.hidden?'story':'dua'))return;if(!allowed){stop();notice.textContent='';explain();return}if(s!==selected||screen!==(duaScreen.hidden?'story':'dua'))return;notice.textContent='';await action(s,notice)}catch{stop();notice.textContent='Cette action n’a pas pu être terminée. Réessaie dans un instant.'}finally{busy=false;buttons.forEach(b=>b.disabled=false)}}
async function save(blob,name){if(!blob)throw Error('Image unavailable');const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
async function downloadMap(s,notice){notice.textContent='Préparation de la carte originale…';const response=await fetch('assets/card-'+s.id+'.webp');if(!response.ok)throw Error('Image unavailable');const url=URL.createObjectURL(await response.blob());try{const image=new Image();image.src=url;await image.decode();const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;canvas.getContext('2d').drawImage(image,0,0);await save(await new Promise(resolve=>canvas.toBlob(resolve,'image/png')),'carte-mentale-'+s.name+'.png');notice.textContent='Ta carte est prête à être enregistrée en image.'}finally{URL.revokeObjectURL(url)}}
function wrap(ctx,text,width){const lines=[];let line='';for(const word of text.split(/\s+/)){const next=line?line+' '+word:word;if(line&&ctx.measureText(next).width>width){lines.push(line);line=word}else line=next}if(line)lines.push(line);return lines}
async function downloadDua(s,notice){notice.textContent='Préparation de ton invocation…';await document.fonts.ready;await document.fonts.load('52px "Noto Naskh Arabic"');const d=s.dua,title=byId('dua-title').textContent,canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),width=1200,pad=100,max=width-2*pad;ctx.font='600 52px "Noto Naskh Arabic",serif';const arabic=wrap(ctx,d.ar,max);ctx.font='30px Nunito,sans-serif';const phonetic=wrap(ctx,d.ph,max),translation=wrap(ctx,d.fr,max);ctx.font='52px "Lilita One",sans-serif';const titles=wrap(ctx,title,max);const height=Math.max(1300,530+titles.length*68+arabic.length*99+phonetic.length*48+translation.length*48);canvas.width=width;canvas.height=height;ctx.fillStyle='#fffcf7';ctx.fillRect(0,0,width,height);ctx.strokeStyle='#d8c3cb';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(35,35,width-70,height-70,30);ctx.stroke();ctx.textBaseline='top';ctx.textAlign='center';ctx.fillStyle='#947482';ctx.font='800 20px Nunito,sans-serif';ctx.fillText('KAWAII MUSLIM WORLD · MES INVOCATIONS',600,90);let y=150;ctx.fillStyle='#762345';ctx.font='52px "Lilita One",sans-serif';titles.forEach(line=>{ctx.fillText(line,600,y);y+=68});y+=45;ctx.font='600 52px "Noto Naskh Arabic",serif';ctx.direction='rtl';ctx.textAlign='right';arabic.forEach(line=>{ctx.fillText(line,width-pad,y);y+=99});y+=40;ctx.direction='ltr';ctx.textAlign='left';ctx.font='900 20px Nunito,sans-serif';ctx.fillStyle='#366f52';ctx.fillText('PHONÉTIQUE',pad,y);y+=36;ctx.font='30px Nunito,sans-serif';ctx.fillStyle='#5c424b';phonetic.forEach(line=>{ctx.fillText(line,pad,y);y+=48});y+=36;ctx.font='900 20px Nunito,sans-serif';ctx.fillStyle='#366f52';ctx.fillText('LE SENS EN FRANÇAIS',pad,y);y+=36;ctx.font='30px Nunito,sans-serif';ctx.fillStyle='#5c424b';translation.forEach(line=>{ctx.fillText(line,pad,y);y+=48});ctx.font='21px Nunito,sans-serif';ctx.fillStyle='#947482';ctx.fillText('Coran · '+d.surah+' · '+d.ref+(d.excerpt?' · Extrait du passage':''),pad,height-150);ctx.textAlign='center';ctx.fillText('kawaiimuslimworld.com',600,height-85);await save(await new Promise(resolve=>canvas.toBlob(resolve,'image/png')),'invocation-'+s.name+'.png');notice.textContent='Ton invocation est prête à être enregistrée en image.'}
async function listen(s,notice){const token=++playToken,[surah,range]=s.dua.ref.split(':'),[first,last=first]=range.split('-').map(Number);notice.textContent='Chargement de la récitation…';const response=await fetch('../applications/coran/data/'+surah+'.json');if(!response.ok)throw Error('Audio unavailable');const chapter=await response.json();const verses=chapter.verses.filter(v=>v.verse>=first&&v.verse<=last);if(verses.length!==last-first+1||verses.some(v=>!v.audio))throw Error('Audio unavailable');if(token!==playToken||duaScreen.hidden)return;let position=0;audio=new Audio();const next=async()=>{if(token!==playToken)return;audio.src=verses[position].audio;try{await audio.play();if(token!==playToken)return;byId('listen').replaceChildren(icon('stop_circle'),document.createTextNode(' Arrêter l’écoute'));notice.textContent='Récitation du passage complet · Ali Al-Houdhaïfi.'}catch{if(token===playToken){stop();notice.textContent='L’audio n’a pas démarré. Réessaie.'}}};audio.addEventListener('ended',()=>{if(token!==playToken)return;if(++position<verses.length)next();else{stop();notice.textContent='À toi de répéter, à ton rythme.'}});audio.addEventListener('error',()=>{if(token!==playToken)return;stop();notice.textContent='L’audio est indisponible pour le moment. Réessaie.'});await next()}
byId('download-map').addEventListener('click',()=>withPro(downloadMap,byId('map-status')));
byId('download-dua').addEventListener('click',()=>withPro(downloadDua,byId('dua-status')));
byId('listen').addEventListener('click',()=>{if(audio){stop();return}withPro(listen,byId('dua-status'))});
window.addEventListener('pagehide',stop);document.addEventListener('km-app-inactive',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
function route(showOffer){
  const query=new URLSearchParams(location.search);let index=query.get('prophet');if(query.has('weekly')){const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()),value=type=>Number(parts.find(p=>p.type===type).value),weeks=Math.floor((Date.UTC(value('year'),value('month')-1,value('day'))-Date.UTC(2026,9,12))/(7*86400000));index=String(((weeks%25)+25)%25)}selected=/^(?:[0-9]|1[0-9]|2[0-4])$/.test(index||'')?stories[Number(index)]:null;if(selected && !selected.bubbles){
    selected=null;
    renderCollection();
    if(showOffer)explain();
  }else if(selected){
    const part=read('prophets.part.'+selected.id);
    topicIndex=Number.isInteger(part)&&selected.bubbles[part]?part:0;
    renderStory();
    if(location.hash==='#invocation'&&selected.dua)renderDua();
  }else renderCollection();
}
let attempt=0;
async function load(force=false,showOffer=false){
  const turn=++attempt;
  const status=await access.refresh(force);
  if(turn!==attempt)return;
  let extra=[];
  if(status==='allowed'){
    try{extra=await access.readCollection('prophets')}catch{}
  }
  if(turn!==attempt)return;
  const full=extra.length===22 && access.allowed();
  if(!full){
    byId('topics').replaceChildren();
    byId('original-image').removeAttribute('src');
    for(const id of ['dua-arabic','dua-phonetic','dua-translation','dua-source','story-source'])byId(id).textContent='';
  }
  stories=full ? catalogue.slice(0,3).concat(extra) : catalogue;
  const offline=!full && (access.status()==='unavailable'||access.allowed());
  note.hidden=full;
  note.textContent=offline?'Vérification indisponible. Réessayer':'3 histoires offertes · 25 avec Famille';
  note.onclick=offline?()=>load(true,true):null;
  document.querySelectorAll('.pro-badge').forEach(el=>{el.hidden=full});
  route(showOffer);
  ready=true;
}
document.addEventListener('km-family-access',()=>{if(ready)load()});
document.addEventListener('click',event=>{
  const link=event.target.closest('a[href]');
  if(!link)return;
  const id=new URL(link.href).searchParams.get('prophet');
  if(id===null || !stories[id] || stories[id].bubbles)return;
  event.preventDefault();
  if(access.status()==='unavailable'||access.allowed())load(true,true);
  else explain();
});
async function boot(){
  try{
    const r=await fetch('stories.json?v=family-1');
    if(!r.ok)throw Error();
    catalogue=await r.json();
    if(catalogue.length!==25)throw Error();
    await load(false,true);
  }catch{byId('load-status').textContent='Les histoires n’ont pas pu se charger. Actualise la page pour réessayer.'}
}
boot();
})();

