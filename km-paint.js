/* Shared by album pages, individual drawings and the letter exercise.
   Discover each region once on the untouched paper. Keep masks out of the
   saved strokes, so reopening a drawing costs no extra storage per pixel. */
(function (world) {
  'use strict';
  function regions(width,height,blocked) {
    const labels = new Int32Array(width * height);
    const shapes = [null];
    for (let i=0; i<labels.length; ++i) if (blocked(i)) labels[i]=-1;
    return function regionAt(x,y) {
      x=Math.floor(x); y=Math.floor(y);
      if (x<0 || x>=width || y<0 || y>=height) return null;
      const start=y*width+x;
      if (labels[start]) return shapes[labels[start]] || null;
      const path=new Path2D(), pending=[start], id=shapes.length;
      let top=height, bottom=0, left=width, right=0;
      while (pending.length) {
        const seed=pending.pop();
        if (labels[seed]) continue;
        const row=Math.floor(seed/width), first=row*width, limit=first+width;
        let a=seed;
        while (a>first && !labels[a-1]) --a;
        let b=a, above=false, below=false;
        for (; b<limit && !labels[b]; ++b) {
          labels[b]=id;
          const up=row>0 && !labels[b-width], down=row+1<height && !labels[b+width];
          if (up && !above) pending.push(b-width);
          if (down && !below) pending.push(b+width);
          above=up; below=down;
        }
        path.rect(a-first,row,b-a,1);
        top=Math.min(top,row); bottom=Math.max(bottom,row+1);
        left=Math.min(left,a-first); right=Math.max(right,b-first);
      }
      const region={path,top,bottom,edge:!top || !left || right===width || bottom===height};
      shapes.push(region);
      return region;
    };
  }
  function star(c,x,y,r,n=5) {
    c.beginPath();
    for(let i=0;i<2*n;i++){
      const a=i*Math.PI/n-Math.PI/2, d=i%2 ? r*.43 : r;
      c.lineTo(x+d*Math.cos(a),y+d*Math.sin(a));
    }
    c.closePath(); c.fill();
  }
  function blossom(c,x,y,size,outline=false) {
    c.save(); c.translate(x,y); c.scale(size/24,size/24);
    for(let j=0;j<5;j++){
      c.beginPath(); c.moveTo(0,0);
      c.bezierCurveTo(-10,-5,-6,-15,0,-10);
      c.bezierCurveTo(6,-15,10,-5,0,0);
      if(outline){c.strokeStyle='#9e5266';c.lineWidth=1.25;c.stroke();}
      c.fill();c.rotate(Math.PI*2/5);
    }
    c.fillStyle='#ffcb60';c.beginPath();c.arc(0,0,2.7,0,2*Math.PI);c.fill();
    c.restore();
  }
  const textures=new Map();
  function texture(effect,color) {
    const key=effect+color;
    if(textures.has(key)) return textures.get(key);
    const tile=document.createElement('canvas'), s=effect==='water' || effect==='glitter'?144:80;
    tile.width=tile.height=s;
    const c=tile.getContext('2d');
    c.fillStyle=color; c.fillRect(0,0,s,s);
    c.fillStyle='#ffffffbf';
    if(effect==='checks'){
      c.fillStyle='#ffffff70';
      for(const i of [0,40]){c.fillRect(0,i,s,20); c.fillRect(i,0,20,s);}
    } else if(effect==='glitter' || effect==='water'){
      // Seeded grain gives an identical result after undo, saving and printing.
      let seed=7267;
      const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      if(effect==='glitter'){
        for(let i=0;i<440;i++){
          c.fillStyle=['#ffffffc0','#ffef91','#5e185844'][i%3];
          const r=1+rand()*2.5;
          c.fillRect(rand()*s,rand()*s,r,r);
        }
        c.fillStyle='white';
        for(const [x,y,r] of [[18,32,12],[82,16,6],[61,103,10],[118,69,14],[128,130,6]]) star(c,x,y,r,4);
      }else{
        const pixels=c.getImageData(0,0,s,s);
        for(let i=0;i<s*s;i++){
          const a=(i%s)*2*Math.PI/s,b=Math.floor(i/s)*2*Math.PI/s;
          pixels.data[4*i+3]=Math.min(255,176+45*Math.sin(a+Math.cos(2*b))+24*Math.cos(3*b-a)+50*(rand()-.5));
        }
        c.putImageData(pixels,0,0);
      }
    } else {
      for(const [x,y] of [[20,20],[60,60]]){
        if(effect==='stars')star(c,x,y,13);
        if(effect==='flowers')blossom(c,x,y,26);
        if(effect==='hearts'){
          c.beginPath(); c.moveTo(x,y+11); c.bezierCurveTo(x-25,y-6,x-7,y-16,x,y-6);
          c.bezierCurveTo(x+7,y-16,x+25,y-6,x,y+11); c.fill();
        }
      }
    }
    if(textures.size>=24)textures.delete(textures.keys().next().value);
    textures.set(key,tile);
    return tile;
  }
  function paint(ctx,action,area) {
    const {effect,color}=action;
    if(effect==='gradient'){
      const g=ctx.createLinearGradient(0,area?.top??0,0,area?.bottom??ctx.canvas.height);
      g.addColorStop(0,'#fff5ce');g.addColorStop(.85,color);g.addColorStop(1,color);
      return g;
    }
    if(['checks','stars','hearts','flowers','water','glitter'].includes(effect))
      return ctx.createPattern(texture(effect,color),'repeat');
    return color;
  }
  world.KMPaint={regions,paint,blossom};
})(window);
