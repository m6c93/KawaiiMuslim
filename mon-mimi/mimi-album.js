/* Each page is its own profile-scoped record. Two different moments can be saved independently. */
const MimiAlbum = (() => {
  const prefix = 'album.moment.v1.';
  const pages = {
    meal: {
      title: 'Notre goûter', picture: 'illustrations/snack.webp', stamp: 'snack',
      caption: 'Tu m’as tendu un fruit et je l’ai savouré tout près de toi.',
      invitation: 'Partage un fruit avec Mimi.'
    },
    review: {
      title: 'À deux voix', picture: 'illustrations/reading.webp', stamp: 'review',
      caption: 'On est allés jusqu’au dernier verset ensemble.',
      invitation: 'Termine une sourate avec Mimi.'
    },
    bubbles: {
      title: 'La dernière bulle', picture: 'illustrations/bubbles.webp', stamp: 'bubbles',
      caption: 'Pop, pop, pop… et pop ! Tu as trouvé les quatre bulles !',
      invitation: 'Éclate les quatre bulles dans la chambre.'
    },
    peek: {
      title:'Coucou, te voilà !', picture:'illustrations/peek.webp', stamp:'heart',
      caption:'Trois cachettes et trois coucous rien que pour toi !',
      invitation:'Retrouve Mimi trois fois.'
    },
    flower: {
      title: 'Notre première fleur', picture: 'illustrations/garden.webp', stamp: 'heart',
      caption: 'Je me souviens de la petite graine. Regarde ce qu’elle est devenue !',
      archived: true
    },
    picnic: {
      title:'Le pique-nique avec Aya', stamp:'letter',
      caption:'Aya nous avait gardé une place sur sa nappe. On a partagé les fruits de notre panier !',
      invitation:'Prépare un panier pour Aya.'
    },
    bouquet: {
      title: 'Un bouquet pour toi', stamp: 'garden',
      caption: 'Tu as choisi deux fleurs et noué le ruban. Ce premier bouquet, je le garde ici.',
      archived: true
    }
  };
  const names = Object.keys(pages);
  const local = new Map();
  let bound = false;

  function active() { return !mimiProfile || mimiProfile.isCurrent(); }
  function record(kind) {
    if (!active()) return null;
    let value;
    try {
      value = JSON.parse(mimiStorage.getItem(prefix + kind));
    } catch { /* The same visit can still use its album when storage is disabled. */ }
    if (value?.saved === true && (value.at === null || Number.isFinite(value.at))) return value;
    return local.get(kind) || null;
  }
  function count() { return names.filter(kind => record(kind)).length; }
  function countLabel() {
    const n = count();
    return n === 0 ? 'Ouvrir' : n + (n === 1 ? ' souvenir' : ' souvenirs');
  }
  function refresh() {
    const counter = document.querySelector('.mimi-album-count');
    if (counter) counter.textContent = countLabel();
    const spread = document.querySelector('.mimi-album-spread');
    if (spread) paintPages(spread);
  }
  function keep(kind, {at = Date.now()} = {}) {
    if (!Object.hasOwn(pages,kind) || !active()) return;
    if (record(kind)) return;
    const takePortrait=at!==null && ['meal','review','peek','bubbles'].includes(kind);
    // Capture the outfit now, before another action can change the active companion.
    const name=takePortrait ? MimiNames.bird() : null;
    const image=takePortrait ? capturePicnicMimi().catch(()=>null) : null;
    async function save() {
      if (!active() || record(kind)) return;
      const item = {saved:true, at:Number.isFinite(at) && at > 0 && at <= 8640000000000000 ? at : null};
      if(image){
        const src=await image;
        if(!active() || record(kind))return;
        if(src){item.portrait=src;item.name=name;}
      }
      try { mimiStorage.setItem(prefix + kind,JSON.stringify(item)); }
      catch { local.set(kind,item); }
      refresh();
    }
    const lock = navigator.locks;
    if (lock?.request) return lock.request(prefix + mimiProfile?.scope + '.' + kind,save).catch(save);
    return save();
  }
  function recoverBouquet(blooms) {
    if (record('bouquet')) return;
    const saved = MimiFlowerMemories.collection(blooms);
    if (saved.length) keep('bouquet',{at:Math.min(...saved.map(entry=>entry.first))});
  }
  function recover() {
    if (!active()) return;
    // Older versions kept the most recent review and meal, but not the date of the first.
    const picnic = MimiLetter.summary();
    if (picnic.completed && !record('picnic')) keep('picnic',{at:picnic.firstAt});
    const state = MimiCare.state();
    if (state.mealTurn > 0 && !record('meal')) keep('meal',{at:null});
    if (state.lastReviewedAt && !record('review')) keep('review',{at:null});
    const garden = MimiFlowerMemories.summary();
    if (garden.flowers && !record('flower')) keep('flower',{at:garden.firstBloomAt});
    if (garden.flowers>=2) recoverBouquet(garden.blooms);
  }
  function bind() {
    if (bound) return;
    bound = true;
    document.addEventListener('mimi-care-change',event => {
      const kind = event.detail?.kind;
      if (kind === 'meal' || kind === 'review') keep(kind);
      if (kind === 'sync') refresh();
    });
    document.addEventListener('mimi-letter-finish',event=>keep('picnic',{at:event.detail.at}));
    window.addEventListener('storage',event => {
      if (!event.key || mimiLogicalKey(event.key)?.startsWith(prefix)) refresh();
    });
    recover();
  }
  function card() {
    const button = make('button',{type:'button',class:'mimi-album-entry'});
    button.append(icon('album'),make('strong',{},'Album'),
      make('span',{class:'mimi-album-count'},countLabel()),make('span',{'aria-hidden':'true'},'›'));
    button.onclick = () => openSection('album');
    return button;
  }
  function invitation(kind){
    const choices={
      meal:['Donner un fruit','snack'],
      review:['Lire ensemble','review'],
      bubbles:['Jouer aux bulles','play'],
      peek:['Jouer à coucou','peek'],
      picnic:['Voir le courrier','letter']
    };
    const [label,destination]=choices[kind];
    const button=choose(label,()=>{
      if(destination==='peek' || destination==='play')openSection('home');
      MimiRoom.act(destination);
    });
    button.classList.add('memory-action');
    return button;
  }
  function paintPages(spread) {
    spread.replaceChildren();
    for (const kind of names) {
      const page = pages[kind], saved = record(kind);
      if(page.archived && !saved)continue;
      const note = make('article',{class:'mimi-album-page page-'+kind+(saved?' is-saved':'')});
      const photo = make('div',{class:'mimi-album-photo','aria-hidden':'true'});
      if (saved && page.picture) {
        if(saved.portrait && /^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(saved.portrait)){
          photo.append(make('img',{src:saved.portrait,alt:'',decoding:'async',width:120,height:78}));
        } else if(page.archived){
          photo.append(make('img',{src:page.picture,alt:'',width:120,height:78}));
        } else {
          // A legacy page only knows the activity and date; show its emblem.
          photo.classList.add('memory-emblem');
        }
      } else if (saved && kind==='picnic') {
        const memory=MimiLetter.memoryPhoto();
        if(memory)photo.append(memory);
      } else if (saved && kind==='bouquet') {
        const first=MimiFlowerMemories.collection().sort((a,b)=>a.first-b.first)[0];
        if (first) photo.append(MimiFlowerMemories.bouquetArt(first.ids));
      }
      if(!saved && (kind==='meal' || kind==='review')){
        photo.append(MimiRoom.prop(kind==='meal'?'snack':'review'));
      }else if(!saved && kind==='bubbles'){
        const bubble=make('canvas',{class:'activity-prop'});
        MimiProps.paintBubble(bubble);
        photo.append(bubble);
      }else photo.append(icon(page.stamp));
      note.append(photo,make('h3',{},page.title));
      note.append(make('p',{},(saved ? page.caption : page.invitation).replace(/\bMimi\b/g,()=>MimiNames.bird())));
      if(!saved)note.append(invitation(kind));
      if(saved?.name)note.append(make('small',{class:'memory-companion'},'Avec '+saved.name));
      if (saved) {
        const date = saved.at ? new Date(saved.at) : null;
        const label = date ? date.toLocaleDateString('fr-FR',{day:'numeric', month:'long',year:'numeric'}) : 'Souvenir retrouvé';
        note.append(date ? make('time',{datetime:date.toISOString()},label) : make('small',{},label));
      }
      spread.append(note);
    }
    paintIcons(spread);
  }
  function mount(panel) {
    const spread = make('div',{class:'mimi-album-spread'});
    paintPages(spread);
    panel.append(spread);
  }
  return {bind,card,mount,keep};
})();
