/* Mimi's room is the hub. Its game and furniture never change the prayer ledger. */
const MimiRoom = (() => {
  const bubblesPerGame = 4;
  const spots = [[24, 35],[73, 28],[35, 67],[78, 60],[51, 24],[18, 61]];
  let round = null;
  let completed = false;
  let previousHint = '';

  // Keep the touch target still. Only its illustrated contents breathe and move.
  function bindRoomMotion() {
    const bird=get('bird'), sprite=get('sprite'), view=bird.closest('.view');
    const portrait=make('span',{class:'mimi-room-portrait','aria-hidden':'true'});
    const gesture=make('canvas',{id:'mimi-room-gesture','aria-hidden':'true',hidden:''});
    bird.insertBefore(portrait,sprite);
    portrait.append(sprite,gesture);
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    let onScreen=true, timer, generation=0, painted=-1;

    // Flex the tips of the open-wing drawing. Both hinges are inside the plumage;
    // the face, flower and feet remain on the stationary part of this 512 px pose.
    const leftWing=new Path2D();
    leftWing.rect(0,0,136,303);
    const rightWing=new Path2D('M390 219 L400 213 L410 204 L420 200 L428 197 L432 184 L437 162 H512 V365 H390 Z');
    function wingbeat(ctx,body,progress){
      ctx.drawImage(body,0,0);
      if(progress>=1)return;
      const bend=.4*Math.sin(progress*Math.PI*2)**2;
      for(const [outline,hinge,slope] of [[leftWing,136,-bend],[rightWing,390,bend]]){
        ctx.save();
        ctx.clip(outline);
        ctx.clearRect(0,0,body.width,body.height);
        ctx.restore();
        ctx.save();
        ctx.transform(1,slope,0,1,0,-slope*hinge);
        ctx.clip(outline);
        ctx.drawImage(body,0,0);
        ctx.restore();
      }
    }

    function clear() {
      generation++;
      clearTimeout(timer);
      gesture.hidden=true;
      delete bird.dataset.roomGesture;
      delete bird.dataset.roomLife;
    }
    function available() {
      return section==='home' && !round && onScreen && !document.hidden && !reduced.matches &&
        bird.dataset.travelPhase!=='moving';
    }
    async function move() {
      if(!available())return;
      const run=generation, ticket=repaintId;
      const species=KMCompanion.forms[prefs.companion]?.species || 'Oiseau';
      const framePose=species==='Oiseau' ? 'happy' :
        (pose==='gentle'?'welcome':'gentle');
      if(painted!==ticket){
        try {
          await paintDressedBird(gesture,framePose,()=>run===generation && ticket===repaintId);
        } catch {
          if(run===generation)timer=setTimeout(move,10000);
          return;
        }
        if(run!==generation)return;
        if(ticket!==repaintId){sync();return;}
        painted=ticket;
      }
      if(!available())return;
      // Preserve the direction Mimi is looking (book on the right, basket on the left).
      const base=getComputedStyle(sprite);
      gesture.style.transform=base.transform;
      gesture.style.transformOrigin=base.transformOrigin;
      bird.dataset.roomGesture=species==='Oiseau'?'flutter':species==='Chat'?'stretch':'nod';
      gesture.hidden=false;
      MimiPortrait.animateWearables(gesture,'hop',species==='Oiseau' ? wingbeat : undefined);
      timer=setTimeout(()=>{
        gesture.hidden=true;
        delete bird.dataset.roomGesture;
        timer=setTimeout(move,8200);
      },1050);
    }
    function sync(){
      clear();
      if(!available())return;
      const resting=MimiBedtime.asleep() || pose==='sleepy';
      bird.dataset.roomLife=resting?'rest':'awake';
      if(!resting && !MimiRoomPrayer.visible())timer=setTimeout(move,1400);
    }
    // When the child takes over, give their own animation time to finish.
    bird.addEventListener('pointerdown',sync);
    bird.addEventListener('click',sync);
    reduced.addEventListener('change',sync);
    document.addEventListener('visibilitychange',sync);
    if('IntersectionObserver' in window){
      new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting;sync();}).observe(view);
    }
    return sync;
  }
  let syncMotion=()=>{};

  let pausedPeek=null;
  let visitBegan=Date.now();
  let hiddenAt=null;
  let laterTurn=0;
  let noteLater=false;
  let readingLater=false;
  let packing=false;
  function invitation() {
    const snack=MimiCare.lastSnack();
    if(!snack || snack.companion!==prefs.companion || snack.at>=visitBegan ||
        snack.turn<=laterTurn || snack.turn<=MimiLetter.summary().snackTurn)return null;
    return snack;
  }
  function postpone(){
    const intent=document.querySelector('.view').dataset.intent;
    if(intent==='review'){readingLater=true;return;}
    if(intent==='ayaNote'){noteLater=true;return;}
    const snack=invitation();
    if(snack)laterTurn=snack.turn;
  }
  async function pack(){
    const snack=invitation();
    if(packing || !snack)return;
    packing=true;
    try{
      const saved=await MimiLetter.packSnack(snack);
      if(section!=='home' || !mimiCanStore())return;
      if(saved){openSection('letter');say('On choisit les fruits pour Aya ?','happy',false);}
      else showSuggestion(suggestion(MimiCare.state()));
    }finally{packing=false;}
  }
  function suggestion(state) {
    if(!state.wantsQuran)readingLater=false;
    const need=MimiCare.needRequest(readingLater ? {...state,wantsQuran:false} : state);
    if(need?.to==='review')return {...need,action:need.action==='Lire ensemble'?'Lire Al-Fâtiha':need.action};
    if(!noteLater && MimiLetter.hasNote(visitBegan)){
      return {to:'ayaNote',icon:'letter',line:'Aya nous a laissé un petit mot ! On l’ouvre ?',action:'Lire le mot d’Aya',bubble:true,pose:'happy'};
    }
    const snack=invitation();
    if(snack){
      const line={poire:'Tu te souviens de la poire ? On en apporte une à Aya ?',fraise:'Tu te souviens de la fraise ? On en apporte une à Aya ?',myrtilles:'Tu te souviens des myrtilles ? On en apporte à Aya ?'}[snack.fruit];
      return {to:'picnic',icon:'letter',line,action:'Préparer le panier',bubble:true,pose:'happy'};
    }
    if(need?.to==='snack')return {...need,line:'J’ai faim ! Tu me donnes un goûter ?',action:'À table !'};
    if(need?.to==='sleep')return {...need,line:'Je bâille… On va au dodo ?',pose:'gentle',action:'Au dodo'};
    if(!need && window.MimiFlyLink)return {to:'fly',icon:'heart',line:'J’ai envie de jouer ! On s’envole ?',action:'Jouer à Mimi Fly',pose:'happy'};
    return need || {to:'peek',line:'Je me cache et tu me cherches ?',action:'Jouer à coucou-caché'};
  }
  function act(destination) {
    if(destination==='review' && document.querySelector('.view').dataset.intent==='review'){
      KMCompanion.signalReading(get('bird'),MimiCare.state().lastReviewedAt);
    }
    if(destination==='hello'){
      sparkle(true);
      showSuggestion(suggestion(MimiCare.state()));
      get('mimi-room-action').focus({preventScroll:true});
      return;
    }
    if (destination === 'ayaNote') { openSection('letter'); return; }
    if (destination === 'picnic') { pack(); return; }
    if (destination === 'pray') { openPrayerMat(); return; }
    if (destination === 'fly') { location.assign(MimiFlyLink.href('mon-mimi')); return; }
    if (destination === 'peek') { startPeek(); return; }
    if (destination === 'wake' || (destination === 'sleep' && MimiBedtime.asleep())) { MimiBedtime.wake(); return; }
    if (destination === 'play') { startPlay(); return; }
    openSection(destination);
    if (destination === 'sleep' && !MimiBedtime.asleep()) MimiBedtime.begin();
  }
  function showFlower(element,id) {
    if(element.dataset.flower!==id){
      element.replaceChildren(MimiFlowerMemories.sprig(id));
      element.dataset.flower=id;
    }
  }
  function bedsideFlower() {
    const el=get('mimi-bed-flower'), id=MimiCare.keptFlower();
    el.hidden=!Object.hasOwn(MimiGardenData.seeds,id) || !['home','sleep'].includes(section) || !!round;
    if(!el.hidden) {
      showFlower(el,id);
      el.setAttribute('aria-label','Fleur offerte par '+MimiNames.bird()+' · '+MimiGardenData.seeds[id].name);
    }
  }
  function returningAfterBreak() {
    if (document.hidden || (mimiProfile && !mimiProfile.isCurrent())) return false;
    try {
      const now = Date.now(), key = 'care.room-visit.v1';
      const last = Number(mimiStorage.getItem(key));
      if (!last || now - last >= 600000) mimiStorage.setItem(key, String(now));
      return last > 0 && now - last >= 2*86400000;
    } catch { return false; }
  }
  function showSuggestion(next, returning=false) {
    const action = get('mimi-room-action');
    const view = document.querySelector('.view');
    if(returning && next.to!=='review')next={to:'hello',icon:'heart',line:'Salam ! Ça me fait plaisir de te revoir.',action:'Saluer '+MimiNames.bird(),bubble:true,pose:'happy'};
    say(next.line, next.pose || 'welcome', false);
    // Keep the requested action beside Mimi's words and clear of the touchable furniture.
    action.replaceChildren();
    const symbol=next.icon || ({wake:'sleep',peek:'heart',play:'bubbles'})[next.to] || next.to;
    if(icons[symbol])action.append(icon(symbol));
    action.append(document.createTextNode(next.action));
    paintIcons(action);
    action.dataset.destination = next.to;
    action.hidden = false;
    view.dataset.intent = next.to;
    previousHint = next.line;
    syncMotion();
    if(next.to==='review')requestAnimationFrame(()=>{
      if(section==='home' && view.dataset.intent==='review')KMCompanion.signalReading(get('bird'),MimiCare.state().lastReviewedAt);
    });
  }
  function showPinnedPhoto() {
    showSuggestion({to:'photo',icon:'letter',line:'Notre photo est au mur ! Tu veux la regarder ?',action:'Regarder notre photo',bubble:true,pose:'happy'});
  }
  function enter() {
    completed = false;
    previousHint = '';
    if (MimiBedtime.asleep()) {
      showSuggestion({to:'wake', line:MimiBedtime.restingMessage(), action:'Réveiller doucement', pose:'sleepy'});
      return;
    }
    const next=suggestion(MimiCare.state());
    showSuggestion(next, returningAfterBreak() && !['picnic','ayaNote'].includes(next.to));
  }
  function callToPrayer(cue) {
    showSuggestion({to:'pray',line:cue.line,action:'Ouvrir le tapis de prière',bubble:true,pose:'gentle'});
  }
  function applyMeter(button,percent,status,low) {
    if (!button) return;
    button.classList.toggle('is-low',low);
    button.querySelector('.need-fill').style.width = percent+'%';
    button.querySelector('.need-state').textContent = status;
    const caption = button.querySelector('.need-label').textContent;
    const action = button.dataset.action;
    button.setAttribute('aria-label',caption+', '+status+', jauge à '+percent+' %. '+action);
  }
  function refreshNeeds({speak=false}={}) {
    if (section !== 'home') return;
    const state = MimiCare.state();
    applyMeter(get('mimi-food-need'),state.fullness,state.hungerLabel,state.bellyLow);
    const reading=state.review===100 ? (state.lastReviewedAt?'On a lu !':'On lit ?') : state.reviewLabel;
    applyMeter(get('mimi-review-need'),state.review,reading,state.wantsQuran);
    bedsideFlower();
    if (!speak || MimiBedtime.asleep() || MimiRoomPrayer.visible() || round) return;
    if(document.querySelector('.view').dataset.intent==='hello' && (!state.wantsQuran || readingLater))return;
    const next = suggestion(state);
    const returning = returningAfterBreak();
    const needsAttention = !completed || state.wantsQuran || state.bellyLow;
    const hintChanged = next.line !== previousHint || get('mimi-room-action').hidden;
    if (returning || (needsAttention && hintChanged)) showSuggestion(next,returning && !['picnic','ayaNote'].includes(next.to));
    else if(next.to==='review') KMCompanion.signalReading(get('bird'),state.lastReviewedAt);
  }
  function prop(destination){
    if(destination==='review')return make('img',{src:document.querySelector('.room-book img').src,alt:'',class:'activity-prop'});
    const basket=make('canvas',{width:48,height:42,class:'activity-prop','aria-hidden':'true'});
    basket.getContext('2d').drawImage(document.querySelector('.room-fruit-basket'),0,0);
    return basket;
  }
  function needCard({id,title,action,destination}) {
    const b=make('button',{class:'mimi-need-card need-'+destination,id,type:'button','data-action':action});
    const art=destination==='snack'?icon('snack'):prop('review');
    const details=make('span',{class:'need-details'});
    const label=make('span',{class:'need-label'},title);
    const status=make('strong',{class:'need-state'});
    const meter=make('span',{class:'need-track','aria-hidden':'true'});
    meter.append(make('i',{class:'need-fill'}));
    details.append(label,status,meter);
    b.append(art,details);
    b.onclick=()=>openSection(destination);
    return b;
  }
  function activity(id,label,art,action){
    const button=make('button',{id,type:'button',class:'room-activity'});
    button.append(art,make('span',{},label));
    button.onclick=action;
    return button;
  }
  function gameMenu(panel){
    const menu=make('div',{class:'mimi-game-menu'});
    const peek=round.kind==='peek';
    const instruction=peek?'Touche la cachette où dépasse '+myClue()+'.':'Touche chaque bulle pour la faire éclater.';
    menu.append(make('p',{class:'game-instruction'},instruction));
    if(peek)menu.append(choose('Décorer ma cachette',()=>{
      if(round.step>=3)return;
      pausedPeek={step:round.step,target:round.target};
      MimiDressing.open('room','pot');
    }));
    menu.append(choose('Arrêter le jeu',()=>{
      openSection('home');
      get('mimi-games')?.focus({preventScroll:true});
    }));
    panel.append(menu);
  }
  function menu(key){
    const app=get('app'),previous=app.dataset.menu;
    if(round || section!=='home')return;
    if(!key || key===previous)delete app.dataset.menu;
    else app.dataset.menu=key;
    updateNavigation();
    get('panel').scrollTop=0;
    const target=app.dataset.menu?get('sheet-title'):get('mimi-'+previous);
    target?.focus({preventScroll:true});
  }
  function shortcuts(){
    const nav=get('activities');
    const dress=activity('mimi-dress','Habiller',icon('dress'),()=>MimiDressing.open('mimi'));
    const games=activity('mimi-games','Jouer',icon('games'),()=>menu('games'));
    const more=activity('mimi-more','Plus',icon('more'),()=>menu('more'));
    nav.append(
      needCard({id:'mimi-food-need',title:'Manger',action:'Donner à manger',destination:'snack'}),
      dress,
      needCard({id:'mimi-review-need',title:'Coran',action:'Lire ensemble',destination:'review'}),
      games,more
    );
    for(const button of nav.children)button.setAttribute('aria-controls','room-sheet');
    for(const button of [games,more])button.setAttribute('aria-expanded','false');
    get('room-window').onclick=()=>openSection('garden');
    get('room-rug').onclick=()=>openSection('pray');
  }
  function render(panel) {
    if(round){gameMenu(panel);return;}
    const actions=make('div',{class:'room-activities room-more'});
    const prayer=activity('mimi-pray','Prière',icon('pray'),()=>openSection('pray'));
    const sleep=activity('mimi-sleep','Dodo',icon('sleep'),()=>openSection('sleep'));
    const decorate=activity('mimi-decorate','Décorer',icon('brush'),()=>MimiDressing.open('room'));
    actions.append(prayer,sleep,decorate);
    const games=make('div',{class:'room-activities room-games',role:'group','aria-label':'Jeux'});
    const bubble=make('canvas',{'aria-hidden':'true'});
    MimiProps.paintBubble(bubble);
    const hideout=make('canvas',{width:96,height:81,'aria-hidden':'true'});
    MimiFabric.paint(hideout.getContext('2d'),'pot',prefs.pot,0,0,96,81);
    const hiding=make('span',{class:'hideout-art','aria-hidden':'true'});
    hiding.append(make('img',{src:KMCompanion.src(prefs.companion),alt:''}),hideout);
    const peek=activity('mimi-peek','Coucou',hiding,startPeek);
    peek.setAttribute('aria-label',resumeLabel());
    const pop=activity('mimi-play','Bulles',bubble,startPlay);
    pop.setAttribute('aria-label',completed?'Rejouer aux bulles':'Jouer aux bulles');
    const scarf=activity('mimi-scarf-link','Foulard',MimiScarf.art(),()=>openSection('scarf'));
    scarf.setAttribute('aria-label','Jouer au foulard');
    games.append(peek,pop,scarf);
    const links=make('div',{class:'mimi-room-links'});
    const pick=activity('mimi-friends','Compagnon',make('img',{src:KMCompanion.src(prefs.companion),alt:''}),chooseCompanion);
    pick.setAttribute('aria-label','Choisir mon compagnon');
    const mail=activity('mimi-mail-link','Courrier',icon('letter'),()=>openSection('letter'));
    mail.setAttribute('aria-label','Ouvrir le courrier d’Aya');
    const garden=activity('mimi-garden','Jardin',icon('garden'),()=>openSection('garden'));
    links.append(garden,mail,MimiAlbum.card(),pick);
    if(window.MimiFlyLink)panel.append(MimiFlyLink.create('mon-mimi'));
    panel.append(actions,games,links);
    refreshNeeds();
  }
  const clue=()=>KMCompanion.forms[prefs.companion]?.species==='Oiseau'?'houppe':'oreille';
  const myClue=()=>clue()==='oreille'?'mon oreille':'ma houppe';
  const places=['à gauche','au milieu','à droite'];
  function resumeLabel(){return pausedPeek?'Reprendre à '+pausedPeek.step+' / 3':'Jouer à coucou-caché';}
  function startPeek() {
    if(section!=='home' || round)return;
    if(['picnic','ayaNote'].includes(document.querySelector('.view').dataset.intent))postpone();
    MimiBedtime.select('play');MimiBedtime.syncBird();
    MimiRoomPrayer.clear();
    round={kind:'peek',step:pausedPeek?.step || 0,target:pausedPeek?.target ?? -1,revealing:false,timer:null};
    pausedPeek=null;
    const view=document.querySelector('.view');
    view.classList.add('is-playing','is-peeking');
    get('bird').disabled=true;
    const row=make('div',{class:'mimi-hideouts',role:'group','aria-label':'Les trois cachettes'});
    for(const [index,place] of places.entries()){
      const button=make('button',{type:'button','aria-label':'Chercher '+place});
      const art=make('canvas',{width:96,height:81,'aria-hidden':'true'});
      MimiFabric.paint(art.getContext('2d'),'pot',prefs.pot,0,0,96,81);
      button.append(art);button.onclick=()=>lookBehind(index);row.append(button);
    }
    view.append(row,make('span',{id:'mimi-bubble-score',class:'mimi-bubble-score','aria-label':'Cachettes trouvées'}));
    updateObjects();drawPanel();hideAgain();
    row.firstElementChild.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  function hideAgain(){
    if(round?.kind!=='peek')return;
    round.target=round.target<0 ? Math.floor(Math.random()*3) : (round.target+1+Math.floor(Math.random()*2))%3;
    round.revealing=false;
    const view=document.querySelector('.view');
    view.classList.remove('peek-found');
    view.style.setProperty('--peek-left',[7,38,69][round.target]+'%');
    const buttons=view.querySelectorAll('.mimi-hideouts button');
    buttons.forEach((b,i)=>{
      b.removeAttribute('data-empty');
      b.setAttribute('aria-label','Chercher '+places[i]+(i===round.target?' · une petite '+clue()+' dépasse':''));
    });
    get('mimi-bubble-score').textContent=round.step+' / 3';
    say(round.step?'Je me cache encore !':'Coucou ! Tu vois '+myClue()+' ?','welcome',false);
  }
  function lookBehind(index) {
    if(round?.kind!=='peek' || round.revealing)return;
    const view=document.querySelector('.view');
    if(index!==round.target){
      view.querySelectorAll('.mimi-hideouts button')[index].dataset.empty='';
      say('Psst… Regarde où dépasse '+myClue()+' !','welcome',false);
      return;
    }
    round.revealing=true;round.step++;
    get('mimi-bubble-score').textContent=round.step+' / 3';
    view.classList.add('peek-found');say('Coucou ! Me voilà !','happy',false);chime([659,831]);
    round.timer=setTimeout(()=>{
      if(round.step<3){hideAgain();return;}
      stopPlay();completed=true;MimiAlbum.keep('peek');
      showSuggestion({to:'peek',line:'Tu m’as trouvé trois fois !',action:'Rejouer',pose:'happy'});sparkle();drawPanel();
      MimiRoomPrayer.check();get('mimi-room-action')?.focus({preventScroll:true});
    },950);
  }
  function showBubble() {
    const [x,y]=spots[(round.start + round.step * round.direction + spots.length*3)%spots.length];
    const b=get('mimi-bubble');
    b.style.left=x+'%';b.style.top=y+'%';
    b.setAttribute('aria-label','Éclater la bulle '+(round.step+1)+' sur '+bubblesPerGame);
    get('mimi-bubble-score').textContent=round.step+' / '+bubblesPerGame;
  }
  function startPlay() {
    if(section!=='home' || round)return;
    if(['picnic','ayaNote'].includes(document.querySelector('.view').dataset.intent))postpone();
    MimiBedtime.select('play');MimiBedtime.syncBird();
    MimiRoomPrayer.clear();
    const first=Math.floor(Math.random()*spots.length);
    round={start:first,step:0,direction:Math.random()<.5?1:-1};
    completed=false;
    const b=make('button',{id:'mimi-bubble',class:'mimi-bubble',type:'button'});
    const artwork=make('canvas',{width:24,height:24,'aria-hidden':'true'});
    b.append(artwork);b.onclick=pop;
    const hud=make('span',{class:'mimi-bubble-score',id:'mimi-bubble-score','aria-label':'Bulles éclatées'});
    const room=document.querySelector('.view');room.append(hud,b);MimiProps.paintBubble(artwork);
    room.classList.add('is-playing');updateObjects();
    say('Je vois une bulle ! Touche-la !','happy');chime([523,659]);
    showBubble();drawPanel();b.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  function pop() {
    if(!round || section!=='home')return;
    const b=get('mimi-bubble'), room=document.querySelector('.view');
    const ripple=make('span',{class:'mimi-pop-ring','aria-hidden':'true'});
    ripple.style.left=b.style.left;ripple.style.top=b.style.top;room.append(ripple);
    setTimeout(()=>ripple.remove(),340);
    round.step++;
    chime([659+round.step*50,831+round.step*48]);
    if(round.step===bubblesPerGame){
      stopPlay();completed=true;MimiAlbum.keep('bubbles');
      showSuggestion({to:'play',line:'Pop ! Les quatre bulles ont éclaté !',action:'Rejouer',pose:'happy'});sparkle();drawPanel();
      MimiRoomPrayer.check();
      get('mimi-room-action')?.focus({preventScroll:true});
    }else{
      const lines=['','Pop ! Une autre !','Celle-ci brille !','Encore une bulle !'];
      say(lines[round.step],'happy');showBubble();
    }
  }
  function stopPlay() {
    if(round?.kind==='peek'){
      clearTimeout(round.timer);
      const view=document.querySelector('.view');
      view.querySelector('.mimi-hideouts')?.remove();
      view.classList.remove('is-peeking','peek-found');view.style.removeProperty('--peek-left');
      get('bird').disabled=false;
    }
    round=null;
    get('mimi-bubble')?.remove();get('mimi-bubble-score')?.remove();
    document.querySelectorAll('.mimi-pop-ring').forEach(item=>item.remove());
    document.querySelector('.view').classList.remove('is-playing');
    updateObjects();
  }
  async function settleOnPillow(){
    // A prayer reminder or a new activity may have taken priority during the walk.
    await MimiRoomPrayer.check();
    const bird=get('bird');
    if(section!=='home' || round || document.hidden || MimiRoomPrayer.visible() ||
        bird.dataset.travelTo!=='sleep' || bird.dataset.travelPhase!=='arrived' ||
        document.querySelector('.view').dataset.intent!=='sleep')return;
    if(MimiBedtime.beginAutoNap(readingLater)){
      enter();
      MimiWorkshop.update();
    }else refreshNeeds({speak:true});
  }
  function syncTravel(){
    const view=document.querySelector('.view');
    const moving=get('bird').dataset.travelPhase==='moving';
    if(!round && !document.hidden && (section==='home' || section==='sleep') && MimiBedtime.asleep()){
      MimiRoomTravel.rest();return;
    }
    if(section==='home' && !round && !document.hidden && !MimiRoomPrayer.visible()){
      const intent=view.dataset.intent;
      if(intent==='snack' || intent==='sleep'){
        const target=view.querySelector(intent==='snack'?'.room-snack':'.room-pillow');
        if(!target.hidden){
          MimiRoomTravel.go(intent,intent==='sleep'?settleOnPillow:syncMotion);
          if(!moving && get('bird').dataset.travelPhase==='moving')syncMotion();
          return;
        }
      }
    }
    MimiRoomTravel.clear();
    if(moving)syncMotion();
  }
  function updateObjects() {
    const shown=section==='home' && !round;
    bedsideFlower();
    get('mimi-mail-envelope').hidden=!shown;
    const frame=get('mimi-wall-photo');
    if(section!=='dress'){
      const pinned=MimiLetter.pinned();
      if(pinned && (frame.dataset.photo!==String(pinned.at) || !frame.firstChild)){
        frame.replaceChildren(MimiLetter.wallPhoto());frame.dataset.photo=String(pinned.at);
      }
      frame.hidden=!pinned;frame.disabled=!shown;
    }else frame.hidden=true;
    document.querySelectorAll('.mimi-room-object').forEach(b=>b.hidden=!shown);
    syncTravel();
    syncMotion();
  }
  function leave() { if(round)stopPlay();MimiRoomTravel.clear();completed=false; }
  function bind() {
    shortcuts();
    syncMotion=bindRoomMotion();
    // Read the final intent after the speech and furniture have both been updated.
    new MutationObserver(syncTravel).observe(document.querySelector('.view'),{
      attributes:true,attributeFilter:['data-intent']
    });
    get('mimi-wall-photo').onclick=()=>openSection('photo');
    const basket=dressingGroups.satchel.items.find(([id])=>MimiFinishes.modelType('satchel',id)==='basket');
    get('mimi-picnic-basket').append(littleIcon('satchel',basket[0],basket[2]));
    get('mimi-picnic-basket').onclick=pack;
    get('mimi-picnic-later').onclick=()=>{postpone();enter();drawPanel();get('bird').focus({preventScroll:true});};
    get('mimi-mail-envelope').onclick=()=>openSection('letter');
    const action=get('mimi-room-action');
    action.onclick=()=>{
      if(action.dataset.destination==='review'){
        KMCompanion.signalReading(get('bird'),MimiCare.state().lastReviewedAt);
        openSection('fatiha');
      }else act(action.dataset.destination);
    };
    window.addEventListener('storage',e=>{
      if(!e.key || mimiLogicalKey(e.key)==='letter.aya.picnic.v1'){
        updateObjects();refreshNeeds({speak:true});
      }
    });
    document.addEventListener('mimi-care-change',()=>refreshNeeds({speak:true}));
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){hiddenAt=Date.now();MimiRoomTravel.clear();return;}
      if(hiddenAt && (Date.now()-hiddenAt>=1800000 || new Date(hiddenAt).toDateString()!==new Date().toDateString())){
        visitBegan=Date.now();laterTurn=0;noteLater=false;readingLater=false;
      }
      hiddenAt=null;refreshNeeds({speak:true});syncTravel();
    });
    window.addEventListener('pageshow',()=>refreshNeeds({speak:true}));
    setInterval(()=>{if(!document.hidden)refreshNeeds({speak:true})},60000);
  }
  return {enter,menu,showPinnedPhoto,render,prop,leave,bind,updateObjects,act,callToPrayer,resumeLabel,postpone,visitStartedAt:()=>visitBegan};
})();
