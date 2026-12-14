/* One crisp fruit illustration for the plate, drag preview and Aya's basket. */
(function(scope){
  'use strict';
  function draw(canvas,id){
    if(!['fraise','poire','myrtilles'].includes(id))return false;
    canvas.width=canvas.height=144;
    canvas.style.imageRendering='auto';
    if(id==='fraise' && typeof MimiArt!=='undefined'){
      MimiArt.icon(canvas,'icons',0);
      return true;
    }
    const ctx=canvas.getContext('2d');
    ctx.scale(1.44,1.44);
    ctx.lineJoin=ctx.lineCap='round';
    function shape(path,fill,edge='#713d49',stroke=2.3){
      ctx.fillStyle=fill;ctx.fill(path);
      if(edge){ctx.strokeStyle=edge;ctx.lineWidth=stroke;ctx.stroke(path);}
    }
    function oval(x,y,rx,ry,angle,fill,edge=null,stroke){
      const path=new Path2D();path.ellipse(x,y,rx,ry,angle,0,Math.PI*2);
      shape(path,fill,edge,stroke);
    }
    function glow(x,y,r,colors){
      const g=ctx.createRadialGradient(x,y,1,x,y,r);
      colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
      return g;
    }
    const leaf=(x,y,a)=>{
      ctx.save();ctx.translate(x,y);ctx.rotate(a);
      shape(new Path2D('M0 0Q15 -23 36 -7Q22 9 0 0Z'),glow(18,-12,16,['#effe99','#96ce41','#6c9f39']),'#6b5328');
      shape(new Path2D('M0 0Q13 -6 22 -6'),'#638632','#638632',1.3);ctx.restore();
    };
    if(id==='poire'){
      leaf(52,21,-.19);
      shape(new Path2D('M49 32Q53 19 39 9L46 5Q57 17 53 32Z'),'#b27139','#744228');
      shape(new Path2D('M49 23C68 21 62 39 75 54C110 104 -6 110 24 55C35 39 32 25 49 23Z'),glow(39,44,51,['#fffbd0','#d3ef59','#a4cc34','#f2a441']),'#85602a');
      oval(34,54,4,8,.49,'#fffce6');oval(30,65,2.4,2.4,0,'#ffffe9');
      for(const [x,y] of [[61,61],[65,67],[58,72],[70,62],[68,76],[58,80]])oval(x,y,1.3,1.5,0,'#c38737');
    }else if(id==='myrtilles'){
      leaf(52,28,-.35);leaf(50,27,3.8);
      for(const [x,y,r] of [[52,43,23],[30,68,23],[70,66,23]]){
        oval(x,y,r,r,0,glow(x-7,y-9,33,['#a6cfff','#728be4','#4c4aab','#423076']),'#49316e');
        const star=new Path2D();
        for(let i=0;i<10;i++){
          const a=Math.PI*i/5-.28,s=i%2?4:8;
          star.lineTo(x+4+s*Math.cos(a),y-6+s*Math.sin(a)*.74);
        }
        star.closePath();shape(star,'#504688','#b6c1fc',1.6);
        oval(x-10,y-9,3,5,.65,'#ecfbff');oval(x-14,y-2,1.8,1.8,0,'#ecfbff');
      }
    }else{
      shape(new Path2D('M50 28 C96 10 101 63 50 95 C-2 63 6 10 50 28Z'),'#ef575f');leaf(50,27,-.2);leaf(50,27,3.6);
    }
    return true;
  }
  scope.MimiFoodArt=Object.freeze({draw});
})(globalThis);
