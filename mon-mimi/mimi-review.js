/* A short shared reading. Chapter text, access choices and recitations come from Mon Coran. */
(() => {
  'use strict';
  const base = '/applications/coran/';
  const fatiha={id:1,name:'Al-Fâtiha',count:7};
  const familiarNames={1:fatiha.name,112:'Al-Ikhlâs',114:'An-Nâs'};
  const chapters=new Map([[1,fatiha]]);
  const perPage=6;
  let catalogue=null, catalogueReady=false, normalise;
  function loadCatalogue(){
    if(!catalogue)catalogue=Promise.all([
      fetch(base+'data/index.json',{credentials:'same-origin'}).then(response=>{
        if(!response.ok)throw Error('catalogue unavailable');
        return response.json();
      }),
      import(base+'model.mjs')
    ]).then(([index,model])=>{
      if(!Array.isArray(index) || index.length!==114 || !index.every((item,i)=>
          item?.id===i+1 && Number.isInteger(item.count) && item.count>0 && item.name && item.arabic)){
        throw Error('invalid catalogue');
      }
      normalise=model.normalize;
      for(const row of index){
        const name=familiarNames[row.id]||row.name;
        const arabic=searchTerm(row.arabic);
        const terms=[searchTerm(row.name),searchTerm(name),arabic,arabic.replace(/^سورة/,'')];
        chapters.set(row.id,{...row,name,terms});
      }
      catalogueReady=true;
    }).catch(error=>{catalogue=null;throw error;});
    return catalogue;
  }
  let active = null;
  let library = null;

  // Each chapter keeps the next unconfirmed verse under the current Mimi profile.
  function bookmark(id) {
    try {
      const mark=JSON.parse(mimiStorage.getItem('review.bookmark.v1.'+id));
      if (Number.isSafeInteger(mark?.round) && mark.round>=0 && Number.isInteger(mark.at) &&
          mark.at>=0 && mark.at<chapters.get(id).count) return mark;
    } catch { /* Reading also works when storage is unavailable. */ }
    return {round:0,at:0};
  }
  function rememberVerse(session,finished=false) {
    const id=session.chapterId, round=session.round, at=session.at;
    const write=()=>{
      if (!mimiCanStore()) return;
      const saved=bookmark(id);
      // A stale tab must not restore a mark from an already completed reading.
      if (saved.round!==round || (!finished && saved.at>=at)) return;
      const next=finished ? {round:round+1,at:0} : {round,at};
      mimiStorage.setItem('review.bookmark.v1.'+id,JSON.stringify(next));
      mimiStorage.setItem('review.last-chapter.v1',String(id));
    };
    try {
      if (navigator.locks?.request) navigator.locks.request('mon-mimi-bookmark:'+mimiProfile.scope+':'+id,write).catch(()=>{});
      else write();
    } catch { /* A missing bookmark never interrupts a reading. */ }
  }
  function element(tag, text, cls) {
    const node = document.createElement(tag);
    if (text !== null && text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  function button(label, action, callback, primary = false) {
    const node = element('button', label, 'rv-button' + (primary ? ' rv-primary' : ''));
    node.type = 'button';
    node.dataset.reviewAction = action;
    node.addEventListener('click', callback);
    return node;
  }
  function moduleFiles() {
    if (!library) {
      library = Promise.all([import(base+'model.mjs'), import(base+'audio.mjs')])
        .then(([model, audio]) => ({splitBasmala:model.splitBasmala, reciter:model.RECITER.name, Player:audio.QuranPlayer}))
        .catch(error => { library=null; throw error; });
    }
    return library;
  }
  function contentValid(data, id) {
    const expected = chapters.get(id);
    return expected && data?.id===id && data.count===expected.count &&
      Array.isArray(data.verses) && data.verses.length===expected.count &&
      data.verses.every((verse,i) => verse?.verse===i+1 && verse.id===id+':'+(i+1) &&
        typeof verse.arabic==='string' && verse.arabic.trim() && typeof verse.translation==='string' &&
        /^https:\/\/cdn\.islamic\.network\/quran\/audio\/128\/ar\.hudhaify\/\d+\.mp3$/.test(verse.audio));
  }
  function stopPlayer(session) {
    if (session.player) {
      session.ignoreAudio=true;
      try { session.player.stop(); } finally { session.ignoreAudio=false; }
    }
    session.audioState='idle';
  }
  function leave() {
    const session=active;
    active=null;
    if (!session) return;
    session.abort?.abort();
    stopPlayer(session);
  }
  function mount(panel, callbacks={}, readFatiha=false, listing={scope:'amma',query:'',page:0}) {
    if (!active) active={view:'choose',callbacks,panel,listing,chapter:null,at:0,turn:false,playingVerse:null};
    active.panel=panel;
    active.callbacks=callbacks;
    if(readFatiha && active.view==='choose')begin(active,1);
    else render(active);
  }
  async function begin(session,id) {
    if (active!==session || !chapters.has(id)) return;
    stopPlayer(session);
    session.abort?.abort();session.abort=null;session.player=null;session.chapter=null;
    if(id!==1 && !MimiFamily.allowed()){
      session.chapterId=id;session.view='locked';render(session,true);return;
    }
    const controller=new AbortController();
    session.abort=controller;
    session.view='loading';
    session.at=0;
    session.chapterId=id;
    session.turn=false;
    session.committed=false;
    session.saveError=false;
    render(session);
    try {
      const [helpers, data]=await Promise.all([
        moduleFiles(),
        id!==1 ? MimiFamily.readChapter(id,controller.signal) : fetch(base+'data/'+id+'.json',{credentials:'same-origin',signal:controller.signal}).then(response=>{
          if (!response.ok) throw Error('chapter unavailable');
          return response.json();
        })
      ]);
      if (active!==session || session.abort!==controller) return;
      if (!contentValid(data,id)) throw Error('invalid chapter');
      session.chapter=data;
      session.helpers=helpers;
      const audio=new Audio();
      audio.preload='none';
      session.player=new helpers.Player(audio, snap=>{
        if (active!==session || session.view!=='verse' || session.ignoreAudio || snap.state==='idle' ||
            snap.current?.id!==session.chapter.verses[session.at].id) return;
        if (snap.state===session.audioState) return;
        session.audioState=snap.state;
        if (snap.state==='ended') session.turn=true;
        updateVerseControls(session);
      });
      const mark=bookmark(id);
      session.at=mark.at;session.round=mark.round;
      session.view='verse';
      session.callbacks.onMood?.('On lit '+chapters.get(id).name+' ensemble ?', 'gentle');
      render(session,true);
    } catch {
      if (active!==session || session.abort!==controller) return;
      session.view=id!==1 && !MimiFamily.allowed()?'locked':'error'; render(session);
    }
  }
  function listen(session) {
    if (active!==session || session.view!=='verse') return;
    const verse=session.chapter.verses[session.at];
    if (session.player.current?.id===verse.id && !['ended','error'].includes(session.audioState)) {
      session.player.toggle();
    } else {
      session.player.start([{...verse,audioSecondary:[verse.audio.replace('/128/','/64/'),verse.audio.replace('/128/','/32/')]}]);
    }
  }
  function readManually(session) {
    if (active!==session || session.view!=='verse') return;
    stopPlayer(session);
    session.turn=true;
    updateVerseControls(session);
    session.actions.confirm.focus({preventScroll:true});
  }
  async function saveReview(session) {
    if (session.committed || active!==session || session.view!=='finished') return;
    session.committed=true; session.saveError=false; render(session);
    try {
      const result=await session.callbacks.onComplete?.({chapterId:session.chapter.id,verses:session.chapter.count});
      if (result?.status==='unavailable') throw Error('save unavailable');
      if (result?.status==='reviewed') rememberVerse(session,true);
      if (result?.status==='reviewed' && active===session) {
        session.saved=true;
        if(session.chapter.id===1){
          session.callbacks.onMood?.('J’aime bien quand on lit ensemble.','gentle');
          document.getElementById('bird').dataset.nestle='reading';
        }
        render(session);
      }
    } catch {
      session.committed=false; session.saveError=true;
      if (active===session) render(session);
    }
  }
  function confirm(session,expected) {
    if (active!==session || session.view!=='verse' || !session.turn || expected!==session.at) return;
    stopPlayer(session);
    session.turn=false;
    if (session.at+1===session.chapter.count) {
      session.view='finished';
      if(session.chapter.id!==1)session.callbacks.onMood?.('Merci d’avoir lu cette sourate avec moi !','happy');
      saveReview(session);
    } else {
      session.at++; rememberVerse(session); render(session,true);
    }
  }
  function updateVerseControls(session) {
    const controls=session.actions;
    if (!controls) return;
    const state=session.audioState, names={
      loading:'Pause',playing:'Pause',paused:'Reprendre',ended:'Réécouter',error:'Réessayer'
    };
    const label=names[state]||'Écouter';
    controls.listen.textContent=label;
    controls.listen.setAttribute('aria-label',label+' · verset '+(session.at+1));
    controls.listen.setAttribute('aria-pressed',String(state==='playing'||state==='loading'));
    const busy=['playing','loading','paused'].includes(state);
    controls.manual.hidden=session.turn&&!busy;
    controls.confirm.hidden=!session.turn || busy;
    controls.listen.classList.toggle('rv-primary',controls.confirm.hidden);
    const hints={
      error:'Le son ne marche pas. Tu peux lire à voix haute.',
      loading:'L’écoute va commencer…',
      playing:MimiNames.bird()+' écoute avec toi.',
      paused:'L’écoute est en pause.'
    };
    controls.hint.textContent=hints[state] || (session.turn?'À toi de réciter !':'Écoute, puis répète à voix haute.');
  }
  function sourceFoot(session) {
    const foot=element('details',null,'rv-source');
    foot.append(element('summary','Sources de la révision'));
    const tanzil=element('a','Tanzil');tanzil.href='https://tanzil.net/'; tanzil.target='_blank'; tanzil.rel='noopener noreferrer';
    const notice=element('a','Notice du texte');notice.href=base+'data/NOTICE.txt';notice.target='_blank';notice.rel='noopener noreferrer';
    const line=element('p');
    line.append(tanzil,document.createTextNode(' · Texte coranique via Al Quran Cloud. Sens en français de Muhammad Hamidullah. Récitation de '+session.helpers.reciter+'. '),notice);
    foot.append(line);
    return foot;
  }
  function chapterButton(session,chapter,shortcut=false){
    const {id,name,count}=chapter, allowed=id===1 || MimiFamily.allowed();
    const mark=allowed?bookmark(id):null;
    const resume=shortcut && id!==1;
    const pick=button('',resume?'resume':'pick',()=>begin(session,id));
    if(!resume)pick.dataset.reviewChapter=String(id);
    pick.classList.add('rv-chapter');
    const words=element('span',null,'rv-chapter-words');
    if(shortcut){
      const title=(mark?.at?'Reprendre ':'Lire ')+name;
      const position=mark?.at?'Verset '+(mark.at+1)+' sur '+count:count+' versets';
      words.append(element('strong',title),element('span',position+(id===1 && !MimiFamily.allowed()?' · Gratuit':'')));
      pick.append(words);
      return pick;
    }
    words.append(element('strong',name));
    if(chapter.arabic){
      const arabic=element('span',chapter.arabic,'rv-chapter-arabic');
      arabic.lang='ar';arabic.dir='rtl';words.append(arabic);
    }
    const hint=mark?.at ? 'Verset '+(mark.at+1) : count+' versets';
    pick.append(element('span',String(id),'rv-number'),words,element('span',hint,'rv-chapter-detail'));
    if(!allowed){pick.classList.add('rv-locked');pick.append(MimiFamily.lock());}
    pick.setAttribute('aria-label',name+', '+count+' versets'+
      (mark?.at?', reprendre au verset '+(mark.at+1):'')+(allowed?(id===1?', gratuit':''):', avec l’abonnement famille'));
    return pick;
  }

  function searchTerm(value){
    const western=String(value).replace(/[٠-٩]/g,d=>d.charCodeAt(0)-0x660).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-0x6f0);
    return normalise(western.replace(/[ـ]/g,'').replace(/œ/g,'oe'));
  }
  function catalogueView(session,group){
    const listing=session.listing;
    const shortcuts=element('div',null,'rv-shortcuts');
    const navigation=element('div',null,'rv-filters');
    navigation.setAttribute('role','group');navigation.setAttribute('aria-label','Collection de sourates');
    const options=[['amma','Juz ‘Amma · 37'],['all','Tout le Coran · 114']];
    const switches=options.map(([scope,label])=>{
      const control=button(label,'collection',()=>{
        listing.scope=scope;listing.query='';listing.page=0;search.value='';update();
      });
      control.dataset.reviewList=scope;navigation.append(control);return control;
    });
    const searchWrap=element('div',null,'rv-search-wrap');
    const search=element('input',null,'rv-search');
    search.id='mimi-chapter-search';search.type='search';search.dir='auto';
    search.setAttribute('aria-label','Rechercher une sourate par nom ou numéro');
    search.dataset.reviewSearch='';search.placeholder='Nom ou numéro de sourate';search.value=listing.query;
    searchWrap.append(search);
    search.addEventListener('input',()=>{listing.query=search.value;listing.page=0;update();});
    const status=element('p',null,'rv-catalogue-status');
    status.setAttribute('role','status');
    const results=element('div',null,'rv-results');
    const pages=element('div',null,'rv-pages');
    function turnPage(step){
      listing.page+=step;
      update();
      const top=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      if(results.getBoundingClientRect().top<top)results.scrollIntoView({block:'start'});
    }
    const previous=button('Précédent','page-prev',()=>turnPage(-1));
    const next=button('Suivant','page-next',()=>turnPage(1));
    const pageNumber=element('span',null,'rv-page-number');
    pageNumber.setAttribute('role','status');
    pages.append(previous,pageNumber,next);
    group.append(shortcuts,navigation,searchWrap,status,results,pages);
    let loadError=false, recentId;
    function lastReading(){
      if(!MimiFamily.allowed())return null;
      if(recentId===undefined){
        try{recentId=Number(mimiStorage.getItem('review.last-chapter.v1'))||0;}catch{recentId=0;}
        if(!recentId && catalogueReady){
          // Older releases stored a bookmark per chapter but no last-chapter pointer.
          recentId=[...chapters.keys()].find(id=>id!==1 && bookmark(id).at>0)||0;
        }
      }
      const chapter=chapters.get(recentId);
      return chapter && chapter.id!==1 && bookmark(chapter.id).at>0?chapter:null;
    }
    function update(){
      if(active!==session || session.view!=='choose')return;
      const query=listing.query.trim();
      shortcuts.replaceChildren();
      const hasShortcuts=!catalogueReady || (!query && listing.scope==='amma');
      shortcuts.hidden=!hasShortcuts;
      if(hasShortcuts){
        const recent=lastReading();
        if(recent)shortcuts.append(chapterButton(session,recent,true));
        shortcuts.append(chapterButton(session,chapters.get(1),true));
      }
      switches.forEach((switcher,i)=>switcher.setAttribute('aria-pressed',String(!query && listing.scope===options[i][0])));
      results.replaceChildren();pages.hidden=true;
      if(!catalogueReady){
        status.textContent=loadError?'Le catalogue ne s’est pas chargé.':'Chargement du catalogue…';
        if(loadError)results.append(button('Réessayer','catalogue-retry',load));
        return;
      }
      const term=searchTerm(query), digits=/^[0-9]+$/.test(term);
      let rows=[...chapters.values()].filter(chapter=>{
        if(!query)return listing.scope==='all' || chapter.id>=78;
        if(!term)return false;
        if(digits)return chapter.id===Number(term);
        return chapter.terms.some(name=>name.includes(term));
      });
      if(query && !digits && term){
        const exact=rows.filter(chapter=>chapter.terms.includes(term));
        if(exact.length)rows=exact;
      }
      if(!query && listing.scope==='amma')rows.reverse();
      if(!rows.length){
        status.textContent='Aucune sourate trouvée. Essaie un autre nom ou numéro.';
        return;
      }
      const maxPage=Math.ceil(rows.length/perPage)-1;
      listing.page=Math.max(0,Math.min(listing.page,maxPage));
      const first=listing.page*perPage;
      const slice=rows.slice(first,first+perPage);
      status.textContent=query?rows.length+(rows.length===1?' sourate trouvée':' sourates trouvées')+' dans le Coran':'';
      for(const chapter of slice)results.append(chapterButton(session,chapter));
      pages.hidden=maxPage===0;
      pageNumber.textContent=(listing.page+1)+' / '+(maxPage+1);
      pageNumber.setAttribute('aria-label','Page '+(listing.page+1)+' sur '+(maxPage+1));
      previous.disabled=listing.page===0;next.disabled=listing.page===maxPage;
      if(document.activeElement===previous && previous.disabled)next.focus({preventScroll:true});
      if(document.activeElement===next && next.disabled)previous.focus({preventScroll:true});
    }
    function load(){
      loadError=false;update();
      loadCatalogue().then(()=>{
        recentId=undefined;update();
      }).catch(()=>{loadError=true;update();});
    }
    session.updateCatalogue=update;
    if(catalogueReady)update();else load();
  }

  function revealStep(heading,lastControl){
    heading.focus({preventScroll:true});
    const top=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    if(heading.getBoundingClientRect().top<top || lastControl.getBoundingClientRect().bottom>innerHeight-8){
      heading.scrollIntoView({block:'start'});
    }
  }
  function render(session, focusHeading=false) {
    if (active!==session) return;
    const panel=session.panel;
    let group=panel.querySelector('[data-mimi-review]');
    if (!group) { group=element('section',null,'mimi-review'); group.dataset.mimiReview=''; panel.append(group); }
    group.replaceChildren();
    if (session.view==='choose') {
      catalogueView(session,group);
    } else if (session.view==='locked') {
      const title=element('h3',chapters.get(session.chapterId).name,'rv-title');title.tabIndex=-1;
      title.prepend(MimiFamily.lock());
      const free=button('Lire Al-Fâtiha','free',()=>begin(session,1),true);
      group.append(title,element('p','Cette sourate est réservée aux familles abonnées.','rv-intro'),free,MimiFamily.parentAction('quran'));
      if(focusHeading)revealStep(title,free);
    } else if (session.view==='loading') {
      const wait=element('p',MimiNames.bird()+' ouvre la sourate…','rv-intro');wait.setAttribute('role','status');group.append(wait);
    } else if (session.view==='error') {
      group.append(element('p','La sourate ne s’est pas chargée.','rv-intro'),
        button('Réessayer','retry',()=>begin(session,session.chapterId),true));
    } else if (session.view==='verse') {
      const verse=session.chapter.verses[session.at];
      const count=session.chapter.count;
      const heading=element('h3',chapters.get(session.chapterId).name,'rv-title');
      heading.tabIndex=-1;
      const position=element('span','Verset '+(session.at+1)+' sur '+count,'rv-position');
      position.dataset.reviewStep=String(session.at+1);
      const top=element('div',null,'rv-head');top.append(heading,position);
      const track=element('progress',null,'rv-track');
      track.max=count;track.value=session.at+1;track.setAttribute('aria-label','Position dans la sourate');
      const card=element('div',null,'rv-card');
      const parts=session.helpers.splitBasmala(verse);
      function addArabic(text,cls) {
        const line=element('p',text,cls);line.lang='ar';line.dir='rtl';card.append(line);
      }
      if(parts.preface) addArabic(parts.preface,'rv-basmala');
      addArabic(parts.text,'rv-arabic');
      const meaning=element('details',null,'rv-meaning');
      meaning.append(element('summary','Sens du verset'),element('p',verse.translation));card.append(meaning);
      const hint=element('p',null,'rv-instruction');hint.setAttribute('role','status');
      const listenButton=button('Écouter','listen',()=>listen(session));
      const manual=button('Je lis','manual',()=>readManually(session));
      manual.setAttribute('aria-label','Je lis moi-même');
      const verseIndex=session.at;
      const confirmation=button('J’ai récité','confirm',()=>confirm(session,verseIndex),true);
      const controls=element('div',null,'rv-actions');controls.append(listenButton,manual,confirmation);
      const turn=element('div',null,'rv-turn');turn.append(hint,controls);
      session.actions={listen:listenButton,manual,confirm:confirmation,hint};
      group.append(top,track,card,turn);
      updateVerseControls(session);
      if(focusHeading)revealStep(heading,turn);
    } else if(session.view==='finished') {
      const heading=element('h3','Lecture terminée !','rv-title');
      heading.dataset.reviewComplete='';
      group.append(heading,element('p','Tu as récité les '+session.chapter.count+' versets de '+chapters.get(session.chapterId).name+' avec '+MimiNames.bird()+'.','rv-intro'));
      if(session.saved) group.append(element('p','La jauge de Coran de '+MimiNames.bird()+' est pleine !','rv-intro'));
      if(session.saveError) group.append(element('p','La révision n’a pas pu être enregistrée sur cet appareil.'),
        button('Réessayer d’enregistrer','save',()=>saveReview(session)));
    }
    if(session.view!=='choose'){
      group.append(button('Choisir une sourate','choose',()=>{
        if(active!==session)return;
        const {panel,callbacks,listing,chapterId}=session;
        leave();mount(panel,callbacks,false,listing);
        callbacks.onMood?.('Quelle sourate veux-tu lire avec moi ?','gentle');
        const target=panel.querySelector('[data-review-chapter="'+chapterId+'"]') || panel.querySelector('.rv-shortcuts button');
        target?.focus({preventScroll:true});
        target?.scrollIntoView({block:'nearest'});
      }));
    }
    if(session.view==='verse'){
      const footer=element('div',null,'rv-footer');
      if(session.at>0)footer.append(button('Relire du début','restart',()=>{
        stopPlayer(session);session.at=0;session.turn=false;render(session,true);
      }));
      footer.append(sourceFoot(session));
      group.append(footer);
    }
  }
  document.addEventListener('km-family-access',()=>{
    const s=active;
    if(!s)return;
    if(s.view==='choose'){s.updateCatalogue?.();return;}
    if(s.view==='locked'){
      if(s.view==='locked' && MimiFamily.allowed())s.view='choose';
      render(s);return;
    }
    if(s.chapterId!==1 && !MimiFamily.allowed()){
      s.abort?.abort();s.abort=null;stopPlayer(s);s.chapter=null;s.view='locked';render(s,true);
    }
  });
  function hush() {
    if (active?.view==='verse' && active.player && !['idle','ended','error','paused'].includes(active.audioState)) {
      active.player.toggle();
    }
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hush()});
  window.addEventListener('pagehide',hush);
  window.MimiReview=Object.freeze({mount,leave});
})();

