/* A single scene serves the stage and the fitting-room samples.
   Positions use the original 320-unit stage, so the furniture retains its hit targets. */
const MimiScenery=(()=>{
  const {surface,tile,colors,shade,thread}=MimiArt;
  const images=[],variants=new Map();
  const ready=Promise.all([
    ...Array.from({length:9},(_,i)=>tile('decor',i)),
    ...[8,9,10,11,12,13,14,15,0,7].map(n=>tile('pins',n)),
    tile('icons',8),tile('pins',5)
  ].map(item=>item.catch(()=>null))).then(items=>{images.push(...items)});
  const color=(key,id)=>colors(key,id)||'#efadbd';
  const rgb=MimiFinishes.rgb;
  function paint(ctx,style,x,y,w,h){ctx.fillStyle=style;ctx.fillRect(x,y,w,h)}
  function oval(ctx,fill,x,y,rx,ry){
    ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,2*Math.PI);ctx.fill();
  }
  function line(ctx,stroke,width,x,y,x1,y1){
    ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x1,y1);ctx.stroke();
  }
  function gradient(ctx,y,h,...colors){
    const g=ctx.createLinearGradient(0,y,0,y+h);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  }
  function motif(ctx,img,x,y,size,rot=0){
    if(!img)return;
    ctx.save();ctx.translate(x,y);ctx.rotate(rot);
    ctx.drawImage(img,-size/2,-size/2,size,size);ctx.restore();
  }
  function roomTile(i,key,id,sky,trim){
    if(!images[i])return null;
    const token=[i,key,id,sky,trim].join('/');
    if(variants.has(token))return variants.get(token);
    const original=images[i],s=original.width;
    const result=surface(s),ctx=result.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(original,0,0);
    const pix=ctx.getImageData(0,0,s,s),data=pix.data;
    const tone=id!==MimiFinishes.groups[key].items[0][0]?rgb(color(key,id)):null;
    const recolorFabric=i===0||i===4||i===7;
    const frame=trim && trim!=='naturelle'?rgb(color('windowFrame',trim)):null;
    const skyTint=sky==='soir'?[255,163,122]:sky==='nuit'?[75,84,144]:MimiFinishes.get(sky)?rgb(color('sky',sky)):null;
    const print={pois:0,rayures:5,vichy:1}[MimiFinishes.curtainPatterns[id]]??(id==='collection-sakura'||MimiFinishes.prints.includes(id)?MimiArt.printIndex(id):-1);
    for(let k=0;k<data.length;k+=4){
      if(!data[k+3])continue;
      const x=k/4%s,y=Math.floor(k/4/s),r=data[k],g=data[k+1],b=data[k+2];
      const pink=r>g+10&&b>g-18;
      const wood=r>g+14&&g>b+24;
      if(i===0&&skyTint&&(g>r+6&&b>r||sky==='nuit'&&x>53&&x<255&&y>35&&y<252&&!pink&&!wood)){
        shade(data,k,skyTint,(g-195)/285,.98);
      }else if(i===0&&wood&&frame){
        shade(data,k,frame,(g-153)/155,.94);
      }else if(tone && ((recolorFabric&&pink)||(i===2&&wood)||(i===1&&wood&&y>s*.61)||
        (i===5&&g>r+8&&g>b-3))){
        shade(data,k,tone,(g-(i===5?135:165))/172,.96);
        if(recolorFabric&&print>=0){
          const bright=thread(print,x*1.35+6*Math.cos(y/57),y*1.5);
          for(let n=0;n<3;n++)data[k+n]+=(255-data[k+n])*bright;
        }
      }
    }
    ctx.putImageData(pix,0,0);
    if(variants.size>28)variants.delete(variants.keys().next().value);
    variants.set(token,result);
    return result;
  }
  function updateObject(canvas,i,key,id){
    const token=i+'-'+id;if(canvas.dataset.furnishing===token)return;
    canvas.dataset.furnishing=token;
    ready.then(()=>{
      if(canvas.dataset.furnishing!==token)return;
      const sample=key==='windowFrame'?roomTile(i,'curtain','rose','matin',id):roomTile(i,key,id);
      if(!sample)return;
      canvas.width=256;canvas.height=i===4?142:256;
      canvas.getContext('2d').drawImage(sample,0,(canvas.height-256)/2,256,256);
    });
  }
  function background(ctx,h,x0,y0,width,height,p,sky,night){
    const mood=MimiRoomThemes.palette(p.roomTheme);
    const floor=.68*h,wall=mood?MimiFinishes.mix(color('wall',p.wall),mood.wall,.75):color('wall',p.wall);
    const base=mood?MimiFinishes.mix(color('floor',p.floor),mood.floor,.55):color('floor',p.floor);
    const left=-x0,top=-y0;
    paint(ctx,gradient(ctx,top,floor-top,tint(wall,'#fff5cd',.52),tint(wall,'#fff9e6',.3),wall),left,top,width,height);
    ctx.save();
    ctx.globalAlpha=.35;
    if(p.wall==='vichy'){
      for(let x=left;x<left+width;x+=16)paint(ctx,'#fff9e6',x,top,8,floor-top);
      for(let y=top;y<floor;y+=16)paint(ctx,'#fff9e6',left,y,width,8);
    }else{
      const k=MimiFinishes.groups.wall.items.findIndex(([id])=>id===p.wall);
      const matched=[20,16,11,17][MimiFinishes.prints.indexOf(p.wall)];
      const m=matched ?? mood?.motif ?? (k>0&&k<=9?[9,11,14,17,17,15,16,13,14][k-1]:p.wall==='constellations'?13:17);
      for(let y=floor-62,row=0;y>top-6;y-=32,row++)
        for(let x=left+12+(row%2?19:0);x<left+width+4;x+=38){
          motif(ctx,images[m],x,y,p.wall==='peche'?6:8,.12);
          oval(ctx,'#fff7dd',x+18,y-5,1.15,1.15);
        }
    }
    ctx.restore();
    // Cream wainscoting and narrow hand-painted planks extend behind the controls.
    const rail=floor-Math.min(42,h*.16);
    paint(ctx,gradient(ctx,rail,floor-rail,'#fff6db','#ffe6c4'),left,rail,width,floor-rail);
    for(let x=left+7;x<left+width;x+=21){
      line(ctx,'#dfac9280',.85,x,rail,x,floor);line(ctx,'#fff9ec',1.4,x+1,rail,x+1,floor);
    }
    for(const y of [rail,floor-6]){
      paint(ctx,'#b9755e80',left,y,width,6.6);
      paint(ctx,gradient(ctx,y+.65,5,'#fffae7','#f8ca9d','#d99266'),left,y+.65,width,5);
    }
    const floorColor=tint(base,'#fff1c8',.22);
    paint(ctx,gradient(ctx,floor,height+top-floor,base,floorColor,tint(base,'#f5ceb4',.16)),left,floor,width,height);
    for(let y=floor+1,row=0;y<height+top;y+=15+row*2,row++){
      line(ctx,'#a1644c65',.86,left,y,left+width,y);
      line(ctx,'#fff4d677',.9,left,y+1,left+width,y+1);
      for(let x=left+((row*43+11)%104);x<left+width;x+=104){
        line(ctx,'#aa785454',.85,x,y+1,x,y+15+row*2);
        line(ctx,'#fff2e447',1.1,x+13,y+6,x+36,y+6);
      }
    }
    if(!night){
      const sun=ctx.createRadialGradient(68,h*.41,6,68,h*.41,154);
      sun.addColorStop(0,'#fffce797');sun.addColorStop(1,'#ffefcc00');
      paint(ctx,sun,left,top,width,height);
      ctx.beginPath();ctx.moveTo(34,h*.49);ctx.lineTo(91,h*.49);ctx.lineTo(211,floor+31);ctx.lineTo(65,floor+31);
      ctx.fillStyle='#fff9ca32';ctx.fill();
    }
  }
  function garland(ctx,id){
    if(id==='aucune')return;
    const thread='#ae765f';
    ctx.beginPath();ctx.moveTo(109,5);ctx.quadraticCurveTo(160,34,211,5);
    ctx.strokeStyle=thread;ctx.lineWidth=1.1;ctx.stroke();
    for(let i=0;i<5;i++){
      const x=120+20*i,y=19.5-.0056*(x-160)**2;
      if(id==='lucioles')motif(ctx,images[i===2?18:13],x,y+5,10);
      else {
        const c=MimiFinishes.get(id)?.color||['#fa99ad','#89d1b3','#ffc867','#ceacea','#ffafa2'][i];
        ctx.beginPath();ctx.moveTo(x-6,y);ctx.lineTo(x,y+12);ctx.lineTo(x+6,y);ctx.closePath();
        ctx.fillStyle=i%2?tint(c,'#ffe7ce',.4):c;ctx.strokeStyle='#976052';ctx.lineWidth=.6;ctx.fill();ctx.stroke();
        oval(ctx,'#fff6d8',x,y+4,1.25,1.25);
      }
    }
  }
  function render(ctx,sky,p,h=206,x0=0,y0=0,width=320,height=206){
    const night=sky==='nuit',closed=['home','sleep','more'].includes(section)&&MimiBedtime.asleep();
    const tall=Math.min(1,Math.max(0,(h-206)/220));
    const win=96+tall*21,wy=h*.26;
    ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    background(ctx,h,x0,y0,width,height,p,sky,night);
    garland(ctx,p.garland);
    ctx.save();ctx.shadowColor='#9a5d4739';ctx.shadowOffsetY=3;ctx.shadowBlur=6;
    motif(ctx,roomTile(0,'curtain',p.curtain,sky,p.windowFrame),61,wy,win);
    ctx.restore();
    if(night)motif(ctx,images[18],61+win*.116,wy-win*.19,win*.126);
    if(closed){
      const curtain=color('curtain',p.curtain);
      for(let i=0;i<2;i++){
        const start=61+(i-1)*win*.31;
        const g=ctx.createLinearGradient(start,0,start+win*.31,0);
        for(let j=0;j<=6;j++)g.addColorStop(j/6,tint(curtain,j%2?'#fff5ee':'#82565f',.28));
        paint(ctx,g,start,wy-.316*win,win*.31,win*.704);
      }
    }
    if(p.windowFrame==='jardin')motif(ctx,images[8],83,wy+win*.31,23);
    const mood=MimiRoomThemes.palette(p.roomTheme);
    if(mood){
      // A matched pair of small illustrations leaves the floor and the interactive props free.
      motif(ctx,images[mood.motif],45,wy+win*.31,22,-.13);
      const pendantY=Math.max(h*.415,h*.204+44);
      line(ctx,'#b78356',.85,262,h*.204+17,262,pendantY-9);
      oval(ctx,'#f3bb62',262,pendantY-10,1.8,1.8);
      motif(ctx,images[mood.accent],262,pendantY,26,.06);
    }else if(p.roomTheme!=='chambre'){
      const icon={lecture:images[5],etoiles:images[18],verger:images[8],mer:images[20]}[p.roomTheme];
      if(icon)motif(ctx,icon,44,wy+win*.29,24);
      ctx.save();ctx.translate(0,h*.68-140);
      MimiRoomThemes.drawRoom(ctx,p.roomTheme);
      ctx.restore();
    }
    // Same physical shelf, window and stool in the room and their customization swatches.
    const sy=h*.204,sw=84+tall*14;
    motif(ctx,roomTile(1,'shelf',p.shelf),262,sy,sw);
    const frame=color('frame',p.frame),fx=260,fy=sy+sw*.035;
    ctx.beginPath();ctx.roundRect(fx-9,fy-11,18,21,2.4);ctx.fillStyle=tint(frame,'#754029',.27);ctx.fill();
    paint(ctx,'#fff8df',fx-7.5,fy-9.4,15,17.8);
    motif(ctx,images[({lune:18,cerises:11,bouquet:17})[p.frame]||9],fx,fy,12);
    const top=h*.602;
    oval(ctx,'#a2594133',280,top+29,20,3.8);
    motif(ctx,roomTile(2,'stool',p.stool),281,top+10,47);
    if(p.stool==='ruban')motif(ctx,images[14],281,top+10,15);
    if(!get('mimi-prayer-mat').hidden && KMCompanion.forms[p.companion]?.species!=='Oiseau'){
      ctx.save();ctx.translate(116,h*.821);ctx.transform(1,0,-.52,.47,0,0);motif(ctx,images[19],0,0,110);ctx.restore();
    }else{
      const rug=roomTile(7,'cushion',p.cushion);
      if(rug)ctx.drawImage(rug,62,h*.825-h*.181,196,h*.362);
    }
    if(night)paint(ctx,'#453a7944',-x0,-y0,width,height);
    ctx.restore();
  }
  function themeSample(canvas,id){
    ready.then(()=>{
      if(!canvas.isConnected)return;
      canvas.width=480;canvas.height=309;
      const ctx=canvas.getContext('2d');ctx.scale(1.5,1.5);
      render(ctx,MimiStage.sky(),{...prefs,roomTheme:id});
    });
  }
  function draw(canvas,box,area,sky,p){
    if(!box.width||!box.height||!area.width||!area.height)return;
    const scale=Math.min(2,devicePixelRatio||1,2400/Math.max(area.width,area.height));
    const w=Math.round(area.width*scale),height=Math.round(area.height*scale);
    if(canvas.width!==w)canvas.width=w;
    if(canvas.height!==height)canvas.height=height;
    const ctx=canvas.getContext('2d'),u=box.width/320;
    const x=box.left-area.left,y=box.top-area.top;
    ctx.setTransform(scale*u,0,0,scale*u,scale*x,scale*y);
    render(ctx,sky,p,box.height/u,x/u,y/u,area.width/u,area.height/u);
  }
  return {draw,render,ready,updateObject,themeSample};
})();
