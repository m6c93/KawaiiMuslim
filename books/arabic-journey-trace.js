/* Compare gestures in the 768 × 768 exercise square. This checks the taught
   isolated forms, with finger-sized tolerances. It does not grade calligraphy. */
(function (world) {
  'use strict';
  const distance = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]);

  function bounds(points) {
    let left=Infinity, right=-Infinity, top=Infinity, bottom=-Infinity;
    for (const [x,y] of points) {
      left=Math.min(left,x);
      right=Math.max(right,x);
      top=Math.min(top,y);
      bottom=Math.max(bottom,y);
    }
    return {x:(left+right)/2, y:(top+bottom)/2, size:Math.max(right-left,bottom-top)};
  }

  // Resample by distance so a slow stylus and a fast finger are compared alike.
  function sample(points) {
    const result=[points[0]];
    let length=0, next=14;
    for(let i=1;i<points.length;i++){
      const a=points[i-1], b=points[i], segment=distance(a,b);
      while(next<length+segment){
        const t=(next-length)/segment;
        result.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
        next+=14;
      }
      length+=segment;
    }
    result.push(points.at(-1));
    return {points:result,length};
  }

  // Bounded discrete Fréchet distance. Both paths must visit corresponding
  // points in order, even on a loop or where the model crosses itself.
  function follows(line,guide,tolerance){
    const row=new Uint8Array(guide.length+1);
    row[0]=1;
    for(const point of line){
      let diagonal=row[0];
      row[0]=0;
      for(let j=1;j<row.length;j++){
        const above=row[j];
        row[j]=Number(Boolean((diagonal || above || row[j-1]) && distance(point,guide[j-1])<=tolerance));
        diagonal=above;
      }
    }
    return row[guide.length]===1;
  }

  function compareStroke(line,target,memory){
    const actual=sample(line), expected=sample(target.points);
    const tolerance=Math.min(memory?87:64,Math.max(42,expected.length*.23));
    if(actual.length<expected.length*.62)return 'short';
    if(actual.length>expected.length*1.85+28)return 'shape';
    if(follows(actual.points,expected.points,tolerance))return '';
    if(follows(actual.points,expected.points.slice().reverse(),tolerance))return 'reverse';
    if(distance(line[0],target.points[0])>tolerance)return 'start';
    if(distance(line.at(-1),target.points.at(-1))>tolerance)return 'end';
    return 'shape';
  }

  function validLines(lines){
    return Array.isArray(lines) && lines.length<=12 && lines.every(line=>
      Array.isArray(line) && line.length>0 && line.length<=4096 &&
      line.every(point=>Array.isArray(point) && point.length===2 &&
        point.every(value=>Number.isFinite(value) && value>=0 && value<=768)));
  }

  function check(model,lines,memory=false){
    const {strokes,dots}=model;
    if(!validLines(lines))return {error:'outside',index:0};
    const count=strokes.length;
    const pending=dots.slice();
    if(memory && lines.length>=count){
      // A learner can write anywhere on a blank sheet. Fit the body of the
      // letter once and apply the same transform to all dots and other marks.
      const source=bounds(lines.slice(0,count).flat());
      if(source.size<125)return {error:'short',index:0};
      const dest=bounds(strokes.flatMap(s=>s.points));
      const scale=dest.size/source.size;
      lines=lines.map(line=>line.map(([x,y])=>[
        dest.x+(x-source.x)*scale, dest.y+(y-source.y)*scale
      ]));
    }
    const body=Math.min(count,lines.length);
    if(!memory || body===count){
      for(let i=0;i<body;i++){
        const error=compareStroke(lines[i],strokes[i],memory);
        if(error)return {error,index:i};
      }
    }
    const marked=[];
    for(let i=count;i<lines.length;i++){
      if(!pending.length)return {error:'extra',index:i};
      const dot=bounds(lines[i]);
      if(dot.size>105 || sample(lines[i]).length>310)return {error:'dotSize',index:i};
      const point=[dot.x,dot.y];
      const closest=pending.reduce((a,b)=>distance(a,point)<distance(b,point)?a:b);
      if(distance(closest,point)>(memory?98:67))return {error:'dotPlace',index:i};
      for(const previous of marked){
        if(distance(previous.point,point)<48)return {error:'dotPlace',index:i};
        const axis=previous.target[1]===closest[1]?0:1;
        if(Math.abs(point[axis]-previous.point[axis])<48)return {error:'dotPlace',index:i};
      }
      marked.push({point,target:closest});
      pending.splice(pending.indexOf(closest),1);
    }
    return {index:body,pending,complete:body===count && pending.length===0};
  }

  const api={check,validLines};
  if(typeof module!=='undefined' && module.exports)module.exports=api;
  else world.KMArabicTrace=api;
})(typeof window==='undefined'?globalThis:window);
