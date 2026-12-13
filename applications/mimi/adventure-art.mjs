// Original line art for Mimi Fly. Coordinates for the bird are relative to her centre.
const ink='#4c3041', cream='#fffdf6', tau=Math.PI*2;
const paths=new Map();
function shape(c,d,fill,weight=0,stroke=ink){
  if(!paths.has(d))paths.set(d,new Path2D(d));
  const path=paths.get(d);
  if(fill){c.fillStyle=fill;c.fill(path)}
  if(weight){c.lineJoin=c.lineCap='round';c.lineWidth=weight;c.strokeStyle=stroke;c.stroke(path)}
}
function oval(c,x,y,rx,ry,fill,weight=0,stroke=ink){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);
  c.fillStyle=fill;c.fill();
  if(weight){c.lineWidth=weight;c.strokeStyle=stroke;c.stroke()}
}
function sparkle(c,x,y,size,fill){
  c.save();c.translate(x,y);c.scale(size/10,size/10);
  shape(c,'M0 -12 Q1 -2 9 0 Q1 2 0 12 Q-1 2 -9 0 Q-1 -2 0 -12Z',fill);
  c.restore();
}
export const outfits=[
  {name:'Mimi',price:0,color:'#ffc7de',cap:'#b5dbff',band:'#ffbdd5',fold:'#e09cc3'},
  {name:'Sakura',price:8,color:'#ff86b3',cap:'#ffbdce',band:'#ff91b3',fold:'#df7194'},
  {name:'Menthe',price:18,color:'#6ce3be',cap:'#a0efcf',band:'#79e2ce',fold:'#4fb8b6'},
  {name:'Clair de lune',price:35,color:'#a5a1ff',cap:'#b3baff',band:'#9685da',fold:'#7466bc'},
  {name:'Princesse',price:60,color:'#ffca5b',cap:'#fff0a8',band:'#ffca6e',fold:'#e79661'}
];
function flower(c,x,y,scale,color,edge=ink,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
  shape(c,'M-12 -14 C-14 -30 11 -32 12 -14 C28 -22 36 2 19 6 C31 20 9 34 0 19 C-10 34 -30 19 -19 6 C-36 1 -28 -21 -12 -14Z',color,3.8,edge);
  oval(c,0,0,7.6,7.6,'#ffd772',2.4,edge);
  c.restore();
}
function clip(c,id){
  c.save();c.translate(38,-62);c.rotate(.19);
  if(!id){
    shape(c,'M0 -10 C-13 -26 -31 -7 -16 7 Q-11 13 0 20 Q12 13 17 6 C31 -9 12 -25 0 -10Z','#ff8eb2',4.1);
    shape(c,'M-15 -4 Q-14 -10 -9 -9',null,4.7,'#fff5ec');
  }else if(id===1 || id===2){
    shape(c,'M-2 -3 Q-3 -26 22 -28 Q26 -9 12 -4 Q36 -8 34 12 Q14 16 -2 -3Z','#99d4a0',3.3);
    flower(c,0,0,.91,id===2?cream:'#ffd8e4',ink,.15);
  }else if(id===3){
    shape(c,'M-2 -22 C-36 -18 -23 35 9 18 Q18 13 19 5 C-1 14 -14 -7 -2 -22Z','#ffda7c',3.7);
    sparkle(c,12,-10,11,cream);
  }else{
    shape(c,'M-21 7 L-29 -22 Q-28 -27 -23 -23 L-10 -15 L-3 -32 Q0 -37 3 -32 L11 -15 L24 -25 Q29 -27 27 -21 L22 7 Q0 12 -21 7Z','#ffd574',4);
    oval(c,0,-6,5.5,6.8,'#ff83a3',2.5);
  }
  c.restore();
}
function eye(c,x,y,scale,blink,far){
  c.save();c.translate(x,y);c.scale(scale,scale);
  if(blink){
    shape(c,'M-12 2 Q-1 -14 11 1',null,5.5);
  }else{
    if(!far)shape(c,'M-9 -6 Q-15 -6 -15 -10 M-6 -11 Q-11 -12 -10 -15',null,3.3);
    oval(c,0,0,12.7,16.3,'#392c42');
    shape(c,'M-10 3 Q0 10 10 3 C9 18 -9 18 -10 3Z','#6fbce1');
    oval(c,-3.3,-7,4.8,4.8,'white');
    oval(c,5.7,.3,2.1,2.1,'white');
    oval(c,0,10,3.4,1.9,'#bcf5f8');
  }
  c.restore();
}
function foot(c,x,y,a){
  c.save();c.translate(x,y);c.rotate(a);
  shape(c,'M-9 -6 L-8 1 C-15 11 -3 13 7 11 Q18 11 16 6 Q15 1 9 1 Q10 -3 5 -4Z','#ffc572',3.6);
  c.restore();
}
function wing(c,spread,tone){
  c.save();c.translate(-46,19);
  c.rotate(.68*spread);
  c.scale(.83+.17*spread,.88+.12*spread);
  shape(c,'M5 -12 C-14 -18 -39 -16 -54 -21 C-64 -25 -66 -9 -52 -2 C-63 2 -51 16 -39 15 C-45 24 -24 32 -9 23 Q8 15 9 5',cream);
  shape(c,'M-4 18 Q-16 30 -33 23 Q-42 20 -39 15 Q-54 15 -56 4 Q-55 -2 -51 -2 Q-62 -8 -60 -19 Q-53 -13 -44 -12 Q-48 -6 -37 0 Q-38 6 -29 9 Q-26 16 -4 18Z',tone);
  shape(c,'M6 -12 C-14 -18 -39 -16 -54 -21 C-64 -25 -66 -9 -52 -2 C-63 2 -51 16 -39 15 C-45 24 -24 32 -9 23 Q6 15 9 5 M-52 -2 Q-48 1 -41 2 M-39 15 Q-34 16 -30 15',null,4.3);
  c.restore();
}
// The feet alternate on the ground. In flight the wing lifts about its shoulder.
export function sprite(c,air,t,id,side=80,smile=false){
  const clothes=outfits[id]||outfits[0], k=side/200;
  c.save();c.scale(k,k);c.translate(7,3);
  const step=Math.sin(t*tau), lift=air?.48+.52*step:0;
  c.save();c.translate(-53,42);c.rotate(.11*step);
  shape(c,'M9 -3 Q-2 -3 -20 -10 C-35 -16 -37 -6 -27 1 C-46 6 -35 19 -20 16 C-25 30 -6 28 9 8Z',clothes.cap,4.2);
  shape(c,'M-27 1 L-18 4 M-20 16 L-12 13',null,2.6);
  c.restore();
  if(air){
    foot(c,18,68,-.32);foot(c,-10,71,-.44);
  }else{
    foot(c,18+step*13,71-Math.max(0,Math.cos(t*tau))*10,step*.24);
    foot(c,-15-step*13,71-Math.max(0,-Math.cos(t*tau))*10,-step*.24);
  }
  const body='M-63 -15 C-63 -61 -33 -78 9 -78 C50 -78 68 -45 66 -10 C77 2 73 32 58 45 C42 67 18 73 -15 72 C-51 72 -72 48 -66 19 Q-68 1 -63 -15Z';
  shape(c,body,cream);
  shape(c,'M-64 4 C-56 67 24 74 61 39 C47 65 20 73 -15 72 C-50 72 -71 47 -66 19Z','#ffe4e8');
  shape(c,body,null,4.7);
  const cap='M-66 3 C-83 -43 -55 -86 -7 -88 C36 -92 67 -67 67 -22 C62 -38 48 -44 31 -51 Q-13 -33 -59 5 Q-63 8 -66 3Z';
  shape(c,cap,clothes.cap,4.6);
  shape(c,'M-60 -42 Q-38 -86 9 -79 Q-32 -76 -60 -42Z','#ffffffa8');
  shape(c,'M-67 -26 Q-37 -65 23 -65',null,2.5,'#704962');
  shape(c,'M34 -57 Q59 -47 67 -22 Q65 -11 61 -15 Q55 -37 26 -43Z',clothes.fold,3.4);
  const band='M-66 6 Q-75 -1 -70 -15 C-50 -40 6 -59 34 -62 L40 -47 C11 -37 -22 -12 -56 9 Q-62 12 -66 6Z';
  shape(c,band,clothes.band);
  shape(c,'M-66 6 Q-34 -21 35 -51 L40 -47 C11 -37 -22 -12 -56 9 Q-62 12 -66 6Z',clothes.fold);
  shape(c,band,null,3.9);
  clip(c,id);
  const blink=smile || (t>0 && (t%12.7)>12.35);
  oval(c,-20,21,11,6.5,'#ffb9b8');
  oval(c,60,15,7,5.8,'#ffb9b8');
  eye(c,-1,2,1,blink,false);eye(c,49,-2,.84,blink,true);
  shape(c,'M13 14 Q28 7 41 13 Q39 31 27 30 Q16 29 13 14Z','#bd5b51',3.4);
  shape(c,'M20 22 Q30 18 35 23 Q27 34 20 22Z','#ffac9e');
  shape(c,'M12 14 Q25 -7 41 11 Q44 15 39 15 Q27 13 15 17 Q10 18 12 14Z','#ffd269',3.2);
  if(air)wing(c,lift,id===2?'#bcf0e2':'#ffd9e2');
  else{
    c.translate(-47,30);c.rotate(step*.20);
    shape(c,'M2 -15 Q-15 -12 -30 10 C-34 18 -26 21 -21 19 Q-17 26 -9 22 Q-2 29 7 18 Q18 6 14 -5','#fff5ee',4.3);
    shape(c,'M-21 19 L-15 13 M-9 22 L-5 16',null,3.1);
  }
  c.restore();
}

// A small set of cut-paper silhouettes, with quiet space along the flight path.
const skies=[
  ['#abdff6','#fff7d9','#fbdad7','#fff8ee'],
  ['#f5b2c2','#ffe8ba','#ffb8ad','#ffdfca'],
  ['#504d8b','#b2a1d9','#8c81bf','#b4abdb'],
  ['#40668d','#a9e3da','#99bfd7','#d1edee'],
  ['#9fc3ee','#f5efff','#ccbce8','#f1e7fa'],
  ['#ffda9d','#fff8cf','#ffc4bf','#fff2d6']
];
function wisp(c,x,y,k){
  c.save();c.translate(x,y);c.scale(k,k);
  shape(c,'M-63 7 Q-57 -6 -37 -5 C-34 -32 9 -34 17 -12 Q35 -20 43 -3 Q59 -5 64 6 Q25 11 -63 7Z','#fffdf4');
  c.restore();
}
function bank(c,w,y,scale,shift,color){
  c.save();c.translate(0,y);c.scale(scale,scale);
  const x=(shift/scale)%400;
  for(let i=0;i<Math.ceil(w/scale/400)+1;i++){
    c.save();c.translate(400*i-x,0);
    shape(c,'M-1 0 C12 -21 44 -26 58 -9 C66 -52 127 -54 145 -23 C162 -41 204 -36 208 -8 C220 -26 250 -33 271 -18 C289 -66 358 -52 364 -18 Q390 -24 401 1 L401 240 L-1 240Z',color);
    c.restore();
  }
  c.restore();
}
function sakura(c,x,y,r,turn){
  c.save();c.translate(x,y);c.rotate(turn);c.scale(r/30,r/30);
  for(let i=0;i<5;i++){
    c.rotate(tau/5);
    shape(c,'M-2 0 Q-20 -17 -7 -28 Q-4 -31 -1 -26 Q1 -24 3 -29 Q5 -33 10 -27 Q19 -14 2 0Z','#ffd2dd',1.8,'#be727d');
    shape(c,'M0 -3 L-1 -13',null,2,'#ee899c');
  }
  oval(c,0,0,6,6,'#ffe389',1.8,'#b97465');
  c.restore();
}
function petal(c,x,y,angle){
  c.save();c.translate(x,y);c.rotate(angle);
  shape(c,'M0 8 C-6 4 -8 -9 -2 -8 Q0 -5 2 -8 C9 -9 6 6 0 8Z','#ffb9c9');
  c.restore();
}
export function home(c,w,h,t){
  const u=Math.min(w/375,h/660),wide=w>h;
  const bg=c.createLinearGradient(0,0,0,h);
  bg.addColorStop(0,'#ffecad');bg.addColorStop(.55,'#fff6d8');bg.addColorStop(1,'#ffe7c0');
  c.fillStyle=bg;c.fillRect(0,0,w,h);
  c.save();c.globalAlpha=.82;
  wisp(c,w*.03,h*.32,u*.98);wisp(c,w*.98,h*.49,u*1.1);
  c.restore();
  bank(c,w,h*.905,u*1.22,u*62,'#ffdad8');
  bank(c,w,h*.95,u*1.45,u*148,'#fffaf1');
  for(const sign of [1,-1]){
    c.save();
    c.translate(sign===1?0:w,h);c.scale(sign*u,u);
    c.translate(0,sign===1?0:8);
    shape(c,'M24 -40 Q19 -81 48 -89 Q56 -66 24 -40Z M18 -12 Q43 -41 64 -21 Q51 -6 18 -12Z','#bbdcc4',1.8,'#799f89');
    sakura(c,5,-58,34,-.7);
    sakura(c,44,-44,21,.39);
    sakura(c,14,-10,27,-.28);
    c.restore();
  }
  if(!wide){
    petal(c,w*.165,h*.51+Math.sin(t*1.4)*3,-.93);
    petal(c,w*.85,h*.33+Math.cos(t*1.4)*3,.88);
  }
}
export function scenery(c,w,h,index,scroll,alpha){
  const k=index%skies.length;
  const [top,bottom,back,front]=skies[k];
  const u=Math.min(w/375,h/640);
  const night=k===2 || k===3;
  c.save();c.globalAlpha=alpha;
  const wash=c.createLinearGradient(0,0,0,h*.91);
  wash.addColorStop(0,top);wash.addColorStop(1,bottom);
  c.fillStyle=wash;c.fillRect(0,0,w,h);
  if(night){
    c.save();c.translate(w*.78,h*.22);c.scale(u,u);
    shape(c,'M5 -28 C-41 -27 -36 34 3 28 Q24 26 29 6 C4 22 -17 -11 5 -28Z','#fff2c5');
    c.restore();
    for(let i=0;i<7;i++)sparkle(c,(i*157*u+w-scroll*.05%w)%w,h*(.12+i*7%11*.023),u*(i%2?4:6),'#fff7dd');
  }else{
    oval(c,w*.78,h*.245,30*u,30*u,k===1?'#ffe5ac':'#fff3ba');
  }
  c.save();c.globalAlpha=alpha*(night?.17:.64);
  const pitch=430*u;
  for(let i=0;i<=Math.ceil(w/pitch);i++){
    const x=i*pitch-scroll*.13%pitch;
    wisp(c,x+64*u,h*.32,.8*u);
    wisp(c,x+329*u,h*.27,.54*u);
  }
  c.restore();
  bank(c,w,h*.94,u*1.2,scroll*.31,back);
  bank(c,w,h*.997,u*1.45,scroll*.59+u*72,front);
  c.restore();
}
export function portrait(c,x,y,side,t,id,smile){
  c.save();c.translate(x,y);c.scale(side/200,side/200);
  oval(c,0,100,47-3*Math.cos(t*2.6),6,'#e9b17957');
  sparkle(c,-105,-48,11,'#ebac46');
  sparkle(c,102,25,9,'#ebac46');
  c.translate(5,Math.sin(t*2.6)*4);
  c.rotate(-.07+Math.sin(t*2.6)*.025);
  sprite(c,true,t*1.65+.08,id,186,smile);
  c.restore();
}

export function pickup(c,item,scroll,time){
  if(item.taken)return;
  c.save();c.translate(item.x-scroll,item.y);
  if(item.type==='coin'){
    oval(c,0,0,9.3,9.3,'#ffda65',1.8,'#97572c');
    shape(c,'M-6 -1 Q-5 -6 0 -6',null,2.4,cream);
    sparkle(c,1,1,4.7,'#e3972a');
  }else if(item.type==='portal'){
    c.translate(0,2*Math.sin(time*3));
    oval(c,0,0,25,34,'#ffafbc',2.4);
    oval(c,0,0,20,29,'#ffe898');
    oval(c,0,0,15,24,'#c7f5eb',1.8);
    sparkle(c,0,0,10,'#fff');
  }else{
    const shield=item.type==='shield';
    oval(c,0,0,18,18,shield?'#94e7dc':'#ffe38b',2.3);
    if(shield){
      shape(c,'M0 -11 L10 -7 Q10 7 0 12 Q-10 7 -10 -7Z',cream,1.8);
      sparkle(c,0,-1,5,'#48b5af');
    }else shape(c,'M-9 10 Q-14 -4 -1 -6 L12 -11 Q12 -3 5 -1 L10 -2 Q9 4 3 6 Q1 11 -9 10Z',cream,1.9);
  }
  c.restore();
}
const thunder='M-26 13 C-47 12 -46 -13 -27 -14 C-24 -36 7 -39 15 -22 C32 -29 38 -12 35 -7 C48 3 38 14 26 14 Q0 16 -26 13Z';
function storm(c,x,y,scale){
  c.save();c.translate(x,y);c.scale(scale,scale);
  shape(c,thunder,'#756497',3.3);
  shape(c,'M-24 -14 Q-20 -26 -8 -26',null,3.8,'#a99dce');
  shape(c,'M-1 -16 L13 -16 L4 -3 L14 -3 L-8 21 L-4 5 L-15 5Z','#ffe17b',2.7);
  c.restore();
}
function arrow(c,x,y,up){
  if(x<151)return;
  c.save();c.globalAlpha=Math.min(1,(x-151)/22);c.translate(x,y);c.scale(1,up?-1:1);
  shape(c,'M-8 -3 L0 4 L8 -3',null,7,ink);
  shape(c,'M-8 -3 L0 4 L8 -3',null,3.5,cream);
  c.restore();
}
export function crossing(c,p,prev,scroll,time){
  if(p.spark)storm(c,p.spark.x-scroll,p.spark.y+4,.64);
  if(p.gate){
    const x=p.gate-scroll;
    const high=!!p.lane, centre=p.lane-39, half=p.room+28;
    const top=high?centre-half:p.y-75;
    const gradient=c.createLinearGradient(0,top-125,0,top);
    gradient.addColorStop(0,'#77619200');gradient.addColorStop(1,'#77619293');
    c.fillStyle=gradient;c.fillRect(x-23,top-125,46,106);
    storm(c,x,top-18,.93);
    if(high){
      const bottom=centre+half;
      const column=c.createLinearGradient(0,bottom,0,bottom+170);
      column.addColorStop(0,'#77619293');column.addColorStop(1,'#77619200');
      c.fillStyle=column;c.fillRect(x-23,bottom+24,46,146);
      storm(c,x,bottom+27,.88);
      arrow(c,x-37,centre+4,true);
      if(p.crossing==='double')arrow(c,x-37,centre-8,true);
    }else arrow(c,x-47,top-23,false);
  }
  if(p.crossing==='wind' && prev){
    const dx=p.x-prev.end;
    for(let i=0;i<3;i++){
      const left=p.x-scroll-dx*(.25+i*.25);
      c.save();c.translate(left,p.y-17-4*Math.sin(time*5+i));
      shape(c,'M0 16 V-9 Q0 -21 8 -19 Q15 -17 10 -11',null,3.2,'#439eab');
      c.restore();
    }
  }
}
function capsule(c,w,h,tint){
  const r=h/2;
  c.beginPath();c.arc(r,r,r,Math.PI*.5,Math.PI*1.5);
  c.arc(w-r,r,r,-Math.PI*.5,Math.PI*.5);c.closePath();
  c.fillStyle=tint;c.fill();c.strokeStyle=ink;c.lineWidth=2.6;c.stroke();
}
export function surface(c,p,x,time,radius){
  if(p.broken)return;
  const w=p.width;
  c.save();c.translate(x,p.y);
  if(p.kind==='cloud'){
    if(Number.isFinite(p.breakAt))c.globalAlpha=Math.max(.35,Math.min(1,(p.breakAt-time)*3));
    c.scale(w/100,1);
    shape(c,'M12 0 H89 C104 0 104 22 87 22 Q76 35 62 25 Q42 39 29 24 C12 32 -2 23 1 11 Q2 0 12 0Z',Number.isFinite(p.breakAt)?'#ffcada':cream,2.6);
    shape(c,'M53 0 L47 9 L56 13 L51 20',null,2.5,'#ae8297');
  }else{
    const spring=p.kind==='spring';
    capsule(c,w,21,spring?'#90e4cb':p.motion?'#d4c2fc':'#ffb8cb');
    c.strokeStyle='#fffbecaa';c.lineWidth=3.5;c.lineCap='round';
    c.beginPath();c.moveTo(10,5);c.lineTo(w-10,5);c.stroke();
    if(spring||p.motion){
      c.save();c.translate(w-19,11);
      if(spring){
        shape(c,'M-7 12 L7 17 L-7 22 L7 27 H-7',null,3);
        shape(c,'M-6 2 L0 -3 L6 2',null,2.7);
      }else shape(c,'M-4 -2 L0 -6 L4 -2 M-4 2 L0 6 L4 2',null,2.1);
      c.restore();
    }
    c.translate(w*.5,11);
    c.fillStyle='#fffaeaa6';c.beginPath();c.ellipse(0,0,radius,7,0,0,tau);c.fill();
    flower(c,0,0,.26,cream,'#ad6968');
  }
  c.restore();
}
export function ribbon(c,game,w){
  const {start,end,items}=game.secret;
  const first=Math.max(start-38,game.distance-160);
  c.save();c.lineCap='round';
  for(const [dy,tint,size] of [[0,ink,16],[-3,'#fc95b4',5],[1,'#ffe598',5],[5,'#9bdfcb',4]]){
    c.beginPath();
    for(let x=first;x<Math.min(end+12,game.distance+w+25);x+=7){
      c.lineTo(x-game.distance,game.road(x)+7+dy);
    }
    c.strokeStyle=tint;c.lineWidth=size;c.stroke();
  }
  c.restore();
  for(const item of items)pickup(c,item,game.distance,game.time);
}
