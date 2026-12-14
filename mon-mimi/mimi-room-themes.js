/* Draw the themed furniture at the resolution of the stage or its fitting-room sample. */
const MimiRoomThemes = (() => {
  const options = [
    {id:'chambre', label:'Chambre douillette', message:'On retrouve notre chambre douillette !'},
    {id:'lecture', label:'Coin lecture', message:'Quel livre allons-nous ouvrir ensemble ?'},
    {id:'etoiles', family:true, label:'Observatoire', message:'Regarde dans mon télescope. Tu vois la Grande Ourse ?'},
    {id:'verger', family:true, label:'Verger en fleurs', message:'Regarde les cerisiers en fleurs !'},
    {id:'mer', family:true, label:'Bord de mer', message:'Mon petit bateau est prêt à prendre le large !'},
    {id:'nuages',family:true,label:'Ciel de coton',message:'On compte les nuages ?'},
    {id:'fleurs',family:true,label:'Jardin Sakura',message:'Regarde les fleurs de cerisier !'},
    {id:'soleil',family:true,label:'Miel et soleil',message:'Il fait si doux chez nous !'}
  ];
  const moods={
    nuages:{wall:'#a0c8ef',floor:'#d1bedb',motif:15,accent:18},
    fleurs:{wall:'#ffb6cf',floor:'#e7b9a2',motif:16,accent:8},
    soleil:{wall:'#ffda66',floor:'#db9e68',motif:17,accent:13}
  };
  const palette=id=>Object.hasOwn(moods,id)?moods[id]:null;
  const resolve = id => options.some(option => option.id === id) ? id : 'chambre';

  function brushes(ctx,x,y){
    function rect(left,top,w,h,color){
      ctx.beginPath();
      ctx.roundRect(x+left,y+top,w,h,Math.min(w,h,3)*.28);
      ctx.fillStyle=color;ctx.fill();
    }
    function line(x1,y1,x2,y2,color,size=1){
      ctx.beginPath();ctx.moveTo(x+x1,y+y1);ctx.lineTo(x+x2,y+y2);
      ctx.lineWidth=size;ctx.lineCap='round';ctx.strokeStyle=color;ctx.stroke();
    }
    function oval(cx,cy,rx,ry,color){
      ctx.beginPath();ctx.ellipse(x+cx,y+cy,rx,ry,0,0,2*Math.PI);
      ctx.fillStyle=color;ctx.fill();
    }
    return {rect,line,oval};
  }

  // A low bookcase with an arched cornice, clothbound spines and a little brass star.
  function bookcase({rect, oval}) {
    const oak='#ae7b65', edge='#795a58', light='#e7b58b', inside='#936953';
    const bindings=['#779d91','#da9297','#e3b46d','#a397bb','#97b4bd'];
    const book=(x,base,w,h,color)=>{
      rect(x,base-h,w,h,color); rect(x,base-h,1,h,'#ffffff38');
      rect(x+1,base-h+2,w-2,1,'#f9dfb9'); rect(x+1,base-3,w-2,1,'#fcdec0');
    };
    rect(5,9,54,36,edge); rect(7,9,50,35,oak);
    rect(10,6,44,4,edge);rect(14,4,36,3,edge);rect(20,2,24,3,edge);
    rect(10,8,44,4,light);rect(15,6,34,4,light);rect(21,4,22,4,light);
    rect(9,12,46,29,inside);rect(9,12,46,1,'#845e50');
    oval(32,8,3,3,'#b48460');rect(32,6,1,5,'#f8dca0');rect(30,8,5,1,'#f8dca0');
    [[11,5,8,0],[17,5,10,1],[23,4,8,3],[28,6,9,2],[36,4,7,0],[41,5,9,4],[47,6,7,1]]
      .forEach(([x,w,h,c])=>book(x,24,w,h,bindings[c]));
    rect(7,24,50,3,edge);rect(7,24,50,2,light);
    for (const [x,w,h,c] of [[11,6,8,3],[18,4,10,2],[23,5,9,0],[30,4,7,1]]) book(x,39,w,h,bindings[c]);
    rect(36,36,16,3,'#71968e');rect(36,33,13,3,'#f4d2a7');rect(38,30,14,3,'#bf8390');rect(40,31,11,1,'#fae3cb');
    rect(4,40,56,4,edge);rect(4,40,56,2,light);rect(8,44,4,3,edge);rect(52,44,4,3,edge);
  }

  function telescope({rect,line,oval}) {
    const outline='#665979', gold='#dfb66f', cream='#f7ddb3';
    // Tripod and pivot. The optical tube rises toward the window.
    line(31,27,17,45,outline,3);line(32,27,45,45,outline,3);line(32,28,31,43,outline,2);
    line(30,30,18,44,'#be997c',1);line(34,30,44,44,'#d7ad87',1);
    rect(15,45,7,2,outline);rect(43,45,7,2,outline);rect(29,43,5,2,outline);
    line(10,7,47,24,outline,6);line(10,7,45,23,'#9b93bf',4);line(10,7,44,22,'#c7c5df',2);
    line(43,22,53,27,outline,3);line(44,23,52,27,'#b196a8',1);
    line(53,26,52,30,outline,3);
    line(11,5,7,14,outline,4);line(12,6,9,13,gold,2);line(10,5,7,12,'#b3d6e0',2);
    line(19,10,16,16,gold,3);line(20,11,18,15,cream,1);
    line(37,18,34,25,outline,3);line(37,18,35,24,gold,2);
    oval(33,28,4,4,outline);oval(33,27,2,2,gold);rect(32,26,2,1,cream);
  }

  function sailboat({rect,line}) {
    const wood='#a46e64', rim='#765860', cream='#fff0ce';
    // A toy yacht sits on a striped sea chest.
    rect(5,32,54,12,rim);rect(7,32,50,10,'#86b4b1');rect(7,35,50,2,'#b3d6c7');
    rect(5,30,54,4,wood);rect(6,30,52,2,'#e1b18a');rect(8,44,5,3,rim);rect(51,44,5,3,rim);
    for(const x of [10,51]){rect(x,33,3,9,'#e6c699');rect(x+1,36,1,2,rim);}
    rect(28,33,7,5,rim);rect(29,33,5,4,'#e5bf7c');rect(31,34,1,2,'#926d62');
    rect(31,0,2,26,rim);rect(33,0,10,2,'#ce7882');rect(33,2,6,2,'#e49c96');
    for(let i=0;i<19;i++){
      const w=Math.floor(i*.93)+1;
      rect(30-w,5+i,w,1,i<11?cream:'#f2dab0');
      const right=Math.floor(i*.72)+1;
      rect(35,5+i,right,1,i%10<6?'#88bfc5':'#e7e9d8');
    }
    line(30,4,12,23,'#b19b83');line(35,5,49,23,'#61989e');
    rect(10,24,43,2,rim);rect(13,26,37,2,'#c57d74');rect(16,28,31,2,wood);
    rect(16,25,31,1,'#f3c697');rect(22,27,21,1,'#e7b095');
  }

  function lamp({rect,line}) {
    const shade='#aa7972';
    rect(14,8,2,29,'#896d65');rect(7,36,16,3,'#896d65');rect(10,34,10,2,'#d4ab81');
    for(let i=0;i<11;i++){
      const w=4+Math.floor(i*.64); rect(15-w,i,w*2+1,1,shade); rect(16-w,i,w*2-2,1,'#e7b989');
    }
    line(13,1,10,9,'#f5d6a8');rect(4,11,23,2,shade);rect(18,13,1,5,'#b88c69');rect(17,18,3,2,'#d8ad71');
  }
  function skyChart({rect,line}) {
    rect(0,0,35,2,'#9e7d75'); rect(2,2,31,27,'#656581');rect(3,3,29,25,'#8684a9');
    const stars=[[6,7],[12,8],[16,12],[21,13],[27,14],[25,20],[19,19],[21,13]];
    stars.slice(1).forEach(([x,y],i)=>line(...stars[i],x,y,'#b4b6ce'));
    stars.forEach(([x,y])=>rect(x,y,2,2,'#ffe2a1'));
    rect(4,20,1,2,'#f9dfc1');rect(26,6,2,1,'#f9dfc1');rect(0,28,35,2,'#ad8b75');
  }
  function lifebelt({rect,oval}) {
    // Paint the circular bands as runs so the wallpaper stays visible through the centre.
    for(let y=-13;y<=13;y++){
      for(let x=-13;x<=13;x++){
        const d=x*x+y*y;
        if(d>169 || d<43)continue;
        const stripe=Math.min(Math.abs(x-y), Math.abs(x+y))<4;
        const color=d>149 || d<58?'#aa8079':stripe?'#d58882':'#f9e4bd';
        rect(15+x,16+y,1,1,color);
      }
    }
    oval(15,0,1,1,'#967c72');rect(14,1,3,2,'#c7a781');
  }
  function bedroom({rect,oval}) {
    rect(9,4,46,36,'#9b777b');rect(11,6,42,32,'#d6eeeb');rect(12,19,40,18,'#b3d0be');
    oval(39,14,4,4,'#ffdea4');rect(30,6,2,31,'#dfaf91');rect(12,21,40,2,'#f3ceac');
    for(let i=0;i<31;i++){
      const width=i<15?10-Math.floor(i/3):5+Math.floor((i-15)/5);
      rect(10,6+i,width,1,'#d89ba4');rect(53-width,6+i,width,1,'#e8adb1');
    }
    rect(7,3,50,2,'#ac847b');rect(8,39,48,3,'#d5a185');
  }
  function branch({rect,oval,line}){
    line(1,21,14,9,'#876057',2);line(9,14,9,3,'#876057');line(12,10,20,10,'#876057');
    for(const [x,y] of [[4,15],[9,4],[14,8],[20,10]]){
      oval(x,y,4,3,'#da829a');oval(x,y-1,3,3,'#ffd3db');rect(x-1,y-1,2,2,'#e6aa50');
    }
  }
  function cherry({rect,oval,line}){
    oval(30,41,21,3,'#c89583');
    rect(28,15,4,18,'#8e6559');line(28,25,16,14,'#91655b',2);line(31,24,44,12,'#94615e',2);
    for(const [x,y,w] of [[13,16,9],[45,16,10],[30,11,14],[24,18,11],[37,18,9]]){
      oval(x,y,w,8,'#cd788b');oval(x,y-2,w-1,7,'#f49db4');oval(x-3,y-4,5,4,'#ffcbce');
      rect(x+1,y+1,2,2,'#ffedd7');rect(x+3,y-4,2,2,'#fff6d8');
    }
    rect(21,32,18,10,'#ad6961');rect(22,32,16,8,'#e49885');
    rect(18,30,24,4,'#af7162');rect(19,30,22,3,'#ffdcae');
    rect(24,35,3,4,'#f6b6a2');
  }
  const props={verger:cherry,chambre:bedroom,lecture:bookcase,etoiles:telescope,mer:sailboat};
  const accents={verger:branch,lecture:lamp,etoiles:skyChart,mer:lifebelt};

  function drawRoom(ctx,id) {
    const theme=resolve(id);
    if(theme==='chambre'||palette(theme))return;
    ctx.save();
    props[theme](brushes(ctx,15,108));
    // Keep the middle of the stage, the child's photo and the book hotspot clear.
    accents[theme](brushes(ctx,theme==='lecture'?212:216,theme==='lecture'?104:77));
    ctx.restore();
  }

  function drawWindow(ctx,id,sky) {
    const theme=resolve(id);
    if(theme==='chambre'||palette(theme))return;
    ctx.save();
    const {rect,oval,line}=brushes(ctx,27,22);
    const night=sky==='nuit', sunset=sky==='soir';
    if(theme==='verger'){
      rect(0,57,66,17,night?'#6c8481':'#97bc91');
      for(const x of [9,20,45,56]){
        rect(x,48,2,13,'#93665e');
        oval(x,46+(x%3),8,7,night?'#b18da3':'#f49eb3');
        oval(x-2,44,5,4,night?'#c198ad':'#ffd0d3');
      }
    }else if(theme==='mer'){
      const sea=night?'#727fa0':sunset?'#a6acb4':'#81bbc1';
      const light=night?'#b9b3c9':sunset?'#f3ceb6':'#d7e8d9';
      rect(0,42,66,32,sea);rect(0,42,66,1,light);
      for(const [x,y,w] of [[5,47,12],[31,51,8],[49,45,9],[39,60,14],[8,66,10],[51,70,7],[0,59,6]])rect(x,y,w,1,light);
      // A low headland and a striped lighthouse in the right pane.
      rect(43,50,15,1,'#80928b');rect(39,51,24,2,'#79867e');rect(47,37,6,13,'#fff0ce');
      rect(47,40,6,3,'#d08c81');rect(46,45,8,3,'#d08c81');rect(46,36,8,2,'#8e7477');
      rect(48,33,4,3,'#f9dd90');rect(47,32,6,1,'#826f75');rect(49,31,2,1,'#826f75');
    }else if(theme==='lecture'){
      const leaf=night?'#78908c':sunset?'#a6ac86':'#92b694', dark=night?'#677e80':'#789782';
      for(const [x,y,h] of [[5,46,19],[14,52,12],[50,43,16],[58,48,13]]){
        rect(x,y+3,2,h,'#927e72');oval(x,y+1,4,8,dark);oval(x-1,y,3,6,leaf);
      }
    }else{
      const dome=night?'#8f96af':'#a2b3c0';
      rect(35,57,20,9,'#b3a5aa');rect(37,58,16,8,'#e6cfba');rect(42,61,4,5,'#938c9e');
      for(let y=0;y<8;y++){
        const half=Math.floor(Math.sqrt(1-((7-y)/8)**2)*10);
        rect(45-half,48+y,2*half,1,dome);
      }
      rect(34,55,22,2,'#787f92');line(45,48,41,54,'#848b9d');
    }
    ctx.restore();
  }

  function preview(canvas,id) {
    canvas.width=256;canvas.height=192;
    const ctx=canvas.getContext('2d');
    const theme=resolve(id);
    ctx.save();ctx.clearRect(0,0,canvas.width,canvas.height);
    const scale=Math.min(canvas.width/64,canvas.height/48);
    ctx.translate((canvas.width-64*scale)/2,(canvas.height-48*scale)/2);
    ctx.scale(scale,scale);
    const mood=palette(theme);
    if(mood){
      const art=brushes(ctx,0,0);
      art.rect(0,0,64,48,mood.wall);
      art.rect(0,40,64,8,mood.floor);
      bedroom(art);
    }else props[theme](brushes(ctx,0,0));
    ctx.restore();
  }
  function locked(id){
    return !MimiFamily.allowed() && Boolean(options.find(theme=>theme.id===id)?.family);
  }
  return {options,palette,resolve,locked,preview,drawRoom,drawWindow};
})();
if(typeof module!=='undefined' && module.exports)module.exports=MimiRoomThemes;
