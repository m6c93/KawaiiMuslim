// Coordinate the character, hand-held props and the catch in the boat's SVG space.
(() => {
  'use strict';
  const radians = Math.PI / 180;
  const smooth = t => t<=0 ? 0 : t>=1 ? 1 : t*t*(3-2*t);
  const arc = (t,a,b,c,d) => smooth((t-a)/(b-a)) - smooth((t-c)/(d-c));
  const spin = (angle,x,y) => `rotate(${angle} ${x} ${y})`;
  const shift = (x,y) => `translate(${x} ${y})`;
  const turn = (x,y,angle,cx,cy) => [
    cx+(x-cx)*Math.cos(angle*radians)-(y-cy)*Math.sin(angle*radians),
    cy+(x-cx)*Math.sin(angle*radians)+(y-cy)*Math.cos(angle*radians)
  ];
  const reduced = () => document.documentElement.classList.contains('motion-reduced') ||
    matchMedia('(prefers-reduced-motion: reduce)').matches;

  function rig(scene) {
    const parts = {};
    for (const element of scene.querySelectorAll('.lag-art [class]')) {
      parts[element.getAttribute('class').slice(4)] = element;
    }
    const canes = scene.querySelectorAll('.lag-cane');
    const net = scene.querySelector('.lag-net');
    const fishing = !!net;
    const set = (key,value) => parts[key].setAttribute('transform',value);
    const started = performance.now();
    let voice=-Infinity, caught=0, noticed=-Infinity, retry=-Infinity;
    let focus=.5, glance=.5, last=started, frameId=0;
    const controller = new AbortController();
    const on = (target,event,fn) => target.addEventListener(event,fn,{signal:controller.signal});

    // Keep the wingtip attached to the handle while the elbow folds and unfolds.
    function reach(x,y,X,Y) {
      const dir = fishing?1:-1;
      const wrist=X-6*dir;
      const elbow=(x+wrist)/2;
      const bend=Math.max(y+9,Y+6);
      parts.reach.setAttribute('d',
        `M${x-dir*6} ${y-7} Q${elbow} ${y-5} ${wrist} ${Y-7} L${X} ${Y+5}
         Q${elbow} ${bend+8} ${x} ${y+12} Q${x-16*dir} ${y+9} ${x-dir*6} ${y-7}Z`);
      parts.coverts.setAttribute('d',
        `M${x-dir*6} ${y-6} Q${elbow} ${y-4} ${wrist} ${Y-6} L${X} ${Y+3}
         Q${elbow} ${bend+3} ${elbow} ${bend-3} Q${x-dir*10} ${y+16} ${x-dir*6} ${y-6}Z`);
      set('grip',shift(X,Y)+(fishing?'':' scale(-1 1)'));
    }

    function expression(time, tilt, turnRight, dx, dy, joy, mouth) {
      // Turn the face inside the scarf. The neck remains anchored to the body.
      set('head',spin(tilt,426,660));
      set('face',shift(563,0)+` scale(${1-.14*turnRight} 1)`+shift(-563,0));
      set('look',shift(dx,dy));
      const blink=arc(time%4.3,2.52,2.61,2.635,2.74);
      set('eyes',shift(435,567)+' rotate(-14) scale(1 '+(1-.94*blink)+') rotate(14) '+shift(-435,-567));
      parts.eyes.setAttribute('visibility',joy?'hidden':'visible');
      parts.joy.setAttribute('visibility',joy?'visible':'hidden');
      set('jaw',shift(451,601)+' rotate(-12) scale(1 '+(.2+.8*mouth)+') rotate(12) '+shift(-451,-601));
    }

    function teach(t,speech,mouth) {
      const demo=arc(t%7.5,.4,1.08,2.24,2.98);
      const point=Math.max(demo,arc(speech,0,.32,1.16,1.68));
      const accent=arc(speech,0,.13,.17,.41);
      const lean=point*6;
      set('torso',spin(lean,84,165));
      const steering=26*Math.sin(1.63*t)-11*point;
      set('wheel',spin(steering,48,147));
      reach(70+lean*.5,138,...turn(48,121,steering,48,147));
      // First look at the sail, then extend the flight feathers past the mast.
      set('point',shift(107+lean*.55,135-5*point)+` rotate(${37-48*point+13*accent}) scale(${.55+.60*point-.16*accent} ${.78+.22*point})`);
      const turnTo=Math.max(point,arc(speech,0,.17,1.3,1.68));
      expression(t,2+13*turnTo+2*Math.sin(t*2.7),turnTo,
        -3+10*turnTo,-3*turnTo,false,Math.max(.26+.17*point,mouth));
    }

    function haul(t,elapsed,mouth,still) {
      const done=elapsed>=0;
      const dip = arc(elapsed,0,.36,.63,.94);
      const lift = smooth((elapsed-.64)/.48);
      const settle = smooth((elapsed-1.11)/.47);
      const effort = arc(elapsed,.61,.89,1,1.32);
      const happy=elapsed>1.02 && elapsed<1.78;
      const sway=done?0:Math.sin(2.15*t);
      const angle=1.6*sway+7*dip-12*lift+5*settle;
      const lean=3+2*sway+7*dip-12*lift+6*settle;
      set('torso',spin(lean,101,165));
      set('rod',spin(angle,151,133));
      const bend=8+dip*12+16*effort;
      for (const cane of canes) cane.setAttribute('d',`M151 133Q239 ${bend} 340 66`);
      const [x,y]=turn(340,66,angle,151,133);
      const swing=2*sway+7*effort-4*arc(elapsed,1,1.2,1.24,1.6);
      // The line meets the same moving hook at both ends, even as the cane flexes.
      parts.line.setAttribute('d',`M${x} ${y}l${swing} 22`);
      set('basket',shift(x-340+swing,y-66));
      if (done) {
        net.style.transform=`translate(${.8*(x-340+swing)/126*100}%,${(18+.8*(y-66))/142*100}%)`;
      }
      const winding=done?-540*smooth((elapsed-.52)/.91):30*sway;
      set('winder',spin(winding,142,147));
      const [X,Y]=turn(133,147,winding,142,147);
      reach(85+lean*.6,135,...turn(X,Y,angle,151,133));
      const q=arc(t-retry,0,.17,.42,.85);
      const look=done?glance+(1-glance)*smooth(elapsed/.77):glance;
      const tilt=still?23:22+lean+7*(1-look)-7*q-11*lift;
      expression(t,tilt,.13+.74*look,-10+18*look,5-6*lift,happy,
        Math.max(mouth,happy?1:.13+.57*lift));
    }

    function draw(now) {
      if (!scene.isConnected) return;
      const still=reduced();
      const elapsed=(now-started)/1000;
      const t=still?0:elapsed;
      const speech=still?100:(now-voice)/1000;
      const mouth=arc(speech,0,.14,.26,.4)+.94*arc(speech,.38,.55,.72,1.09);
      if (fishing) {
        const tracking=now-noticed<1300;
        const aim=tracking?focus:.5+.44*Math.sin(t*1.6);
        glance=still ? .5 : glance+(aim-glance)*(1-Math.exp(-Math.max(0,now-last)/93));
        haul(t,!caught?-1:still?5:(now-caught)/1000,mouth,still);
      } else {
        teach(still?1.42:t,speech,mouth);
      }
      last=now;
    }

    function loop(now) {
      if (!scene.isConnected || document.hidden || reduced()) return;
      if (now-last>=30) draw(now);
      frameId=requestAnimationFrame(loop);
    }
    function resume() {
      cancelAnimationFrame(frameId);
      draw(performance.now());
      if (!document.hidden && !reduced()) frameId=requestAnimationFrame(loop);
    }
    on(document.getElementById('pronunciationAudio'),'playing',()=>{voice=performance.now()});
    if (fishing) {
      function follow(e) {
        if (caught>0 || reduced()) return;
        const {left,width}=scene.getBoundingClientRect();
        focus=Math.min(1,Math.max(0,(e.clientX-left)/width));
        noticed=performance.now();
      }
      on(scene,'pointerdown',follow);
      on(scene,'pointermove',follow);
      on(scene,'lag-miss',()=>{retry=(performance.now()-started)/1000});
      on(scene,'lag-catch',e=>{
        focus=e.detail;
        noticed=caught=performance.now();
        if (reduced()) draw(caught);
      });
    }
    on(document,'visibilitychange',resume);
    const observer=new MutationObserver(changes=>{
      if (changes.some(c=>(c.oldValue||'').includes('motion-reduced')!==document.documentElement.classList.contains('motion-reduced'))) resume();
    });
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['class'],attributeOldValue:true});
    resume();
    return ()=>{controller.abort();observer.disconnect();cancelAnimationFrame(frameId)};
  }
  let dispose;
  function refresh() {
    dispose?.();
    const scene=document.querySelector('.lag-scene');
    dispose=scene?rig(scene):null;
  }
  window.addEventListener('km-arabic-view',refresh);
  window.addEventListener('DOMContentLoaded',refresh);
})();
