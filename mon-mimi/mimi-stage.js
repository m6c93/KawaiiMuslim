/* One room, one row of actions. The wardrobe and the room share the same artwork. */
const MimiStage=(()=>{
  const app=get('app'), scene=get('scenery'), view=app.querySelector('.view');
  const buttons=[...app.querySelectorAll('button[data-section]')];
  let originButton, lastPage, lastSky;

  // Rounded stickers, with words kept outside the artwork for text scaling.
  const art={
    snack:`<path fill="#ff798c" d="M29 15C12 8 4 22 11 35c4 8 12 16 17 16s14-9 18-18c6-15-6-24-17-18Z"/>
      <path fill="#ed506f" stroke="none" d="M18 42Q37 45 45 23q4 11-13 25-6 5-14-6Z"/>
      <path fill="#8add9d" d="M27 15Q14 15 13 7q8-2 14 4 0-5 5-8 2 4 0 9 8-6 14-1-3 6-12 6l4 6q-8 1-11-6-3 5-9 4z"/>
      <path stroke="#fff4b7" stroke-width="3" d="m18 27 1 2m9-4v2m11-1-1 2m-14 6 1 2m8-3-1 2m-4 6v1"/>
      <path stroke="white" d="M12 24q0-3 2-4"/> `,
    dress:`<path fill="#ffa8c6" d="M21 7 11 11l-6 11 9 4 3-5v5L7 45q21 10 42 0L39 26v-5l3 5 9-4-6-11L35 7Z"/>
      <path fill="#fffbed" d="M21 7q7 5 14 0l4 3c-1 9-8 8-11 3-4 6-10 4-11-3Z"/>
      <path fill="none" stroke="#fff5df" stroke-width="4" d="M13 43q15 6 30 0"/>
      <path fill="#ff698f" d="m17 23 22 0v5H17z"/>
      <path fill="#ffcc5e" d="M28 25q-10-9-9 0t9 1q10 8 9-1t-9 0Z"/><circle fill="#fff6bb" cx="28" cy="25" r="3"/>
      <path d="m23 33-1 5m11-5 1 5" stroke="#d7638a"/> `,
    wash:`<path d="M13 25V11q0-10 9-5" fill="none"/><path fill="#90dbf6" d="m17 11 11 1q-2-12-11-1Z"/>
      <path fill="#f3feff" d="M10 28C3 20 17 14 20 20c4-8 13-7 15 1 9-7 16 5 10 10Z"/>
      <circle cx="40" cy="9" r="5" fill="#c4efff"/><circle cx="49" cy="17" r="3" fill="#fff"/>
      <path d="m16 44-2 5m26-5 2 5" stroke-width="5"/>
      <path d="M6 28q2 19 14 19h16q13 0 14-19Z" fill="#78cef4"/>
      <path d="M12 34q1 6 7 7" stroke="#e6fdff" stroke-width="3" fill="none"/>
      <rect x="3" y="25" width="50" height="7" rx="3.5" fill="#c3f2ff"/> `,
    review:`<path fill="#68c7ac" d="M10 12q0-5 5-5h28v40H15q-5 0-5-5Z"/>
      <path d="M13 11h29v32H13q-4 0-4-4V15q0-4 4-4Z" fill="#fff9db"/>
      <path fill="#5ed5ae" d="M12 15h34v36H14q-5 0-5-5V13Z"/>
      <path d="M15 16v34" fill="none"/><path d="M20 20h21v26H20z" stroke="#fff6c1" stroke-width="1.7" fill="none"/>
      <path fill="#ffd361" d="m30 23 4 5 5 5-5 4-4 6-4-6-5-4 5-5Z"/>
      <path fill="#ff8daf" d="M34 10h6v10l-3-2-3 2Z"/> `,
    games:`<path d="M27 18Q25 7 35 9t7-5" fill="none"/>
      <path fill="#c3acfa" d="M27 16c-6-4-16-5-19 6L4 40q0 11 9 6l9-10h12l9 10q10 5 9-6l-4-18c-3-11-13-10-19-6Z"/>
      <path d="M9 33 11 23q1-5 6-5" stroke="#fff7fc" fill="none" stroke-width="3"/>
      <path fill="#fffbeb" d="M16 21h5v5h5v5h-5v5h-5v-5h-5v-5h5Z"/>
      <circle cx="35" cy="29" r="3.6" fill="#ff91ad"/><circle cx="42" cy="23" r="3.6" fill="#ffda76"/> `
  };
  function sticker(name){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 56 56');
    svg.setAttribute('aria-hidden','true');
    svg.innerHTML=art[name];
    return svg;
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
    if(section==='dress'||prefs.sky!=='matin')return prefs.sky;
    try{if(JSON.parse(mimiStorage.getItem(dressingStorage)||'{}')?.sky)return prefs.sky;}catch{}
    const h=new Date().getHours();
    return h>=20||h<6?'nuit':h>=17?'soir':'matin';
  }
  function draw(tone){
    const area=app.getBoundingClientRect(),box=view.getBoundingClientRect();
    if(!box.width||!box.height)return;
    const unit=box.width/320, h=box.height/unit;
    const x0=Math.round((box.left-area.left)/unit), y0=Math.round((box.top-area.top)/unit);
    const width=Math.ceil(area.width/unit), height=Math.ceil(area.height/unit);
    if(width>4096||height>4096)return;
    if(scene.width!==width)scene.width=width;
    if(scene.height!==height)scene.height=height;
    const ctx=scene.getContext('2d');
    ctx.setTransform(1,0,0,1,0,0);
    ctx.imageSmoothingEnabled=false;
    const floorY=Math.round(h*.68);
    // Keep windows, books and props square in both orientations. Only the wall
    // and floor repeat outside the playable area, including behind the safe areas.
    function tile(fromY,rows,origin){
      const texture=make('canvas',{width:320,height:rows});
      const t=texture.getContext('2d');
      t.drawImage(scene,x0,fromY,320,rows,0,0,320,rows);
      ctx.setTransform(1,0,0,1,x0,origin);
      ctx.fillStyle=ctx.createPattern(texture,'repeat');
      ctx.fillRect(-x0,origin===y0?-y0:0,width,height);
    }
    const tall=Math.min(1,Math.max(0,(h-206)/220));
    const places={
      garland:[160,0,0,1+tall*.35], window:[60,56,.26,1+tall*.18],
      shelf:[262,38,.19,1+tall*.19], props:[55,140,.68,1],
      stool:[281,124,.602,1],rug:[160,170,.824,1+tall*.22]
    };
    function furnish(name){
      if(name==='garland')tile(y0,132,y0);
      if(name==='floor'){
        ctx.setTransform(1,0,0,1,x0,y0+floorY-141);
        return;
      }
      const [x,y,ratio,scale]=places[name];
      ctx.setTransform(scale,0,0,scale,x0+Math.round(x*(1-scale)),y0+Math.round(h*ratio-y*scale));
    }
    function floorboards(){
      const start=y0+floorY;
      tile(start,65,start);
      // Continue the skirting board into the sides of a wide room.
      for(const [x,w] of [[0,x0],[x0+320,width-x0-320]]){
        if(w>0)ctx.drawImage(scene,x0,start-8,1,8,x-x0,-8,w,8);
      }
    }
    ctx.translate(x0,y0);
    paintRoom(ctx,tone,{furnish,floorboards});
    lastSky=tone;
    app.dataset.sky=tone;
  }
  function bind(){
    for(const button of buttons){
      const target=button.dataset.section;
      if(art[target])button.prepend(sticker(target));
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
  return {bind,draw,sky,navigate,syncPanel,origin};
})();
