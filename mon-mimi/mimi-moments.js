/* Small gestures and discoveries live only in the room. No streaks or missed-day debt. */
const MimiMoments=(()=>{
  const bird=get('bird'),view=bird.closest('.view');
  const gentle=matchMedia('(prefers-reduced-motion: reduce)');
  let finger=null,hold,feedback,roam,timer,hide,skip=false,tapAt=0;
  let message=null,original='',highlight=null,lastDay='',hintIndex=0;
  const eligible=()=>section==='home' && !document.hidden && !view.classList.contains('is-playing') &&
    !MimiBedtime.asleep() && !MimiRoomPrayer.visible() && view.dataset.intent!=='pray';
  const date=()=>{const t=new Date();return Math.floor(Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())/86400000)};
  const surprises=[
    ['Une marguerite pour toi !',0],['Regarde ce petit papillon !',4],
    ['J’ai trouvé un coquillage !',5],['Une étoile pour toi !',12],
    ['Tu as vu ce joli croissant de lune ?',7],['Un cœur tout doux !',8],['Une fleur de cerisier pour toi !',15]
  ];
  function surprise(){
    const today=date();
    if(lastDay===today)return null;
    lastDay=today;
    try{
      if(mimiStorage.getItem('room.surprise.v1')===String(today))return null;
      mimiStorage.setItem('room.surprise.v1',String(today));
    }catch{}
    return surprises[today%surprises.length];
  }
  function stopWalk(){
    clearTimeout(timer);
    roam?.cancel();roam=null;
    highlight?.classList.remove('mimi-discover');highlight=null;
    clearTimeout(hide);
    if(bird.dataset.exploring){
      delete bird.dataset.exploring;
      if(section==='home')drawSprite();
    }
  }
  function rest(){
    clearTimeout(feedback);clearTimeout(hold);
    delete bird.dataset.affection;
    if(message && get('say').textContent===message)get('say').textContent=original;
    message=null;finger=null;
  }
  function leave(){
    stopWalk();rest();skip=false;tapAt=0;
  }
  function react(kind){
    if(!eligible())return;
    stopWalk();rest();
    const gift=surprise();
    const lines={tickle:'Hi hi ! Ça chatouille !',hug:'Un grand câlin pour toi !',stroke:'J’aime tes petites caresses !'};
    const text=gift?.[0]||lines[kind];
    const face=kind==='tickle'?'happy':kind==='stroke'?'gentle':'hug';
    clearTimeout(hugTimer);hugTimer=null;
    original=get('say').textContent;
    message=text;get('say').textContent=text;
    bird.dataset.affection=face;
    get('mimi-room-gesture').hidden=true;delete bird.dataset.roomGesture;
    sparkle(true);
    if(gift)MimiArt.icon(document.querySelector('.effect canvas'),'pins',gift[1]);
    if(prefs.sound)MimiMailVoice.speak(text);
    drawSprite();
    if(!gentle.matches && kind==='tickle')bounce();
    feedback=setTimeout(()=>{
      rest();
      if(section==='home'){drawSprite();MimiRoom.resumeMotion();schedule();}
    },gift?2450:1650);
  }
  function schedule(){
    stopWalk();
    if(!eligible() || gentle.matches || !['fly','peek','play'].includes(view.dataset.intent))return;
    timer=setTimeout(()=>{
      if(!eligible() || finger || message || bird.dataset.travelTo || gentle.matches)return;
      const [target,line,dir]=[
        ['#room-window','Touche la fenêtre pour aller au jardin.',-1],
        ['.room-book','Touche le livre pour lire avec moi.',1],
        ['.room-pillow','Touche le coussin pour me coucher.',1]
      ][hintIndex++%3];
      const prop=view.querySelector(target);
      if(!prop?.getClientRects().length || !bird.animate)return;
      highlight=prop;
      prop.classList.add('mimi-discover');
      if(prefs.sound && hintIndex<=3)MimiMailVoice.speak(line);
      const shift=Math.min(bird.offsetWidth*.13,(view.offsetWidth-bird.offsetWidth)*.37);
      bird.dataset.exploring=dir<0?'left':'right';
      get('mimi-room-gesture').hidden=true;delete bird.dataset.roomGesture;
      drawSprite();
      roam=bird.animate([0,.25,.5,.75,1,1,1,.75,.5,.25,0].map((x,i)=>({
        translate:(dir*shift*x)+'px '+(i%2 && i!==5?-2.8:0)+'%',easing:i%2?'ease-in':'ease-out'
      })),{duration:2800});
      hide=setTimeout(()=>{stopWalk();MimiRoom.resumeMotion();},2900);
    },10200);
  }
  bird.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0 || !eligible())return;
    stopWalk();skip=false;
    const rect=bird.getBoundingClientRect();
    finger={id:e.pointerId,x:e.clientX,y:e.clientY,start:performance.now(),distance:0,limit:Math.max(28,rect.width*.2)};
    bird.setPointerCapture?.(e.pointerId);
    clearTimeout(hold);
    hold=setTimeout(()=>{if(finger){skip=true;react('hug');}},560);
  });
  bird.addEventListener('pointermove',e=>{
    if(!finger || e.pointerId!==finger.id)return;
    finger.distance+=Math.hypot(e.clientX-finger.x,e.clientY-finger.y);
    finger.x=e.clientX;finger.y=e.clientY;
    if(finger.distance>=finger.limit){
      skip=true;react(performance.now()-finger.start<190?'tickle':'stroke');
    }
  });
  function release(e){
    if(finger?.id===e.pointerId){clearTimeout(hold);finger=null;}
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])bird.addEventListener(name,release);
  bird.addEventListener('click',e=>{
    if(!eligible())return;
    e.stopImmediatePropagation();
    if(skip && e.detail){skip=false;return;}
    const now=performance.now();
    react(tapAt && now-tapAt<390?'tickle':'hug');tapAt=now;
  },true);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){leave();return;}
    if(section==='home'){drawSprite();schedule();}
  });
  gentle.addEventListener('change',schedule);
  return {leave,schedule};
})();
