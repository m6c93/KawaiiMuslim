'use strict';
/* Each move is drawn in the same paper coordinates as the zoomable canvas.
   A blank exercise has its own draft and never paints a guide under the ink. */
window.createArabicBoard=function({canvas,feedback,coach,advance,save,requestedReview}){
  const geometry=window.KMArabicTrace;
  const ctx=canvas.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let letter, model, memory, lines=[], helped=false, completed=false, animation=0;
  let undo=[];
  const cancel=()=>{ cancelAnimationFrame(animation);animation=0; };
  const progress=()=>geometry.check(model,lines,memory);

  function line(points,color,width,dashed=false){
    ctx.save();
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.lineJoin='round';
    ctx.lineCap='round';
    if(dashed)ctx.setLineDash([14,18]);
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for(const point of points.slice(1))ctx.lineTo(...point);
    ctx.stroke();
    ctx.restore();
  }

  function disc(point,radius,color){
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.arc(...point,radius,0,Math.PI*2);
    ctx.fill();
  }

  function drawPaper(){
    ctx.fillStyle='#fffcf6';
    ctx.fillRect(0,0,768,768);
    for(let y=64;y<768;y+=64)line([[0,y],[768,y]],'#dfece7',2);
    line([[0,576],[768,576]],'#a8cfbf',4);
  }

  function arrow(points){
    const from=points[0], to=points[Math.min(5,points.length-1)];
    const angle=Math.atan2(to[1]-from[1],to[0]-from[0]);
    ctx.save();
    ctx.translate(...to);
    ctx.rotate(angle);
    line([[-17,-14],[0,0],[-17,14]],'#296956',9);
    ctx.restore();
  }

  function accent(active){
    disc(active,35,'#f5fff9');
    disc(active,29,'#3c9279');
    disc(active,12,'white');
  }

  function paint(cursor){
    drawPaper();
    if(!memory){
      const step=progress();
      model.strokes.forEach(({points},i)=>{
        line(points,i===step.index?'#c9e8dc':'#f1dee4',53);
        line(points,i===step.index?'#62a78e':'#c999ac',5,true);
      });
      for(const point of model.dots)disc(point,24,'#edc9d5');
      const current=model.strokes[step.index];
      if(current){
        accent(current.points[0]);
        arrow(current.points);
        if(cursor!==undefined){
          line(current.points.slice(0,cursor+1),'#4c987d',16);
          accent(current.points[cursor]);
        }
      }else if(!step.complete){
        for(const target of step.pending)accent(target);
      }
    }
    const color=completed?'#297659':'#884666';
    for(const points of lines){
      if(points.length===1 || points.every(p=>Math.hypot(p[0]-points[0][0],p[1]-points[0][1])<24)){
        disc(points[0],21,color);
      }else{
        line(points,color,20);
      }
    }
  }

  function demo(){
    cancel();
    if(memory || completed)return;
    const step=progress();
    const points=model.strokes[step.index]?.points;
    if(!points || reduced.matches){paint();return;}
    const duration=Math.max(850,points.length*27);
    const start=performance.now();
    function frame(now){
      const t=Math.max(0,(now-start)/duration);
      if(t>=1){animation=0;paint();return;}
      paint(Math.floor(t*points.length));
      animation=requestAnimationFrame(frame);
    }
    animation=requestAnimationFrame(frame);
  }

  function status(message,tone='guide'){
    feedback.textContent=message;
    feedback.dataset.tone=tone;
    coach.dataset.mood=tone;
    coach.src=tone==='done'?'../mon-mimi/happy.webp':'../mon-mimi/welcome.webp';
  }

  function prompt(){
    if(completed){
      status(memory?(helped?'Tu as corrigé le tracé !':'Tu as écrit la lettre de mémoire !'):'C’est le bon geste !','done');
      return;
    }
    if(memory){
      status(lines.length?'Ajoute les points si la lettre en a.':'Écris la lettre, puis touche « Vérifier ».');
      return;
    }
    const step=progress(), stroke=model.strokes[step.index];
    if(stroke)status(stroke.cue);
    else if(step.pending.length===model.dots.length)status(model.dotCue);
    else status(step.pending.length===1?'Encore un point.':'Encore deux points.');
  }

  function refresh(){
    cancel();
    paint();
    prompt();
    advance({completed,canCheck:memory && lines.length>0,canUndo:undo.length>0});
  }

  function correction(result){
    const gesture=model.strokes[result.index]?.cue || '';
    const guide=memory?'Recommence le geste.':'Pars du rond vert.';
    switch(result.error){
      case 'start': return guide+' '+gesture;
      case 'reverse': return 'Dans l’autre sens ! '+gesture;
      case 'end': return 'Va jusqu’au bout. '+gesture;
      case 'short': return 'Trace un peu plus grand. '+gesture;
      case 'dotSize': return 'Pour un point, touche une seule fois.';
      case 'dotPlace': return memory?'Annule les points mal placés. '+model.dotCue:model.dotCue+' Vérifie sa place.';
      case 'extra': return model.dots.length?'Il y a une marque en trop. '+model.dotCue:'Cette lettre n’a pas de point.';
      case 'outside': return 'Garde le doigt dans le cahier.';
      case 'shape': return 'Suis bien la forme. '+gesture;
      default:
        if(result.pending?.length===1 && result.pending.length<model.dots.length)return 'Il manque un point.';
        return gesture || model.dotCue;
    }
  }

  function remember(){
    undo.push({lines,helped});
    if(undo.length>12)undo.shift();
  }

  function accept(points){
    if(completed)return;
    const next=[...lines,points];
    if(!memory || !geometry.validLines(next)){
      const result=geometry.check(model,next,memory);
      if(result.error){
        status(correction(result),'retry');
        requestedReview();
        paint();
        return;
      }
    }
    remember();
    lines=next;
    completed=!memory && progress().complete;
    refresh();
    save();
  }

  function checkMemory(){
    if(!memory || !lines.length)return;
    const result=progress();
    if(!result.complete){
      helped=true;
      const closest=KMArabicJourney.siblings(letter,KMArabicStrokes.length)
        .find(i=>geometry.check(KMArabicStrokes[i],lines,true).complete);
      const note=closest===undefined?'':'Tu as tracé '+KMArabicJourney.LETTERS[closest][1]+'. ';
      status(note+correction(result),'retry');
      requestedReview();
      save();
      return;
    }
    completed=true;
    refresh();
    save();
  }

  function reset(){
    remember();
    lines=[];
    completed=false;
    helped=false;
    refresh();
    save();
  }

  function undoMove(){
    const previous=undo.pop();
    if(!previous)return;
    lines=previous.lines;
    helped=helped || previous.helped;
    completed=!memory && progress().complete;
    refresh();
    save();
  }

  function init(i,solo,stored){
    letter=i;
    model=KMArabicStrokes[i];
    memory=solo;
    undo=[];
    lines=geometry.validLines(stored?.lines)?stored.lines:[];
    if(!memory && progress().error)lines=[];
    helped=!!stored?.helped;
    completed=progress().complete && (!memory || !!stored?.completed);
    // A resumed attempt remains editable, even when the previous pen strokes
    // have already been saved. A finished exercise starts with clean paper.
    if(completed && stored.submitted){lines=[];completed=false;helped=false;}
    for(let i=0;i<lines.length;i++)undo.push({lines:lines.slice(0,i),helped});
    refresh();
    demo();
  }

  const snapshot=()=>({lines,helped,completed});
  return {init,cancel,paint,accept,checkMemory,reset,undo:undoMove,demo,snapshot};
};
