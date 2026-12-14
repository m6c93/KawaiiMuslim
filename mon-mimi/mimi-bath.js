/* A bath is a short play activity, with no timer, points or new care debt. */
const MimiBath=(()=>{
  let phase, strokes, drag, foam, tool, ghost, suppressClick=false;
  const bird=get('bird');
  const shapes={
    soap:`<g transform="rotate(-12 36 28)"><rect x="7" y="12" width="57" height="38" rx="13" fill="#ec9a48"/><rect x="7" y="7" width="57" height="34" rx="12" fill="#ffda69"/><path d="M13 21q0-9 10-9" stroke="#fff9cd" fill="none" stroke-width="4"/><g fill="#e99a46" stroke="none"><circle cx="24" cy="27" r="4"/><circle cx="39" cy="15" r="3"/><circle cx="52" cy="30" r="5"/><circle cx="36" cy="32" r="2"/></g></g><g fill="#ecffff"><circle cx="58" cy="8" r="6"/><circle cx="47" cy="13" r="4"/></g>`,
    rinse:`<path d="M59 46V19q0-19-24-11" stroke="#695065" stroke-width="11" fill="none"/><path d="M59 46V19q0-19-24-11" stroke="#a9ebee" stroke-width="6" fill="none"/><path d="M14 24q10-26 30-10l2 7-30 9Z" fill="#73cfeb"/><path stroke="#389dcb" stroke-width="4" d="m18 38-1 6m12-9 1 11m9-14 3 6M16 51v1m28-7v1"/>`
  };
  function picture(){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 72 56');
    svg.setAttribute('aria-hidden','true');
    svg.innerHTML=shapes[phase];
    return svg;
  }
  function stop(){
    ghost?.remove();ghost=null;drag=null;
    tool?.classList.remove('in-hand');
  }
  function leave(){
    stop();foam?.remove();foam=null;
    phase=null;tool=null;
  }
  function open(){
    phase='soap';strokes=0;suppressClick=false;
    foam=make('span',{class:'bath-foam','aria-hidden':'true'});
    bird.append(foam);
    say('Frotte-moi avec l’éponge !','welcome',false);
  }
  function rub(){
    if(section!=='wash'||phase==='done')return;
    if(phase==='rinse'){
      phase='done';stop();foam.replaceChildren();
      MimiCare.completeBath();
      say('Merci ! Ça sent bon !','happy');sparkle();chime([659,784,988]);drawPanel();
      get('bath-done').focus({preventScroll:true});return;
    }
    const [x,y]=[[25,63],[65,58],[39,18]][strokes++];
    const patch=make('span',{class:'suds'});
    patch.style.left=x+'%';patch.style.top=y+'%';
    foam.append(patch);
    chime([540+strokes*80]);
    if(strokes===3){
      phase='rinse';stop();
      say('Et maintenant, on rince !','gentle',false);
      drawPanel();tool.focus({preventScroll:true});
    }else{
      get('bath-steps').children[strokes-1].classList.add('filled');
      get('bath-steps').setAttribute('aria-label',strokes+' sur 3');
    }
  }
  function tap(event){
    if(phase==='done'){sparkle(true);bounce();return;}
    if(event.detail && suppressClick){suppressClick=false;return;}
    rub();
  }
  function start(e){
    if(section!=='wash'||phase==='done'||!e.isPrimary||e.button!==0||drag)return;
    suppressClick=false;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,distance:0};
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }
  function move(e){
    if(!drag||drag.id!==e.pointerId)return;
    const x=e.clientX,y=e.clientY;
    const delta=Math.hypot(x-drag.x,y-drag.y);
    if(!ghost){
      if(delta<7)return;
      suppressClick=true;
      ghost=picture();ghost.classList.add('bath-ghost');
      document.body.append(ghost);tool.classList.add('in-hand');
    }
    ghost.style.left=x+'px';ghost.style.top=y+'px';
    drag.x=x;drag.y=y;
    const box=bird.getBoundingClientRect();
    const inside=x>=box.left-6 && x<=box.right+6 && y>=box.top-6 && y<=box.bottom+6;
    if(!inside){drag.distance=0;drag.inside=false;return;}
    drag.distance+=delta;
    if(!drag.inside||drag.distance>Math.min(box.width,box.height)*.24){
      drag.inside=true;drag.distance=0;rub();
    }
  }
  function track(target){
    target.addEventListener('pointerdown',start);
    target.addEventListener('pointermove',move);
    for(const name of ['pointerup','pointercancel','lostpointercapture']){
      target.addEventListener(name,e=>{if(e.pointerId===drag?.id)stop();});
    }
  }
  track(bird);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  function render(panel){
    if(phase==='done'){
      bird.setAttribute('aria-label','Caresser '+MimiNames.bird());
      const done=choose('Fini !',returnToRoom,true);
      done.id='bath-done';panel.append(done);return;
    }
    const label=phase==='soap'?'Frotter':'Rincer';
    bird.setAttribute('aria-label',label+' '+MimiNames.bird());
    tool=make('button',{id:'bath-tool',type:'button'});
    tool.append(picture(),make('span',{},label));
    if(phase==='soap'){
      const steps=make('span',{id:'bath-steps',role:'img','aria-label':strokes+' sur 3'});
      for(let i=0;i<3;i++)steps.append(make('i',{class:i<strokes?'filled':''}));
      tool.append(steps);
    }
    track(tool);tool.onclick=tap;panel.append(tool);
  }
  return {open,render,leave,tap};
})();
