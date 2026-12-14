/* The same palettes are used on the game objects and their dressing swatches. */
const MimiProps = (() => {
  const pots = {
    terre: {o:'#875956',q:'#a07360',r:'#df9b81',s:'#f8d3ad',h:'#efbb9c',u:'#c38274'},
    sauge: {o:'#4f675c',q:'#749781',r:'#9dc5a9',s:'#e3edd2',h:'#c4dfbc',u:'#76a18b'},
    azur: {o:'#49657d',q:'#708da8',r:'#9dbed7',s:'#e4f2f1',h:'#bed6e4',u:'#789ebd'}
  };
  const bubbles = {
    nacre: {shadow:'#9c84ac',rim:'#69aeb6',lower:'#efbad8',upper:'#d9f9ee',side:'#a6d9db',center:'rgba(219,248,247,.76)'},
    abricot: {shadow:'#ad7772',rim:'#d79b6b',lower:'#f3b3a5',upper:'#fff2cd',side:'#f1cc98',center:'rgba(255,230,197,.76)'},
    lavande: {shadow:'#806b99',rim:'#a08bbf',lower:'#dab3dd',upper:'#f3edff',side:'#c6b6df',center:'rgba(231,219,252,.76)'}
  };
  function paintBubble(canvas, id = prefs.bubble) {
    const tone=MimiFinishes.get(id);
    const p=tone?{shadow:tone.edge,rim:tone.shade,lower:tone.color,upper:tone.light,side:tone.soft,center:tone.paper+'c0'}:bubbles[id]||bubbles.nacre;
    canvas.width=canvas.height=120;
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    const gloss=ctx.createRadialGradient(51,41,12,60,60,55);
    gloss.addColorStop(0,p.center);gloss.addColorStop(.64,p.upper);
    gloss.addColorStop(.82,p.lower);gloss.addColorStop(.94,p.side);gloss.addColorStop(1,p.rim);
    ctx.beginPath();ctx.arc(60,60,54,0,Math.PI*2);ctx.fillStyle=gloss;ctx.fill();
    ctx.strokeStyle=p.shadow;ctx.lineWidth=2;ctx.stroke();
    ctx.strokeStyle='#fffef9';ctx.lineCap='round';ctx.lineWidth=7;
    ctx.beginPath();ctx.arc(60,60,41,3.67,4.36);ctx.stroke();
    for(const [x,y,r] of [[20,53,4],[87,78,6],[76,88,3]]){
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle='#fffcfb';ctx.fill();
    }
  }
  function potPalette(id=prefs.pot){
    const t=MimiFinishes.get(id);
    return t?{o:t.edge,q:t.shade,r:t.color,s:t.paper,h:t.light,u:t.shade}:pots[id]||pots.terre;
  }
  function applyColors(tone,vars){
    const style=document.documentElement.style;
    for(const [name,shade] of Object.entries(vars)){
      if(tone)style.setProperty('--mimi-'+name,tone[shade]);
      else style.removeProperty('--mimi-'+name);
    }
  }
  function apply(settings) {
    applyColors(MimiFinishes.get(settings.tableware),{
      'dish-glaze':'paper','dish-ring':'color','dish-edge':'edge','dish-mark':'shade','napkin':'soft','napkin-thread':'shade'
    });
    applyColors(MimiFinishes.get(settings.paper),{
      sheet:'light','saved-sheet':'paper',binding:'edge',edge:'shade',strip:'soft'
    });
    document.documentElement.dataset.mimiTableware = settings.tableware;
    document.documentElement.dataset.mimiAlbumPaper = settings.paper;
  }
  return {apply, paintBubble, potPalette};
})();
