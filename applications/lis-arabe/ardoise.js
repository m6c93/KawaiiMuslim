/* One isolated letter per slate. Input and guide share the worksheet's
   768 × 768 coordinates, independent of screen size and pixel density. */
(() => {
  'use strict';
  const size=768;
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

  function feedback(result,model,lines) {
    if (!lines.length) return 'Trace la lettre avec ton doigt.';
    const cue=model.strokes[result.index]?.cue || '';
    const n=result.index+1;
    switch(result.error) {
      case 'reverse': return 'Trace le trait '+n+' dans l’autre sens. '+cue;
      case 'start': return 'Vérifie le départ du trait '+n+'. '+cue;
      case 'end': return 'Va jusqu’au bout du trait '+n+'. '+cue;
      case 'shape': return 'Reprends la forme du trait '+n+'. '+cue;
      case 'short': return 'Le trait '+n+' est trop court. Trace plus grand. '+cue;
      case 'extra': return 'Il y a un geste en trop. Annule le dernier trait.';
      case 'dotSize': return 'Pour un point, touche une fois puis lève le doigt.';
      case 'dotPlace': return 'Vérifie la place de chaque point. '+model.dotCue;
      case 'outside': return 'Reste dans le cadre. Essaie à nouveau.';
    }
    if (lines.length<model.strokes.length) return 'Il manque le trait '+(lines.length+1)+'. '+model.strokes[lines.length].cue;
    const count=result.pending.length;
    return (count===1?'Il manque un point. ':'Il manque '+count+' points. ')+model.dotCue;
  }

  function create(container,letterIndex,{change=()=>{}}={}) {
    const model=window.KMArabicStrokes[letterIndex];
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    canvas.className='km-ardoise';
    canvas.setAttribute('aria-label','Ardoise. Écris une lettre avec ton doigt, un stylet ou la souris.');
    container.replaceChildren(canvas);
    const ctx=canvas.getContext('2d');
    ctx.lineJoin=ctx.lineCap='round';
    const lines=[];
    let active=null, guided=false, locked=false;

    function disc([x,y],r,ink) {
      ctx.fillStyle=ink;
      ctx.beginPath();
      ctx.arc(x,y,r,0,Math.PI*2);
      ctx.fill();
    }
    function stroke(points,ink,width) {
      ctx.strokeStyle=ink;
      ctx.lineWidth=width;
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for(let i=1;i<points.length;i++) ctx.lineTo(...points[i]);
      ctx.stroke();
    }
    function showModel() {
      ctx.setLineDash([6,32]);
      for(const path of model.strokes) stroke(path.points,'#91afb2',14);
      ctx.setLineDash([]);
      for(const dot of model.dots) {
        disc(dot,23,'#8baeb0');
        disc(dot,15,'#fffdf4');
      }
      // Mark only the current stroke. The arrow follows the local tangent,
      // including when a closed loop ends where it started.
      const path=model.strokes[lines.length];
      if (!path) return;
      const p=path.points;
      const k=Math.min(6,p.length-1);
      const [x,y]=p[k];
      const [u,v]=p[k-2];
      const ink='#247260';
      disc(p[0],22,ink);
      disc(p[0],10,'#fffdf4');
      stroke(p.slice(0,k+1),ink,8);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(Math.atan2(y-v,x-u));
      stroke([[-23,-19],[0,0],[-23,19]],ink,11);
      ctx.restore();
    }

    function paint() {
      ctx.clearRect(0,0,size,size);
      ctx.setLineDash([12,15]);
      for(const y of [180,380]) stroke([[30,y],[738,y]],'#ead9d0',3);
      ctx.setLineDash([]);
      stroke([[30,575],[738,575]],'#d2e6df',4);
      if(guided) showModel();
      function draw(line) {
        const color=locked?'#226b57':'#533244';
        if(line.length===1) disc(line[0],17,color);
        else stroke(line,color,29);
      }
      for(const line of lines) draw(line);
      if(active) draw(active.points);
    }

    function addPoint(event) {
      const box=canvas.getBoundingClientRect();
      if(!box.width || !box.height)return;
      const clamp=v=>Math.max(0,Math.min(size,v));
      const point=[clamp((event.clientX-box.left)*size/box.width),clamp((event.clientY-box.top)*size/box.height)];
      const line=active.points;
      if(line.length<4096 && (!line.length || distance(line.at(-1),point)>=3)) line.push(point);
    }
    function cancel() {
      if(!active)return;
      const id=active.id;
      active=null;
      if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
    }
    function updated() {
      paint();
      change(lines.length>0);
    }
    canvas.onpointerdown=event=>{
      if(locked || active || event.button!==0 || !event.isPrimary || lines.length>=12)return;
      event.preventDefault();
      canvas.setPointerCapture(event.pointerId);
      active={id:event.pointerId,points:[]};
      addPoint(event);
      paint();
    };
    canvas.onpointermove=event=>{
      if(event.pointerId!==active?.id)return;
      for(const point of event.getCoalescedEvents?.() || []) addPoint(point);
      addPoint(event);
      paint();
    };
    canvas.onpointerup=event=>{
      if(event.pointerId!==active?.id)return;
      addPoint(event);
      if(active.points.length) lines.push(active.points);
      cancel();
      updated();
    };
    canvas.onpointercancel=canvas.onlostpointercapture=event=>{
      if(event.pointerId!==active?.id)return;
      cancel();
      paint();
    };
    canvas.oncontextmenu=event=>event.preventDefault();
    paint();

    return {
      check() {
        if(active)return {correct:false,message:'Lève le doigt pour terminer le trait.'};
        const result=window.KMArabicTrace.check(model,lines,!guided);
        if(result.complete)return {correct:true,message:'Bravo, le tracé est juste !'};
        return {correct:false,message:feedback(result,model,lines)};
      },
      undo() {
        if(locked)return;
        if(active)cancel();
        else lines.pop();
        updated();
      },
      clear() {
        if(locked)return;
        cancel();
        lines.length=0;
        updated();
      },
      guide() {
        if(locked)return;
        guided=true;
        paint();
      },
      lock() {
        cancel();
        locked=true;
        canvas.setAttribute('aria-disabled','true');
        paint();
      }
    };
  }
  window.KMArdoise={create};
})();
