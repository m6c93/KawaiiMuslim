(() => {
  'use strict';
  const alphabet=window.ReadArabic.letters;
  const initials=['','b','t','th','j','ḥ','kh','d','dh','r','z','s','ch','ṣ','ḍ','ṭ','ẓ','ʿ','gh','f','q','k','l','m','n','h','w','y'];
  const vowels=[
    {key:'a',index:0,suffix:'a',sign:'َ',name:'Fatḥa',clue:'Un petit trait au-dessus'},
    {key:'u',index:2,suffix:'ou',sign:'ُ',name:'Ḍamma',clue:'Une petite boucle au-dessus'},
    {key:'i',index:1,suffix:'i',sign:'ِ',name:'Kasra',clue:'Un petit trait en dessous'}
  ];
  const orders=[[0,1,2],[1,2,0],[2,0,1],[0,2,1],[1,0,2],[2,1,0]];
  const letters=window.KMCurriculum.units.slice(0,2).flatMap(u=>u.missions);
  const soundsFor=n=>vowels.map((v,i)=>{
    const ar=window.KMCurriculum.syllables[n].forms[v.index];
    return {...v,ar,phon:initials[n]+v.suffix,
      extended:n===0&&i===0?'آ':ar+'اوي'[i],longPhon:initials[n]+['â','oû','î'][i]};
  });
  // The chosen chapter is not evidence that the earlier letters were studied.
  // Freeze the known set for the whole lesson, including pauses.
  function familiar(m,session){
    const index=letters.findIndex(item=>item.id===m.id);
    const prior=letters.slice(0,index).map(item=>item.tasks[0].letter);
    return [m.tasks[0].letter,...prior.filter(n=>session.known?.includes(n)).reverse()];
  }
  function covered(text,bank){
    const symbols=String(text).replace(/[أإآ]/gu,'ا').normalize('NFC');
    return [...symbols].every(c=>!/[ء-ي]/u.test(c)||bank.some(n=>alphabet[n][0]===c));
  }
  function safeContrast(m,session,pair){
    const bank=familiar(m,session);
    if(bank.length<3)bank.length=1;
    return [pair.expected,pair.chosen].every(label=>{
      const n=alphabet.findIndex(([,name])=>name===label);
      if(n!==-1)return bank.includes(n);
      return covered(label,bank)||soundsFor(bank[0]).some(s=>s.extended===label||s.ar===label);
    });
  }
  function oneLetter(m,source,session,lesson,checks){
    const n=lesson.n,bank=familiar(m,session);
    const sample=lesson.sounds[((session.seed||0)+(session.variant||0))%3];
    const length={kind:'longSounds',id:m.id+':long',n,sounds:lesson.sounds,
      title:'J’allonge le son',explain:'Écoute le son court, puis tiens la voyelle un peu plus longtemps.'};
    const probe={kind:'choice',id:m.id+':length',check:true,lengthCheck:true,
      title:'Où est le son long ?',options:[sample.ar,sample.extended],answer:sample.extended,
      explain:'Lis « '+sample.phon+' » en un temps et « '+sample.longPhon+' » en deux temps.'};
    const [single,...groups]=window.KMDictee.tasks(m,session);
    const steps=[source[0],{...lesson,title:n===0?'Alif et la hamza':'Je lis avec '+alphabet[n][1]},
      ...checks,length,probe,single];
    if(bank.length<3)return steps;
    // End the individual dictation before starting any cumulative game.
    const fish=source.find(t=>t.id===m.id+':2');
    const pool=[...new Set([n,...fish.pool.filter(i=>bank.includes(i)),...bank])].slice(0,3);
    steps.push({...fish,pool,mixed:true,title:'Je retrouve les lettres apprises'});
    let reading=source;
    if(n===2){
      // The first complete word now comes after Bâ, Alif AND Tâ.
      const alif={...letters[1],unit:0};
      reading=window.KMDecoding.extend(alif,window.KMReadingPractice.tasksFor(alif,0),0,7);
    }
    const model=reading.find(t=>t.kind==='blend'),test=reading.find(t=>t.id.endsWith(':decode'));
    if(model && test && model.model.every(([ar])=>covered(ar,bank)) &&
        [test.ar,...Object.values(test.spoken)].every(ar=>covered(ar,bank))){
      steps.push({...model,id:m.id+':blend',mixed:true},{...test,id:m.id+':decode',mixed:true});
    }
    for(const d of groups)if(d.letters.every(i=>bank.includes(i)))steps.push({...d,mixed:true});
    return steps;
  }
  function sequence(mission,source,session,previous){
    const first=source[0],n=first.letter;
    const sounds=soundsFor(n),name=alphabet[n][1];
    const byId=suffix=>source.find(t=>t.id===mission.id+':'+suffix);
    const lesson={kind:'vowels',n,sounds,id:mission.id+':vowels',
      title:n===0?'Alif et la hamza':'Les trois sons de '+name,
      explain:n===0?'La hamza se pose sur ou sous Alif. Après une lettre, Alif peut aussi allonger le son « a ».':
        'Le trait au-dessus donne « a », la boucle donne « ou » et le trait en dessous donne « i ».'};
    // Keep an identity per vowel even when its activity or its position changes.
    let order=orders[((session.seed??n)+(session.variant||0)*2)%orders.length];
    // A postponed listening test must still require listening after reshuffling.
    if(session.edition>=7&&session.review&&previous?.audioLater){
      const pending=sounds.findIndex(s=>previous.missed?.includes(mission.id+':vowel-'+s.key));
      if(pending>=0)order=[pending,...order.filter(i=>i!==pending)];
    }
    const checks=order.map((i,position)=>{
      const s=sounds[i];
      const check={id:mission.id+':vowel-'+s.key, n, vowel:s.key, sounds, check:true, ar:s.ar,
        phon:s.phon, explain:s.clue+' pour lire « '+s.phon+' ».'};
      if(position===0)return {...check,kind:'vowelFish',title:'Pêche le son que tu entends',
        vowelFish:true,answer:s.ar,pool:sounds.map(sound=>sound.ar)};
      if(position===1)return {...check,kind:'vowelMark',title:'Ajoute le bon signe',answer:s.ar};
      return {...check,kind:'decode',title:'Quel son lis-tu ?',chunks:[s.ar],parts:[s.phon],
        options:sounds.map(item=>item.phon),spoken:Object.fromEntries(sounds.map(item=>[item.phon,item.ar])),
        meaning:check.explain};
    });
    if(session.edition>=7)return oneLetter(mission,source,session,lesson,checks);
    const steps=[first,lesson,checks[0],byId(3),checks[1],byId(2),checks[2]];
    if(n!==1)steps.push(byId('blend'),byId('decode'));
    // Keep old missed skills reachable, including the old Bâ probe.
    if(session.review && previous?.missed?.includes(mission.id+':4'))steps.push(byId(4));
    if(n===1 && session.review && previous?.missed?.includes(mission.id+':decode'))steps.push(byId('decode'));
    return steps;
  }
  function el(tag,cls,text=''){
    const a=document.createElement(tag);a.className=cls;a.textContent=text;return a;
  }
  function button(cls,text,onClick){
    const a=el('button',cls,text);a.type='button';a.onclick=onClick;return a;
  }
  function audioLabel(node){
    node.insertAdjacentHTML('afterbegin',window.KMLagoon.speaker);
    return node;
  }
  function glyph(ar){
    const text=el('span','arabic',ar);
    text.lang='ar';text.dir='rtl';
    if (/[َُِ]/u.test(ar)){
      text.dataset.base=ar.replace(/[َُِ]/gu,'');
      text.dataset.mark=ar.match(/[َُِ]/u)[0];
      text.classList.add('lag-syllable');
      if(text.dataset.base.length===2){
        text.classList.add('sound-joined');
        text.dataset.first=ar[0];
      }
    }
    return text;
  }
  function reveal(container,s){
    // The same rendering is used on the fish, with room for dots and hamza.
    container.dataset.vowel=s.key;
    container.replaceChildren(glyph(s.ar));
  }
  // One model at a time. Each step has its own sound and a single next action.
  function discover(root,t,{session,save,ready,fromNext}){
    const long=t.kind==='longSounds', [letter,name]=alphabet[t.n];
    let position=long?session.stretch||0:Math.max(0,t.sounds.findIndex(s=>s.key===session.vowelLast));
    const max=long?5:2;
    const nameKey=audioLabel(button('vowel-name','Réécouter '+name,()=>window.KMVoix.ar(letter,nameKey,{fail:missing})));
    const meter=el('span','sound-position');
    const card=button('single-sound','',()=>draw(position,true));
    const tag=el('strong','sound-phase');
    const form=el('span','vowel-form');
    const label=audioLabel(el('span','vowel-phon'));
    const phon=el('span','');
    label.append(phon);
    card.append(tag,form,label);
    const caption=el('p','single-caption');
    caption.setAttribute('aria-live','polite');
    const previous=button('sound-back','‹',()=>draw(position-1,true));
    previous.setAttribute('aria-label','Revenir au son précédent');
    const top=el('div','sound-top');
    top.append(previous,nameKey,meter);
    root.replaceChildren(top,card,caption);
    function missing(){caption.textContent='Son indisponible. Observe le signe et répète à voix haute.'}
    function draw(index,listen){
      position=index;
      const i=long?Math.floor(index/2):index;
      const s=t.sounds[i],extended=long&&index%2===1;
      const syllable=extended?s.extended:s.ar;
      const spoken=extended?s.longPhon:s.phon;
      if(long)session.stretch=index;
      else session.vowelLast=s.key;
      save();
      meter.textContent=(i+1)+' / 3';
      previous.disabled=index===0;
      card.dataset.sound=s.key;
      card.dataset.duration=extended?'long':'short';
      card.setAttribute('aria-label','Réécouter '+spoken+(extended?', son long':', son court'));
      tag.textContent=long?(extended?'Son long · 2 temps':'Son court · 1 temps'):s.name;
      if(extended){
        const full=glyph(syllable);
        full.classList.add('sound-joined');
        form.replaceChildren(full);
      }else reveal(form,s);
      phon.textContent=spoken;
      if(!long)caption.textContent=(t.n===0?'Avec la hamza. ':'')+s.clue+' pour lire « '+spoken+' ».';
      else if(!extended)caption.textContent='Dis « '+spoken+' » en un temps.';
      else caption.textContent=(t.n===0&&i===0?'La vague sur Alif allonge le « a ».':
        'Prolonge le « '+s.suffix+' ».')+' Tiens le son sans couper ta voix.';
      const next=index===max?(long?'Je vérifie →':'Passer à la pêche →'):
        long&&!extended?'Allonger « '+s.phon+' » →':'Écouter « '+t.sounds[i+1].phon+' » →';
      ready(index===max,next,index===max?null:()=>draw(index+1,true));
      if(listen)window.KMVoix.ar(syllable,card,{fail:missing});
    }
    draw(position,fromNext);
  }
  function fish(root,t,{solve,wrong,withoutSound,fromNext}){
    const pt={...t,kind:'quiz',audio:false,audioAvailable:true};
    const prompt=audioLabel(button('secondary syllable-prompt','Écouter le son',listen));
    const silent=button('quiet-link','Jouer sans le son',()=>showText(true));
    silent.dataset.vowelSilent='';
    const holder=el('div','vowel-pond');
    holder.innerHTML=window.KMPlay.markup(pt);
    root.replaceChildren(prompt,holder,silent);
    const tokens=[...holder.querySelectorAll('[data-token]')];
    const enable=()=>tokens.forEach(token=>{if(!done)token.disabled=false});
    let done=false,guided=false;
    function showText(requested){
      if(done||guided||!root.isConnected)return;
      guided=true;
      if(requested)withoutSound();
      silent.remove();
      prompt.replaceChildren(document.createTextNode('Pêche « '+t.phon+' »'));
      prompt.classList.add('silent-prompt');
      prompt.setAttribute('aria-label','Réessayer d’écouter '+t.phon);
      enable();
    }
    function listen(){
      window.KMVoix.ar(t.ar,prompt,{start:enable,fail:()=>showText(true)});
    }
    tokens.forEach(token=>token.disabled=true);
    window.KMPlay.mount(root.closest('.lesson-screen'),pt,{
      complete:()=>{
        done=true;silent.remove();
        prompt.replaceChildren(document.createTextNode('Réécouter « '+t.phon+' »'));
        prompt.setAttribute('aria-label','Réécouter '+t.phon);
        solve();
      },
      speak:listen,wrong
    });
    if(fromNext)listen();
  }
  function mark(root,t,{solve,wrong,shuffle,fromNext}){
    const [letter]=alphabet[t.n];
    const prompt=audioLabel(button('secondary syllable-prompt','Je veux entendre « '+t.phon+' »',listen));
    const target=el('div','vowel-form mark-target');
    target.append(glyph(letter));
    const keys=el('div','mark-options');
    const hint=el('p','mark-tip','Touche le signe à ajouter.');
    hint.setAttribute('role','status');
    function listen(){
      window.KMVoix.ar(t.ar,prompt,{fail:()=>{
        hint.textContent='Sans le son, trouve le signe pour lire « '+t.phon+' ».';
      }});
    }
    for(const sound of shuffle(t.sounds)){
      const key=button('secondary mark-key','',()=>{
        reveal(target,sound);
        if(sound.ar===t.ar){
          for(const k of keys.children)k.disabled=true;
          key.setAttribute('aria-pressed','true');
          hint.textContent=t.explain;
          solve();
        }else{
          wrong({chosen:sound.ar,expected:t.ar});
          key.disabled=true;
          hint.textContent='Ici, on lit « '+sound.phon+' ». '+t.explain;
        }
        window.KMVoix.ar(sound.ar,key,{fail:()=>{}});
      });
      key.dataset.sign=sound.key;
      key.setAttribute('aria-label',sound.name+' · '+sound.clue);
      key.append(glyph('ـ'+sound.sign));
      keys.append(key);
    }
    root.replaceChildren(prompt,target,keys,hint);
    if(fromNext)listen();
  }
  window.KMVowels={soundsFor,sequence,discover,fish,mark,safeContrast,glyph};
})();
