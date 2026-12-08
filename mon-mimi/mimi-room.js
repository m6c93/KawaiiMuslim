/* Mimi's room is the hub. Its game and furniture never change the prayer ledger. */
const MimiRoom = (() => {
  const bubblesPerGame = 4;
  const spots = [[24, 35],[73, 28],[35, 67],[78, 60],[51, 24],[18, 61]];
  let round = null;
  let completed = false;
  let previousHint = '';

  function suggestion(state, garden) {
    if (state.wantsQuran) return {to:'review', line:'Je veux lire le Coran', action:'Lire ensemble', bubble:true, pose:'gentle'};
    if (state.hunger >= 55) return {to:'snack', line:'J’ai faim !', action:'Donner un fruit', bubble:true, pose:'gentle'};
    if (MimiBedtime.wantsRest()) return {to:'sleep', line:'J’ai sommeil…', action:'Coucher Mimi', bubble:true, pose:'sleepy'};
    if (garden.flowers && !MimiCare.keptFlower()) {
      const first=garden.blooms.find(plant=>plant.bloomed===garden.firstBloomAt);
      return {to:'gift', line:'Une fleur pour toi !', action:'Prendre la fleur', bubble:true, flower:first.id};
    }
    if (garden.ready && [1,2].includes(garden.stage)) return {to:'garden', line:MimiGarden.greeting(garden), action:'Aller au jardin'};
    const lastFlower = garden.blooms.reduce((last, plant) => !last || plant.bloomed > last.bloomed ? plant : last, null);
    if (lastFlower && Date.now() - lastFlower.bloomed < 2*86400000) {
      const flower = MimiGardenData.seeds[lastFlower.id].name.toLowerCase();
      return {to:'garden', line:'Tu te souviens de notre '+flower+' ? Allons voir ses pétales !', action:'Voir ma fleur'};
    }
    return {to:'play', line:'Je me sens bien ! On fait des bulles ?', action:'Jouer aux bulles'};
  }
  function act(destination) {
    if(destination==='hello'){
      sparkle(true);
      showSuggestion(suggestion(MimiCare.state(),MimiGarden.summary()));
      get('mimi-room-action').focus({preventScroll:true});
      return;
    }
    if (destination === 'gift') {receiveFlower();return;}
    if (destination === 'wake') { MimiBedtime.wake(); return; }
    if (destination === 'play') { startPlay(); return; }
    openSection(destination);
    if (destination === 'sleep' && !MimiBedtime.asleep()) MimiBedtime.begin();
  }
  function showFlower(element,id) {
    if(element.dataset.flower!==id){
      element.replaceChildren(MimiGarden.sprig(id));
      element.dataset.flower=id;
    }
  }
  function bedsideFlower() {
    const el=get('mimi-bed-flower'), id=MimiCare.keptFlower();
    el.hidden=!Object.hasOwn(MimiGardenData.seeds,id) || !['home','sleep'].includes(section) || !!round;
    if(!el.hidden) {
      showFlower(el,id);
      el.setAttribute('aria-label','Fleur offerte par Mimi · '+MimiGardenData.seeds[id].name);
    }
  }
  async function receiveFlower() {
    const view=document.querySelector('.view'), gift=get('mimi-flower-gift');
    if(section!=='home' || view.dataset.intent!=='gift')return;
    const id=gift.dataset.flower;
    if(!MimiGarden.summary().blooms.some(p=>p.id===id) || !await MimiCare.keepFlower(id))return;
    bedsideFlower();
    if(section!=='home' || view.dataset.intent!=='gift')return;
    completed=true;
    say('Je la pose près de mon coussin. Elle est pour toi !','happy');
    get('bird').focus({preventScroll:true});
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
    if(returning)next={to:'hello',icon:'heart',line:'Salam ! Ça me fait plaisir de te revoir.',action:'Saluer Mimi',bubble:true,pose:'happy'};
    say(next.line, next.pose || 'welcome', false);
    if (next.bubble) {
      view.append(action);
      if(next.flower) {
        showFlower(get('mimi-flower-gift'),next.flower);
        action.replaceChildren(MimiGarden.sprig(next.flower),document.createTextNode(next.line));
      } else action.replaceChildren(icon(next.icon || next.to), document.createTextNode(next.line));
      action.setAttribute('aria-label', next.line+' · '+next.action);
      paintIcons(action);
      view.setAttribute('data-bubble-only','');
    } else {
      get('say').after(action);
      action.textContent = next.action;
      action.removeAttribute('aria-label');
    }
    action.dataset.destination = next.to;
    action.hidden = false;
    view.dataset.intent = next.to;
    previousHint = next.line;
  }
  function enter() {
    completed = false;
    previousHint = '';
    if (MimiBedtime.asleep()) {
      showSuggestion({to:'wake', line:MimiBedtime.restingMessage(), action:'Réveiller doucement', pose:'sleepy'});
      return;
    }
    showSuggestion(suggestion(MimiCare.state(), MimiGarden.summary()), returningAfterBreak());
  }
  function callToPrayer(name) {
    showSuggestion({to:'pray',line:'C’est l’heure de prier',action:'Ouvrir la prière de '+name,bubble:true,pose:'gentle'});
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
    applyMeter(get('mimi-review-need'),state.review,state.reviewLabel,state.wantsQuran);
    const garden = MimiGarden.summary();
    bedsideFlower();
    const pot = document.querySelector('.room-pot');
    const stage = [garden.stage, garden.color, garden.flowers, prefs.pot].join('-');
    if (pot.dataset.stage !== stage) {
      pot.replaceChildren(MimiGarden.pot());
      pot.dataset.stage = stage;
    }
    if (!speak || MimiBedtime.asleep() || MimiRoomPrayer.visible() || round) return;
    if(document.querySelector('.view').dataset.intent==='hello')return;
    const next = suggestion(state,garden);
    const returning = returningAfterBreak();
    const needsAttention = !completed || state.wantsQuran || state.bellyLow;
    const hintChanged = next.line !== previousHint || get('mimi-room-action').hidden;
    if (returning || (needsAttention && hintChanged)) showSuggestion(next,returning);
  }
  function needCard({id,title,action,iconName,destination}) {
    const b=make('button',{class:'mimi-need-card need-'+destination,id,type:'button','data-action':action});
    const art=make('span',{class:'need-art','aria-hidden':'true'});
    art.append(icon(iconName));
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
  function render(panel) {
    if(round){
      const game=make('div',{class:'mimi-game-menu'});
      game.append(make('p',{class:'game-instruction'},'Touche les quatre bulles dans la chambre, une par une.'));
      game.append(choose('Arrêter le jeu',()=>{
        stopPlay();enter();drawPanel();
        MimiRoomPrayer.check();
        get('mimi-play')?.focus({preventScroll:true});
      }));
      panel.append(game);
      return;
    }
    const cards=make('div',{class:'mimi-needs'});
    cards.append(
      needCard({id:'mimi-food-need',title:'Petit ventre',action:'Donner un fruit',iconName:'snack',destination:'snack'}),
      needCard({id:'mimi-review-need',title:'Coran',action:'Lire',iconName:'review',destination:'review'})
    );
    const playButton=make('button',{type:'button',id:'mimi-play',class:'mimi-play'});
    playButton.append(icon('bubbles'),document.createTextNode('Bulles'));
    playButton.setAttribute('aria-label',completed?'Rejouer aux bulles':'Jouer aux bulles');
    playButton.onclick=startPlay;
    const links=make('div',{class:'mimi-room-links'});
    const mail=make('button',{type:'button',id:'mimi-mail-link','aria-label':'Ouvrir le courrier d’Aya'});
    mail.append(icon('letter'),document.createTextNode('Courrier'));
    mail.onclick=()=>openSection('letter');
    links.append(MimiGarden.card(),playButton,mail,MimiAlbum.card());
    panel.append(cards,links);
    // drawPanel's document fragment has already been attached.
    refreshNeeds();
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
    const bounds=room.getBoundingClientRect();
    if(bounds.top<0 || bounds.bottom>window.innerHeight)room.scrollIntoView({block:'center'});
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
      say('Pop ! Quatre bulles ! On en refait ?','happy');sparkle();drawPanel();
      MimiRoomPrayer.check();
      get('mimi-play')?.focus({preventScroll:true});
    }else{
      const lines=['','Pop ! Une autre !','Celle-ci brille !','Encore une bulle !'];
      say(lines[round.step],'happy');showBubble();
    }
  }
  function stopPlay() {
    round=null;
    get('mimi-bubble')?.remove();get('mimi-bubble-score')?.remove();
    document.querySelectorAll('.mimi-pop-ring').forEach(item=>item.remove());
    document.querySelector('.view').classList.remove('is-playing');
    updateObjects();
  }
  function updateObjects() {
    const shown=section==='home' && !round;
    bedsideFlower();
    get('mimi-mail-envelope').hidden=!shown;
    document.querySelectorAll('.mimi-room-object').forEach(b=>b.hidden=!shown);
  }
  function leave() { if(round)stopPlay();completed=false; }
  function bind() {
    get('mimi-flower-gift').onclick=receiveFlower;
    get('mimi-mail-envelope').onclick=()=>openSection('letter');
    const action=get('mimi-room-action');
    action.onclick=()=>act(action.dataset.destination);
    document.addEventListener('mimi-garden-change',()=>refreshNeeds({speak:true}));
    document.addEventListener('mimi-care-change',()=>refreshNeeds({speak:true}));
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshNeeds({speak:true})});
    window.addEventListener('pageshow',()=>refreshNeeds({speak:true}));
    setInterval(()=>{if(!document.hidden)refreshNeeds({speak:true})},60000);
  }
  return {enter,render,leave,bind,updateObjects,act,callToPrayer};
})();
