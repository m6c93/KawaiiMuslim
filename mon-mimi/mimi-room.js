/* Mimi's room is the hub. Its game and furniture never change the prayer ledger. */
const MimiRoom = (() => {
  const bubblesPerGame = 4;
  const spots = [[24, 35],[73, 28],[35, 67],[78, 60],[51, 24],[18, 61]];
  let round = null;
  let completed = false;
  let previousHint = '';

  const readInvitation = 'Tu veux bien lire un peu de Coran avec moi ?';
  function hint(state) {
    if (state.wantsQuran) return readInvitation;
    const garden = MimiGarden.summary();
    if (garden.ready && (garden.stage === 1 || garden.stage === 2)) return MimiGarden.greeting(garden);
    if (state.wantsFood) return 'Mon ventre gargouille… Tu me prépares quelque chose ?';
    return 'Tu fais des bulles ? J’aimerais les attraper avec toi !';
  }
  function enter() {
    if(MimiBedtime.asleep()){previousHint='';completed=false;say(MimiBedtime.restingMessage(),'sleepy',false);return;}
    completed = false;
    previousHint = hint(MimiCare.state());
    say(previousHint,'welcome',false);
  }
  function applyMeter(button,percent,status,showPercent=false) {
    if (!button) return;
    button.querySelector('.need-fill').style.width = Math.max(0,Math.min(100,percent))+'%';
    button.querySelector('.need-state').textContent = showPercent ? status+' · '+percent+' %' : status;
    const caption = button.querySelector('.need-label').textContent;
    const action = button.querySelector('.need-action').textContent;
    button.setAttribute('aria-label',caption+', '+status+', jauge à '+Math.round(percent)+' %. '+action+' avec Mimi');
  }
  function refreshNeeds({speak=false}={}) {
    if(section!=='home')return;
    const state=MimiCare.state();
    const food=get('mimi-food-need'), book=get('mimi-review-need');
    applyMeter(food,state.hunger,state.hungerLabel);
    applyMeter(book,state.review,state.reviewLabel,true);
    const garden = MimiGarden.summary();
    const pot = document.querySelector('.room-pot');
    const stage = [garden.stage, garden.color, garden.flowers, prefs.pot].join('-');
    if (pot.dataset.stage !== stage) {
      pot.replaceChildren(MimiGarden.pot());
      pot.dataset.stage = stage;
    }
    const needs = {snack:state.wantsFood, review:state.wantsQuran, garden:garden.ready && [1,2].includes(garden.stage)};
    document.querySelectorAll('.mimi-room-object').forEach(button=>{
      button.classList.toggle('is-needed',needs[button.dataset.destination]);
    });
    const text=hint(state);
    if(speak && !MimiBedtime.asleep() && !MimiRoomPrayer.visible() && !round && (!completed || state.wantsQuran) && text!==previousHint) say(text,'welcome',false);
    previousHint=text;
  }
  function needCard({id,title,action,iconName,destination}) {
    const b=make('button',{class:'mimi-need-card need-'+destination,id,type:'button'});
    const art=make('span',{class:'need-art','aria-hidden':'true'});
    art.append(icon(iconName));
    const details=make('span',{class:'need-details'});
    const label=make('span',{class:'need-label'},title);
    const status=make('strong',{class:'need-state'});
    const meter=make('span',{class:'need-track','aria-hidden':'true'});
    meter.append(make('i',{class:'need-fill'}));
    details.append(label,status,meter);
    b.append(art,details,make('span',{class:'need-action'},action));
    b.onclick=()=>openSection(destination);
    return b;
  }
  function render(panel) {
    if(round){
      const game=make('div',{class:'mimi-game-menu'});
      game.append(make('p',{class:'game-instruction'},'Touche les quatre bulles dans la chambre, une par une.'));
      game.append(choose('Arrêter le jeu',()=>{
        stopPlay();say('On se retrouve dans ma chambre.','welcome',false);drawPanel();
        get('mimi-play')?.focus({preventScroll:true});
      }));
      panel.append(game);
      return;
    }
    if(MimiBedtime.asleep()) panel.append(MimiBedtime.wakeButton());
    const cards=make('div',{class:'mimi-needs'});
    cards.append(
      needCard({id:'mimi-food-need',title:'Faim',action:'Nourrir',iconName:'snack',destination:'snack'}),
      needCard({id:'mimi-review-need',title:'Coran',action:'Lire',iconName:'review',destination:'review'})
    );
    const playButton=make('button',{type:'button',id:'mimi-play',class:'mimi-play'});
    playButton.append(icon('bubbles'),document.createTextNode(completed?'Rejouer aux bulles':'Jouer aux bulles'));
    playButton.onclick=startPlay;
    panel.append(cards, MimiGarden.card(), playButton, MimiAlbum.card());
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
    document.querySelectorAll('.mimi-room-object').forEach(b=>b.hidden=!shown);
  }
  function leave() { if(round)stopPlay();completed=false; }
  function bind() {
    get('mimi-read-together').onclick=()=>openSection('review');
    document.querySelectorAll('.mimi-room-object').forEach(b=>b.onclick=()=>openSection(b.dataset.destination));
    document.addEventListener('mimi-garden-change',()=>refreshNeeds({speak:true}));
    document.addEventListener('mimi-care-change',()=>refreshNeeds({speak:true}));
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshNeeds({speak:true})});
    window.addEventListener('pageshow',()=>refreshNeeds({speak:true}));
    setInterval(()=>{if(!document.hidden)refreshNeeds({speak:true})},60000);
  }
  return {enter,render,leave,bind,updateObjects,readInvitation};
})();
