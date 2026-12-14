/* One room, one row of actions. The wardrobe and the room share the same artwork. */
const MimiStage=(()=>{
  const app=get('app'), scene=get('scenery'), view=app.querySelector('.view');
  const buttons=[...app.querySelectorAll('button[data-section]')];
  let originButton, lastPage, lastSky;

  const art={snack:0,dress:1,wash:13,review:2,games:3};
  function level(id,value,label){
    const button=get(id);
    button.style.setProperty('--level',value+'%');
    button.setAttribute('aria-label',label+', '+value+' sur 100');
  }
  function updateLevels(state){
    level('mimi-food-need',state.fullness,'Manger · '+state.hungerLabel+' · Satiété');
    level('mimi-wash',state.cleanliness,'Laver · Propreté');
    level('mimi-review-need',state.review,'Coran · '+(state.wantsQuran?'Envie de lire':'Lire ensemble'));
    level('mimi-games',state.fun,'Jouer · Amusement');
  }
  function sticker(name){
    return MimiArt.icon(make('canvas',{class:'activity-icon','aria-hidden':'true'}),'icons',art[name]);
  }
  function navigate(atHome){
    const page=app.dataset.activity;
    const active=['game','scarf'].includes(page)?'games':page;
    buttons.forEach(b=>b.setAttribute('aria-expanded',String(active===b.dataset.section)));
    const drawer=get('drawer');
    drawer.hidden=atHome;
    if(lastPage!==page){
      get('panel').scrollTop=0;
      if(!atHome && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        drawer.animate?.([{opacity:.55,translate:'0 16px'},{opacity:1,translate:'0 0'}],{duration:190,easing:'ease-out'});
      lastPage=page;
    }
  }
  function syncPanel(heading){
    const title=get('sheet-label');
    title.textContent=app.dataset.activity==='game'?(view.classList.contains('is-peeking')?'Coucou-caché':'Bulles'):heading.textContent;
    if(section!=='home')get('panel').scrollTop=0;
  }
  function sky(){
    if((section==='home'||section==='sleep'||section==='more') && MimiBedtime.asleep())return 'nuit';
    // An explicitly selected sky always wins, including a saved morning sky.
    if(section==='dress')return visibleStyle('sky');
    if(prefs.sky!=='matin')return prefs.sky;
    try{if(JSON.parse(mimiStorage.getItem(dressingStorage)||'{}')?.sky)return prefs.sky;}catch{}
    const h=new Date().getHours();
    return h>=20||h<6?'nuit':h>=17?'soir':'matin';
  }
  function draw(tone){
    MimiScenery.draw(scene,view.getBoundingClientRect(),app.getBoundingClientRect(),tone,roomLook());
    lastSky=tone;
    app.dataset.sky=tone;
  }
  function bind(){
    for(const button of buttons){
      const target=button.dataset.section;
      if(Object.hasOwn(art,target))button.prepend(sticker(target));
      button.setAttribute('aria-controls','drawer');
      button.onclick=()=>{
        if(button.getAttribute('aria-expanded')==='true'){returnToRoom();return;}
        originButton=button;
        if(target==='dress')MimiDressing.open('mimi');
        else openSection(target);
      };
    }
    view.addEventListener('click',event=>{
      if(app.dataset.activity==='home')originButton=event.target.closest('button');
    },true);
    get('mimi-room-action').addEventListener('click',()=>originButton=get('mimi-room-action'),true);
    get('room-window').onclick=()=>openSection('garden');
    get('room-rug').onclick=()=>openSection('pray');
    const panel=get('panel');
    panel.addEventListener('focusin',event=>{
      const item=event.target;
      const rect=item.getBoundingClientRect(),box=panel.getBoundingClientRect();
      if(rect.height<=box.height && (rect.top<box.top || rect.bottom>box.bottom))
        item.scrollIntoView({block:'nearest'});
    });
    const resize=()=>draw(sky());
    const observer=new ResizeObserver(resize);
    observer.observe(app);observer.observe(view);observer.observe(get('drawer'));
    function checkTime(){if(!document.hidden && sky()!==lastSky)drawRoom();}
    document.addEventListener('visibilitychange',checkTime);
    setInterval(checkTime,60000);
  }
  function origin(){
    const target=originButton;
    originButton=null;
    return target?.isConnected && !target.disabled && target.getClientRects().length?target:null;
  }
  return {bind,draw,sky,navigate,syncPanel,origin,updateLevels};
})();
