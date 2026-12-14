/* Each pose has its own stitching layout in 512 × 512 artwork coordinates.
   The neck, scarf angle, crest root and the lowest point of the face move independently.
   On the sleeping and peek drawings the neck is entirely hidden. */
const MimiArt = (()=>{
  const poses={
    welcome:[331,326,-13,184,126,324], happy:[310,312,-9,158,121,306],
    gentle:[322,331,-16,199,147,329], snack:[274,365,-9,173,177,365],
    prayer:[274,289,-6,226,93,278], sleepy:[0,0,0,141,175,368],
    hunger:[344,332,-12,193,129,329], thanks:[310,344,-11,171,134,342],
    hug:[344,325,-13,197,127,322], pout:[323,334,-4,197,124,332],
    yawn:[320,334,-7,197,128,321], reading:[290,326,-8,185,113,313],
    walk:[342,320,-10,207,129,317], fly:[344,348,-23,239,160,334],
    peek:[0,0,0,201,158,340], bubbles:[312,331,21,388,154,294],
    garden:[376,297,-10,286,102,288], mail:[326,296,-7,164,103,288]
  };
  // Attachment under the collar, bag centre, tilt, foreground wing silhouette.
  const straps={
    welcome:[324,343,210,416,8,'M73 315 L223 326 Q253 344 244 369 Q239 391 202 411 Q194 417 158 414 Q132 433 108 415 L68 392Z'],
    happy:[305,335,200,372,8,'M92 271 L194 302 Q258 348 197 370 Q189 373 175 382 Q157 396 127 382 L96 365Z'],
    gentle:[312,349,165,420,10,'M215 336 Q240 336 273 388 Q297 453 259 435 Q252 455 222 437 Q207 453 187 421 Q176 425 172 399 Q168 364 215 336Z'],
    hunger:[322,351,185,417,8,'M190 377 C207 317 253 343 265 357 C306 366 310 402 281 400 Q306 424 264 422 Q273 443 232 426 Q216 436 202 410 Q189 407 190 377Z'],
    thanks:[287,353,174,418,10,'M181 356 Q217 332 258 348 Q289 344 275 368 Q278 391 260 394 Q258 412 238 413 Q243 428 209 421 Q208 430 185 417 Q165 409 175 369Z'],
    hug:[328,342,178,415,10,'M66 321 L242 319 Q276 365 215 393 Q191 415 169 409 Q161 404 174 394 Q136 405 124 389 L68 377Z'],
    pout:[316,348,176,410,7,'M210 336 Q257 321 299 347 L310 391 Q295 401 283 398 C270 416 216 409 208 378Z'],
    yawn:[307,349,183,415,9,'M193 338 Q248 246 288 294 Q299 332 286 340 Q301 360 265 375 Q268 397 237 394 Q229 409 198 381Z'],
    walk:[333,337,190,417,13,'M87 304 L219 320 Q284 332 226 388 Q206 406 189 398 Q157 405 141 393 L95 391Z'],
    fly:[331,360,211,389,14,'M95 250 L226 307 Q279 370 197 376 Q177 383 166 377 Q140 381 112 366 L90 360Z'],
    bubbles:[295,322,211,391,10],
    garden:[368,313,404,406,-9,'M266 298 Q318 311 388 316 Q392 344 353 382 Q329 398 312 386 L270 367Z'],
    mail:[327,311,389,399,-8,'M304 329 Q353 305 378 327 C402 355 398 384 382 374 Q381 411 350 390 Q317 398 326 361 L306 355Z']
  };
  const rests={sleepy:[422,438],prayer:[83,393],reading:[75,439],snack:[433,435]};
  const tones=['petale','corail','miel','tilleul','eucalyptus','lagon','bleu','iris','mure','caramel'];
  const pieces={
    satchel:tones.map(x=>'pastel-'+x).concat('postiere','fraise'),
    ribbons:tones.map(x=>'pastel-'+x).concat('velours','ciel'),
    crest:tones.map(x=>'pastel-'+x),
    pin:tones.map(x=>'pastel-'+x).concat('etoile','noeud','perle')
  };
  const pinMap=[8,10,11,3,4,5,6,7,13,9,12,13,14];
  const library=new Map(),frames=new Map();
  const colors=(group,id)=>MimiFinishes.get(id)?.color || MimiFinishes.groups[group]?.items.find(i=>i[0]===id)?.[2];
  const path=name=>'/mon-mimi/illustrations/'+name+'.webp';
  function load(name){
    if(!library.has(name))library.set(name,new Promise((resolve,reject)=>{
      const img=new Image();
      img.onload=()=>resolve(img);
      img.onerror=()=>{library.delete(name);reject(new Error('Illustration indisponible '+name))};
      img.src=path(name);
    }));
    return library.get(name);
  }
  function surface(width,height=width){
    const c=document.createElement('canvas');c.width=width;c.height=height;return c;
  }
  function tile(sheet,index){
    const key=sheet+index;
    if(!frames.has(key)){
      const job=load(sheet).then(img=>{
        const cols=sheet==='decor'?3:4,s=img.naturalWidth/cols,c=surface(s);
        c.getContext('2d').drawImage(img,index%cols*s,Math.floor(index/cols)*s,s,s,0,0,s,s);
        return c;
      }).catch(e=>{frames.delete(key);throw e});
      frames.set(key,job);
    }
    return frames.get(key);
  }
  function piece(group,id){
    if(group==='ribbons' && id==='atelier-noeud' && MimiFinishes.paintedBow){
      if(!frames.has(id))frames.set(id,new Promise((resolve,reject)=>{
        const image=new Image();
        image.onload=()=>resolve(image);
        image.onerror=reject;
        image.src=MimiFinishes.paintedBow;
      }));
      return frames.get(id);
    }
    if(group==='crest' && id==='collection-sakura')return tile('pins',15);
    const index=pieces[group]?.indexOf(id);
    if(!(index>=0))return null;
    return tile(group==='satchel'?'bags':group==='ribbons'?'bows':'pins',group==='pin'?pinMap[index]:index);
  }
  function icon(canvas,sheet,index){
    canvas.width=canvas.height=120;
    const token=canvas.dataset.art=sheet+index;
    tile(sheet,index).then(image=>{
      if(canvas.dataset.art!==token)return;
      const ctx=canvas.getContext('2d');ctx.clearRect(0,0,120,120);ctx.drawImage(image,0,0,120,120);
    }).catch(()=>{});
    return canvas;
  }
  function shade(p,i,base,value,strength){
    const t=Math.max(-.84,Math.min(.94,value));
    for(let n=0;n<3;n++){
      const target=base[n]+(t<0?base[n]*t:(255-base[n])*t);
      p[i+n]+=(target-p[i+n])*strength;
    }
  }
  // Motifs curve with the edge of the headscarf. Under the chin, the fabric
  // folds into the knot and the same print is compressed into narrow pleats.
  function thread(style,x,y){
    const u=((x%36)+36)%36-18,v=((y%32)+32)%32-16;
    const a=Math.abs(u),b=Math.abs(v);
    switch(style){
      case 0:return u*u+v*v<15 ? .68 : 0;
      case 1:return (u>0 ? .23 : 0)+(v>0 ? .23 : 0);
      case 2:return u*u+v*v<22 || (a<1||b<1)&&a+b<10 ? .68 : 0;
      case 3:return Math.abs(v-a*.45+4)<1.9 ? .48 : 0;
      case 4:return (u+v)**2/15+(u-v)**2/92<1 ? .56 : 0;
      case 5:return b<3 ? .59 : 0;
      case 6:return b<4&&a<8||u*u+(v+3)**2<27 ? .64 : 0;
      case 7:return a*b<5&&a<6&&b<8 ? .85 : 0;
      case 8:return (a-3)**2+(v+2)**2<16||v>=0&&v<6-a ? .7 : 0;
      case 9:return a<2 || b<2 ? .36 : 0;
      case 10:return Math.hypot(u,v)<6+2*Math.cos(Math.atan2(v,u)*5) ? .76 : 0;
      case 11:return Math.abs(v-3.5*Math.cos(u*Math.PI/18))<1.6 ? .73 : 0;
      case 12:return Math.hypot(u,v)<6+2*Math.cos(Math.atan2(v,u)*6)&&a+b>3 ? .8 : 0;
      case 13:return (a-4)**2+(v-3)**2<12 ? .85 : b<6 && Math.abs(a-(v+6)*.52)<1 ? .58 : 0;
      case 14:return ((a-4)+(v+1))**2/13+((a-4)-(v+1))**2/82<1 ? .68 : 0;
      default:return 0;
    }
  }
  function printIndex(id){
    if(id===MimiFinishes.sakuraId)return 10;
    const i=MimiFinishes.prints.indexOf(id);
    return i<0?pieces.crest.indexOf(id):11+i;
  }
  function cloth(c,img,name,outfit){
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(img,0,0,512,512);
    const [nx,ny,angle,cx,cy,chin]=poses[name];
    const rgb=(group,initial)=>outfit[group]&&outfit[group]!==initial&&colors(group,outfit[group])?MimiFinishes.rgb(colors(group,outfit[group])):null;
    const scarf=rgb('scarf','menthe'),crest=rgb('crest','nature'),wings=rgb('plumage','original');
    const pillow=name==='sleepy'?rgb('pillow','pivoine'):null;
    if(!scarf&&!crest&&!wings&&!pillow)return;
    const style=printIndex(outfit.scarf);
    const pixels=ctx.getImageData(0,0,512,512),p=pixels.data;
    const centerX=cx+(name==='bubbles'?-62:56),centerY=chin-122;
    for(let i=0;i<p.length;i+=4){
      if(!p[i+3])continue;
      const px=i>>2,x=px&511,y=px>>9,r=p[i],g=p[i+1],b=p[i+2];
      if(g>r+6 && b>r+2 && g>=b-4 && y<chin+92){
        if(!scarf || (name==='prayer' && y>325) || (name==='reading'&&y>351) ||
          (name==='garden'&&x<161)||(name==='bubbles'&&x<184))continue;
        const L=(g*.6+r*.25+b*.15);
        const coverage=Math.min(1,(g-r)/24);
        shade(p,i,scarf,(L-174)/(L<174?165:108),coverage);
        if(style>=0 && L>105 && L<231){
          const dx=x-centerX,dy=y-centerY;
          const fold=y>chin-8;
          const u=fold?x-nx:Math.atan2(dy,dx)*136;
          const v=fold?(y-ny-angle*.016*(x-nx))*1.65:Math.hypot(dx,dy);
          const light=thread(style,u,v)*coverage*.86;
          for(let k=0;k<3;k++)p[i+k]+=(255-p[i+k])*light;
        }
      }else if(crest&&y<cy+(cx-x)*.15&&Math.abs(cx-x)<132&&r>173&&g>122&&b>120){
        shade(p,i,crest,(g-178)/116,.88);
      }else if(r>g+15 && b>g+3 && r>170 && g>80){
        if(pillow&&(y>402||x<127&&y>324||x>408&&y>335)){
          shade(p,i,pillow,(g-150)/135,.91);
        }else if(wings&&y>chin-12&&name!=='peek'&&!(name==='sleepy'&&y>399)&&
          !(name==='prayer'&&y>372)&&!(name==='mail'&&x>198&&x<311&&y<383)){
          shade(p,i,wings,(g-159)/137,Math.min(1,(r-g-13)/42));
        }
      }
    }
    ctx.putImageData(pixels,0,0);
  }
  function sew(ctx,img,x,y,width,angle=0,center=.5){
    if(!img)return;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle*Math.PI/180);
    ctx.shadowColor='rgba(103,46,26,.29)';ctx.shadowOffsetY=width*.024;ctx.shadowBlur=width*.028;
    ctx.drawImage(img,-width/2,-width*center,width,width);ctx.restore();
  }
  function drawBag(ctx,name,img,swing){
    if(!img)return;
    if(rests[name]){sew(ctx,img,...rests[name],80,-4);return;}
    const points=straps[name];if(!points)return;
    const [ax,ay,x,y,angle,wing]=points;
    ctx.save();
    if(wing)ctx.clip(new Path2D('M0 0H512V512H0Z '+wing),'evenodd');
    const shift=swing*10;
    const dir=ax>x?1:-1;
    const tip=x+dir*30+shift;
    ctx.beginPath();ctx.moveTo(ax,ay);
    ctx.quadraticCurveTo(ax-dir*17,ay+32,tip,y-28+angle*.4*dir);
    ctx.quadraticCurveTo(x+shift,y-11,x-dir*27+shift,y-28-angle*.4*dir);
    ctx.lineCap='round';
    for(const [color,width] of [['#8f5439',10],['#f5bf82',6],['#fff2bf',1.6]]){
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    }
    sew(ctx,img,x+shift,y,94,angle+swing*13);
    ctx.restore();
  }
  async function paint(c,name,outfit,current,options,register){
    if(!Object.hasOwn(poses,name))name='gentle';
    const [img,bag,ribbon,brooch,clip,bow]=await Promise.all([
      load(name),piece('satchel',outfit.satchel),piece('ribbons',outfit.ribbons),piece('pin',outfit.accessory),
      piece('crest',outfit.crest),outfit.companion==='mimi-noeud'?tile('bows',0):null
    ].map((asset,i)=>i===0?asset:asset?.catch(()=>null)));
    if(!current())return;
    c.width=c.height=512;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    cloth(c,img,name,outfit);
    const [nx,ny,angle,cx,cy]=poses[name];
    const tilt=name==='bubbles'?16:-15;
    if(bow)sew(ctx,bow,cx,cy-19,97,tilt);
    if(clip)sew(ctx,clip,cx,cy-19,bow?34:54,tilt);
    register(c,name,options,(swing,lift)=>{
      drawBag(ctx,name,bag,swing);
      if(!nx)return;
      const petite=['thanks','reading','pout','mail','garden','prayer'].includes(name);
      const size=petite?63:85;
      sew(ctx,ribbon,nx,ny+3,size,angle+swing*8-lift*7,.414);
      sew(ctx,brooch,nx,ny+3,ribbon?size*.34:petite?31:41,angle*.55);
    });
  }
  function preview(canvas,group,id){
    let promise=piece(group,id);
    if(group==='caress'){
      const motif=pieces.crest.indexOf(id);
      promise=tile('pins',motif>=0?motif:id==='etoiles'?12:id==='petales'?15:8);
    }
    if(group==='lock')promise=tile('icons',15);
    if(group==='scarf'||group==='crest'&&!promise||group==='feather'){
      const name=group==='feather'?'happy':'gentle';
      promise=load(name).then(img=>{
        const c=surface(512);
        cloth(c,img,name,{[group==='feather'?'plumage':group]:id});
        return c;
      });
    }
    if(!promise)return false;
    canvas.width=canvas.height=144;
    promise.then(src=>{
      const ctx=canvas.getContext('2d');
      if(group==='scarf')ctx.drawImage(src,94,60,366,366,0,0,144,144);
      else if(group==='feather')ctx.drawImage(src,30,169,153,222,18,0,105,144);
      else if(group==='crest'&&src.width===512)ctx.drawImage(src,91,55,176,154,0,9,144,126);
      else ctx.drawImage(src,0,0,144,144);
    }).catch(()=>{});
    return true;
  }
  return {paint,path,poses,icon,piece,printIndex,tile,preview,shade,surface,load,colors,thread};
})();
