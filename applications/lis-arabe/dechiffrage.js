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
    'letter-1':[['بَ','ba','bi bou','Le trait est au-dessus.','sound-02-a'],['بَ','ba','bâ b','Donne un seul son court.','sound-02-a']],
    'letter-0':[['بَا|ب','bâ b','ba a','une porte','word-01'],['بَا|ب','bâ b','bi ba','une porte','word-01']],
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
    'long-1-2':[['كَ|بِي|ر','ka bî r','bi kâ','grand'],['جَ|مِي|ل','ja mî l','mi jâ','beau']],
    'long-2-2':[['حُو|ت','ḥoû t','ḥou toû','une baleine'],['سُو|ق','soû q','sou koû','un marché']],
    'sukun-2':[['مَكْ|تَ|ب','mak ta b','ma ka tab','un bureau'],['مَسْ|جِ|د','mas ji d','ma sa ja','une mosquée']],
    'shadda-2':[['رُ|مَّا|ن','rou mmâ n','ma ra','une grenade'],['حَ|مَّا|م','ḥa mmâ m','ma ḥâ','une salle de bain']],
    'tanwin-2':[['جَ|مَ|لٌ','ja ma loun','la lin','un chameau'],['قَ|مَ|رٌ','qa ma roun','ra rin','une lune']],
    'special-madda':[['آ|دَ|م','â da m','a mi','Adam'],['آ|مَ|نَ','â ma na','a ni','il a cru']]
  };
  const words = [
    ['نَا|ر','nâ r','un feu'],['فُو|ل','foû l','des fèves'],['جَ|مَ|ل','ja ma l','un chameau'],
    ['حِ|سَا|ب','ḥi sâ b','un calcul'],['سُو|ر','soû r','un mur'],['فِي|ل','fî l','un éléphant'],
    ['خُو|خ','khoû kh','des pêches'],['جِسْ|ر','jis r','un pont'],['لَيْ|ل','lay l','la nuit'],
    ['بَ|لَ|د','ba la d','un pays'],['نَجْ|م','naj m','une étoile'],['جَ|بَ|ل','ja ba l','une montagne']
  ];
  const reviews = [
    ['دَا|ر','dâ r','une maison'],['حُو|ت','ḥoû t','une baleine'],['عَ|سَ|ل','ʿa sa l','du miel'],
    ['سَ|حَا|ب','sa ḥâ b','des nuages'],['تُو|ت','toû t','des mûres'],['دِي|ك','dî k','un coq'],
    ['صُو|ف','ṣoû f','de la laine'],['خُبْ|ز','khoub z','du pain'],['سَيْ|ف','say f','une épée'],
    ['وَ|رَ|ق','wa ra q','du papier'],['دَرْ|س','dar s','une leçon'],['ثَ|مَ|ر','tha ma r','des fruits']
  ];
  function probe(mission,variant) {
    if (mission.unit !== 14) return readings[mission.id]?.[variant];
    const index = Number(mission.id.slice(5));
    const [arabic,sounds,meaning] = (variant ? reviews : words)[index];
    const alternatives = sounds.split(' ').map(sound => sound.replace(/[aiouâîû]+/u, sound.includes('a')?'i':'a'));
    return [arabic,sounds,[...alternatives,'ba','ta'].filter(s=>!sounds.split(' ').includes(s)).slice(0,2).join(' '),meaning];
  }

  const sounds = [
    'â','ba','ta','tha','ja','ḥa','kha','da','dha','ra','za','sa','cha','ṣa',
    'ḍa','ṭa','ẓa','ʿa','gha','fa','qa','ka','la','ma','na','ha','wa','ya'
  ];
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
  function extend(mission, tasks, variant) {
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
    if (model) result.splice(1,0,{
      kind:'blend',id:mission.id+':blend',title:model.some(row=>row[3])?'Écoute et lis avec moi':'Assemble les sons',model,
      explain:'Lis de droite à gauche. Le trait au-dessus donne « a ». Alif après ce trait prolonge le son.'
    });
    const data = probe(mission,variant);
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
      const syllables=pair.map(n=>window.ReadArabic.letters[n][0]+'َ');
      const parts=pair.map(n=>sounds[n]);
      const near=mission.tasks[1].pool.find(n=>n!==index && n!==2 && n!==0);
      result.push({
        kind:'decode',id:mission.id+':decode',title:'Lis les deux sons',check:true,
        ar:syllables.join(''),chunks:syllables,parts,
        options:[...new Set([...parts,sounds[near]||'ba','ba','ta'])].slice(0,4),
        meaning:'Tu as enchaîné deux sons de droite à gauche.',
        explain:'Lis « '+parts.join(' · ')+' » en commençant à droite.'
      });
    }
    return result;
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
  function model(root,task,{play,solve}) {
    let index=0;
    function draw() {
      const [word,phon,detail,file] = task.model[index];
      const last=index===task.model.length-1;
      const sound=button('Réécouter','secondary',()=>play(file));
      const advance=button(file?'Écouter et répéter':'Je lis « '+phon+' »','primary',()=>{
        if (file) play(file);
        advance.replaceWith(element('strong',phon,'decode-sound'));
        if (file) root.append(sound);
        if (last) solve();
        else root.append(button('Suite →','primary',()=>{index++;draw();}));
      });
      root.replaceChildren(arabic(word),element('p',detail,'decode-caption'),advance);
    }
    draw();
  }
  function test(root,task,{shuffle,solve,wrong,play}) {
    const word=arabic(task.ar);
    const instruction=element('p','Commence à droite. Lis avant de regarder les sons.','decode-caption');
    const start=button('J’ai lu · Je vérifie','primary',show);
    start.dataset.tryReading='';
    root.replaceChildren(word,instruction,start);
    function show() {
      const picked=[];
      const line=element('div','','decode-line');
      line.setAttribute('aria-live','polite');
      const grid=element('div','','decode-keys');
      const undo=button('Effacer le dernier son','quiet-link',()=>{picked.pop();paint();});
      const verify=button('Vérifier','primary',check);
      function paint() {
        line.replaceChildren(...task.parts.map((_,i)=>element('span',picked[i]||'…','decode-slot')));
        undo.hidden=!picked.length;
        verify.hidden=picked.length!==task.parts.length;
        for(const key of grid.children) key.disabled=!verify.hidden;
      }
      for(const sound of shuffle(task.options)){
        grid.append(button(sound,'secondary',()=>{picked.push(sound);paint();}));
      }
      function check() {
        const error=picked.findIndex((s,i)=>s!==task.parts[i]);
        if(error<0) {
          root.replaceChildren(word,element('strong',picked.join(' · '),'decode-sound'),
            element('p',task.meaning,'decode-caption'));
          if(task.audio) root.append(button('Écouter','secondary',()=>play(task.audio)));
          solve();
          return;
        }
        wrong();
        const piece=arabic(task.chunks[error]);
        const dot = task.chunks[error];
        const cue = dot==='بَ'?' Un point en dessous et un trait au-dessus.':
          dot==='تَ'?' Deux points et le petit trait au-dessus.':
          dot.endsWith('َا')?' Alif prolonge le son « a ».':'';
        const note=element('p','Au son '+(error+1)+', tu as choisi « '+picked[error]+' ». Ici, lis « '+task.parts[error]+' ».'+cue,'decode-caption');
        note.setAttribute('role','status');
        root.replaceChildren(word,piece,note,button('Je relis','primary',show));
      }
      instruction.textContent='Touche les sons dans l’ordre où tu les prononces.';
      root.replaceChildren(word,instruction,line,grid,undo,verify);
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
      wrong();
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
