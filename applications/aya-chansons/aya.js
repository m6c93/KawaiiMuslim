(() => {
  'use strict';
  const {topics,sets}=window.AyaVocabulary;
  const {storage}=window.KMActivityProgress;
  const voice=window.AyaQuestionAudio;
  const words=sets.flatMap(set=>set.words);
  const oldColors='kmw-aya-chansons-v1', oldStamps='kmw-aya-premium-stamps';
  const prefix='kmw-aya-word-v2.';
  const day=86400000;
  let member=false;

  function read(key){
    try{return JSON.parse(storage.getItem(key));}catch{return null;}
  }
  function save(key,value){
    try{storage.setItem(key,JSON.stringify(value));}catch{}
  }
  function stamps(key){
    const data=read(key);
    return Array.isArray(data)?data:[];
  }
  function state(word){
    const item=read(prefix+word.id);
    return item && typeof item==='object' && !Array.isArray(item) ? item : {};
  }
  function mastered(word){
    const item=state(word);
    return item.listen===true && item.use===true;
  }
  function retries(item){
    return new Set(Array.isArray(item.retry)?item.retry:[]);
  }
  function variantIndex(item,stage){
    // Alternate completion and reconstruction independently. The first
    // completion tests a different situation from the discovery card.
    return stage==='use' ? Number(item.useVariant!==0) : Number(item.buildVariant===1);
  }
  function dueStage(item){
    if(!item.due || item.due>Date.now())return null;
    return item.dueStage==='listen'?'listen':'use';
  }
  function needsReview(word){
    const item=state(word);
    return retries(item).size>0 || !!dueStage(item);
  }
  function record(word,stage,independent){
    const item=state(word);
    const waiting=retries(item);
    if(stage!=='listen')item[stage+'Variant']=1-variantIndex(item,stage);
    if(independent){
      item[stage]=true;
      waiting.delete(stage);
      if(item.listen && item.use && (!item.due || dueStage(item)===stage)){
        item.dueStage=stage==='use'?'listen':'use';
        item.due=Date.now()+(item.due ? 3 : 1)*day;
      }
    }else{
      waiting.add(stage);
    }
    item.retry=[...waiting];
    save(prefix+word.id,item);
  }
  function earned(set){
    return set.topic==='colors' ? stamps(oldColors).includes(sets.indexOf(set)) : stamps(oldStamps).includes(set.topic);
  }
  function award(set){
    if(earned(set) || !set.words.every(mastered) || set.words.some(needsReview))return;
    const color=set.topic==='colors';
    const key=color?oldColors:oldStamps;
    save(key,[...stamps(key),color?sets.indexOf(set):set.topic]);
  }
  function count(key){return topics[key].words.filter(mastered).length;}
  function plan(key){
    const available=sets.filter(set=>!key || set.topic===key);
    const review=available.find(set=>set.words.some(needsReview));
    if(review)return {set:review,mode:'review'};
    // Existing stickers remain visible. A sticker alone is not proof of unaided recall.
    const next=available.find(set=>!earned(set) && !set.words.every(mastered))
      || available.find(set=>!set.words.every(mastered));
    if(next){
      const seen=next.words.some(word=>state(word).listen || state(word).seen);
      return {set:next,mode:seen?'questions':'discover'};
    }
    return {set:available.find(set=>set.words.some(word=>!state(word).build)) || available[0],mode:'build'};
  }
  function recommend(){
    const {set,mode}=plan();
    const hint=set.name;
    if(mode==='review')return {hint,label:'Revoir mes mots',start:()=>AyaFlow.open(set.topic,'review')};
    if(mode==='build')return {hint,label:'Former des phrases',start:()=>AyaFlow.open(set.topic,'build')};
    if(mode==='questions')return {hint,label:'Continuer',start:()=>AyaFlow.open(set.topic,'questions')};
    const first=set===sets[0],watch=first||set.topic!=='colors';
    return {hint:first?'Écoute les couleurs avec Aya.':hint,label:first?'Commencer':watch?'Écouter la chanson':'Découvrir les mots',start:()=>AyaFlow.open(set.topic,watch?'video':'discover')};
  }
  function report(){
    const {set,mode}=plan();
    const actions={review:'Revoir',discover:'Écouter',questions:'Retrouver',build:'Composer'};
    window.KMArabicPath?.report('listen',{
      done:words.filter(mastered).length,total:words.length,
      next:actions[mode]+' · '+set.name,review:words.filter(needsReview).length,
      reviewAt:Math.min(...sets.filter(s=>member || s.topic==='colors').flatMap(s=>s.words)
        .map(word=>state(word).due).filter(due=>Number.isFinite(due) && due>Date.now())),
      locked:set.topic!=='colors' && !member
    });
  }
  function shuffle(items){
    const copy=items.slice();
    for(let i=copy.length-1;i>0;i--){
      const other=Math.floor(Math.random()*(i+1));
      [copy[i],copy[other]]=[copy[other],copy[i]];
    }
    return copy;
  }
  function arabic(text){return '<b class="arabic" dir="rtl" lang="ar">'+text+'</b>';}
  function image(word,shape='balloon'){
    if(word.color)return `<span aria-hidden="true" class="shape ${shape}" style="--color:${word.color}"></span>`;
    if(word.id.startsWith('jours'))return `<span class="weekday" aria-hidden="true">${word.icon}</span>`;
    return `<span class="meaning-picture" aria-hidden="true">${word.icon}</span>`;
  }
  function show(root,content){
    voice.stop();
    AyaFlow.mode('game');
    root.innerHTML=content;
    const heading=root.querySelector('h1');
    heading.tabIndex=-1;
    heading.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  function activity(root,set,stage,step,total,title,content){
    const modes=[['discover','Mots'],['questions','Jeu'],['build','Phrases']];
    const mode=stage==='listen'||stage==='use'?'questions':stage;
    const modeButtons=modes.map(([id,text])=>`<button data-mode="${id}" type="button" aria-pressed="${id===mode}">${text}</button>`).join('');
    show(root,`<section class="study view">
      <div class="study-title"><img src="media/themes/${set.topic}.webp" width="56" height="56" alt=""><div><strong>${set.name}</strong><div class="modes" role="group" aria-label="Choisir une activité">${modeButtons}</div></div></div>
      <div class="pace"><progress max="${total}" value="${step+1}" aria-label="Progression"></progress><span>${step+1} / ${total}</span></div>
      <h1>${title}</h1>${content}
    </section>`);
    for(const button of root.querySelectorAll('[data-mode]')){
      button.onclick=()=>{if(button.dataset.mode!==mode)run(root,set,button.dataset.mode);};
    }
  }
  function discover(root,set,step=0){
    const word=set.words[step];
    const last=step===set.words.length-1;
    const [translation,line]=word.examples[1-variantIndex(state(word),'use')];
    const call=word.color?'Écouter le mot':'Écouter la question';
    activity(root,set,'discover',step,set.words.length,'Répète avec Aya',`
      <div class="word-study"><div class="word-art">${image(word)}</div>
        <div>${arabic(word.ar)}<span>${word.phon} · ${word.fr}</span></div></div>
      <button class="listen" id="listen" type="button" data-question-audio>♪ ${call}</button>
      <div class="example">${arabic(line.replaceAll('|',' '))}<span>${translation}</span></div>
      <button class="primary" type="button" id="next">${last?'À moi de jouer':'Mot suivant'} →</button>`);
    voice.attach(root,word.id,Boolean(word.color));
    root.querySelector('#next').onclick=()=>{
      save(prefix+word.id,{...state(word),seen:true});
      if(last)run(root,set,'questions');else discover(root,set,step+1);
    };
  }
  function run(root,set,mode){
    if(mode==='discover'){discover(root,set);return;}
    const review=mode==='review';
    const build=mode==='build';
    let selected=review?set.words.filter(needsReview):set.words;
    if(!selected.length)selected=set.words;
    const tasks=[];
    for(const stage of build?['build']:['listen','use','build']){
      for(const word of shuffle(selected)){
        const item=state(word);
        if(!build){
          const waiting=retries(item);
          if(!waiting.has(stage) && dueStage(item)!==stage && (review || stage==='build' || item[stage]))continue;
        }
        tasks.push({word,stage});
      }
    }
    if(!tasks.length){
      for(const stage of ['listen','use'])for(const word of shuffle(selected))tasks.push({word,stage});
    }
    let step=0;
    function draw(){
      if(step===tasks.length){finish(root,set,build);return;}
      const {word,stage}=tasks[step];
      let tried=false,answered=false;
      const item=state(word);
      const variant=variantIndex(item,stage);
      const [translation,line]=word.examples[variant+(stage==='build'?2:0)];
      const parts=line.split('|'), answer=parts.at(-1);
      const listen=stage==='listen', arrange=stage==='build';
      const alphabet=set.topic==='alphabet';
      const shape=step%2?'balloon':'crayon';
      const heading=arrange?'Remets la phrase en ordre':!listen?'Quel mot manque ?':alphabet?'Quelle est la première lettre ?':word.color?'Trouve le '+(shape==='crayon'?'crayon':'ballon'):'Retrouve le mot';
      const cue=listen ? `
        <button class="listen" id="hint-audio" type="button" data-question-audio>♪ Écouter la question</button>
        <button class="text-back" id="hint" type="button">Voir le mot</button>
        <div id="script-hint" hidden>${arabic(word.ar)} ${word.phon} · ${word.fr}</div>
        ${word.color && shape==='crayon'?'<div class="drop" id="box">Touche ou dépose le crayon ici</div>':''}`
        : `<p class="situation">${translation}</p>
        <div class="line-to-fill" dir="rtl" lang="ar">${arrange?'':parts.slice(0,-1).join(' ')} <span class="word-gap">…</span></div>`;
      activity(root,set,stage,step,tasks.length,heading,`
        <div class="cue">${cue}</div>
        <div class="responses${arrange?' arrange':''}" role="group" aria-label="Réponses" ${arrange?'dir="rtl"':''}></div>
        <div class="study-feedback" role="status" aria-live="polite"></div>
        <button class="primary" type="button" id="continue" hidden>${step+1===tasks.length?'Mon bilan':'Continuer'} →</button>`);
      const responses=root.querySelector('.responses'),feedback=root.querySelector('.study-feedback'),next=root.querySelector('#continue');
      const gap=root.querySelector('.word-gap');
      function help(){
        if(tried)return;
        tried=true;record(word,stage,false);
      }
      function found(button){
        if(answered)return;
        answered=true;voice.stop();
        if(!tried)record(word,stage,true);
        button.classList.add('correct');
        for(const child of responses.children)child.disabled=true;
        const hint=root.querySelector('#hint');
        if(hint)hint.hidden=true;
        if(!listen)gap.textContent=arrange?parts.join(' '):answer;
        feedback.className='study-feedback success';
        feedback.innerHTML=`<img src="media/aya-bravo.webp" width="39" height="60" alt=""><div>${arabic(word.ar)} · ${word.fr}<small>${tried?(listen?'On le réécoutera ensemble.':'On le reverra avec un autre exemple.'):arrange?'Phrase complète !':'Bien trouvé !'}</small></div>`;
        next.hidden=false;
        next.focus({preventScroll:true});
        if(next.getBoundingClientRect().bottom>innerHeight)next.scrollIntoView({block:'nearest'});
      }
      function option(html,index,action){
        const button=document.createElement('button');
        button.type='button';button.className='answer';button.dataset.choice=index;
        button.innerHTML=html;
        button.onclick=()=>{if(!answered)action(button);};
        responses.append(button);
        return button;
      }
      if(arrange){
        let built=0;
        const order=shuffle(parts.map((_,i)=>i));
        if(order.every((index,i)=>index===i))order.push(order.shift());
        for(const index of order){
          option(arabic(parts[index]),index,button=>{
            if(index!==built){
              help();
              button.classList.add('incorrect');
              feedback.innerHTML='Dans la phrase d’Aya, le prochain mot est '+arabic(parts[built])+'.';
              return;
            }
            button.disabled=true;button.classList.remove('incorrect');button.classList.add('placed');
            feedback.textContent='';
            gap.textContent=parts.slice(0,++built).join(' ')+' …';
            if(built===parts.length)found(button);
          });
        }
      }else{
        const candidates=topics[set.topic].words;
        const others=shuffle(candidates.filter(candidate=>candidate!==word)).slice(0,2);
        for(const choice of shuffle([word,...others])){
          const ending=choice.examples[variant][1].split('|').at(-1);
          let display=arabic(ending);
          if(listen)display=alphabet?arabic(choice.ar[0]):image(choice,shape)+(word.color?'':'<span>'+choice.fr+'</span>');
          const tile=option(display,choice.id,button=>{
            if(choice===word){found(button);return;}
            help();button.classList.add('incorrect');button.disabled=true;
            feedback.innerHTML=`${arabic(choice.ar)} = ${choice.fr}. ${listen?'Réécoute la question.':'Ici, cherche « '+word.fr+' ».'}`;
          });
          if(word.color && listen){
            tile.setAttribute('aria-label',choice.fr);
            if(shape==='crayon')drag(tile,root.querySelector('#box'));
          }
        }
      }
      if(listen){
        root.querySelector('#hint').onclick=()=>{
          help();root.querySelector('#script-hint').hidden=false;root.querySelector('#hint').hidden=true;
        };
        voice.attach(root,word.id);
      }
      next.onclick=()=>{if(answered){step++;draw();}};
    }
    draw();
  }
  function drag(tile,box){
    let pointer,x,y,moved;
    const inside=event=>{
      const rect=box.getBoundingClientRect();
      return event.clientX>=rect.left && event.clientX<=rect.right && event.clientY>=rect.top && event.clientY<=rect.bottom;
    };
    tile.classList.add('draggable');
    tile.onpointerdown=event=>{
      if(!event.isPrimary || event.button!==0 || tile.disabled)return;
      pointer=event.pointerId;x=event.clientX;y=event.clientY;moved=false;
      tile.setPointerCapture(pointer);
    };
    tile.onpointermove=event=>{
      if(pointer!==event.pointerId)return;
      const dx=event.clientX-x,dy=event.clientY-y;
      if(Math.hypot(dx,dy)>8)moved=true;
      if(!moved)return;
      tile.style.transform='translate('+dx+'px,'+dy+'px)';
      tile.classList.add('dragging');box.classList.toggle('over',inside(event));
    };
    function release(event){
      if(pointer!==event.pointerId)return;
      pointer=null;tile.style.transform='';tile.classList.remove('dragging');box.classList.remove('over');
      if(!moved)return;
      if(event.type==='pointerup' && inside(event))tile.click();
      moved=false;
      // Suppress the native click generated by a captured pointer after a drag.
      const cancel=event=>{if(event.detail)event.stopImmediatePropagation();};
      tile.addEventListener('click',cancel,{capture:true,once:true});
      setTimeout(()=>tile.removeEventListener('click',cancel,true),350);
    }
    tile.onpointerup=tile.onlostpointercapture=tile.onpointercancel=release;
  }
  function finish(root,set,build){
    award(set);
    report();
    const review=set.words.filter(needsReview);
    const practice=review.length>0;
    const next=plan(set.topic);
    const again=()=>run(root,set,'review');
    const enough=set.words.every(mastered);
    const nextTopic=next.mode==='build' && build && enough;
    const nextLabel=practice?'Revoir ces mots':!enough?'Écouter les mots':nextTopic?'Choisir une chanson':next.mode==='build'?'Former des phrases':'Série suivante';
    const recap=(practice?review:set.words).map(word=>`<button type="button" class="recap" data-replay="${word.id}">${arabic(word.ar)}<span>${word.fr}</span><span aria-hidden="true">♪</span></button>`).join('');
    show(root,`<section class="study result view"><img class="bravo" src="media/aya-bravo.webp" width="68" height="108" alt="">
      <h1>${practice?'À revoir avec Aya':build?'Phrases terminées !':'Bravo !'}</h1>
      <p>${practice?'Reprends seulement les mots qui t’ont fait hésiter.':set.words.filter(mastered).length+' / '+set.words.length+' mots compris et utilisés sans aide.'}</p>
      ${recap}<button type="button" class="primary" id="reward-next">${nextLabel} →</button>
      <button class="text-back" id="back-home" type="button">Mes chansons</button></section>`);
    for(const button of root.querySelectorAll('[data-replay]')){
      voice.attach(button,button.dataset.replay,set.topic==='colors',false);
    }
    root.querySelector('#reward-next').onclick=()=>{
      if(practice)again();
      else if(!enough)run(root,set,'questions');
      else if(nextTopic)AyaFlow.home();
      else run(root,next.set,next.mode);
    };
    root.querySelector('#back-home').onclick=()=>AyaFlow.home();
  }
  function refreshCarnet(){
    const root=document.querySelector('#screen');
    if(!root.querySelector('.carnet'))return;
    const rows=sets.map((set,index)=>`<button type="button" data-set="${index}" class="stamp ${earned(set)?'earned':''}">
      <span class="sticker" role="img" aria-label="${earned(set)?'Gagné':'À gagner'}">${earned(set)?set.stamp:'☆'}</span>
      <span>${set.name}<small>${set.words.filter(mastered).length} / ${set.words.length} mots ${set.topic==='colors'?'':' · Famille'}</small></span><b aria-hidden="true">›</b></button>`);
    root.querySelector('.stamp-list').innerHTML=rows.join('');
    for(const row of root.querySelectorAll('[data-set]')){
      const set=sets[row.dataset.set];
      row.onclick=()=>AyaFlow.open(set.topic,set.words.some(needsReview)?'review':'discover',set);
    }
    root.querySelector('[data-sticker-count]').textContent=sets.filter(earned).length+' / '+sets.length+' autocollants';
    const action=recommend(),button=root.querySelector('#carnet-play');
    button.textContent=action.label+' →';
    button.onclick=action.start;
  }
  function carnet(){
    AyaFlow.show('carnet','Mon carnet');
    show(document.querySelector('#screen'),`<section class="carnet view"><h1>Mon carnet</h1><p data-sticker-count></p><div class="stamp-list"></div><button class="primary" type="button" id="carnet-play"></button></section>`);
    refreshCarnet();
  }
  function start(root,key,destination,selected){
    const {set,mode}=plan(key);
    run(root,selected?.topic===key ? selected : set,destination==='questions' && mode==='review' ? 'review' : destination);
  }
  document.querySelector('#book').onclick=carnet;
  document.addEventListener('km-activity-restored',event=>{
    if(![oldColors,oldStamps].includes(event.detail.key))return;
    refreshCarnet();AyaFlow.updateHomeAction();
  });
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden && !window.KMActivityProgress.isCurrent())location.reload();
  });
  window.AyaStudy={start,carnet,recommend,report,count,membership(value){member=value;report();}};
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
})();
