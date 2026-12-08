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
    canvas.width = canvas.height = 24;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    for (let y=1; y<23; y++) {
      for (let x=1; x<23; x++) {
        const dx=x-11.5, dy=y-11.5, radius=dx*dx+dy*dy;
        if (radius>109) continue;
        if (radius>88) ctx.fillStyle=dy>3?p.shadow:p.rim;
        else if (radius>63) ctx.fillStyle=dy>4?p.lower:dy<0?p.upper:p.side;
        else ctx.fillStyle=p.center;
        ctx.fillRect(x,y,1,1);
      }
    }
    ctx.fillStyle='#fffcf4';
    ctx.fillRect(6,7,2,4);ctx.fillRect(8,5,4,2);ctx.fillRect(17,13,2,2);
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
