/* Move the companion to the actual furniture in its current room. */
const MimiRoomTravel = (() => {
  let trip=null;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');

  function clear(){
    if(!trip)return;
    const {bird,animation,resize,frame}=trip;
    trip=null;
    cancelAnimationFrame(frame);
    animation?.cancel();
    resize?.disconnect();
    delete bird.dataset.travelTo;
    delete bird.dataset.travelPhase;
    delete bird.dataset.travelResting;
    bird.style.removeProperty('--mimi-travel-left');
    bird.style.removeProperty('--mimi-travel-bottom');
  }

  function furnitureBox(button,room){
    const box=button.getBoundingClientRect();
    if(box.width && box.height)return box;
    // The sleep panel hides the room's controls while its cushion stays in the scene.
    const style=getComputedStyle(button);
    const pixels=(value,span)=>parseFloat(value)*(value.endsWith('%')?span/100:1);
    const width=Math.max(pixels(style.width,room.width),pixels(style.minWidth,room.width));
    const height=Math.max(pixels(style.height,room.height),pixels(style.minHeight,room.height));
    const center=room.left+pixels(style.left,room.width);
    return {left:center-width/2,right:center+width/2,bottom:room.bottom-pixels(style.bottom,room.height),width,height};
  }

  function place(route){
    const {bird,view,button,destination}=route;
    const room=view.getBoundingClientRect();
    if(!room.width || !room.height)return false;
    const box=furnitureBox(button,room);
    const width=bird.offsetWidth,height=bird.offsetHeight,art=Math.min(width,height);
    if(!width || !height || !Number.isFinite(box.bottom))return false;
    const bedtime=destination==='sleep';
    const center=bedtime ? box.left+box.width/2 : box.right+art*.25;
    // The original illustrations have transparent padding below the feet or sleeping pillow.
    const padding=bedtime && route.species==='Oiseau' ? .145 : .075;
    const left=Math.max(0,Math.min(room.width-width,center-room.left-width/2));
    const bottom=Math.max(0,room.bottom-box.bottom+box.height*.16-art*padding);
    bird.style.setProperty('--mimi-travel-left',left/room.width*100+'%');
    bird.style.setProperty('--mimi-travel-bottom',bottom/room.height*100+'%');
    return true;
  }

  function finish(route){
    if(trip!==route || document.hidden || route.bird.dataset.travelPhase==='arrived')return;
    if(route.view.classList.contains('is-playing') || route.view.dataset.intent==='pray'){
      clear();return;
    }
    const arrived=route.onArrive;
    route.onArrive=null;
    route.bird.dataset.travelPhase='arrived';
    route.animation?.cancel();
    route.animation=null;
    arrived?.();
  }

  function start(route){
    if(trip!==route || route.started || document.hidden || !place(route))return;
    route.started=true;
    const {bird,original,view}=route;
    const room=view.getBoundingClientRect(),end=bird.getBoundingClientRect();
    const dx=(room.left+original.x*room.width-end.left)/end.width*100;
    const dy=(room.top+original.y*room.height-end.top)/end.height*100;
    if(route.instant || reduced.matches || !bird.animate || Math.hypot(dx,dy)<2){
      finish(route);return;
    }
    const flight=route.species==='Oiseau';
    // Feathered companions bound; cats and dogs keep their steps close to the floor.
    const heights=flight ? [0,-5,0,-8,0,-4,0] : [0,-1.7,0,-2.2,0,-1.3,0];
    const frames=heights.map((lift,index)=>{
      const progress=index/(heights.length-1);
      return {offset:progress,translate:(dx*(1-progress))+'% '+(dy*(1-progress)+lift)+'%',
        easing:index%2===0?'ease-out':'ease-in'};
    });
    route.animation=bird.animate(frames,{delay:180,duration:1550,fill:'both'});
    route.animation.onfinish=()=>finish(route);
  }

  function go(destination,onArrive,instant=false){
    if(destination!=='sleep' && destination!=='snack'){clear();return;}
    if(trip?.destination===destination){
      if(instant){
        trip.instant=true;
        trip.onArrive=null;
        trip.bird.dataset.travelResting='';
        place(trip);
        if(trip.started)finish(trip);
      }
      return;
    }
    const bird=document.getElementById('bird'),view=bird.closest('.view');
    const before=bird.getBoundingClientRect(),room=view.getBoundingClientRect();
    const original={x:room.width?(before.left-room.left)/room.width:.3,y:room.height?(before.top-room.top)/room.height:.22};
    clear();
    const button=view.querySelector(destination==='sleep'?'.room-pillow':'.room-snack');
    const species=KMCompanion.forms[prefs.companion]?.species || 'Oiseau';
    const route={bird,view,button,species,destination,onArrive,original,instant,started:false};
    trip=route;
    bird.dataset.travelTo=destination;
    bird.dataset.travelPhase='moving';
    if(room.width && room.height){
      bird.style.setProperty('--mimi-travel-left',original.x*100+'%');
      bird.style.setProperty('--mimi-travel-bottom',(room.bottom-before.bottom)/room.height*100+'%');
    }
    if(instant)bird.dataset.travelResting='';
    route.frame=requestAnimationFrame(()=>start(route));
    if('ResizeObserver' in window){
      route.resize=new ResizeObserver(()=>{
        if(trip===route){ if(route.started)place(route);else start(route); }
      });
      route.resize.observe(view);
      route.resize.observe(button);
    }
  }

  document.addEventListener('visibilitychange',()=>{
    if(!trip)return;
    if(document.hidden){trip.animation?.pause();return;}
    if(!trip.started)start(trip);
    else if(reduced.matches || trip.instant)finish(trip);
    else if(trip.animation?.playState==='paused')trip.animation.play();
  });
  reduced.addEventListener('change',()=>{
    if(reduced.matches && trip?.started)finish(trip);
  });
  return {go,clear,rest:()=>go('sleep',null,true)};
})();
