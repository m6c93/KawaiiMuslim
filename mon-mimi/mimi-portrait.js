/* The room, keepsake photos and prayer timetable use the same poses and accessories. */
const MimiPortrait = (() => {
  'use strict';
  const assets={
    "welcome": {
      "img": "/mon-mimi/welcome.webp",
      "mask": "/mon-mimi/welcome-mask.png"
    },
    "happy": {
      "img": "/mon-mimi/happy.webp",
      "mask": "/mon-mimi/happy-mask.png"
    },
    "gentle": {
      "img": "/mon-mimi/gentle.webp",
      "mask": "/mon-mimi/gentle-mask.png"
    },
    "snack": {
      "img": "/mon-mimi/snack.webp",
      "mask": "/mon-mimi/snack-mask.png"
    },
    "prayer": {
      "img": "/mon-mimi/prayer.webp",
      "mask": "/mon-mimi/prayer-mask.png"
    },
    "sleepy": {
      "img": "/mon-mimi/sleepy.webp",
      "mask": "/mon-mimi/sleepy-mask.png"
    }
  };
  const loaded=new Map();
  async function load(url){if(!loaded.has(url))loaded.set(url,new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>{loaded.delete(url);reject(new Error('Illustration indisponible'));};im.src=url}));return loaded.get(url)}
  const featherMasks = {"welcome":"data:image/png;base64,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","happy":"data:image/png;base64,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","gentle":"data:image/png;base64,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","snack":"data:image/png;base64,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","prayer":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAgAAAAIAAQAAAADcA+lXAAAFCUlEQVR42u2Zv27cRhDGvyUZ3QG+6GgECFQYPhYpXCqdC8d3QIDUeYNcmVLpg4iKU6TUI+gV8gY07CKlHyAF40pwRRlCwhN496XYXR5Pf/dPlWR+FSWQo52dnW9mVoAgCIIgCIIgCIIgCIIgCIIgCIIgCIIgCIIgCIIgCIIgCIIgCIIgCIIgCIIgCIIgCP9HFv9+F4rI78fbxyTo+yzSALo4B1Q7jTSAURnpQuQmPsVh7CFgbBQGnyVhuxgXhEoxiYwio1xIcICoTXwEoIxLxTmT2DBGnoPFIJABBr5XwBp5+KLLlNzmU4gL65KBf9t+d9yFbmIbFwWFUdVron30YUZugAxgO2V4GDsonK+SEAPbclQ3RwEGVGXeT4Bf95swF9QmIm3mrOYEgBGZMmAFC6CGDt46C0+mDDhANw7wIGULxWoCzFh/F+BCphMwA4AmpMGYdwCO6xyYMWW/Ao9UbAHMuxyY82uGRKHfuAX/CMjGGQGgBgD8VQQYKGwqHSFMkOYVAMzax40iSdaeK+j1IxmHKpJtj/eehOmpXvInfESN8iyPNO/zlTGQ+Lmg1mVcbdy7vKNEOAfRRo2p9qCbeEahuNZedVmYFCq7gjb3WkHy8+D1DQCcB0pahlJ/UnuJ2suZfZryjXah77OcVvD6h+FPH7zPQYqlfcwBfP7t8Bi4GMgum200NzDtUdfLvIOWnZmcXgEAzgDMf8vdV5BPbuS0qgaF5uFT+NVb26AxKJn6SbsbzNz7HsfgyopwWpEXRg827iu4vydwMJCs7I5lr7fS5GEgO7UujPeAceW/iXv24fBZkCCno22Tw83zufcmrh/fd3PioQdLVQIq5PrFNJX1lOTfrb8L5TsAOdI8v61hd3GhBLBENq13B3/XZFInAGAVofrSPHx0NkCUfWsSFoV9AOmN0tj86GpgbF55vvvr+q2rgXYZObnWDYAMaRVqoCgAjPFCH2u7HC7cwwgA+YLXxp7EeWob6ZKmuWCjj3Lr7EK+BtBfHPUV5tx5di4Obk9k5/5g8QSDK49+6K9bZxd2ZOzd9SA8aECpEkBqv/vGePMxPXIVxFd6XjIqMmVDkmycR9+MADC5fg126ixnk8zM7XYFJ/oUvHRdgdYxe/62Re7K+SB9sXMMDvUHrUebtyOirbF06pGN1e7lg5VZ96mjHkSRJc284B5G219pTgJL2+TuIdTNgE1m7u2IhLsBUxR+vwLWvwS4MDIGxu34Zm1zMXDQR/Qw7irsIg9pcGoc21MAkN10d2x0McC+tVS3GHhYE60a6VTsvPdg1m0T4SlwroV95W7gDdZm79pJUG1UvZY3n9X9mWpfOBtYq6zRGTxMq+a9TyRnJDknZiRNTKrCdQUpgCWAdX2h6kGFcN6DXkbN7ut2YL04czXAPobN/uAcqIVvLpxfFIdbbbn0uJwvRs1AErSaM/e5GR01OpFGJFlPh4222wp0c6CqsVW3K7wfiP2DBurV+BSgqW5nC4CqQOXuQYJOkVBGEo4H/ZUrPynS1paUZOf5r65iChK6uWtGJFli6dXqAkpdKyhnXqLa3uzzvC7iEmxghLXTW1FWXrK+Gcr65s758d4wAP0lqN5ETz4dXKLOSf8rWcXtV+n2OtYrnVfKJNYa146RiwEmf5r4j55h4X8ZeaMzmcQaiCKP6Q8GSh9lgLEGov9NKwiCIAiCIAiCIAiCIAiCIAiCIAiCIAj/Jf4BObgcc9ALYTwAAAAASUVORK5CYII=","sleepy":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAgAAAAIAAQAAAADcA+lXAAAFFklEQVR42u2avW7bVhTH/5ekLRZwIw5pYwRGxHbq6NFDETHt4sfwI2Tw0CGA6Hbp1j5Cxj4GWwSFx4wdmcQFPNKFUNAGxdOBpMRLfd1zb4u2wPktliXrr3PPN2kBgiAIgiAIgiAIgiAIgiAIgiAIgiAIgiAIgiAIgiAIgiAIgiAIgiAIgiAIgiAIgiAIgiD8Kyj9V4+v8IFyNxM+R+hiwSwPULoI/Jx8qrmBK6ASvHFyoodjNw8+xxGAYvVEwLYAoHeRvQAAXOX2PlAporGLCzzgVYgLJ4EqPKjsj3AC+MXTfi4zBf4A8P2FQyLFABIXJybw6Yqq0FoghU++JsCuxiPUDsXkAxE9cnBBAEzKsdsR4jJya6qJyrUS5AkcA3gLwKfUTuAGwC8A7lRm58QYisZEDsWEwzoC5r185gp0Afxyy6Tbd4KCCgDvYssjnOOL5sGk8qwEHp+cN1kUWZZjFSgiIspPA8/m/aoKQEREH/KRb5MIPgXFjIjoVxwgthAY0YgaFBWxhRNDPDQPFl85rTjA/MwuCBNqgkAFUWFjQYx2qj6xKqZxnoCah79ZhZCIKKcO7hGmldti47ef21hwx7fgY6V27TxmMxUAwgSAPprMBN4CKgXwGNB3NE4YszV7zAXOAODawQfnAHCvPfUjR0DpDVk/h4nAs3aO3avVTPRyhsBn7fsD2zzsptAroGtJxGnrfrpM6GUoibmWtO+ivCuKyrMRmBGlrUDJOcLlasdbUj5lCFxvmMPF3PwEX3eeU0RUTNvGEPEucpquRETluBFII/MjdNXfrEURP41OlkEkonLSWIBn5hYEG1YZwvuM21AOB8e6MBZoP6rqX3HPGQ1FtYW/6LuvYAhQf81djdmsMhVYXh3oF4tnv3M3S18LI5XK1IJTPR1ibldWP+lNtOtOo9TUgnxjZRpboA71xpilXIEw2XUXar9A/dGGdsRyYql99GJmuR9gWb7J1pa7xQdN75q+mLZPvGFacNhM4WSWDvqT8RFSrah9thM/aX58u6xNbh7Mh39FCU/A4YaPlnj+csXtBkOlmHmwf+7sbkfb82a3wP32l54YCWy/vqxujQQu9s78PQLR/ooxi8L6UTJehkyWeVA1eVDCaLg2L442NHPD+w6tQLFcL1cW+DC3YNO9u5CMBNoBGvQUbiIAWKwai0EUFmmx/uQ3nDD6w0G1CHBrffXejrrXtgIv0IXWTqBz/oGtQM2uhUEZzT0A8Ks/U1OBUP+T4mhoyT6BU+AgXYuBZ34EfQwskpe9xfuf78prJXvHvHJUjbdWxbx6nJlGQQ362TE3Dx4N9w12Iqn+PC89ZlfOcYoLteoGI2YUCEj2XmUF+7JoXG+qpcTw/hUNyGfNzxqOmVh7rqlsVo3j6639PjSzYOstvFv8fdW4K4zR5bZXXpeWFuTNTazFleER4o2T7tJ8rXg/0/Oo9olosC7vsiCunRdNxxV6Uk70IxQ+EVGu1dIuC4pgWwZnZgIlBptFwfTBA/TbTYu4icDU2FeVr7mgatp6HhtHQYv4DebaNxeMOlLa+/wUUBV+IOJ05UTPOgrBu2rTvP4S8Cjj3cwclb0ltwBiJMEkZwj4AwF2LSwC12L67j4GQNHmUWkSR4yJqB7ZHgF547H7FL3b8RyOYhBRjfFaIzLldCVgM52B9hsfdwqWjODr/2bm9sSHDMAcDsSYuX4BCsBRhv8zAQRBEARBEARBEARBEARBEARB+E/xF0M9TwnB/qSlAAAAAElFTkSuQmCC"};
  const pillowMask = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAgAAAAIAAQAAAADcA+lXAAAC8UlEQVR42u3YMW4TQRQG4H/GjuPCio2ERCrHR4COIiLLCbiCbxDKdJgTwBE4AxWiYegQBeIICzSUG8lFjKwdCu/GO7sG9r0Xuv9rYlnZ329m3o5nDRARERERERERERERERERERERERERERERERERERERERERERERERERERH1dWoNiMF2vYul4ipfvxgCcIWlfhzHGFf6+l+EsxhjoR9CwBLAVD+EeyHGGGOurqA4BgDMDYu4o+2FMS53ATfqEqZVCeqVPK4C1M10VgVE5SpgUb/IVQEZsvqtubKC/YIGYwDONVOY1Y0kbaa6glmzlCeKgJ/N3cjl8oCvo+a7b2yTCDztX4Lb/Zlsk7toM5ZWsEZyyUg+hPj6QF2CIQARugS//1bQ8fWGlHoZtNtJ5UcQVtBe94l0CMur1gYpDQhukbxdZrZWhnfCgEG7PUa/ZItwst+UK7msgu7nzW1zIO7Eh3++SXStDOCLdQiPUIgCOv+9cbIK1p3bayULGNpWAdhaA7ouZUmD2FZYK5hYAwYrRcB1ppzEc5SK00lSwcluK0sOHaKA2eGG7hvwuX3W663qYOnxslOBBz7Vd2GmCdgA76t3jsL+IUbVSF62CrVnBTo3g6iCt8IPbAfMFB2QBGyRC4/57XZwAFRz4G4f2trnrJ6nRb+/l5xlDrAB4tIyCePGg1/tRjIHAOBaP0BEL2xlr/mCbl5UWibxoJUwYHRtrOC010f+bQjtWVsKAxavgqkCF2DjSlzIW9H32PN7nxBKHKUVbGUVlKWmF5tDWBsDfHdP6jPwRsCDd6293bssCCo4cKT59/XNgEPPKLmtD/BYFfDR3RqrOjFYdqSV6W6a756g9Z1YYGzrxA1mEHdjI2CoemRIGun+wjSLbtB7E7jLb6bERfwQt1f6CjIozknNgDzHc0D4w/IwuXfd1FSBN/bBbhW2BSx3o3gK2qbiX8aTCs5K+VNTEvBtaJvEu+CitQJzwHcQERERERERERER0X/zG+AEQzKuSw8VAAAAAElFTkSuQmCC";
  const knotCenters = {
    welcome: [237, 303], happy: [196, 264], gentle: [180, 303],
    snack: [233, 341], prayer: [255, 318], sleepy: [218, 346]
  };

  const fabricRamps = {
    rose: [[52,31,67],[116,53,92],[196,87,135],[242,149,175],[255,227,218]],
    lilas: [[45,36,82],[85,65,123],[148,105,182],[202,166,224],[249,226,250]],
    abricot: [[76,38,64],[146,72,81],[209,114,106],[247,175,132],[255,231,191]],
    pistache: [[51,54,60],[84,112,94],[129,167,119],[180,206,149],[233,244,197]],
    lavande: [[59,44,80],[107,84,133],[148,119,178],[199,176,222],[240,225,249]]
  };
  const featherRamps = {
    sorbet: [
      [[81,62,81],[156,112,84],[214,165,102],[251,204,139],[255,242,196]],
      [[87,55,80],[151,80,100],[211,117,129],[245,167,159],[255,218,191]],
      [[83,45,79],[141,65,114],[200,106,144],[238,151,179],[255,204,212]]
    ],
    aurore: [
      [[42,56,86],[72,101,147],[111,159,187],[165,204,221],[213,239,245]],
      [[64,52,98],[99,85,155],[143,131,197],[186,178,229],[222,221,248]],
      [[39,68,88],[66,110,132],[111,174,174],[161,216,197],[219,243,216]]
    ]
  };
  const broochDesigns = {
    etoile: {rows:['....o....','...oyo...','...oyo...','oooyyyooo','.oywyyyo.','..oyyyo..','..oyyyo..','.oyo.oyo.','.oo...oo.'], colors:{o:'#97613f',y:'#ffca5f',w:'#ffedaf'}},
    noeud: {rows:['ooo.....ooo','oppy...yppo','opwyoyoywpo','opppypyyppo','.opddpddpo.','..oooyooo..','...oo.oo...'], colors:{o:'#8b4e71',p:'#f6a1bf',d:'#d57d9c',w:'#ffe2de',y:'#dc859e'}},
    perle: {rows:['...ooo...','.ooyyyoo.','.oywwpyo.','oywwwppyo','oywwpppyo','oywppdpyo','.oyppdyo.','.ooyyyoo.','...ooo...'], colors:{o:'#92758d',y:'#efc88a',p:'#f5e5ed',w:'#fffdf4',d:'#d8c6df'}}
  };

  // The same fabric, clip and ribbon pixels appear in the wardrobe and on the companion.
  const wearStyles={
    'pastel-petale': ['À pois','Marguerite','Nœud vichy rose', 'dots','daisy','ginghamBow'],
    'pastel-corail': ['À carreaux','Fraise','Nœud fraise', 'checks','berry','berryBow'],
    'pastel-miel': ['Petits soleils','Couronne','Ruban médaille', 'sun','crown','medal'],
    'pastel-tilleul': ['À chevrons','Duo de feuilles','Ruban en épis', 'zigzag','sprig','sprig'],
    'pastel-eucalyptus': ['Petites feuilles','Papillon','Ruban papillon', 'leaves','butterfly','butterfly'],
    'pastel-lagon': ['Marinière','Coquillage','Longs rubans', 'stripes','shell','tails'],
    'pastel-bleu': ['Petits nuages','Nuage','Rosette double', 'clouds','cloud','double'],
    'pastel-iris': ['Nuit étoilée','Croissant de lune','Nœud de fête', 'stars','moon','gift'],
    'pastel-mure': ['Petits cœurs','Cœur','Ruban cœur', 'hearts','heart','heart'],
    'pastel-caramel': ['Pied-de-poule','Petit livre','Ruban tressé', 'checks','book','braid'],
    'collection-sakura': ['Foulard Sakura','Houppe fleurie',null, 'blossom','daisy',null]
  };
  const wearKeys={scarf:0,crest:1,ribbons:2};
  function wearName(key,id){return wearStyles[id]?.[wearKeys[key]] || null;}
  const fabricPrints={
    dots:['.ww....','.ww....','.......','....ww.','....ww.','.......'],
    checks:['wwll','wwll','ll..','ll..'],
    sun:['...l....','..www...','.wwyww..','..www...','...l....','........','........'],
    zigzag:['ww....','..w..w','...ww.','......','......'],
    leaves:['..ww...','..wl...','.lt....','tt.....','.......','.......'],
    stripes:['wwww','llll','....','....','....'],
    clouds:['..ww....','.wwww...','wwwww...','........','........','........'],
    stars:['..w....','..w....','wwyww..','..w....','..w....','.......','.......','.......'],
    hearts:['.w.w...','wwwww..','.www...','..w....','.......','.......','.......'],
    blossom:['.w.w....','wwwww...','.wyw....','wwwww...','.w.w....','........','........','........']
  };
  const scarfCuts={
    kerchief:['eee.........eee','elceee...eeecle','.elccceeecclle.','..elcccccccle..','...eccccccce...','....eccccce....','.....eccce.....','......ece......','.......e.......'],
    sailor:['eee.........eee','elceee...eeecle','elcccceeecclcce','ellccccccccllle','eccclcccclcccde','ecllclcclcllcde','ecccclllcccccde','.eeee.c.c.eeee.','.....ecece.....','.....ee.ee.....'],
    collar:['.eee.......eee.','ellce.....eclle','elccceeeeeeclce','eclcccelcclccce','elccccececcccde','.ecccce.ecccce.','..ecce...ecce..','...ee.....ee...'],
    wrap:['.eee.......eee.','elcceeeeeeeccde','elccccccclcccce','eclllllclccclde','.eccccclcccdde.','..eeeccceeeee..','....elcce......','...eclcce......','..eclcce.......','..ececce.......','..ee.ee........'],
    fringed:['.eee.......eee.','elcce.....eclce','elccceeeeeclcce','.elccccccclcce.','..eclccccclce..','...eccclccce...','...eccececce...','...eee.e.eee...','....ee.e.ee....','.....e...e.....']
  };
  const printCuts={checks:'wrap',leaves:'collar',sun:'collar',stripes:'sailor',stars:'wrap',zigzag:'fringed'};
  const clipPixels={
    daisy:['.....eee.....','..eeewwweee..','.ewwllwllwwe.','.ewwwwlwwwwe.','..elwwywwle..','.eewwyyywwee.','ewllwyyywllwe','ewwwwyyywwwwe','.eewwwywwwee.','..ewwwlwwwe..','.ewwllellwwe.','..eee...eee..'],
    berry:['....e..e....','...egeege...','....eggge...','..eeeggggee.','.elccgtgcce.','elwcccccccce','ecccyccywcce','ecwyccccycde','.ecyccyccde.','..eccccdde..','...eecdde...','.....eee....'],
    crown:['.ee....ee....ee.','eyye..eyye..eyye','eyyye.eyye.eyyye','eylwyeelyeeylyye','.eylyyyyyyyylye.','.eyyycyyycyyyye.','..ewyyyyyyyywe..','..ecccccccccce..','..eeeeeeeeeeee..'],
    sprig:['..........eee','........eetge','.......etggge','..eee.etggge.','.elgleetgge..','elggggedge...','eggcggdge....','.eggcgde.....','..eeegde.....','....edgge....','...edgggte...','..ede.eeee...','..ee.........'],
    ginghamBow:[
      '.eee.........eee.', 'elwllee...eelwlle', 'ewlwlcce.eclwlwle', 'ellwllceyecllwlle',
      '.ecclweeyeeclcce.', '..eeeecyyyceeee..', '....ele.e.ece....', '...elwle.elwle...',
      '..elwle...elwle..', '..eeee.....eeee..'
    ],
    berryBow:[
      '.eee.........eee.', 'elwlee.....eelwle', 'elclcce.g.geclcce', 'ecllcegggggecccde',
      '.ecccerrrwrcccde.', '..eecerrwreecce..', '...ee.eree..ee...', '...elce.e.elce...',
      '..elce.....ecce..', '..eee.......eee..'
    ],
    medal:['ee...ee...ee','elcee..eecee','elclceelccce','.eclcccclce.','..eclcclce..','...eeecee...','....eyye....','...eywwye...','..eywwyyye..','..eyyyyyye..','...eyyyye...','....eeee....'],
    tails:['ee.........ee','elcee...eecle','elccceeecclce','.elcceyeccce.','..eeceyecee..','...ece.ece...','..ecce.ecce..','..ecle.elce..','.eclce.eclce.','.ecce...ecce.','eclce...eclce','ee.ce...ec.ee','...ee...ee...'],
    double:['..eeee.eeee..','.elllcecllle.','elwcceyeclwce','eccceyyyeccce','.eccceyeccce.','..eeeccceee..','....elce.....','...elccce....','...eecee.....','....ece......','....eee......'],
    braid:['eee....eee','elcee.ecle','eccceelcce','.eccyycce.','..eeyyee..','...elce...','....ecce..','...ecce...','..ecce....','..ecce....','...ecce...','....eee...']
  };
  const clipModels={butterfly:['accessory','pastel-eucalyptus'],shell:['satchel','pastel-lagon'],
    cloud:['satchel','pastel-bleu'],moon:['satchel','pastel-iris'],heart:['satchel','pastel-mure'],
    book:['satchel','pastel-eucalyptus'],gift:['wall','pastel-mure']};
  function wearPalette(f){
    return {e:f.edge,c:f.color,d:f.shade,l:f.soft,w:'#fff5dc',y:'#f5c66f',g:'#669978',t:'#a9c999'};
  }
  function fabricPixel(print,x,y){
    return print[y%print.length][x%print[0].length];
  }
  function wearArt(key,id){
    const style=wearStyles[id],part=wearKeys[key];
    if(!style || part===undefined || !style[part+3])return null;
    const motif=style[part+3],palette=wearPalette(MimiFinishes.get(id));
    if(motif==='berryBow')Object.assign(palette,{e:'#8b4e63',c:'#ed8e9f',d:'#c86f88',l:'#ffc2cb',g:'#648860',r:'#d4445c'});
    if(key==='scarf'){
      const print=fabricPrints[motif];
      const cut=scarfCuts[printCuts[motif] || 'kerchief'];
      const rows=cut.map((row,y)=>Array.from(row,(ch,x)=>{
        const stitch=fabricPixel(print,x,y);
        return (ch==='c'||ch==='l') && stitch!=='.'?stitch:ch;
      }).join(''));
      return [rows,palette];
    }
    const model=clipModels[motif];
    const rows=model?MimiFinishes.modelArt(...model)[0]:clipPixels[motif];
    return rows?[rows,palette]:null;
  }

  function broochFor(id) {
    const design=MimiFinishes.modelArt('accessory',id);
    return design ? {rows:design[0],colors:design[1]} : broochDesigns[id];
  }
  function drawnAccessory(key,id) {
    const f=MimiFinishes.get(id);
    if(!f)return mimiStylePixels[id];
    if(key==='satchel')return MimiFinishes.modelArt(key,id);
    if(key==='ribbons')return wearArt(key,id);
    if(key!=='caress')return null;
    const floral=['pastel-petale','pastel-corail','pastel-mure'].includes(id);
    const silky=['pastel-lagon','pastel-bleu','pastel-iris'].includes(id);
    const base=floral?'petales':silky?'etoiles':'coeur';
    return [mimiStylePixels[base][0],{e:f.edge,o:f.edge,p:f.color,l:f.soft,d:f.shade,a:f.soft,w:f.light,c:f.color,g:'#74977f',y:f.soft}];
  }
  function drawBrooch(ctx, poseName, id) {
    const shape = broochFor(id), anchor = knotCenters[poseName];
    if (!shape || !anchor) return;
    const scale = 4;
    const x = anchor[0] - Math.round(shape.rows[0].length * scale / 2);
    const y = anchor[1] - Math.round(shape.rows.length * scale / 2);
    shape.rows.forEach((row, dy) => [...row].forEach((pixel, dx) => {
      if (pixel === '.') return;
      ctx.fillStyle = shape.colors[pixel];
      ctx.fillRect(x + dx * scale, y + dy * scale, scale, scale);
    }));
  }

  // Distinct pixel accessories with anchors measured on all six original 512 px poses.
  const mimiStylePixels={
    velours:[['.eee..eee..','eplpeeplpe.','epppeepdpe.','.epdeeppe..','..edeede...','..epe.ede..','.eple..epe.','eplde..edpe','eeeee..e.ee'],{e:'#874f70',p:'#e793af',l:'#ffd4d9',d:'#be718e'}],
    ciel:[['.eee..eee.','elcleelcce','eccceecde.','.ecdeece..','..eece....','...ece....','...ecee...','...ecce...','...ee.e...'],{e:'#547d9a',c:'#8bc5da',l:'#ddf6f2',d:'#71a9c6'}],
    postiere:[['..ooooooo..','.oddddaddo.','odddddadddo','owwwwwwwwwo','ollllllcllo','ollllllyllo','odcccccccco','.odddddddo.','..ooooooo..'],{o:'#84524f',d:'#b87557',a:'#d59a68',w:'#f7cd99',l:'#e9ae78',c:'#cc8e62',y:'#ffdf9a'}],
    fraise:[['......g....','..gg.ggg...','...gggggg..','..opgggppo.','.olpppppppo','olppwppwppo','opwppwpppwo','.opppppppo.','..opwwppo..','...oppdo...','....ooo....'],{o:'#965668',p:'#dc8192',l:'#f6a4ae',w:'#ffddbf',d:'#c46782',g:'#679975'}],
    coeur:[['.ee.ee.','epppppe','eplpppe','.epppe.','..epe..','...e...'],{e:'#a85476',p:'#e694ad',l:'#ffd3da'}],
    petales:[['..ddd..','.dlppd.','dlpppd.','.dppd..','..dd...'],{d:'#bb718e',l:'#ffe1dd',p:'#eea9bf'}],
    etoiles:[['...d...','..dld..','.ddldd.','ddlllyy','.ddydd.','..dyd..','...d...'],{d:'#af824f',y:'#edbf6d',l:'#fff1ad'}]
  };
  function drawStylePixels(ctx,design,x,y,scale){
    if(!design)return;
    const [rows,palette]=design;
    rows.forEach((row,j)=>[...row].forEach((ch,i)=>{
      if(!palette[ch])return;
      ctx.fillStyle=palette[ch];ctx.fillRect(x+i*scale,y+j*scale,scale,scale);
    }));
  }
  // The knot stays attached while the two outer loops spring back after a hop.
  function drawRibbon(ctx,id,x,y,scale,swing){
    const design=drawnAccessory('ribbons',id);
    if(!design)return;
    const [rows,palette]=design,half=(rows[0].length-1)/2;
    const left=Math.round(x-(half+.5)*scale),top=Math.round(y-2*scale);
    if(!swing){drawStylePixels(ctx,design,left,top,scale);return;}
    rows.forEach((row,j)=>[...row].forEach((ch,i)=>{
      if(!palette[ch])return;
      const bend=Math.round(swing*2.7*scale*((i-half)/half)**2);
      ctx.fillStyle=palette[ch];
      ctx.fillRect(left+i*scale,top+j*scale+bend,scale,scale);
    }));
  }
  function hingedPixels(ctx,design,left,top,scale,x,y,angle){
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    drawStylePixels(ctx,design,left-x,top-y,scale);
    ctx.restore();
  }

  // Cache only the tinted body. A short gesture redraws just the fabric, ribbons and pouch.
  // Normal photos and wardrobe thumbnails take the static path and allocate no extra canvas.
  const movablePortraits=new WeakMap();
  function dressPortrait(canvas,pose,options,draw){
    if(options?.animateWearables && pose!=='sleepy' && pose!=='prayer'){
      const body=document.createElement('canvas');
      body.width=canvas.width;body.height=canvas.height;
      // A detached pixel copy survives source clears on WebKit, including initially hidden poses.
      const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height);
      body.getContext('2d').putImageData(pixels,0,0);
      movablePortraits.set(canvas,{body,draw,frame:0});
    }
    draw(0,0);
  }
  function animateWearables(canvas,gesture,drawBody){
    const portrait=movablePortraits.get(canvas);
    if(!portrait)return;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    if(document.hidden || reduced.matches)return;
    cancelAnimationFrame(portrait.frame);
    const start=performance.now(),snack=gesture==='snack',duration=snack?840:680;
    const ctx=canvas.getContext('2d');
    function step(now){
      if(movablePortraits.get(canvas)!==portrait)return;
      const t=document.hidden || reduced.matches
        ? 1 : Math.max(0,Math.min(1,(now-start)/duration));
      const spring=Math.sin(t*Math.PI*3)*(1-t);
      const lift=snack?Math.sin(t*Math.PI)**2:0;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      if(drawBody && t<1)drawBody(ctx,portrait.body,t);
      else ctx.drawImage(portrait.body,0,0);
      portrait.draw(spring,lift);
      portrait.frame=t<1?requestAnimationFrame(step):0;
    }
    portrait.frame=requestAnimationFrame(step);
  }

  // The pouch rests next to Mimi's cushion or mat when she curls up or prays.
  const mimiBagPos={
    welcome:[210,330,283,386],happy:[164,286,225,323],gentle:[198,319,263,386],
    snack:[206,351,285,369],prayer:[425,360],sleepy:[422,373]
  };
  function drawMimiBag(ctx,poseName,id,swing){
    const design=drawnAccessory('satchel',id),p=mimiBagPos[poseName];
    if(id==='aucun'||!design||!p)return;
    const custom=Boolean(wearStyles[id]);
    const resting=custom && p.length===2;
    const [x,y]=resting?(poseName==='prayer'?[364,383]:[395,381]):p.slice(-2);
    if(p.length===4){
      const steps=Math.ceil(Math.max(Math.abs(x-p[0]),Math.abs(y-p[1]))/4);
      for(let i=0;i<=steps;i++){
        const left=Math.round(p[0]+(x-p[0])*i/steps),top=Math.round(p[1]+(y-p[1])*i/steps);
        ctx.fillStyle='#986f6e';ctx.fillRect(left,top,5,5);
        ctx.fillStyle='#ebc8a9';ctx.fillRect(left,top,2,3);
      }
    }else{
      ctx.strokeStyle='#a5756e';ctx.lineWidth=4;ctx.strokeRect(x-9,y-9,18,18);
    }
    const scale=p.length===2?5:custom?7:5;
    hingedPixels(ctx,design,x-Math.round(design[0][0].length*scale/2),y,scale,x,y,.32*swing);
  }
  // Lower edges follow the seam between the white crest and the green scarf in each pose.
  const mimiCrestAreas={
    welcome:[316,37,423,124,96],happy:[301,12,414,112,77],
    gentle:[276,40,389,132,100],snack:[260,43,376,138,107],
    prayer:[262,24,386,122,87],sleepy:[207,61,326,156,132]
  };
  const mimiCrestColors={
    peche:[[58,34,73],[137,76,108],[225,131,129],[255,201,156],[255,242,212]],
    violette:[[57,40,78],[104,75,136],[171,138,207],[222,193,239],[255,240,251]]
  };
  function drawMimiCrest(ctx,poseName,id){
    const ramp=MimiFinishes.get(id)?.ramp || mimiCrestColors[id],area=mimiCrestAreas[poseName];
    if(!ramp||!area)return;
    const [x,y,right,bottom,join]=area,w=right-x,h=bottom-y;
    const img=ctx.getImageData(x,y,w,h),rgba=img.data;
    for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++){
      // The scarf seam slopes gently down towards the flower on the right.
      const k=4*(dy*w+dx);
      if(!rgba[k+3]||y+dy>join+dx*.38)continue;
      if(Math.max(rgba[k],rgba[k+1],rgba[k+2])<92)continue;
      applyBirdTint(rgba,k,ramp,.88);
    }
    ctx.putImageData(img,x,y);
    if(wearStyles[id] && id!==MimiFinishes.sakuraId){
      const clip=wearArt('crest',id),scale=4;
      drawStylePixels(ctx,clip,Math.round(x+w*.72-clip[0][0].length*scale/2),Math.round(y+h*.45-clip[0].length*scale/2),scale);
    }
    if(id===MimiFinishes.sakuraId){
      const flower={rows:['..ww.ww..','.wppwppw.','.wpppppw.','wwppyppww','wppyyyppw','.wpppppw.','..wpwpw..','...w.w...'],
        colors:{w:'#fff3df',p:'#e49cb2',y:'#d8a05f'}};
      drawStylePixels(ctx,[flower.rows,flower.colors],x+w*.43,y+h*.42,3);
    }
  }

  const decodedBirdMasks = new Map();
  function readBirdMask(url) {
    if (!url) return null;
    if (!decodedBirdMasks.has(url)) {
      const pending = load(url).then(img => {
        const surface = document.createElement('canvas');
        surface.width = img.naturalWidth;
        surface.height = img.naturalHeight;
        const ctx = surface.getContext('2d', {willReadFrequently:true});
        ctx.drawImage(img, 0, 0);
        const rgba = ctx.getImageData(0, 0, surface.width, surface.height).data;
        const mask = new Uint8Array(surface.width * surface.height);
        for (let i=0; i<mask.length; i++) mask[i] = rgba[i*4];
        return mask;
      });
      decodedBirdMasks.set(url, pending.catch(error => { decodedBirdMasks.delete(url); throw error; }));
    }
    return decodedBirdMasks.get(url);
  }

  function featherBand(red, green, blue) {
    // Cyan edging, lilac shadows and pink tips each get their own colour ramp.
    if (red > blue && red > green) return 2;
    if (blue > green && red > green * 0.88) return 1;
    return 0;
  }

  function applyBirdTint(rgba, offset, ramp, strength) {
    const lum = (.2126*rgba[offset] + .7152*rgba[offset+1] + .0722*rgba[offset+2])/255;
    const scaled = Math.min(3.999, lum * 4.12), low = Math.floor(scaled), f = scaled-low;
    for (let k=0; k<3; k++) {
      const tinted = ramp[low][k]*(1-f) + ramp[low+1][k]*f;
      rgba[offset+k] += (tinted-rgba[offset+k]) * strength;
    }
  }

  // Coordinates use the shared 256 px canvas for the four animal silhouettes.
  const collars={
    'chat-creme':[[119,160],[116,163],[145,176]],'chat-lilas':[[104,151],[112,156],[149,180]],
    'chien-beagle':[[112,135],[109,136],[133,191]],'chien-spitz':[[105,142],[108,148],[144,182]]
  };
  // Inner ear / fur tuft centres in each source image (hello, calm, asleep).
  const headClips={
    'chat-creme':[[179,73],[169,65],[137,112]], 'chat-lilas':[[163,70],[166,64],[122,99]],
    'chien-beagle':[[183,97],[181,101],[145,153]], 'chien-spitz':[[153,63],[151,64],[111,111]]
  };
  const bowRows=['eee.....eee','ewle...elce','ellce.eccce','eclleyelcde','.eccyeycce.','..eeeyeee..','...el.el...','..ele.ece..','..eee.eee..'];
  function bow(ctx,x,y,scale,color='#ed9eb8'){
    drawStylePixels(ctx,[bowRows,{e:'#794961',c:color,l:'#ffd9df',d:'#bb7495',w:'#fff0df',y:'#edc783'}],x,y,scale);
  }
  async function paintPet(c,pose,outfit,current,options){
    const key=outfit.companion;
    const mode=pose==='sleepy'?'sleep':pose==='prayer'||pose==='gentle'?'calm':'hello';
    const [img,ribbon,clip,bag,pin]=await Promise.all([
      load(KMCompanion.src(key,mode)),MimiArt.piece('ribbons',outfit.ribbons),
      MimiArt.piece('crest',outfit.crest),MimiArt.piece('satchel',outfit.satchel),MimiArt.piece('pin',outfit.accessory)
    ].map((asset,i)=>i===0?asset:asset?.catch(()=>null)));
    if(!current())return;
    c.width=c.height=256;
    const ctx=c.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;
    if(pose==='prayer'){
      ctx.fillStyle='#bc8c9b';ctx.beginPath();ctx.moveTo(51,214);ctx.lineTo(197,218);ctx.lineTo(159,249);ctx.lineTo(11,243);ctx.closePath();ctx.fill();
      ctx.fillStyle='#edbdc6';ctx.beginPath();ctx.moveTo(54,218);ctx.lineTo(187,221);ctx.lineTo(155,244);ctx.lineTo(22,239);ctx.closePath();ctx.fill();
      ctx.fillStyle='#fff0cc';for(let i=0;i<8;i++){ctx.fillRect(12+i*18,243+i*.65,3,4);}
    }
    if(mode==='sleep'){
      ctx.fillStyle=MimiFinishes.get(outfit.pillow)?.color||({lavande:'#c3a9d8',pistache:'#afd2b1'}[outfit.pillow]||'#eeb8c7');
      ctx.beginPath();ctx.ellipse(128,229,112,17,0,0,Math.PI*2);ctx.fill();
    }
    ctx.drawImage(img,0,0,256,256);
    const tint=MimiFinishes.get(outfit.plumage)?.color||({sorbet:'#eeafbd',aurore:'#91c3cd'}[outfit.plumage]);
    if(tint){
      const image=ctx.getImageData(0,0,256,256),p=image.data,[r,g,b]=MimiFinishes.rgb(tint);
      for(let i=0;i<p.length;i+=4){
        if(!p[i+3]||p[i]<110 || p[i+1]<90 || p[i+2]>p[i]+25)continue;
        const light=(p[i]+p[i+1]+p[i+2])/765;
        p[i]=p[i]*.54+r*light*.46;p[i+1]=p[i+1]*.54+g*light*.46;p[i+2]=p[i+2]*.54+b*light*.46;
      }
      ctx.putImageData(image,0,0);
    }
    const poseIndex=mode==='hello'?0:mode==='calm'?1:2;
    const [x,y]=collars[key][poseIndex];
    const scarf=MimiFinishes.get(outfit.scarf)?.color||({rose:'#eb94b0',lilas:'#bb97d4',abricot:'#f1ac7f'}[outfit.scarf]||'#82c9ad');
    const resting=mode==='sleep';
    const sx=resting?59:x,sy=resting?221:y;
    const [cx,cy]=headClips[key][poseIndex];
    const bx=resting?201:x+35,by=resting?224:y+54;
    const print=MimiArt.printIndex(outfit.scarf);
    ctx.imageSmoothingEnabled=true;
    function wear(img,x,y,size,angle){
      if(!img)return;
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);
      ctx.shadowColor='#49283655';ctx.shadowBlur=1.6;ctx.shadowOffsetY=1;
      ctx.drawImage(img,-size/2,-size/2,size,size);ctx.restore();
    }
    if(clip)wear(clip,cx,cy,32,.21);
    else if(outfit.crest && outfit.crest!=='nature')bow(ctx,cx-11,cy-9,2,outfit.crest==='peche'?'#ec9c89':'#bc9fe0');
    dressPortrait(c,pose,options,(swing,lift)=>{
      if(bag){
        ctx.save();ctx.translate(bx,by);ctx.rotate(swing*.23);
        ctx.beginPath();ctx.moveTo(resting?-18:sx-bx-13,resting?-12:sy-by+6);
        ctx.quadraticCurveTo(-6,-18,15,-9);
        for(const [color,w] of [['#794227',4],['#f5ba77',2]]){
          ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke();
        }
        wear(bag,0,0,resting?34:43,.1);ctx.restore();
      }
      ctx.save();ctx.translate(sx,sy);ctx.rotate(.09*swing-.06*lift);
      if(resting)ctx.scale(.75,.75);
      const bib=new Path2D('M-29 -2 Q0 6 29 -2 Q25 11 1 23 Q-21 15 -29 -2Z');
      const g=ctx.createLinearGradient(0,-2,0,23);
      g.addColorStop(0,tint(scarf,'#fff8d9',.48));g.addColorStop(.55,scarf);g.addColorStop(1,tint(scarf,'#73364a',.39));
      ctx.fillStyle=g;ctx.fill(bib);ctx.lineWidth=1.4;ctx.strokeStyle='#75505c';ctx.stroke(bib);
      if(print>=0){
        ctx.save();ctx.clip(bib);ctx.fillStyle='#fffdf0b8';
        for(let xx=-27;xx<28;xx++)for(let yy=0;yy<21;yy++)
          if(MimiArt.thread(print,xx*3,yy*3)>.15)ctx.fillRect(xx,yy,1,1);
        ctx.restore();
      }
      wear(ribbon,0,8,35,.12*swing);wear(pin,0,8,ribbon?13:19,.05);ctx.restore();
    });
  }
  async function paint(c,poseName,outfit,current,options) {
    const previous=movablePortraits.get(c);
    if(previous){cancelAnimationFrame(previous.frame);movablePortraits.delete(c);}
    if(typeof MimiArt!=='undefined' && !Object.hasOwn(collars,outfit.companion)){
      // A missed WebP download should never leave the companion invisible.
      try{await MimiArt.load(poseName in MimiArt.poses?poseName:'gentle');}
      catch{if(current())return legacyPortrait(c,poseName,outfit,current,options);return;}
      if(current())return MimiArt.paint(c,poseName,outfit,current,options,dressPortrait);
      return;
    }
    return legacyPortrait(c,poseName,outfit,current,options);
  }
  async function legacyPortrait(c,poseName,outfit,current,options){
    if (!Object.hasOwn(assets,poseName)) poseName='welcome';
    if(Object.hasOwn(collars,outfit.companion))return paintPet(c,poseName,outfit,current,options);
    const data = assets[poseName];
    const scarf = MimiFinishes.get(outfit.scarf)?.ramp || fabricRamps[outfit.scarf];
    const print=fabricPrints[wearStyles[outfit.scarf]?.[3]];
    const threads=print?Object.fromEntries(Object.entries(wearPalette(MimiFinishes.get(outfit.scarf))).map(([key,color])=>[key,MimiFinishes.rgb(color)])):null;
    const plumage=MimiFinishes.get(outfit.plumage);
    const feathers=plumage ? [plumage.ramp,plumage.ramp,plumage.ramp] : featherRamps[outfit.plumage];
    const pillow = poseName === 'sleepy' ? (MimiFinishes.get(outfit.pillow)?.ramp || fabricRamps[outfit.pillow]) : null;
    const [pic, scarfMask, featherMask, cushionMask] = await Promise.all([
      load(data.img),
      readBirdMask(scarf ? data.mask : null),
      readBirdMask(feathers ? featherMasks[poseName] : null),
      readBirdMask(pillow ? pillowMask : null)
    ]);
    if (!current()) return;
    const ctx = c.getContext('2d', {willReadFrequently:true});
    c.width = pic.naturalWidth;
    c.height = pic.naturalHeight;
    ctx.drawImage(pic, 0, 0);
    if (scarfMask || featherMask || cushionMask) {
      const pixels = ctx.getImageData(0, 0, c.width, c.height), p = pixels.data;
      for (let px = 0, i = 0; i < p.length; px++, i += 4) {
        if (!p[i+3]) continue;
        if (scarfMask && scarfMask[px]) {
          const coverage=scarfMask[px]/255;
          applyBirdTint(p,i,scarf,coverage);
          if(print){
            const x=px%c.width,y=Math.floor(px/c.width);
            const symbol=fabricPixel(print,Math.floor((x+y*.22)/5),Math.floor(y/5));
            const thread=threads[symbol];
            if(thread){
              const opacity=coverage*.77;
              for(let k=0;k<3;k++)p[i+k]+=(thread[k]-p[i+k])*opacity;
            }
          }
        }
        else if (featherMask && featherMask[px]) applyBirdTint(p, i, feathers[featherBand(p[i], p[i+1], p[i+2])], featherMask[px]/255);
        else if (cushionMask && cushionMask[px]) applyBirdTint(p, i, pillow, cushionMask[px]/255);
      }
      ctx.putImageData(pixels, 0, 0);
    }
    drawMimiCrest(ctx,poseName,outfit.crest);
    if(outfit.companion==='mimi-noeud'){const [x,y]=mimiCrestAreas[poseName];bow(ctx,x-15,y+17,5);}
    const [x,y]=knotCenters[poseName],resting=poseName==='prayer'||poseName==='sleepy';
    const finish=MimiFinishes.get(outfit.scarf);
    const thread=finish?wearPalette(finish):scarf
      ? {e:'rgb('+scarf[1]+')',l:'rgb('+scarf[3]+')',c:'rgb('+scarf[2]+')'}
      : {e:'#437e6d',l:'#a6debd',c:'#73c6a6'};
    const tailRows=['ee......','elce....','elcce...','.elcce..','.eclcce.','..elcce.','..eclcce','...eccee','...eclce','....ece.','....ee..'];
    // Keep the knot and the printed headscarf still. Only the free fabric end lifts.
    const scarfEnd=[tailRows.map((row,j)=>[...row].map((ch,i)=>
      ch==='c' && print && fabricPixel(print,i,j)==='w'?'w':ch).join('')),thread];
    dressPortrait(c,poseName,options,(swing,lift)=>{
      drawMimiBag(ctx,poseName,outfit.satchel,swing);
      if(!resting)hingedPixels(ctx,scarfEnd,x+2,y,6,x+2,y,.36*swing-2.25*lift);
      drawRibbon(ctx,outfit.ribbons,x,y,resting?4:6,swing);
      drawBrooch(ctx,poseName,outfit.accessory);
    });
  }
  return {paint, animateWearables, broochFor, drawnAccessory, drawStylePixels, mimiCrestAreas, wearArt, wearName};
})();
