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
  const soundsFor=n=>vowels.map(v=>({...v,
    ar:window.KMCurriculum.syllables[n].forms[v.index],phon:initials[n]+v.suffix
  }));
  function sequence(mission,source,session,previous){
    const first=source[0],n=first.letter;
    const sounds=soundsFor(n),name=alphabet[n][1];
    const byId=suffix=>source.find(t=>t.id===mission.id+':'+suffix);
    const lesson={kind:'vowels',n,sounds,id:mission.id+':vowels',
      title:n===0?'Alif et la hamza':'Les trois sons de '+name,
      explain:n===0?'La hamza se pose sur ou sous Alif. Après une lettre, Alif peut aussi allonger le son « a ».':
        'Le trait au-dessus donne « a », la boucle donne « ou » et le trait en dessous donne « i ».'};
    // Keep an identity per vowel even when its activity or its position changes.
    const order=orders[((session.seed??n)+(session.variant||0)*2)%orders.length];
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
      text.dataset.mark=ar.slice(-1);
      text.classList.add('lag-syllable');
    }
    return text;
  }
  function reveal(container,s){
    // The same rendering is used on the fish, with room for dots and hamza.
    container.dataset.vowel=s.key;
    container.replaceChildren(glyph(s.ar));
  }
  function discover(root,t,{session,save,ready,fromNext}){
    const [letter,name]=alphabet[t.n];
    const start=audioLabel(button('vowel-name',name,()=>window.KMVoix.ar(letter,start)));
    start.setAttribute('aria-label','Réécouter la lettre '+name);
    start.prepend(glyph(letter));
    const grid=el('div','vowel-trio');
    const caption=el('p','vowel-caption');
    caption.setAttribute('aria-live','polite');
    const note=el('small','sound-notice');
    note.hidden=true;
    const viewed=new Set(session.vowelsSeen||[]);
    const controls=[];
    const last=()=>t.sounds.findIndex(s=>s.key===session.vowelLast);
    const missing=()=>{note.hidden=false;note.textContent='Son indisponible. Observe le signe et essaie de lire.'};
    function select(i,listen){
      const sound=t.sounds[i],control=controls[i];
      if(listen){
        session.vowelLast=sound.key;
        viewed.add(sound.key);
        session.vowelsSeen=[...viewed];
        save();
        reveal(control.querySelector('.vowel-form'),sound);
        note.hidden=true;
        window.KMVoix.ar(sound.ar,control,{fail:missing});
      }
      controls.forEach((key,j)=>{
        key.setAttribute('aria-pressed',String(i===j));
        key.classList.toggle('explored',viewed.has(t.sounds[j].key));
      });
      const next=t.sounds.findIndex(s=>!viewed.has(s.key));
      caption.replaceChildren(el('strong','',sound.name+' · '+sound.clue.toLowerCase()),
        el('span','',t.n===0?'Avec la hamza, lis « '+sound.phon+' ».':'Dis « '+sound.phon+' » à voix haute.'));
      ready(next<0,next<0?'Passer à la pêche →':'Écouter « '+t.sounds[next].phon+' » →',
        next<0?null:()=>select(next,true));
    }
    t.sounds.forEach((sound,i)=>{
      const key=button('vowel-tile','',()=>select(i,true));
      key.dataset.sound=sound.key;
      key.setAttribute('aria-label','Écouter '+sound.phon+', '+sound.name);
      const form=el('span','vowel-form');
      form.append(glyph(sound.ar));
      const label=audioLabel(el('span','vowel-phon',sound.phon));
      key.append(form,label);
      controls.push(key);grid.append(key);
    });
    root.replaceChildren(start,grid,caption,note);
    select(Math.max(0,last()),fromNext && !viewed.size);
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
  window.KMVowels={soundsFor,sequence,discover,fish,mark};
})();
