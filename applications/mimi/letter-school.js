/* A calm, untimed practice space beside the original timed flight. */
(() => {
  'use strict';
  const course = window.MimiLetterCourse;
  const letters = window.ReadArabic?.letters;
  if (!course || !letters?.length) return;
  const {lessons, hints} = course;
  const alphabet = new Map(letters.map(([glyph,name],index)=>[glyph,{name,index}]));
  const profile = window.KMActivityProgress;
  const key = 'mimi-fly.practice.v1';
  const main = document.querySelector('.page-shell');
  const audio = new Audio();
  const space = document.createElement('section');
  space.hidden = true;
  space.className = 'flight-school';
  space.setAttribute('aria-label','Mimi Fly, le ciel des lettres');
  space.innerHTML = `
    <div class="fly-shell">
      <nav class="fly-nav" aria-label="Mimi Fly">
        <button type="button" class="fly-arcade">Vol chrono <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2 8H14M9 3L14 8 9 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </nav>
      <div class="fly-landscape">
        <div class="fly-hero">
          <div class="fly-bird" aria-hidden="true"></div>
          <div class="fly-heading"><span>Mimi Fly</span><h1>Le ciel des lettres</h1></div>
        </div>
        <div class="fly-card">
          <div class="fly-stage"></div>
          <div role="status" class="fly-status"></div>
        </div>
      </div>
    </div>`;
  const stage = space.querySelector('.fly-stage');
  const status = space.querySelector('.fly-status');
  const bird = space.querySelector('.fly-bird');
  const exitFlight = space.querySelector('.fly-arcade');
  let state = read();
  let selected = -1;
  let run;
  let origin;
  let view = '';
  let revision = 0;
  let playing = null;

  function read() {
    try {
      return course.progress(JSON.parse(profile?.storage.getItem(key) || 'null'));
    } catch { return course.progress(null); }
  }
  function invitation(next) {
    if (next<0) return 'Jouer au vol chrono';
    const {shapes, tasks, goal}=lessons[next];
    if (goal) return goal;
    if (state.review.length) {
      const missed=Number(state.review[0].split(':')[1]);
      return 'Retrouver '+alphabet.get(tasks[missed].answer).name;
    }
    const names=Array.from(shapes,glyph=>alphabet.get(glyph).name);
    return 'Distinguer '+names.slice(0,-1).join(', ')+' et '+names.at(-1);
  }
  function report() {
    if (!profile?.isCurrent()) return;
    const next = course.nextLesson(state);
    window.KMArabicPath?.report('play', {
      done:state.done.length, total:lessons.length, locked:false,
      review:new Set(state.review.map(key=>key.split(':')[0])).size,
      next:invitation(next)
    });
  }
  async function save(id, result) {
    const write = () => {
      if (!profile?.isCurrent()) return;
      const updated = course.apply(read(),id,result);
      profile.storage.setItem(key,JSON.stringify(updated));
      state=updated;
      report();
    };
    try {
      if (navigator.locks?.request) await navigator.locks.request(key+':'+profile?.scope,write);
      else write();
    } catch {
      state=course.apply(state,id,result);
      status.textContent='Progrès gardés pour cette partie.';
    }
  }

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }
  function button(cls,text,onClick) {
    const node = el('button',cls,text);
    node.type='button';
    node.addEventListener('click',onClick);
    return node;
  }
  function arabic(text, cls='fly-letter') {
    const glyph=el('bdi',cls,text);
    glyph.lang='ar';glyph.dir='rtl';
    return glyph;
  }
  function stop() {
    audio.pause();
    playing?.classList.remove('is-sounding');
    playing=null;
  }
  function hear(glyph, control) {
    stop();
    const {index,name}=alphabet.get(glyph);
    status.textContent='';
    audio.src='/brand/books/colorie-ecris-apprends/audio/letter-'+String(index+1).padStart(2,'0')+'.mp3';
    playing=control;
    control.classList.add('is-sounding');
    audio.play().catch(error=>{
      if (error.name==='AbortError' || playing!==control) return;
      stop();
      status.textContent=error.name==='NotAllowedError' ? 'Touche le haut-parleur pour écouter.' :
        'Son indisponible pour '+name+'. Tu peux continuer.';
    });
  }
  audio.addEventListener('ended',stop);
  function listenSymbol() {
    const symbol=el('span','fly-sound');
    symbol.setAttribute('aria-hidden','true');
    return symbol;
  }
  function portrait(glyph,caption) {
    const {name}=alphabet.get(glyph);
    const card=button('fly-example','',()=>hear(glyph,card));
    card.setAttribute('aria-label','Écouter '+name+'. '+hints[glyph]);
    if (caption) card.append(el('small','fly-caption',caption));
    const label=el('span','fly-name',name);
    label.append(listenSymbol());
    card.append(arabic(glyph),label,el('span','fly-clue',hints[glyph]));
    return card;
  }
  function stageTitle(title) {
    const heading=el('h2','',title);
    heading.tabIndex=-1;
    stage.append(heading);
  }
  function startView(screen) {
    revision++;
    stop();
    window.CSS?.highlights?.delete('fly-target');
    view=screen;
    space.dataset.screen=screen;
    stage.replaceChildren();
    status.textContent='';
    if (screen!=='map') {
      const row=el('div','fly-step');
      const map=button('fly-choose','Les défis',showMap);
      map.setAttribute('aria-label','Choisir un défi');
      row.append(el('span','', 'Défi '+(selected+1)+' / '+lessons.length),map);
      stage.append(row);
    }
  }
  function focusView() {
    space.scrollTop=0;
    stage.querySelector('h2')?.focus({preventScroll:true});
  }
  function showMap() {
    startView('map');
    stageTitle('Choisis ton défi');
    const groups=['Les premières formes','Les lettres voisines','Les détails','Le sens de lecture'];
    for(let i=0;i<lessons.length;i+=4) {
      stage.append(el('h3','fly-group',groups[i/4]));
      const list=el('div','fly-map');
      for (let id=i;id<i+4;id++) {
        const {shapes,example,title}=lessons[id];
        const control=button('fly-destination','',()=>observe(id));
        const pending=state.review.some(key=>key.startsWith(id+':'));
        const done=state.done.includes(id);
        const info=el('span','fly-map-info');
        info.append(el('strong','',title));
        if (pending || done) info.append(el('small','',pending?'À revoir':'Réussi'));
        control.setAttribute('aria-current',String(id===selected));
        control.append(arabic(shapes?Array.from(shapes).join(' '):example.meaning?example.glyphs:Array.from(example.glyphs).join(' '),'fly-mini'),info);
        list.append(control);
      }
      stage.append(list);
    }
    focusView();
  }
  const positions=['première','deuxième','troisième','quatrième'];
  function prompt(task) {
    const size = task.glyphs.replace(/[\u064b-\u065f]/g,'').length;
    return task.position===size-1 ? 'dernière' : positions[task.position];
  }
  function sequence(task,showOrder) {
    const panel=el('div','fly-sequence');
    if(task.meaning) {
      const word=arabic(task.glyphs,'fly-word');
      if (showOrder && window.CSS?.highlights && window.Highlight) {
        // A single text node preserves Arabic joining in WebKit. Include the vowel marks.
        const parts=Array.from(task.glyphs.matchAll(/.[\u064b-\u065f]*/gu));
        const current=parts[task.position];
        const range=new Range();
        range.setStart(word.firstChild,current.index);
        range.setEnd(word.firstChild,current.index+current[0].length);
        CSS.highlights.set('fly-target',new Highlight(range));
      }
      panel.append(word,el('span','fly-meaning',task.meaning));
    } else {
      const line=el('div','fly-sequence-letters');
      line.dir='rtl';
      for(const [index,glyph] of Array.from(task.glyphs).entries()) {
        const step=arabic(glyph,'fly-symbol');
        if (showOrder && index===task.position) step.classList.add('is-target');
        line.append(step);
      }
      panel.append(line);
    }
    if (showOrder) {
      const guide=el('div','fly-direction');
      guide.setAttribute('role','img');
      guide.setAttribute('aria-label','De droite à gauche');
      panel.append(guide);
    }
    return panel;
  }
  function observe(id) {
    selected=id;
    const {shapes,example,title}=lessons[id];
    startView('observe');
    stageTitle(title);
    if (shapes) {
      stage.append(el('p','fly-hint','Touche chaque lettre pour écouter son nom.'));
      const samples=el('div','fly-examples');
      for (const glyph of shapes) samples.append(portrait(glyph));
      stage.append(samples);
    } else {
      const name=alphabet.get(example.answer).name;
      stage.append(el('p','fly-hint','On lit de droite à gauche.'),sequence(example,true));
      const note=button('fly-hear','La '+prompt(example)+' lettre est '+name+' ',()=>hear(example.answer,note));
      note.append(arabic(example.answer,'fly-inline'),listenSymbol());
      stage.append(note);
    }
    stage.append(button('fly-next','À toi de jouer',()=>{
      run=course.session(id,state);
      ask();
    }));
    focusView();
  }
  function ask() {
    startView('ask');
    const task=run.task;
    const lesson=lessons[selected];
    const {name}=alphabet.get(task.answer);
    stageTitle(task.glyphs?'Quelle est la '+prompt(task)+' lettre ?':'Trouve '+name);
    const progress=el('div','fly-steps');
    progress.setAttribute('role','img');
    progress.setAttribute('aria-label',run.mastered+' sur '+lesson.tasks.length+' trouvées');
    for(let i=0;i<lesson.tasks.length;i++)progress.append(el('span',i<run.mastered?'is-found':''));
    stage.append(progress);
    const hearButton=button('fly-hear','Réécouter',()=>hear(task.answer,hearButton));
    hearButton.prepend(listenSymbol());
    stage.append(task.glyphs?sequence(task,false):hearButton);
    const options=el('div','fly-options');
    for (const glyph of course.shuffle(task.options)) {
      const pick=button('fly-pick','',()=>answer(glyph,pick));
      pick.append(arabic(glyph));
      options.append(pick);
    }
    stage.append(options);
    if (!task.glyphs) hear(task.answer,hearButton);
    focusView();
  }
  async function answer(choice,pick) {
    if(view!=='ask' || !pick.isConnected) return;
    view='responding';
    const cycle=revision;
    const task=run.task;
    const result=run.answer(choice);
    stop();
    for(const node of stage.querySelectorAll('.fly-pick,.fly-hear')) node.disabled=true;
    pick.classList.add(result.correct?'is-correct':'is-chosen');
    if(result.correct) {
      const name=alphabet.get(task.answer).name;
      status.textContent='Bien vu ! C’est '+name+'.';
      stage.querySelector('.fly-steps span:not(.is-found)')?.classList.add('is-found');
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        bird.animate([{transform:'translate(0)'},{transform:'translate(8px,-13px) rotate(-8deg)'},{transform:'translate(0)'}],{duration:480});
      }
    }
    await Promise.all([save(selected,result),new Promise(resolve=>setTimeout(resolve,result.correct?900:260))]);
    if (cycle!==revision || space.hidden) return;
    if (!result.correct) {
      startView('compare');
      stageTitle('Regarde la différence');
      if (task.glyphs) {
        const context=el('div','fly-context');
        context.append(sequence(task,true),el('p','fly-hint','Compte depuis la droite pour trouver la '+prompt(task)+' lettre.'));
        stage.append(context);
      }
      const compare=el('div','fly-examples');
      compare.append(portrait(choice,'Ton choix'),portrait(task.answer,'À retrouver'));
      stage.append(compare,button('fly-next','Je continue',ask));
      focusView();
    } else if(result.complete) summary();
    else ask();
  }
  function summary() {
    startView('summary');
    stageTitle('Défi réussi !');
    const next=course.nextLesson(state);
    const {shapes,title}=lessons[selected];
    if(shapes)stage.append(arabic(Array.from(shapes).join(' '),'fly-won'));
    stage.append(el('p','fly-hint',title+' · '+state.done.length+' / '+lessons.length+' défis réussis'));
    if(next>=0)stage.append(button('fly-next',(state.review.length?'Revoir · ':'Suite · ')+lessons[next].title,()=>observe(next)));
    else stage.append(button('fly-next','Choisir un autre défi',showMap));
    stage.append(button('fly-quiet','Voler avec Mimi',fly));
    focusView();
  }
  function fly() {
    revision++;
    stop();
    space.hidden=true;
    main.inert=false;
    document.documentElement.classList.remove('fly-learning');
    if (origin?.isConnected) origin.focus({preventScroll:true});
    else main.querySelector('.game-frame')?.focus({preventScroll:true});
    main.querySelector('.game-frame')?.scrollIntoView({block:'center'});
  }
  function open(trigger, caught) {
    if (!space.isConnected) document.body.append(space);
    origin=trigger;
    main.inert=true;
    space.hidden=false;
    document.documentElement.classList.add('fly-learning');
    state=read();
    report();
    const recommended=course.nextLesson(state);
    const practice=caught?lessons.findIndex(lesson=>lesson.shapes?.includes(caught)):-1;
    if (practice>=0) observe(practice);
    else if (recommended<0) showMap();
    else observe(recommended);
  }
  exitFlight.onclick=fly;
  document.addEventListener('keydown',event=>{
    if(space.hidden)return;
    if (['Space','ArrowUp','ArrowDown'].includes(event.code)) event.stopPropagation();
    if(event.key==='Escape') {
      if (view==='map' && selected>=0) observe(selected);
      else fly();
    }
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('pagehide',stop);
  window.MimiLetterSchool={open};
})();
