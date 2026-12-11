/* A short shared reading. Chapter text, access choices and recitations come from Mon Coran. */
(() => {
  'use strict';
  const base = '/applications/coran/';
  const chapters = new Map([
    [1, {name:'Al-Fâtiha', count:7}],
    [112, {name:'Al-Ikhlâs', count:4}],
    [113, {name:'Al-Falaq', count:5}],
    [114, {name:'An-Nâs', count:6}]
  ]);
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
  function mount(panel, callbacks={}, readFatiha=false) {
    if (!active) active={view:'choose',callbacks,panel,chapter:null,at:0,turn:false,playingVerse:null};
    active.panel=panel;
    active.callbacks=callbacks;
    if(readFatiha && active.view==='choose')begin(active,1);
    else render(active);
  }
  async function begin(session,id) {
    if (active!==session || !chapters.has(id)) return;
    stopPlayer(session);
    session.abort?.abort();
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
      session.callbacks.onMood?.('J’ouvre le livre. On révise '+chapters.get(id).name+' ensemble ?', 'gentle');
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
      loading:'Pause',playing:'Pause',paused:'Reprendre l’écoute',ended:'Réécouter',error:'Réessayer l’écoute'
    };
    const label=names[state]||'Écouter le verset';
    controls.listen.textContent=label;
    controls.listen.setAttribute('aria-label',label+' · verset '+(session.at+1));
    controls.listen.setAttribute('aria-pressed',String(state==='playing'||state==='loading'));
    const busy=['playing','loading','paused'].includes(state);
    controls.manual.hidden=session.turn&&!busy;
    controls.confirm.hidden=!session.turn || busy;
    controls.hint.textContent=state==='error'?'L’audio est indisponible. Tu peux lire le verset toi-même.':
      state==='playing'||state==='loading'?MimiNames.bird()+' écoute avec toi.':
      state==='paused'?'L’écoute est en pause.':session.turn?'À ton tour de réciter.':'Écoute le verset ou lis-le toi-même.';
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
  function render(session, focusHeading=false) {
    if (active!==session) return;
    const panel=session.panel;
    let group=panel.querySelector('[data-mimi-review]');
    if (!group) { group=element('section',null,'mimi-review'); group.dataset.mimiReview=''; panel.append(group); }
    group.replaceChildren();
    if (session.view==='choose') {
      group.append(element('p','Choisis une sourate à lire avec '+MimiNames.bird()+'.','rv-intro'));
      for (const [id,chapter] of chapters) {
        const pick=button('', 'pick',()=>begin(session,id));
        pick.dataset.reviewChapter=String(id);pick.classList.add('rv-chapter');
        pick.append(element('strong',chapter.name),element('span',chapter.count+' versets'));
        const allowed=id===1 || MimiFamily.allowed();
        const at=allowed ? bookmark(id).at : 0;
        if(id===1) pick.classList.add('rv-fatiha');
        if(at>0){
          pick.append(element('span','Reprendre au verset '+(at+1),'rv-read'));
          pick.setAttribute('aria-label',chapter.name+' · Reprendre au verset '+(at+1)+' sur '+chapter.count);
        } else if(id===1){
          pick.append(element('span','Lire','rv-read'));
          pick.setAttribute('aria-label','Lire Al-Fâtiha, 7 versets');
        }
        if(!allowed){
          pick.classList.add('rv-locked');pick.append(MimiFamily.lock());
          pick.setAttribute('aria-label',chapter.name+', '+chapter.count+' versets, verrouillée, avec l’abonnement famille');
        }
        group.append(pick);
      }
    } else if (session.view==='locked') {
      const title=element('h3',chapters.get(session.chapterId).name,'rv-title');title.tabIndex=-1;
      group.append(title,element('p','Cette lecture avec '+MimiNames.bird()+' fait partie de l’abonnement famille.','rv-intro'),
        button('Lire Al-Fâtiha','free',()=>begin(session,1),true),MimiFamily.parentAction());
      if(focusHeading)title.focus({preventScroll:true});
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
      const track=element('div',null,'rv-track');track.setAttribute('aria-hidden','true');
      for (let i=0;i<count;i++) track.append(element('i',null,i<session.at?'rv-done':i===session.at?'rv-current':''));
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
      const listenButton=button('Écouter le verset','listen',()=>listen(session));
      const manual=button('Je lis moi-même','manual',()=>readManually(session));
      const verseIndex=session.at;
      const confirmation=button('J’ai récité ce verset','confirm',()=>confirm(session,verseIndex),true);
      const controls=element('div',null,'rv-actions');controls.append(listenButton,manual,confirmation);
      session.actions={listen:listenButton,manual,confirm:confirmation,hint};
      group.append(top,track,card,hint,controls);
      if (session.at>0) group.append(button('Relire depuis le début','restart',()=>{
        stopPlayer(session);session.at=0;session.turn=false;render(session,true);
      }));
      group.append(sourceFoot(session));
      updateVerseControls(session);
      if(focusHeading) heading.focus({preventScroll:true});
    } else if(session.view==='finished') {
      const heading=element('h3','Lecture terminée !','rv-title');
      heading.dataset.reviewComplete='';
      group.append(heading,element('p','Tu as récité les '+session.chapter.count+' versets de '+chapters.get(session.chapterId).name+' avec '+MimiNames.bird()+'.','rv-intro'));
      if(session.saved) group.append(element('p',session.chapter.id===1 ? '« J’aime bien quand on lit ensemble. » — '+MimiNames.bird() : 'Ta lecture a rempli la jauge de Coran de '+MimiNames.bird()+' à 100 %.','rv-intro'));
      if(session.saveError) group.append(element('p','La révision n’a pas pu être enregistrée sur cet appareil.'),
        button('Réessayer d’enregistrer','save',()=>saveReview(session)));
    }
    if(['verse','locked','error','finished'].includes(session.view)){
      group.append(button('Choisir une sourate','choose',()=>{
        if(active!==session)return;
        const {panel,callbacks}=session;
        leave();mount(panel,callbacks);
        panel.querySelector('[data-review-chapter="1"]')?.focus({preventScroll:true});
      }));
    }
    group.append(button('Retour à la chambre','exit',()=>{
      if(active!==session) return;
      const onExit=session.callbacks.onExit;leave();onExit?.();
    },session.view==='finished'));
  }
  document.addEventListener('km-family-access',()=>{
    const s=active;
    if(!s)return;
    if(s.view==='choose' || s.view==='locked'){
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

