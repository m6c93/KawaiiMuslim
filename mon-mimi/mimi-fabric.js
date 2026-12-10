/* A stitched fabric silhouette, drawn at the scale of the swatch, rug or play scene. */
const MimiFabric=(()=>{
  // Each outline is on a 64 by 54 pattern. The optional second path is its embroidery.
  const patterns={
    cushion:['M5 8 Q3 3 8 4 Q14 6 16 8 Q32 3 48 8 Q54 4 58 4 Q62 4 59 12 Q56 18 59 29 Q61 37 58 42 Q63 51 58 50 L49 46 Q32 51 16 46 Q7 51 5 49 Q3 47 7 41 Q3 28 7 14 Z'],
    heart:['M32 48 C25 44 4 30 4 17 C4 2 22 1 32 14 C41 1 60 2 60 17 C60 30 40 44 32 48 Z'],
    tulip:['M31 49 C25 42 13 43 12 33 Q24 32 30 40 L30 34 C16 32 10 23 10 7 Q18 9 23 15 L31 4 Q38 10 40 15 Q46 8 54 7 C52 25 48 32 34 35 L34 40 Q43 33 53 33 Q49 45 34 46 L33 49 Z','M18 14 Q21 28 32 31 M46 14 Q43 24 35 29'],
    basket:['M7 22 H15 C16 -1 48 -1 49 22 H57 Q60 22 58 27 L52 44 Q51 47 47 47 H16 Q12 47 11 43 L6 27 Q4 23 7 22 Z M21 22 H43 C42 7 23 7 21 22 Z','M8 27 H56 M13 33 H52 M14 39 H50 M20 28 L22 44 M30 28 V44 M40 28 L38 44 M49 28 L46 43'],
    leaf:['M8 44 C0 19 24 5 59 4 C60 27 47 48 17 45 L9 50 L6 47 Z','M11 44 Q31 28 51 12 M24 34 L23 23 M32 28 L41 29 M39 21 L39 13'],
    butterfly:['M31 22 C17 2 1 3 5 21 Q6 27 16 29 C4 33 10 51 21 47 Q27 45 31 36 Q34 43 41 47 C54 54 61 34 48 29 C61 26 65 9 55 6 Q45 3 33 20 Z','M31 19 Q33 26 31 38 M12 14 Q20 13 25 23 M51 14 Q43 16 39 23'],
    shell:['M27 48 L24 43 C17 40 1 30 5 23 Q6 19 10 19 Q7 11 15 11 Q18 5 24 9 Q31 1 38 8 Q45 5 49 12 Q57 10 56 19 Q63 21 59 29 Q53 38 39 43 L37 48 Z','M12 21 L27 39 M20 14 L29 37 M32 10 V36 M44 14 L35 38 M52 22 L37 40 M26 44 H38'],
    cloud:['M16 43 C0 44 0 25 12 23 C11 11 23 8 29 13 C36 -1 53 6 52 19 C67 20 65 42 49 43 Z'],
    moon:['M47 6 C17 -2 -1 20 10 39 C20 55 48 54 59 32 C44 44 27 35 25 24 C23 15 32 6 47 6 Z'],
    gift:['M7 20 H25 C10 18 9 5 18 5 Q26 4 32 17 Q38 2 47 5 C56 10 50 17 39 20 H57 V28 H54 V47 H10 V28 H7 Z M20 10 Q21 15 28 17 Q25 10 20 10 Z M44 10 Q40 10 36 17 Q44 15 44 10 Z','M9 27 H55 M29 20 V47 M36 20 V47'],
    bow:['M6 9 Q13 5 28 17 Q33 15 37 18 Q51 5 58 9 Q63 17 57 29 Q53 33 42 29 L50 44 L42 42 L36 48 L31 30 L23 47 L18 41 L10 43 L20 28 Q9 33 6 28 Q3 20 6 9 Z','M27 18 Q24 23 28 28 M37 19 Q39 24 35 29 M13 17 L22 22 M52 17 L42 22'],
    house:['M5 25 L29 5 Q32 2 35 5 L59 25 L56 29 L52 27 V47 H12 V27 L8 30 Z','M9 25 L32 7 L55 26 M27 47 V31 Q32 25 37 31 V47 M17 28 H22 V34 H17 Z'],
    tent:['M27 6 L30 4 L33 10 L37 3 L40 5 L35 13 L60 47 H4 L29 13 Z','M16 44 L32 19 L48 44 M25 45 L32 31 L40 45 M20 25 L27 28 M43 25 L37 28']
  };
  const pillowBow=new Path2D('M31 26 C17 14 16 21 19 31 Q21 34 30 29 Q32 32 35 29 Q48 35 47 29 L46 22 Q45 17 35 25 Q33 23 31 26 Z');
  function paint(ctx,key,id,x,y,w,h){
    const paths=patterns[MimiFinishes.modelType(key,id)];
    if(!paths)return false;
    const [,palette]=MimiFinishes.modelArt(key,id);
    const outer=new Path2D(paths[0]);
    ctx.save();ctx.translate(x,y);ctx.scale(w/64,h/54);
    ctx.lineJoin='round';ctx.lineCap='round';
    ctx.fillStyle=palette.c;ctx.fill(outer,'evenodd');
    ctx.strokeStyle=palette.e;ctx.lineWidth=1.6;ctx.stroke(outer);
    ctx.save();ctx.clip(outer,'evenodd');
    ctx.translate(32,26);ctx.scale(.87,.83);ctx.translate(-32,-26);
    ctx.fillStyle=palette.l;ctx.fill(outer,'evenodd');
    ctx.strokeStyle=palette.e;ctx.globalAlpha=.68;ctx.lineWidth=.85;ctx.setLineDash([1.5,2.1]);ctx.stroke(outer);
    ctx.restore();
    if(paths[1]){
      ctx.strokeStyle=palette.e;ctx.lineWidth=1.3;ctx.stroke(new Path2D(paths[1]));
    }else if(id==='terre'){
      ctx.fillStyle='#edb1bd';ctx.fill(pillowBow);ctx.strokeStyle='#ad7188';ctx.lineWidth=.9;ctx.stroke(pillowBow);
      ctx.fillStyle='#ffe2ad';ctx.beginPath();ctx.ellipse(32.8,27,2.6,3,0,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
    return true;
  }
  return {paint};
})();
