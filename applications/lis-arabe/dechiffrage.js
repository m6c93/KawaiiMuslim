/* Arabic chunks run from right to left. The French sound cues run from left
   to right and are only shown after the learner has attempted the word. */
(() => {
  'use strict';
  const examples = {
    'letter-1': [
      ['ب','Bâ','Écoute le nom de la lettre. Son premier son est « b ».','letter-02'],
      ['بَ','ba','Le petit trait au-dessus donne un « a » court. Dis « ba ».','sound-02-a']
    ],
    'letter-0': [
      ['بَ','ba','Commence à droite. Lis « ba » en un seul petit son.','sound-02-a'],
      ['بَا','bâ','Bâ tend le bras vers Alif. Prolonge le « a » sans couper ta voix.'],
      ['بَاب','bâb','Alif ne se lie pas à gauche. Termine par « b ». Tu viens de lire « porte » !','word-01']
    ],
    'letter-2': [
      ['تَ','ta','Deux points au-dessus. Avec le petit trait, lis « ta ».','sound-03-a'],
      ['تَا','tâ','Alif prolonge le « a ». Garde le son un peu plus longtemps.'],
      ['تَابَ','tâ · ba','Lis tout le mot en partant de la droite. Il signifie « il s’est repenti ».']
    ]
  };
  // Each pair uses a different word on the next attempt.
  const readings = {
    'letter-1':[['بَ','ba','bi bou','Le trait est au-dessus.','sound-02-a'],['بَ','ba','ta bi','Donne un seul son court.','sound-02-a']],
    'letter-0':[['بَاب','bâb','ba bâ','une porte','word-01'],['بَاب','bâb','bâ bi','une porte','word-01']],
    'letter-2':[['بَا|تَ','bâ ta','tâ ba','il a passé la nuit'],['تَا|بَ','tâ ba','bâ ta','il s’est repenti']],
    'letter-6':[['حَ|جَ|بَ','ḥa ja ba','kha ta','il a caché'],['بَ|حَ|ثَ','ba ḥa tha','ja ta','il a cherché']],
    'letter-9':[['خَ|رَ|جَ','kha ra ja','ḥa da','il est sorti'],['حَ|دَ|ثَ','ḥa da tha','kha ta','cela est arrivé']],
    'letter-12':[['شَ|رَ|حَ','cha ra ḥa','sa kha','il a expliqué'],['سَ|حَ|بَ','sa ḥa ba','cha kha','il a tiré']],
    'letter-16':[['ضَ|رَ|بَ','ḍa ra ba','ṣa ta','il a frappé'],['طَ|رَ|حَ','ṭa ra ḥa','ẓa kha','il a posé']],
    'letter-19':[['فَ|تَ|حَ','fa ta ḥa','ba kha','il a ouvert'],['غَ|رَ|سَ','gha ra sa','ʿa cha','il a planté']],
    'letter-22':[['كَ|تَ|بَ','ka ta ba','qa tha','il a écrit'],['قَ|رَ|عَ','qa ra ʿa','ka gha','il a frappé à la porte']],
    'letter-25':[['نَ|ظَ|رَ','na ẓa ra','ṭa ba','il a regardé'],['حَ|مَ|لَ','ḥa ma la','ja na','il a porté']],
    'letter-27':[['وَ|جَ|دَ','wa ja da','ya ḥa','il a trouvé'],['وَ|صَ|لَ','wa ṣa la','ya ḍa','il est arrivé']],
    'short-24-0':[['نَ|بَ|تَ','na ba ta','ma la','il a poussé'],['مَ|لَ|كَ','ma la ka','na qa','il a possédé']],
    'short-24-1':[['لَ|عِ|بَ','la ʿi ba','li ʿa','il a joué'],['فَ|رِ|حَ','fa ri ḥa','ra fi','il était heureux']],
    'short-24-2':[['كُ|تِ|بَ','kou ti ba','ka ta','il a été écrit'],['فُ|تِ|حَ','fou ti ḥa','fa tou','il a été ouvert']],
    'mix-24':[['عَ|مِ|لَ','ʿa mi la','ma li','il a travaillé'],['رُ|سِ|مَ','rou si ma','ra sa','il a été dessiné']],
    'join-6':[['رَ|سَ|مَ','ra sa ma','za cha','il a dessiné'],['ذَ|هَ|بَ','dha ha ba','da ḥa','il est parti']],
    'long-0-2':[['سَا|فَ|رَ','sâ fa ra','sa fâ','il a voyagé'],['شَا|هَ|دَ','châ ha da','cha hâ','il a regardé']],
    'long-1-2':[['كَ|بِير','ka bîr','bi kâ','grand'],['جَ|مِيل','ja mîl','mi jâ','beau']],
    'long-2-2':[['حُوت','ḥoût','toût foûl','une baleine'],['سُوق','soûq','soûr ṣoûf','un marché']],
    'sukun-2':[['مَكْ|تَب','mak tab','ma ka','un bureau'],['مَسْ|جِد','mas jid','ma ja','une mosquée']],
    'shadda-2':[['رُمَّان','roummân','roumân ḥammâm','une grenade'],['حَمَّام','ḥammâm','ḥamâm roummân','une salle de bain']],
    'tanwin-2':[['جَ|مَ|لٌ','ja ma loun','la lin','un chameau'],['قَ|مَ|رٌ','qa ma roun','ra rin','une lune']],
    'special-madda':[['آ|دَم','â dam','a mi','Adam'],['آ|مَ|نَ','â ma na','a ni','il a cru']]
  };
  // From edition 6 each alphabet checkpoint actually uses today's letter.
  // The distractors only draw on sounds already modelled at this point.
  const alphabetReadings = {
    'letter-1':[readings['letter-1'][0],['بِ','bi','ba bou','Le trait du bas donne le son « i ».','sound-02-i']],
    'letter-0':[readings['letter-0'][0],['بَا','bâ','ba bi','Alif prolonge le son « a ».']],
    'letter-6':[['خَا|بَ','khâ ba','kha bi','il a été déçu'],['خَ|بَا','kha bâ','ḥa ba','le feu a faibli']],
    'letter-9':[readings['letter-9'][0],['رَ|بِ|حَ','ra bi ḥa','da ba','il a gagné']],
    'letter-12':[readings['letter-12'][0],['شَ|رِ|بَ','cha ri ba','sa ra','il a bu']],
    'letter-16':[['حَ|ظَ|رَ','ḥa ẓa ra','ṭa ḥi','il a interdit'],['حُ|ظِ|رَ','ḥou ẓi ra','ṭi ḥa','il a été interdit']],
    'letter-19':[readings['letter-19'][0],['رَ|فَ|عَ','ra fa ʿa','fi gha','il a levé']],
    'letter-22':[['جَ|لَ|سَ','ja la sa','li cha','il s’est assis'],['دَ|خَ|لَ','da kha la','ḥa lou','il est entré']],
    'letter-25':[['ذَ|هَ|بَ','dha ha ba','da ḥa','il est parti'],['هَ|رَ|بَ','ha ra ba','ḥa bi','il s’est enfui']],
    'letter-27':[['يَ|بِ|سَ','ya bi sa','ta ba','il a séché'],['يَد','yad','ya yi','une main']]
  };
  // Keep the final consonant in the same syllable. Pronouncing an isolated
  // consonant via a device voice can produce the name of the letter instead.
  const words = [
    ['نَار','nâr','dâr nahr','un feu'],['فُول','foûl','ḥoût fîl','des fèves'],
    ['جَ|مَل','ja mal','ḥa sal','un chameau'],['حِ|سَاب','ḥi sâb','ḥa ḥâb','un calcul'],
    ['سُور','soûr','toût soûq','un mur'],['فِيل','fîl','dîk foûl','un éléphant'],
    ['خُوخ','khoûkh','ṣoûf ḥoût','des pêches'],['جِسْر','jisr','khoubz jasr','un pont'],
    ['لَيْل','layl','sayf fîl','la nuit'],['بَ|لَد','ba lad','bi raq','un pays'],
    ['نَجْم','najm','dars nahr','une étoile'],['جَ|بَل','ja bal','ba mar','une montagne']
  ];
  const reviews = [
    ['دَار','dâr','nâr dars','une maison'],['حُوت','ḥoût','foûl toût','une baleine'],
    ['عَ|سَل','ʿa sal','sa mal','du miel'],['سَ|حَاب','sa ḥâb','si sâb','des nuages'],
    ['تُوت','toût','soûr ḥoût','des mûres'],['دِيك','dîk','fîl dâr','un coq'],
    ['صُوف','ṣoûf','khoûkh soûq','de la laine'],['خُبْز','khoubz','jisr khabz','du pain'],
    ['سَيْف','sayf','layl ṣoûf','une épée'],['وَ|رَق','wa raq','ra lad','du papier'],
    ['دَرْس','dars','najm dâr','une leçon'],['ثَ|مَر','tha mar','ma bal','des fruits']
  ];
  const sounds = [
    'â','ba','ta','tha','ja','ḥa','kha','da','dha','ra','za','sa','cha','ṣa',
    'ḍa','ṭa','ẓa','ʿa','gha','fa','qa','ka','la','ma','na','ha','wa','ya'
  ];
  const cues = new Map([
    ['â','آ'],['a','أَ'],['roumân','رُمَان'],['roummân','رُمَّان'],
    ['ḥamâm','حَمَام'],['ḥammâm','حَمَّام'],['lin','لٍ'],['rin','رٍ'],
    ['soûq','سُوق'],['nahr','نَهْر'],['jasr','جَسْر'],['khabz','خَبْز']
  ]);
  sounds.slice(1).forEach((sound,i)=>{
    const letter=window.ReadArabic.letters[i+1][0];
    for(const [suffix,arabic] of [['a','َ'],['i','ِ'],['ou','ُ'],['â','َا'],['î','ِي'],['oû','ُو']]){
      cues.set(sound.slice(0,-1)+suffix,letter+arabic);
    }
  });
  for (const [ar,phonetics] of [...words,...reviews]) {
    const chunks=ar.split('|');
    phonetics.split(' ').forEach((sound,i)=>cues.set(sound,chunks[i]));
  }
  function probe(mission,variant) {
    if (mission.unit!==14) return readings[mission.id]?.[variant];
    return (variant ? reviews : words)[Number(mission.id.slice(5))];
  }
  function decoding(task) {
    // Every offered sound must have an unambiguous Arabic rendering.
    const spoken=Object.fromEntries(task.options.map(s=>[s,cues.get(s)]));
    task.parts.forEach((s,i)=>spoken[s]=task.chunks[i]);
    return {...task,spoken};
  }
  function soundCard(index) {
    const [letter,name]=window.ReadArabic.letters[index];
    const audio=[22,23,24].includes(index)?'sound-'+(index+1)+'-a':null;
    const linked=!'دذرزو'.includes(letter);
    const example=letter+'َ';
    const clue=linked?'Au début du mot, regarde comment la lettre se lie à gauche.':
      'Cette lettre laisse un espace avant la suivante, même dans un mot.';
    return [
      [letter+'َ',sounds[index],name+' porte un petit trait au-dessus. Lis « '+sounds[index]+' ».',audio],
      [example+'بَ',sounds[index]+' · ba',clue+' Enchaîne les deux sons.']
    ];
  }
  function extend(mission, tasks, variant, edition=5) {
    const result = tasks.slice();
    if (mission.unit>=2 && mission.unit<=4 && !variant) {
      // Read the Arabic sign first, then compare the three recorded syllables.
      const probe=result[3];
      const clips=probe.options.map(sound=>{
        const ending=sound.endsWith('ou')?'u':sound.slice(-1);
        return result[0].audio.replace(/-[aiu]$/, '-'+ending);
      });
      result[3]={...probe,kind:'compare',title:'Quel son lis-tu ?',clips};
    }
    const model = mission.unit===1 ? soundCard(mission.tasks[0].letter) : examples[mission.id];
    if (model) {
      const nameAndSound=mission.id==='letter-1';
      result.splice(1,0,{
        kind:'blend',id:mission.id+':blend',model,nameAndSound,
        title:nameAndSound?'De Bâ au son « ba »':model.some(row=>row[3])?'Écoute et lis avec moi':'Assemble les sons',
        explain:nameAndSound?'Le petit trait au-dessus de Bâ ajoute un « a » court. Dis « ba ».':
          'Lis de droite à gauche. Le trait au-dessus donne « a ». Alif après ce trait prolonge le son.'
      });
    }
    const data = edition>=6 && alphabetReadings[mission.id] ?
      alphabetReadings[mission.id][variant] : probe(mission,variant);
    if (data) {
      const [word,sounds,extras,meaning,audio] = data;
      const chunks = word.split('|');
      const parts = sounds.split(' ');
      result.push({
        kind:'decode',id:mission.id+':decode',title:'Lis à voix haute',check:true,
        ar:chunks.join(''),chunks,parts,options:[...new Set([...parts,...extras.split(' ')])],
        meaning,audio,explain:'De droite à gauche, lis « '+parts.join(' · ')+' ».'
      });
    }
    if (mission.unit===1 && !data) {
      const index=mission.tasks[0].letter;
      // Mix the new letter with earlier ones, alternating its position.
      const prior=index - (variant ? 2 : 1);
      const pair=(index%2===0) !== Boolean(variant) ? [prior,index] : [index,prior];
      let parts,syllables,extras;
      if (edition>=6) {
        // Change just one short vowel. First vary a familiar letter, then
        // ask the learner to apply the other sign to the new consonant.
        const varied=variant?index:prior;
        const ending=(index+variant)%2?'i':'ou';
        parts=pair.map(n=>n===varied?sounds[n].slice(0,-1)+ending:sounds[n]);
        syllables=parts.map(sound=>cues.get(sound));
        const near=mission.tasks[1].pool.find(n=>n>0 && n<index && !pair.includes(n));
        extras=[sounds[varied],sounds[near]||sounds[index].slice(0,-1)+(ending==='i'?'ou':'i')];
      } else {
        syllables=pair.map(n=>window.ReadArabic.letters[n][0]+'َ');
        parts=pair.map(n=>sounds[n]);
        const near=mission.tasks[1].pool.find(n=>n!==index && n!==2 && n!==0);
        extras=[sounds[near]||'ba','ba','ta'];
      }
      result.push({
        kind:'decode',id:mission.id+':decode',title:'Lis les deux sons',check:true,
        ar:syllables.join(''),chunks:syllables,parts,
        options:[...new Set([...parts,...extras])].slice(0,4),
        meaning:'Tu as enchaîné deux sons de droite à gauche.',
        explain:'Lis « '+parts.join(' · ')+' » en commençant à droite.'
      });
    }
    return result.map(t=>t.kind==='decode'?decoding(t):t);
  }

  function element(tag,text,style) {
    const el = document.createElement(tag);
    el.className = style;
    el.textContent = text;
    return el;
  }
  function button(label,style,action) {
    const el = element('button',label,style);
    el.type='button';
    el.onclick=action;
    return el;
  }
  function arabic(text) {
    const el = element('div',text,'arabic decode-word');
    el.lang='ar';
    el.dir='rtl';
    return el;
  }
  function markedWord(chunks) {
    const word=arabic('');
    // Inline runs keep the letters joined. Only the ink changes, never the
    // displayed order or the shape of the word.
    const runs=chunks.map(text=>element('span',text,'decode-run'));
    word.append(...runs);
    return {word,mark(index){
      runs.forEach((run,i)=>run.classList.toggle('is-reading',i===index));
    }};
  }
  function listen(text,control,file,play) {
    if (window.KMVoix) return window.KMVoix.ar(text,control);
    if (file) return play(file);
    return false;
  }
  function correction(root,task,play,error) {
    const {word,mark}=markedWord(task.chunks);
    const pieces=element('div','','decode-pieces');
    pieces.dir='rtl';
    const whole=button('Écouter le tout','secondary',()=>{
      mark(-1);
      listen(task.ar,whole,task.audio,play);
    });
    whole.dataset.wholeSound='';
    const details=element('strong',task.parts.join(' · '),'decode-sound');
    task.parts.forEach((sound,i)=>{
      const part=button(sound,'secondary',()=>{
        mark(i);
        listen(task.chunks[i],part,null,play);
      });
      part.setAttribute('aria-label','Écouter le son '+(i+1)+' sur '+task.parts.length);
      part.dir='ltr';
      part.dataset.piece=i;
      pieces.append(part);
    });
    const children=[word];
    if (task.parts.length>1) children.push(pieces);
    else children.push(details);
    children.push(whole);
    if (error!==undefined) mark(error);
    else children.push(element('p',task.meaning,'decode-caption'));
    root.replaceChildren(...children);
  }
  function model(root,task,{play,solve,stop,position=0,remember}) {
    // Keep the two forms in sight. Replaying a recording never changes
    // the learner's position, and going on does not depend on audio.
    if(task.nameAndSound){
      const pair=element('div','','sound-pair');
      for(const [index,[glyph,phon,,file]] of task.model.entries()){
        const key=element('button','','sound-example');
        key.type='button';
        key.dataset.file=file;
        key.setAttribute('aria-label',index?'Écouter le son court ba':'Écouter le nom de la lettre Bâ');
        const label=element('strong',phon,'sound-label');
        label.insertAdjacentHTML('afterbegin',window.KMLagoon.speaker);
        const arabicText=element('span',glyph,'arabic');
        arabicText.lang='ar';
        arabicText.dir='rtl';
        key.append(element('span',index?'Le son':'La lettre','sound-kind'),arabicText,label);
        pair.append(key);
      }
      const notice=element('span','','sound-notice');
      notice.setAttribute('role','status');
      notice.hidden=true;
      root.replaceChildren(pair,element('p','Le petit trait au-dessus ajoute un « a » court.','decode-caption'),notice);
      return;
    }
    let index=Number.isInteger(position)&&position>=0&&position<task.model.length?position:0;
    function draw() {
      const [word,phon,detail,file] = task.model[index];
      const last=index===task.model.length-1;
      const previous=task.model[index-1]?.[0];
      const added=previous && word.startsWith(previous) && word.slice(previous.length);
      // A new diacritic belongs to the base glyph.
      const chunks=added && !/^[\u064b-\u065f]/.test(added) ? [previous,added] : [word];
      const view=markedWord(chunks);
      view.mark(chunks.length-1);
      const sound=button('Réécouter','secondary',()=>listen(word,sound,file,play));
      const advance=button('Écouter et répéter','primary',()=>{
        view.mark(-1);
        advance.replaceWith(element('strong',phon,'decode-sound'));
        root.append(sound);
        listen(word,sound,file,play);
        if (last) solve();
        else root.append(button('Suite →','primary',()=>{
          stop?.();
          index++;
          remember?.(index);
          draw();
        }));
      });
      root.replaceChildren(element('small','Exemple '+(index+1)+' sur '+task.model.length,'model-progress'),
        view.word,element('p',detail,'decode-caption'),advance);
    }
    draw();
  }
  function test(root,task,{shuffle,solve,wrong,play}) {
    const word=arabic(task.ar);
    const instruction=element('p','Commence à droite. Lis à voix haute.','decode-caption');
    const start=button('J’ai lu · Je vérifie','primary',show);
    start.dataset.tryReading='';
    let audio=!!window.KMVoix && (window.KMVoix.available('ar') ||
      Object.values(task.spoken).every(text=>window.KMVoix.recording(text)));
    root.replaceChildren(word,instruction,start);
    function show() {
      const picked=[];
      let selected=null;
      const line=element('div','','decode-line');
      line.setAttribute('aria-live','polite');
      const grid=element('div','','decode-keys');
      const undo=button('Effacer le dernier son','quiet-link',()=>{picked.pop();selected=null;paint();});
      const verify=button('Vérifier','primary',()=>{
        if (audio) {
          if (!selected) return;
          picked.push(selected);
          selected=null;
          if (picked.length<task.parts.length) return paint();
        }
        check();
      });
      const silent=button('Jouer sans le son','quiet-link',useText);
      silent.dataset.decodeText='';
      const options=shuffle(task.options);
      const controls=options.map((sound,index)=>{
        const key=button(sound,'secondary',()=>{
          if (audio) {
            selected=sound;
            if (listen(task.spoken[sound],key,null,play)===false) {
              useText();
              return;
            }
          } else picked.push(sound);
          paint();
        });
        if (audio) {
          key.textContent='▶ '+(index+1);
          key.setAttribute('aria-label','Écouter le son '+(index+1));
        }
        grid.append(key);
        return key;
      });
      function useText() {
        audio=false;
        selected=null;
        silent.remove();
        controls.forEach((key,i)=>{
          key.textContent=options[i];
          key.removeAttribute('aria-label');
          key.removeAttribute('aria-pressed');
        });
        paint();
      }
      function paint() {
        line.replaceChildren(...task.parts.map((_,i)=>{
          const label=audio && picked[i] ? '▶ '+(options.indexOf(picked[i])+1) : picked[i];
          const slot=element('span',label||'…','decode-slot');
          slot.dir='ltr';
          return slot;
        }));
        line.dir=audio?'rtl':'ltr';
        line.hidden=task.parts.length===1;
        undo.hidden=!picked.length;
        verify.hidden=!audio && picked.length<task.parts.length;
        verify.disabled=audio && !selected;
        verify.textContent=audio?'Je choisis ce son':'Vérifier';
        instruction.textContent=audio ?
          (task.parts.length===1?'Écoute, puis choisis le bon son.':
            'Son '+(picked.length+1)+' sur '+task.parts.length+' · Écoute et choisis.') :
          'Touche les sons dans l’ordre où tu les prononces.';
        controls.forEach((key,i)=>{
          if (audio) key.setAttribute('aria-pressed',String(selected===options[i]));
          key.disabled=!audio && !verify.hidden;
        });
      }
      function check() {
        const error=picked.findIndex((s,i)=>s!==task.parts[i]);
        if(error<0) {
          correction(root,task,play);
          solve();
          return;
        }
        wrong({chosen:picked[error],expected:task.parts[error]});
        correction(root,task,play,error);
        const dot = task.chunks[error];
        const cue = dot==='بَ'?' Un point en dessous et un trait au-dessus.':
          dot==='تَ'?' Deux points et le petit trait au-dessus.':
          dot.endsWith('َا')?' Alif prolonge le son « a ».':'';
        const note=element('p','Au son '+(error+1)+', tu as choisi « '+picked[error]+' ». Ici, lis « '+task.parts[error]+' ».'+cue,'decode-caption');
        note.setAttribute('role','status');
        root.append(note,button('Je relis','primary',show));
        if (audio) listen(dot,root.querySelector('[data-piece="'+error+'"]') || root.querySelector('[data-whole-sound]'),null,play);
      }
      root.replaceChildren(word,instruction,line,grid,verify,undo);
      if (audio) root.append(silent);
      paint();
    }
  }
  function compare(root,task,{shuffle,play,solve,wrong}) {
    const word=arabic(task.ar);
    const prompt=element('p','Lis la syllabe, puis écoute les trois boutons.','decode-caption');
    const choices=element('div','','decode-keys');
    let selected;
    const confirm=button('Je choisis ce son','primary',()=>{
      if (!selected) return;
      if (selected.sound===task.answer) {
        root.replaceChildren(word,element('strong',task.answer,'decode-sound'),
          button('Réécouter','secondary',()=>play(selected.file)));
        solve();
        return;
      }
      wrong({chosen:selected.sound,expected:task.answer});
      selected.key.disabled=true;
      selected.key.setAttribute('aria-pressed','false');
      selected=null;
      confirm.disabled=true;
      prompt.textContent=task.explain+' Écoute encore.';
    });
    confirm.disabled=true;
    const entries=shuffle(task.options.map((sound,i)=>({sound,file:task.clips[i]})));
    entries.forEach((entry,index)=>{
      entry.key=button('▶ '+(index+1),'secondary',()=>{
        for (const other of entries) other.key.setAttribute('aria-pressed',String(other===entry));
        selected=entry;
        confirm.disabled=false;
        if (text.isConnected) play(entry.file);
      });
      entry.key.setAttribute('aria-label','Écouter le son '+(index+1));
      entry.key.setAttribute('aria-pressed','false');
      choices.append(entry.key);
    });
    const text=button('Jouer sans le son','quiet-link',()=>{
      text.remove();
      prompt.textContent='Choisis la syllabe que tu lis.';
      for (const entry of entries) {
        entry.key.textContent=entry.sound;
        entry.key.removeAttribute('aria-label');
      }
    });
    const listen=button('J’ai lu · Je vérifie','primary',()=>{
      root.replaceChildren(word,prompt,choices,confirm,text);
    });
    listen.dataset.tryReading='';
    root.replaceChildren(word,element('p','Lis à voix haute.','decode-caption'),listen);
  }
  function firstRead(root,task) {
    const passage=root.querySelector('.lesson-example');
    if (!passage) return;
    const prompt=document.querySelector('.course-lesson h1');
    const original=prompt.textContent;
    const others=[...root.children].filter(child=>child!==passage && !child.hidden);
    const next=document.querySelector('[data-next]');
    const card=task.kind==='card';
    const reveal=button(card?'Je compare ma lecture':'Je réponds à la question','primary',()=>{
      others.forEach(child=>child.hidden=false);
      if (card) next.hidden=false;
      prompt.textContent=original;
      reveal.remove();
      prompt.focus({preventScroll:true});
    });
    reveal.dataset.revealReading='';
    prompt.tabIndex=-1;
    prompt.textContent=card?'Lis à voix haute':'Lis avant de répondre';
    others.forEach(child=>child.hidden=true);
    next.hidden=true;
    root.append(reveal);
  }
  window.KMDecoding={extend,model,test,compare,firstRead};
})();
