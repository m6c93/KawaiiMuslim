// Canvas art for the six skies, collectibles and Mimi's stage costumes.
const ink='#362338',cream='#fffcef';
const tau=2*Math.PI;
function dot(c,x,y,r,color,border=0){
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
  if(border){c.lineWidth=border;c.strokeStyle=ink;c.stroke()}
}
function line(c,points,color,w,close=false){
  c.beginPath();
  for(const [x,y] of points)c.lineTo(x,y);
  c.lineCap=c.lineJoin='round';
  if(close){c.closePath();c.fillStyle=color;c.fill();c.strokeStyle=ink}
  else c.strokeStyle=color;
  c.lineWidth=w;c.stroke();
}
function star(c,x,y,r,color,outline=0){
  c.beginPath();
  for(let i=0;i<10;i++){
    const a=i/5*Math.PI;
    const d=i%2?r*.48:r;
    c.lineTo(x+d*Math.sin(a),y-d*Math.cos(a));
  }
  c.closePath();c.fillStyle=color;c.fill();
  if(outline){c.strokeStyle=ink;c.lineWidth=outline;c.stroke()}
}
function blossom(c,x,y,r,color,border){
  c.save();c.translate(x,y);
  for(let i=0;i<5;i++){
    c.rotate(tau/5);
    c.beginPath();c.moveTo(0,0);
    c.bezierCurveTo(-r*.92,-r*.54,-r*.40,-r*1.25,0,-r*.86);
    c.bezierCurveTo(r*.4,-r*1.25,r*.92,-r*.54,0,0);
    c.fillStyle=color;c.fill();c.strokeStyle=ink;c.lineWidth=border;c.stroke();
  }
  dot(c,0,0,.26*r,'#ffd366',border*.76);
  c.restore();
}
export const outfits=[
  {name:'Mimi',price:0,color:'#ffc7de'},
  {name:'Sakura',price:8,color:'#ff86b3'},
  {name:'Menthe',price:18,color:'#6ce3be'},
  {name:'Clair de lune',price:35,color:'#a5a1ff'},
  {name:'Princesse',price:60,color:'#ffca5b'}
];
// Knot positions on the original eight frames of the running and flying strips.
const knots=[
  [[34,-17],[29,-23],[41,-18],[29,-29],[34,-17],[29,-23],[41,-18],[29,-29]],
  [[39,-31],[30,-34],[39,-27],[29,-42],[35,-34],[35,-34],[34,-34],[37,-29]]
];
export function sprite(c,sheet,air,frame,id,side=80){
  if(!sheet.naturalWidth)return;
  c.save();c.scale(side/160,side/160);
  const [x,y]=knots[air?1:0][frame];
  const color=outfits[id].color;
  if(id){
    const base=y+53;
    line(c,[[2,base-6],[-54,base+3],[-81,base+15],[-61,base+17],[-73,base+29],[-4,base+10]],color,2.5,true);
    line(c,[[-62,base+13],[-50,base+10],[-24,base+7]],cream,3);
  }
  c.drawImage(sheet,frame*272,0,272,272,-80,-80,160,160);
  if(id){
    c.translate(x,y-5);c.rotate(-.16);
    if(id===1)blossom(c,0,0,23,color,2.3);
    if(id===2){
      for(const s of [-1,1]){
        c.save();c.scale(s,1);
        c.beginPath();c.moveTo(0,0);c.bezierCurveTo(32,-37,37,-12,28,12);
        c.quadraticCurveTo(25,21,0,6);c.fillStyle=color;c.fill();c.strokeStyle=ink;c.lineWidth=2.7;c.stroke();
        line(c,[[8,1],[19,-3]],'#269992',3);c.restore();
      }
      dot(c,0,0,9,'#ffec93',2.5);
    }
    if(id===3){
      dot(c,0,0,21,color,2.7);
      c.fillStyle='#ffec92';c.beginPath();c.arc(0,0,16,.22,4.6);c.arc(6,-6,12,3.98,.5,true);c.fill();
      star(c,8,-8,8,cream);
    }
    if(id===4){
      c.translate(-11,-15);
      line(c,[[-26,-13],[-11,1],[0,-21],[12,0],[27,-13],[21,18],[-22,18]],color,3,true);
      for(const x of [-26,0,27])dot(c,x,x?-13:-21,4,'#ffe997',2);
      dot(c,0,7,6,'#ff91bc',2.3);
      star(c,27,14,9,cream,1.8);
    }
  }
  c.restore();
}
const skies=[
  ['#ffd4eb','#ffb9cf','#ffaedb'],
  ['#d06497','#ffaf71','#fb6877'],
  ['#231c60','#4a428a','#9373c8'],
  ['#162558','#278c96','#6083aa'],
  ['#649eda','#abe7ff','#b480ed'],
  ['#ff9086','#ffdb83','#ffb1b8']
];
export function scenery(c,w,h,index,scroll,time,alpha){
  if(!alpha)return;
  const k=index%skies.length;
  const palette=skies[k];
  c.save();
  const wash=c.createLinearGradient(0,0,0,h);
  wash.addColorStop(0,palette[0]);wash.addColorStop(.55,palette[1]);wash.addColorStop(1,palette[2]);
  c.globalAlpha=alpha*[.075,.62,.87,.85,.66,.54][k];c.fillStyle=wash;c.fillRect(0,0,w,h);
  c.globalAlpha=alpha;
  const unit=Math.min(w/360,h/640);
  c.scale(unit,unit);w/=unit;h/=unit;
  if(k===1 || k===5){
    const x=.72*w-17*Math.sin(scroll/290),y=h*(k===1?.36:.25);
    for(const r of [76,61,44])dot(c,x,y,r,r>44?'#ffedb036':'#fff4bd');
    for(let i=0;i<12;i++){
      const left=((i*211+time*3)%(w+150))-110;
      line(c,[[left,h*.26+i*10],[left+44+i*4,h*.26+i*10]],'#ffeded64',i%3+2);
    }
  }
  if(k===3){
    for(let i=0;i<3;i++){
      const color=['#77ffde','#c5affa','#afffae'][i];
      for(let x=0;x<w;x+=5){
        const y=h*.26+36*Math.sin(x/105+time*.48+i)+18*Math.cos(x/62+time*.28)+i*25;
        const glow=c.createLinearGradient(0,y-140,0,y);
        glow.addColorStop(0,color+'00');glow.addColorStop(.9,color+'44');glow.addColorStop(1,color+'00');
        c.fillStyle=glow;c.fillRect(x,y-140,5,140);
      }
    }
  }
  if(k===2||k===3){
    for(let i=0;i<w/6;i++){
      const x=w-((i*179+scroll*.24)%w);
      const y=(i*i*31+29)%(h*.62);
      c.globalAlpha=alpha*(.65+.32*Math.sin(i+time*1.8));
      if(i%5)dot(c,x,y,1.35,cream);
      else star(c,x,y,4.5,'#fff6b8');
    }
    if(k===2){
      c.globalAlpha=alpha;
      const x=w*.72,y=h*.23;
      c.beginPath();c.arc(x,y,36,.12,4.53);c.arc(x+14,y-14,28,3.99,.64,true);
      c.fillStyle='#fff4bf';c.fill();
    }
  }
  if(k===0 || k===4){
    for(let i=0;i<w/21;i++){
      const x=w+18-(i*149+scroll*(i%3+1)*.52+time*7)%(w+38);
      const y=(i*163+time*(7+i%5))%(h+40)-20;
      c.save();c.translate(x,y);c.rotate(i+time*.55);
      c.globalAlpha=alpha*.68;
      if(k===0){
        if(i%4===0)blossom(c,0,0,9,'#ffeff4',.38);
        else {c.fillStyle=i%2?'#ff93b9':'#fff1f8';c.beginPath();c.ellipse(0,0,2.8,6,0,0,tau);c.fill()}
      }else{
        line(c,[[0,-11],[6,-1],[0,11],[-6,-1]],'#eafbff',.6,true);
        line(c,[[0,-8],[0,7]],'#a69eed',1.5);
      }
      c.restore();
    }
  }
  c.restore();
}
export function pickup(c,item,scroll,time){
  if(item.taken)return;
  const x=item.x-scroll,y=item.y;
  c.save();c.translate(x,y);
  if(item.type==='coin'){
    c.scale(.8+.20*Math.cos(time*4+x*.018),1);
    dot(c,0,0,11,'#ffbc38',2);
    dot(c,0,0,8,'#ffe369');
    star(c,0,0,6.6,'#e58a21');
    dot(c,-4,-5,2,'#fff9e7');
  }else if(item.type==='portal'){
    c.translate(0,2*Math.sin(time*3));
    for(const [i,tint] of ['#633873','#ffa0c4','#ffdf81','#a2f4d0','#b1adff','#fff8'].entries()){
      c.beginPath();c.ellipse(0,0,28-i*3.1,38-i*3.1,0,0,tau);c.fillStyle=tint;c.fill();
    }
    for(let i=0;i<4;i++)star(c,31*Math.cos(time+i*1.57),39*Math.sin(time+i*1.57),6,cream);
    star(c,0,0,10,'#ffe28d',1.5);
  }else{
    dot(c,0,0,19,item.type==='flight'?'#ffdf84':'#9deded',2.5);
    if(item.type==='shield'){
      line(c,[[0,-12],[10,-8],[9,4],[5,10],[0,13],[-5,10],[-9,4],[-10,-8]],'#6383e5',1.9,true);
      star(c,0,-1,6.7,cream);
    }else{
      line(c,[[-9,10],[-10,1],[-5,-6],[13,-11],[9,-3],[3,0],[10,0],[4,6],[-1,6],[1,9]],cream,2,true);
    }
    star(c,-14,-13,5,cream);
  }
  c.restore();
}
function puff(c,x,y,w,color){
  c.beginPath();
  c.moveTo(x,y+5);
  c.bezierCurveTo(x-3,y-10,x+w*.12,y-17,x+w*.21,y-10);
  c.bezierCurveTo(x+w*.28,y-37,x+w*.52,y-33,x+w*.59,y-17);
  c.bezierCurveTo(x+w*.75,y-36,x+w*.87,y-20,x+w*.88,y-12);
  c.bezierCurveTo(x+w*1.04,y-13,x+w*1.04,y+16,x+w*.89,y+15);
  c.lineTo(x+w*.14,y+15);
  c.quadraticCurveTo(x,y+15,x,y+5);
  c.fillStyle=color;c.fill();c.lineWidth=2.7;c.strokeStyle=ink;c.stroke();
}
function stormColumn(c,x,bottom,time){
  const storm=c.createLinearGradient(0,0,0,bottom);
  storm.addColorStop(0,'#70509800');storm.addColorStop(1,'#574678db');
  c.fillStyle=storm;c.fillRect(x-25,0,50,bottom);
  for(let i=0;i<6;i++){
    const left=x-20+(i*19)%43;
    const start=25+(i*47+time*95)%Math.max(1,bottom-40);
    line(c,[[left,start],[left-2,start+13]],'#fbefff96',2);
  }
  line(c,[[x-6,bottom-70],[x+6,bottom-47],[x-4,bottom-43],[x+7,bottom-20]],'#ffe99f',4);
  puff(c,x-40,bottom-14,80,'#69549d');
  line(c,[[x-2,bottom-26],[x-14,bottom-8],[x-3,bottom-8],[x-8,bottom+4],[x+15,bottom-15],[x+3,bottom-15],[x+9,bottom-26]],'#ffdf64',2,true);
}
function arrows(c,x,y,dir,count){
  for(let i=0;i<count;i++){
    const top=y+dir*i*15;
    const shape=[[x-10,top],[x,top+dir*9],[x+10,top]];
    line(c,shape,ink,8);
    line(c,shape,dir<0?'#99ffe6':'#ffe38b',4);
  }
}
function spark(c,x,y,t){
  c.save();
  c.translate(x,y);
  c.rotate(t*2.7);
  const pts=[];
  for(let i=0;i<20;i++){
    const r=i%2?16:25;
    pts.push([r*Math.cos(i*Math.PI/10),r*Math.sin(i*Math.PI/10)]);
  }
  line(c,pts,'#ff778a',2.4,true);
  c.rotate(-t*2.7);
  dot(c,0,0,15,'#513764',1.8);
  line(c,[[1,-11],[-8,2],[-1,2],[-4,12],[9,-3],[2,-3],[6,-11]],'#ffdf73',1.4,true);
  c.restore();
}
export function crossing(c,p,prev,scroll,time){
  const x=p.x-scroll,y=p.y;
  if(p.spark)spark(c,p.spark.x-scroll,p.spark.y,time);
  if(p.gate){
    const gate=p.gate-scroll;
    if(p.lane){
      // The collision uses Mimi's centre, with room for her body above and below it.
      const centre=p.lane-39,half=p.room+28;
      stormColumn(c,gate,centre-half,time);
      const floor=centre+half;
      const column=c.createLinearGradient(0,floor,0,floor+230);
      column.addColorStop(0,'#71549ce0');column.addColorStop(1,'#796ab400');
      c.fillStyle=column;c.fillRect(gate-24,floor,48,230);
      puff(c,gate-38,floor+28,76,'#7c65a8');
      spark(c,gate,floor+25,time);
      for(const edge of [centre-half,centre+half]){
        line(c,[[gate-24,edge],[gate+24,edge]],ink,6);
        line(c,[[gate-24,edge],[gate+24,edge]],'#a8ffe9',3);
      }
      arrows(c,gate-40,centre+10,-1,p.crossing==='double'?2:1);
    }else{
      stormColumn(c,gate,y-75,time);
      arrows(c,gate-45,y-158,1,2);
    }
  }
  if(!prev)return;
  if(p.crossing==='wind'){
    for(let i=0;i<5;i++){
      const start=prev.end-scroll+(i+.5)*(p.x-prev.end)/5;
      const top=y+35-(time*68+i*29)%124;
      line(c,[[start,top+41],[start,top]],'#e2fff9',5);
      line(c,[[start-6,top+9],[start,top],[start+6,top+9]],'#238e9c',3);
    }
  }
  if(p.crossing==='long'){
    const left=prev.end-scroll;
    for(let i=1;i<=13;i++){
      const t=i/14;
      dot(c,left+t*(p.x-prev.end),y-42-112*Math.sin(Math.PI*t),2.3,'#fffadc');
    }
  }
}
export function surface(c,p,x,time){
  const y=p.y;
  if(p.kind==='cloud'){
    if(p.broken)return;
    const fragile=Number.isFinite(p.breakAt);
    c.save();
    if(fragile)c.globalAlpha=Math.max(.35,Math.min(1,(p.breakAt-time)*3));
    puff(c,x,y+13,p.width,fragile?'#ffc9df':'#fff9fe');
    line(c,[[x+6,y],[x+p.width-6,y]],'#a56e97',2);
    for(const t of [.22,.5,.78]){
      const mid=x+p.width*t;
      line(c,[[mid-3,y+1],[mid+3,y+8],[mid-3,y+13],[mid+1,y+20]],'#886196',2);
    }
    c.restore();
  }else if(p.kind==='spring'){
    const end=x+p.width-25;
    line(c,[[end-21,y+19],[end-13,y+35],[end+17,y+27],[end+16,y+43],[end-17,y+43]],ink,6);
    line(c,[[end-21,y+19],[end-13,y+35],[end+17,y+27],[end+16,y+43],[end-17,y+43]],'#c6ffe0',2.8);
    line(c,[[end-11,y+12],[end,y+4],[end+11,y+12]],ink,3.5);
    line(c,[[end-11,y-1],[end,y-9],[end+11,y-1]],ink,3.5);
  }else if(p.motion){
    const mid=x+13;
    for(const dir of [-1,1])line(c,[[mid-5,y+12+dir*2],[mid,y+12+dir*7],[mid+5,y+12+dir*2]],ink,2.3);
  }
}
export function ribbon(c,game,w){
  const route=game.secret;
  const points=[];
  for(let x=Math.max(route.start-38,game.distance-160);x<Math.min(route.end+12,game.distance+w+25);x+=7){
    points.push([x-game.distance,game.road(x)+10]);
  }
  for(const [i,color] of ['#4e305c','#ff8eb6','#ffe66d','#7ae7cd','#fffef9'].entries()){
    line(c,points.map(([x,y])=>[x,i===0?y:y+3.5*i-8.75]),color,i===0?19:4);
  }
  for(const item of route.items)pickup(c,item,game.distance,game.time);
}

// A rolling storm below the landing line and faster parallax along the edges.
// Keep the corridor in front of Mimi free of foreground decoration.
export function rush(c,w,h,top,scroll,time,pace,reduced,risk){
  c.save();
  const edge=563;
  const sea=c.createLinearGradient(0,edge-20,0,h);
  sea.addColorStop(0,risk?'#df7995cf':'#7653a6a6');
  sea.addColorStop(1,'#443071de');
  c.fillStyle=sea;
  c.beginPath();c.moveTo(-100,h);
  const drift=reduced?0:scroll*.68;
  for(let i=0;i<w/48+5;i++){
    const x=i*48-100-(drift%48);
    const y=edge+6*Math.sin(x/54+time*2.2);
    c.lineTo(x,y);c.quadraticCurveTo(x+24,y-31,x+48,y+2);
  }
  c.lineTo(w+120,h);c.fill();
  for(let i=0;i<w/105+2;i++){
    const x=i*105-65-(drift%105);
    const y=edge+20+6*Math.cos(time*2+i);
    line(c,[[x+3,y],[x-9,y+14],[x+2,y+14],[x-4,y+27]],'#ffeea6a0',3.3);
  }
  if(!reduced){
    c.globalAlpha=Math.min(.59,(pace-1)*1.12);
    for(let i=0;i<13;i++){
      const x=w+70-(i*149+scroll*(1.1+i%3*.25))%(w+180);
      const y=i%2?top+48+(i*89)%136:edge+24+(i*31)%89;
      line(c,[[x,y],[x+22+(pace-1)*(i%4+1)*29,y]],'#fffaf3',i%3+1);
    }
  }
  c.restore();
}
