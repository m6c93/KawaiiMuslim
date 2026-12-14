/* Each finish supplies the same paint for the swatch, the room and Mimi's poses. */
const MimiFinishes = (() => {
  const tones = [
    ['petale','Pétale','#db85a4'], ['corail','Corail','#e9917d'],
    ['miel','Miel doux','#dbaa58'], ['tilleul','Tilleul','#b2be72'],
    ['eucalyptus','Eucalyptus','#80ac90'], ['lagon','Lagon','#6cb5b6'],
    ['bleu','Bleu brume','#8eaad2'], ['iris','Iris','#ab94c9'],
    ['mure','Mûre','#b67ca6'], ['caramel','Caramel','#bd9475'],
    ['azur','Vagues azur','#4898b7'], ['orchidee','Pétales d’orchidée','#955bae'],
    ['grenade','Cerises','#c34365'], ['sauge','Jardin de sauge','#408872']
  ];
  const rgb=color=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
  function mix(a,b,amount){
    const target=rgb(b);
    return '#'+rgb(a).map((v,i)=>Math.round(v+(target[i]-v)*amount).toString(16).padStart(2,'0')).join('');
  }
  const byId=new Map();
  for(const [key,name,color] of tones){
    const edge=mix(color,'#503749',.53),shade=mix(color,'#6a505a',.28);
    const soft=mix(color,'#ffecdb',.44),light=mix(color,'#fff5e6',.72),paper=mix(color,'#fffaf1',.84);
    const ramp=[mix(edge,'#33283c',.48),edge,color,soft,light].map(rgb);
    const id='pastel-'+key;
    byId.set(id,{id,name,color,edge,shade,soft,light,paper,ramp});
  }
  // Three recognisable fabric swatches. Other shades are plain cotton.
  const curtainPatterns={'pastel-petale':'pois','pastel-lagon':'rayures','pastel-iris':'vichy'};
  const curtainNames={'pastel-petale':'Pois roses','pastel-lagon':'Rayures lagon','pastel-iris':'Vichy iris'};
  // Fabric cut-outs share their silhouette between the wardrobe, the bird and the room.
  const shapes = {
    heart:['Cœur',['.eee...eee.','elwle.elcce','ellllelccce','elcccccccce','.eccccccce.','..eccccde..','...eccde...','....ede....','.....e.....']],
    tulip:['Tulipe',['.e...e...e.','.le.ece.ec.','.elclclcce.','..elcccce..','...eccce...','....eee....','.....g.....','..gg.g..gg.','...ggg.gg..','....gggg...','.....g.....']],
    basket:['Panier',['....eee....','...el.le...','..el...le..','.el.....le.','eeeeeeeeeee','ewllclllcwe','.eccdccdce.','.elclclcle.','..ecdcdce..','...eeeee...']],
    leaf:['Feuille',['.......eeee','.....eelcce','...eelcccde','..elccclcde','.elccllccde','elcllccdde.','elwlccdde..','elcccdee...','eecdee.....','eee........']],
    shell:['Coquillage',['....eee....','..eelclee..','.elclclcle.','elclclclcle','eclclclclce','.eclclclce.','..eccdcce..','...eclce...','...eeeee...']],
    cloud:['Nuage',['....eeee...','...ellwle..','..eelccce..','.elccccceee','elcccccccce','eccccccccde','.eddddddee.','..eeeeee...']],
    envelope:['Enveloppe',['eeeeeeeeeee','ewlllllllwe','eclwlllwlce','ecclwlwlcce','eccclwlccce','eccccycccce','eccdddcccde','eeeeeeeeeee']],
    moon:['Lune',['.....eeee..','...eelce...','..elcce....','.elcce.....','elccce.....','elccce.....','eccccee...e','.eccccceeee','..eccccdde.','...eeddee..','.....eee...']],
    gift:['Cadeau',['..ee...ee..','.elce.elce.','..eececee..','eeeeeeeeeee','elccwywccle','eeeeeyeeeee','.eccwywcde.','.eccwywcde.','.eccwywcde.','.eeeeeeeee.']],
    book:['Livre',['..eeeeeeee.','.elllllllee','eccccccccee','ecwwwwccewe','ecccccccewe','ecwwwcccewe','ecccccccewe','ecccccceewe','eeeeeeellwe','.ewwwwwwwwe','..eeeeeeeee']],
    bow:['Nœud',['eee.....eee','ewle...elce','ellce.eccce','eclleyelcde','.eccyeycce.','..eeeyeee..','...el.el...','..elc.ecce.','..eee..eee.']],
    butterfly:['Papillon',['.eee...eee.','elwle.elwle','elllcecllle','.eccceccce.','..eedgdee..','.ellcgclle.','.elcceccle.','..eee.eee..']],
    house:['Maisonnette',['.....e.....','....ece....','...eclce...','..ecllcce..','.eclllccce.','eeecccceeee','..ewwwwwe..','..ewllwwe..','..ewllwwe..','..eeeeeee..']],
    tent:['Tipi',['....e.e....','.....e.....','....ece....','...elwce...','...elcce...','..ellccce..','..eccecce..','.eccedecce.','.ecedddece.','eeedddddeee']],
    cushion:['Coussin',['.ee.....ee.','ecceeeeecce','ecllllllcce','.elwllllce.','.elccccdce.','.eccccddce.','eccdddddcce','ecceeeeecce','.ee.....ee.']]
  };
  const models = {
    accessory:['heart','tulip','basket','leaf','butterfly','shell','cloud','moon','bow','book'],
    satchel:['bow','tulip','basket','leaf','book','shell','cloud','moon','heart','envelope'],
    cushion:['heart','tulip','bow','leaf','butterfly','shell','cloud','moon','gift'],
    wall:['heart','tulip','bow','leaf','butterfly','shell','cloud','moon','gift'],
    pot:['heart','house','basket','leaf','butterfly','shell','cloud','moon','gift']
  };
  const legacyHideouts={terre:'cushion',sauge:'tent',azur:'house'};
  function modelType(key,id) {
    const index=tones.findIndex(([tone])=>id==='pastel-'+tone);
    return models[key]?.[index] || (key==='pot' && legacyHideouts[id]);
  }
  const shapeFor=(key,id)=>shapes[modelType(key,id)];
  function modelArt(key,id) {
    const shape=shapeFor(key,id);
    if(!shape)return null;
    const base=byId.get(id);
    const color=base?.color || groups[key].items.find(([item])=>item===id)[2];
    return [shape[1], {e:base?.edge||mix(color,'#503749',.53),c:color,l:base?.soft||mix(color,'#ffecdb',.44),
      d:base?.shade||mix(color,'#6a505a',.28),w:'#fff4df',y:'#edc276',g:'#72937b'}];
  }
  function addTo(groups){
    for(const [key,group] of Object.entries(groups)){
      const optional=['aucun','aucune'].includes(group.items[0][0]);
      const count=optional?10:9;
      const variants=Array.from(byId.values()).slice(0,count);
      group.items.splice(1,0,...variants.map(v=>[v.id,shapeFor(key,v.id)?.[0] || (key==='curtain' && curtainNames[v.id]) || v.name,v.color,0]));
    }
  }
  const groups = {
    scarf: {space:'mimi', label:'Foulard', shape:'scarf', items:[
      ['menthe','Menthe','#74caa9',0], ['rose','Rose','#ed95b1',1],
      ['lilas','Lilas','#bd9add',10], ['abricot','Abricot','#f3ac7f',19]]},
    accessory: {space:'mimi', label:'Broche', shape:'pin', items:[
      ['aucun','Sans broche','#dcc9be',0], ['etoile','Étoile','#edc25e',2],
      ['noeud','Nœud de satin','#e593ab',11], ['perle','Perle','#bccbdf',20]]},
    plumage: {space:'mimi', label:'Plumage', shape:'feather', items:[
      ['original','Arc-en-ciel','#a7d2dc',0], ['sorbet','Sorbet','#eda4af',7],
      ['aurore','Aurore','#9dbbca',16]]},
    bookCover: {space:'room', label:'Couverture du livre de Mimi', shape:'bookCover', items:[
      ['emeraude','Émeraude','#5d9978',0], ['lilas','Lilas','#a389b9',51], ['framboise','Framboise','#bf7091',52]]},
    garland: {space:'room', label:'Guirlande', shape:'garland', items:[
      ['aucune','Sans guirlande','#d7c7b8',0], ['fanions','Fanions pastel','#d98aa3',27], ['lucioles','Lunes et lucioles','#e9b968',35]]},
    windowFrame: {space:'room', label:'Fenêtre', shape:'windowFrame', items:[
      ['naturelle','Bois clair','#d3ac95',0], ['jardin','Fenêtre fleurie','#83ad91',29], ['vitrail','Vitrail lilas','#a595bf',37]]},
    shelf: {space:'room', label:'Étagère', shape:'shelf', items:[
      ['bois','Bois naturel','#cf9a88',0], ['nuage','Petit nuage','#a1b7cd',31], ['tiroirs','Tiroirs cerise','#c18391',39]]},
    stool: {space:'room', label:'Tabouret', shape:'stool', items:[
      ['bois','Bois naturel','#cf9a88',0], ['nenuphar','Nénuphar','#8eb7a2',33], ['ruban','Ruban de satin','#d18fa4',41]]},
    ribbons: {space:'mimi', label:'Rubans', shape:'ribbons', items:[
      ['aucun','Sans rubans','#d7c6bb',0], ['velours','Velours rose','#df85a1',28], ['ciel','Satin ciel','#84bdcf',36]]},
    satchel: {space:'mimi', label:'Sacoche', shape:'satchel', items:[
      ['aucun','Sans sacoche','#d7c6bb',0], ['postiere','Factrice','#c88959',30], ['fraise','Fraise','#e78293',38]]},
    crest: {space:'mimi', label:'Houppe', shape:'crest', items:[
      ['nature','Naturelle','#94cfce',0], ['peche','Pêche','#ec9c89',32], ['violette','Violette','#bc9fe0',40]]},
    caress: {space:'mimi', label:'Caresse', shape:'caress', items:[
      ['coeur','Petit cœur','#dc8aa1',0], ['petales','Pétales','#eda9ba',34], ['etoiles','Étoiles filantes','#eac06e',42]]},
    cushion: {space:'room', label:'Tapis', shape:'rug', items:[
      ['fraise','Fraise','#eaa3ac',0], ['pistache','Pistache','#acccaa',3],
      ['myrtille','Myrtille','#ae9ac9',12], ['sakura','Sakura','#edb9ca',21]]},
    wall: {space:'room', label:'Papier peint', shape:'wall', items:[
      ['peche','Pêche','#f8dbcb',0], ['sauge','Sauge','#b9cebb',6],
      ['vichy','Vichy','#e8b6c0',15], ['constellations','Constellations','#b2adc9',24]]},
    curtain: {space:'room', label:'Rideaux', shape:'curtain', items:[
      ['rose','Rose poudré','#edb2bd',0], ['menthe','Menthe','#a4ccbc',4],
      ['lilas','Lilas','#c5b1d6',13], ['nuit','Bleu nuit','#969bc6',23]]},
    frame: {space:'room', label:'Cadre', shape:'frame', items:[
      ['coeur','Petit cœur','#e9a1a7',0], ['lune','Lune dorée','#ebc473',5],
      ['cerises','Cerises','#ce7586',14], ['bouquet','Bouquet','#a6c8a9',22]]},
    floor: {space:'room', label:'Parquet', shape:'floor', items:[
      ['miel','Miel','#e7ba95',0], ['bouleau','Bouleau','#e1d3b3',9],
      ['noyer','Noyer','#b98576',18]]},
    sky: {space:'room', label:'Ciel', shape:'sky', items:[
      ['matin','Matin','#a6d9e1',0], ['soir','Soir','#f6b59d',8],
      ['nuit','Nuit','#8985b5',17]]},
    pillow: {space:'room', label:'Coussin', shape:'pillow', items:[
      ['pivoine','Pivoine','#ecadc0',0], ['pistache','Pistache','#aed0ad',25],
      ['lavande','Lavande','#bea7d6',26]]},
    pot: {space:'room', label:'Cachette', shape:'hideout', items:[
      ['terre','Coussin','#e4aabc',0], ['sauge','Tipi sauge','#9dc5a9',43], ['azur','Maison azur','#9dbed7',47]]},
    tableware: {space:'room', label:'Vaisselle du goûter', shape:'saucer', items:[
      ['creme','Crème','#f0ddba',0], ['cerise','Service cerise','#dc9aa4',44], ['faience','Faïence bleue','#98b8d2',48]]},
    bubble: {space:'room', label:'Bulles du jeu', shape:'bubble', items:[
      ['nacre','Nacre','#a6d9db',0], ['abricot','Abricot','#f1cc98',45], ['lavande','Lavande','#c6b6df',49]]},
    paper: {space:'room', label:'Pages de l’album', shape:'paper', items:[
      ['ivoire','Ivoire','#e2cdbd',0], ['herbier','Herbier','#a5c4a4',46], ['constellations','Constellations','#b9accc',50]]}
  };
  addTo(groups);
  // A drawing is an additional family model. Do not count it as a starter
  // or make a previous child's artwork available when profiles change.
  let paintedBow=null;
  try {
    const src=window.KMMimiProfileStore?.storage.getItem('atelier.ribbon.v1');
    if(src && src.length<450000 && /^data:image\/png;base64,[a-zA-Z0-9+/]+=*$/.test(src)){
      paintedBow=src;
      groups.ribbons.items.splice(1,0,['atelier-noeud','Mon nœud','#f5a9c5',0]);
    }
  } catch {}

  const prints=['pastel-azur','pastel-orchidee','pastel-grenade','pastel-sauge'];
  for(const key of ['scarf','curtain','pillow','cushion','wall','plumage']){
    for(const id of prints){
      const finish=byId.get(id);
      const hue=['Azur','Orchidée','Grenade','Sauge'][prints.indexOf(id)];
      groups[key].items.push([id,key==='plumage'?hue:finish.name,finish.color,0]);
    }
  }
  const sakuraId='collection-sakura';
  const sakura={crest:'Houppe fleurie',scarf:'Foulard Sakura',curtain:'Rideaux cerisiers'};
  const color='#df95ac';
  byId.set(sakuraId,{color,shade:'#b86e86',edge:'#95516d',soft:'#f2bac8',light:'#ffe3dd',paper:'#fff4e9',
    ramp:['#67394d','#a05d75',color,'#f4c2cf','#ffe9df'].map(rgb)});
  const outfits = [
    {id:'fraise', name:'Fraise', line:'J’aime mon petit nœud fraise !',
      pieces:{scarf:'menthe',crest:'nature',accessory:'aucun',satchel:'pastel-miel',ribbons:'pastel-corail'}},
    {id:'vichy', name:'Vichy rose', line:'Regarde mon joli nœud à carreaux !',
      pieces:{scarf:'pastel-corail',crest:'pastel-petale',accessory:'aucun',satchel:'pastel-caramel',ribbons:'pastel-petale'}},
    {id:'pique-nique', name:'Pique-nique', line:'Mon panier est prêt pour le pique-nique !',
      pieces:{scarf:'pastel-corail',crest:'pastel-petale',accessory:'pastel-tilleul',satchel:'pastel-miel',ribbons:'aucun'}},
    {id:'lune', name:'Nuit étoilée', line:'Tu as vu ma petite lune ?',
      pieces:{scarf:'pastel-iris',crest:'pastel-iris',accessory:'pastel-iris',satchel:'pastel-iris',ribbons:'pastel-bleu'}},
    {id:'courrier', name:'Courrier d’Aya', line:'Une lettre pour Aya ! Je la glisse dans mon sac.',
      pieces:{scarf:'pastel-tilleul',crest:'nature',accessory:'pastel-petale',satchel:'pastel-caramel',ribbons:'pastel-corail'}},
    {id:'lagon',name:'Plage azur',line:'Tu entends les vagues ?',
      pieces:{scarf:'pastel-azur',crest:'pastel-lagon',accessory:'aucun',satchel:'pastel-lagon',ribbons:'pastel-lagon'}},
    {id:'orchidee',name:'Bal des fleurs',line:'J’ai mis mes petits pétales !',
      pieces:{scarf:'pastel-orchidee',crest:'pastel-petale',accessory:'pastel-corail',satchel:'pastel-corail',ribbons:'pastel-iris'}},
    {id:'cerise',name:'Cerise',line:'Une petite touche de rouge !',
      pieces:{scarf:'pastel-grenade',crest:'pastel-corail',accessory:'aucun',satchel:'pastel-mure',ribbons:'pastel-mure'}},
    {id:'papillon',name:'Papillon',line:'Un papillon sur mon foulard !',
      pieces:{scarf:'pastel-sauge',crest:'pastel-tilleul',accessory:'aucun',satchel:'pastel-tilleul',ribbons:'pastel-eucalyptus'}},
    {id:'miel',name:'Soleil doré',line:'Ma couronne brille au soleil !',
      pieces:{scarf:'pastel-miel',crest:'pastel-miel',accessory:'aucun',satchel:'aucun',ribbons:'pastel-miel'}},
    {id:'nuage',name:'Ciel de coton',line:'Mon petit sac est doux comme un nuage.',
      pieces:{scarf:'pastel-bleu',crest:'pastel-bleu',accessory:'aucun',satchel:'pastel-bleu',ribbons:'aucun'}}
  ];
  // The first two are free and the third is shown with a lock in the quick picker.
  const quick={
    scarf:['menthe','pastel-corail','pastel-lagon'],
    ribbons:['pastel-corail','pastel-petale','pastel-bleu'],
    satchel:['pastel-miel','pastel-caramel','pastel-iris']
  };
  // Contrast the second choice against the default colour, especially for the pink furnishings.
  const second={bookCover:'pastel-iris',curtain:'pastel-lagon',wall:'pastel-lagon',cushion:'pastel-bleu',
    pillow:'pastel-lagon',frame:'pastel-bleu',garland:'pastel-lagon',plumage:'pastel-bleu'};
  const without=id=>id==='aucun'||id==='aucune';
  const starter={};
  for(const [key,group] of Object.entries(groups)){
    const choices=quick[key] || group.items.filter(([id,,,level])=>!level && !without(id)).map(([id])=>id);
    starter[key]=[choices[0],second[key]||choices[1]];
  }
  function needsFamily(key,id){
    return Object.hasOwn(starter,key) && !without(id) && !starter[key].includes(id);
  }
  function resolveDressing(saved,count,extended=false){
    const outfit={};
    for(const [key,group] of Object.entries(groups)){
      const selected=group.items.find(([id,,,level])=>id===saved[key] && level<=count && (extended || !needsFamily(key,id)));
      outfit[key]=(selected || group.items[0])[0];
    }
    return outfit;
  }
  return {paintedBow,modelType,modelArt,prints,starter,quick,outfits,needsFamily,resolveDressing,sakura,sakuraId,get:id=>byId.get(id),curtainPatterns,groups,mix,rgb};
})();
if(typeof module!=='undefined' && module.exports)module.exports=MimiFinishes;
