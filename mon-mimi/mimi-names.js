const MimiNames = (() => {
  const keys = {mimi:'names.bird.v1',room:'names.room.v1'};
  const defaults = {mimi:'Mimi',room:'Sa chambre'};
  const temporary = new Map();
  const maxLength = 20;
  const segmenter = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('fr',{granularity:'grapheme'}) : null;
  let bound = false;

  function clean(value) {
    return value.normalize('NFC')
      .replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,'')
      .trim().replace(/\s+/gu,' ');
  }
  function length(value) {
    if (segmenter) {
      let count = 0;
      for (const _ of segmenter.segment(value)) if (++count > maxLength) break;
      return count;
    }
    // Older WebViews: keep flags, combining marks, skin tones and joined emoji together.
    const emojiUnit = /\p{Regional_Indicator}{2}|(?:[^\p{Mark}](?:\p{Mark}|\p{Emoji_Modifier}|[\u{E0020}-\u{E007F}])*)(?:\u200d[^\p{Mark}](?:\p{Mark}|\p{Emoji_Modifier}|[\u{E0020}-\u{E007F}])*)*|\p{Mark}+/gu;
    let count = 0;
    for (const _ of value.matchAll(emojiUnit)) if (++count > maxLength) break;
    return count;
  }
  function active() { return !mimiProfile || mimiProfile.isCurrent(); }
  function custom(space) {
    if (!active()) return '';
    if (temporary.has(space)) return temporary.get(space);
    let value;
    try {
      if(space==='mimi'){
        const s=JSON.parse(mimiStorage.getItem(dressingStorage)||'{}');
        value=typeof s?.companionName==='string'?s.companionName:mimiStorage.getItem(keys[space]);
      }else value=mimiStorage.getItem(keys[space]);
    } catch {}
    if (!value) return '';
    value = clean(value);
    return length(value) <= maxLength ? value : '';
  }
  function bird() { return custom('mimi') || defaults.mimi; }
  function display() {
    const birdName = bird();
    const room = custom('room');
    const plaque = get('mimi-room-name'), speaker = document.querySelector('.speaker');
    if (plaque) plaque.textContent = room || defaults.room;
    if (speaker) speaker.textContent = birdName;
    get('activities')?.setAttribute('aria-label','Activités de '+birdName);
    for(const [key,line] of [['snack','Ouvrir le panier à goûter de '],['sleep','Coucher ']]){
      const b=document.querySelector('[data-destination="'+key+'"].mimi-room-object');
      if(b){
        b.dataset.actionLabel=line+birdName;
        if(section!=='dress'){
          const waking=key==='sleep' && section==='home' && MimiBedtime.asleep();
          b.setAttribute('aria-label',waking?'Réveiller doucement '+birdName:b.dataset.actionLabel);
        }
      }
    }
    if(section==='home'){const h=get('panel')?.querySelector('h2');if(h?.lastChild?.nodeType===3)h.lastChild.textContent='Avec '+birdName;}
    if (typeof MimiBedtime !== 'undefined') MimiBedtime.syncBird();
    else get('bird')?.setAttribute('aria-label','Caresser '+birdName);
    document.querySelector('.scene-card')?.setAttribute('aria-label',room || 'La chambre de '+birdName);
  }
  function editor(space) {
    const form = make('form',{class:'mimi-name-form','data-name-space':space});
    const id = 'mimi-custom-name-'+space;
    const label = make('label',{for:id},space === 'mimi' ? 'Son petit nom' : 'Le nom de sa chambre');
    const caption = make('span',{id:id+'-limit',class:'mimi-name-limit'},'20 caractères max.');
    const input = make('input',{id,type:'text',name:space,autocomplete:'off',dir:'auto',
      placeholder:defaults[space],'aria-describedby':caption.id+' '+id+'-status'});
    const save = make('button',{type:'submit',class:'mimi-name-save'},'Enregistrer');
    const reset = make('button',{type:'button',class:'mimi-name-reset'},'Reprendre le nom d’origine');
    const status = make('span',{class:'mimi-name-status',id:id+'-status',role:'status'});
    let original = custom(space);
    input.value = original;
    reset.hidden = !original;
    function apply(value) {
      if (!active()) {
        status.textContent = 'Rouvre le dressing depuis ton profil.';
        return;
      }
      const normal = clean(value);
      if (length(normal) > maxLength) {
        input.setAttribute('aria-invalid','true');
        status.textContent = 'Choisis un nom de 20 caractères maximum.';
        input.focus();
        return;
      }
      const next = normal === defaults[space] ? '' : normal;
      let durable = true;
      try {
        if(space==='mimi'){
          const s=JSON.parse(mimiStorage.getItem(dressingStorage)||'{}')||{};
          mimiStorage.setItem(dressingStorage,JSON.stringify({...s,companionName:next||'Mimi'}));KMCompanion.refresh();
        }else mimiStorage.setItem(keys[space],next);
        temporary.delete(space);
      }
      catch { durable = false; temporary.set(space,next); }
      original = next;
      input.value = next;
      input.removeAttribute('aria-invalid');
      reset.hidden = !next;
      display();
      if (!durable) status.textContent = 'Nom appliqué pour cette visite.';
      else status.textContent = next ? 'Nom enregistré.' : 'Nom d’origine rétabli.';
    }
    input.oninput = () => { input.removeAttribute('aria-invalid'); status.textContent = ''; };
    form.onsubmit = event => { event.preventDefault(); apply(input.value); };
    reset.onclick = () => { apply(''); input.focus(); };
    form.addEventListener('mimi-name-sync',() => {
      const current = custom(space);
      if (input.value === original) input.value = current;
      original = current;
      reset.hidden = !current;
    });
    const heading = make('div',{class:'mimi-name-heading'});
    heading.append(label,caption);
    const line = make('div',{class:'mimi-name-line'});
    line.append(input,save);
    form.append(heading,line,reset,status);
    return form;
  }
  function bind() {
    if (bound) return;
    bound = true;
    function sync() {
      display();
      document.querySelector('.mimi-name-form')?.dispatchEvent(new Event('mimi-name-sync'));
    }
    window.addEventListener('storage',event => {
      const key = mimiLogicalKey(event.key);
      if (!event.key || key===dressingStorage || Object.values(keys).includes(key)) {
        const space = Object.keys(keys).find(name => keys[name] === key);
        if (space) temporary.delete(space);
        else temporary.clear();
        sync();
      }
    });
    window.addEventListener('pageshow',sync);
    display();
  }
  return {bind,editor,bird,reload(){temporary.delete('mimi');display();},validate(value){const name=clean(value);return length(name)<=maxLength?name:'';}};
})();

