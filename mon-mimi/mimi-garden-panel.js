/* Each variety keeps its original save key, even after a plan or season changes. */
const MimiGardenPanel=(()=>{
  const {createGarden,seeds}=MimiGardenData;
  const garden=createGarden({
    storage:mimiStorage,scope:mimiProfile?.scope,locks:navigator.locks,current:mimiCanStore,
    family:()=>MimiFamily.allowed(),
    changed(action){
      if(action==='bloomed')MimiAlbum.keep('flower');
      if(action==='bouquet')MimiAlbum.keep('bouquet');
    }
  });
  const starts=['rose','bleuet','tournesol'];
  function mount(panel){
    const summary=garden.summary();
    const family=MimiFamily.allowed();
    const note=make('p',{class:'seed-note',role:'status'},family?
      'Choisis tes fleurs. Chaque variété a son pot.':
      'Un pot à la fois. Dès qu’une fleur éclot, elle rejoint ta collection et libère ton pot.');
    const grid=make('div',{class:'seed-grid'});
    panel.append(note,grid);
    const chosen=new Set();
    const bouquet=choose('Composer le bouquet',async()=>{
      if(chosen.size!==2)return;
      const ids=[...chosen];
      const result=await garden.compose(...ids);
      if(!result || section!=='garden')return;
      drawPanel();
      get('panel').querySelector('.seed-note').textContent='Ton bouquet est prêt !'+(result.surprise?' Surprise · '+result.surprise:'');
      say('Un bouquet pour toi !','happy');
    },true);
    bouquet.disabled=true;
    function select(id,button){
      if(chosen.has(id))chosen.delete(id);
      else if(chosen.size<2)chosen.add(id);
      button.setAttribute('aria-pressed',String(chosen.has(id)));
      bouquet.disabled=chosen.size!==2;
      note.textContent=chosen.size===2?'Ton bouquet est prêt à être noué.':'Choisis deux fleurs écloses pour ton bouquet.';
    }
    const ids=[...new Set([...starts,summary.seasonal,...Object.keys(seeds)])];
    for(const id of ids){
      const pot=summary.pots.find(p=>p.id===id);
      const seed=seeds[id];
      const locked=!pot && !family && !starts.includes(id);
      if(locked && id!==summary.seasonal)continue;
      const bloom=pot?.bloomed!=null;
      const action=!pot?'planted':pot.watered===null?'watered':'bloomed';
      const enabled=pot?garden.readyToTend(pot):summary.free.includes(id);
      const label=locked?'Famille':bloom?'En fleur':pot?
        (enabled?(action==='watered'?'Arroser':'Faire éclore'):'Demain'):
        enabled?'Planter':!family?'Pot occupé':seed.season?'Autre saison':'Après '+seed.after+' fleur'+(seed.after===1?'':'s');
      const button=make('button',{type:'button','data-seed':id});
      button.disabled=!enabled && !bloom && !locked;
      if(locked)button.dataset.familyOffer='garden';
      button.append(MimiFlowerMemories.sprig(id),make('strong',{},seed.name),make('small',{},label));
      if(bloom)button.setAttribute('aria-pressed','false');
      button.onclick=async()=>{
        if(locked)return;
        if(bloom){select(id,button);return}
        button.disabled=true;
        const ok=await garden.act(id,action);
        if(section!=='garden')return;
        drawPanel();
        const feedback=get('panel').querySelector('.seed-note');
        feedback.textContent=!ok?'Impossible de sauvegarder. Rouvre ton jardin.':
          action==='planted'?'Graine plantée ! Tu pourras l’arroser demain.':
          action==='watered'?'Merci ! Reviens demain pour la voir éclore.':'Ta fleur a rejoint ta collection !';
        if(ok)chime([523,659,784]);
      };
      grid.append(button);
    }
    if(summary.flowers>=2){
      panel.append(make('p',{class:'seed-note'},'Choisis deux fleurs écloses pour faire un bouquet.'),bouquet);
      const pairs=garden.collection();
      if(pairs.length){
        const shelf=make('div',{class:'bouquet-shelf','aria-label':'Mes bouquets'});
        for(const pair of pairs)shelf.append(MimiFlowerMemories.bouquetArt(pair.ids));
        panel.append(shelf);
      }
    }
    if(!family){
      panel.append(make('p',{class:'seed-note'},'Formule Famille · Plusieurs pots, fleurs de saison et balades avec Aya.'),MimiFamily.parentAction('garden'));
    }else{
      const sectionTitle=make('h3',{},'Les balades d’Aya et Mimi');
      const story=make('div',{class:'garden-trip'});
      panel.append(sectionTitle,story);
      trips(story);
    }
  }
  function trips(host){
    const tales=[
      ['Au verger','verger','Aya a cueilli une pomme pour son goûter. Sa voisine n’en a pas. Que peut faire Aya ?',[
        ['Partager la pomme','Un grand partage avec une petite pomme ! La voisine montre à Aya le nid caché dans le pommier.'],
        ['Cueillir une autre pomme','Aya demande au jardinier. Il lui offre une deuxième pomme et un panier pour la porter.']]],
      ['Au bord de la mer','mer','Le vent emporte le sac du pique-nique. Il file vers l’eau ! Comment aider Aya ?',[
        ['Prévenir un adulte','Papa attrape le sac sur le sable. Ensemble, ils le rangent dans le panier. La plage est propre !'],
        ['Appeler Mimi','Mimi repère le sac et appelle les grands. Aya les attend sur le sable. Le sac est récupéré !']]]
    ];
    host.replaceChildren();
    for(const [name,theme,intro,answers] of tales){
      const trip=choose(name,()=>{
        if(!MimiFamily.allowed())return;
        host.replaceChildren(art,make('p',{},intro));
        for(const [action,end] of answers)host.append(choose(action,()=>{
          host.replaceChildren(art,make('p',{role:'status'},end),choose('Autre balade',()=>trips(host)));
          say('Merci pour ton aide !','happy');
        }));
      });
      const art=make('canvas',{width:64,height:48,'aria-hidden':'true'});
      MimiRoomThemes.preview(art,theme);
      trip.prepend(art);host.append(trip);
    }
  }
  return {mount};
})();
