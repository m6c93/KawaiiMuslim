/* Each child has three outfit pockets for each species. Only worn pieces travel with a look. */
(function (world) {
  'use strict';
  const prefix = 'lookbook.v1.';
  const wardrobeKey = 'kmw.monmimi.dressing.v1';
  const slotNumbers = [0, 1, 2];
  const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);

  function createLookbook({storage, scope, current, finishes, companions, count, family, locks}) {
    const parts = Object.keys(finishes.groups).filter(key => finishes.groups[key].space === 'mimi' && key !== 'caress');
    const flowers = parts.filter(key => Object.hasOwn(finishes.sakura, key));
    const keyFor = (species, index) => prefix + species + '.' + index;
    function wear(saved, full) {
      const resolved = finishes.resolveDressing(saved, count(), full);
      const result = Object.fromEntries(parts.map(key => [key, resolved[key]]));
      result.sakura = full && Array.isArray(saved.sakura) ? flowers.filter(key => saved.sakura.includes(key)) : [];
      return result;
    }
    function titleFor(name, index) {
      return Array.from(name.trim()).slice(0, 24).join('') || 'Tenue ' + (index + 1);
    }
    function familyLook(look) {
      return Boolean(look.wear.sakura?.length) ||
        parts.some(key => look.wear[key] && finishes.needsFamily(key, look.wear[key]));
    }
    function available(look) {
      const resolved = wear(look.wear, family.allowed());
      return parts.every(key => look.wear[key] === undefined || resolved[key] === look.wear[key]) &&
        same(resolved.sakura, look.wear.sakura || []);
    }
    function wardrobe() {
      const saved = JSON.parse(storage.getItem(wardrobeKey) || '{}');
      if (!saved || typeof saved !== 'object' || Array.isArray(saved)) throw Error('Invalid wardrobe');
      return saved;
    }
    function pocket(species, index) {
      const data = JSON.parse(storage.getItem(keyFor(species, index)) || 'null');
      return data?.look?.wear && typeof data.look.name === 'string' ? data : null;
    }
    function view() {
      const saved = wardrobe();
      const form = companions.id(saved.companion);
      const species = companions.forms[form].species;
      return {form, species, wear:wear(saved, family.allowed()), slots:slotNumbers.map(index => pocket(species, index))};
    }
    function outfit(form, look) {
      // The picture is a keepsake. Applying it still checks the current subscription and progress.
      const ordinary = wear(look.wear, true);
      for (const key of ordinary.sakura) ordinary[key] = finishes.sakuraId;
      return {...ordinary, companion:form};
    }
    async function change(action, previousView, index, name = '', active = () => true) {
      if (!slotNumbers.includes(index)) return 'stale';
      if (!current() || !active()) return 'profile';
      const previous = previousView.slots[index];
      if (action === 'apply' && previous && familyLook(previous.look)) await family.refresh(true);
      function commit() {
        if (!current() || !active()) return 'profile';
        const saved = wardrobe();
        if (companions.id(saved.companion) !== previousView.form) return 'stale';
        const key = keyFor(previousView.species, index);
        const slot = pocket(previousView.species, index);
        if (!same(previous, slot)) return 'stale';
        if (action === 'save') {
          const wearing = wear(saved, family.allowed());
          if (!same(wearing, previousView.wear)) return 'stale';
          storage.setItem(key, JSON.stringify({look:{name:titleFor(name, index), wear:wearing}, previous:slot?.look || null}));
        } else if (action === 'rename' && slot) {
          storage.setItem(key, JSON.stringify({...slot, look:{...slot.look, name:titleFor(name, index)}}));
        } else if (action === 'undo' && slot?.previous) {
          storage.setItem(key, JSON.stringify({look:slot.previous, previous:null}));
        } else if (action === 'apply' && slot) {
          if (!available(slot.look)) return 'locked';
          const next = wear(slot.look.wear, family.allowed());
          const otherFlowers = Array.isArray(saved.sakura) ? saved.sakura.filter(key => !flowers.includes(key)) : [];
          storage.setItem(wardrobeKey, JSON.stringify({...saved, ...next, sakura:[...otherFlowers, ...next.sakura]}));
        } else return 'stale';
        return 'ok';
      }
      const lockKey = prefix + scope + '.' + previousView.species + '.' + index;
      return locks?.request ? locks.request(lockKey, commit) : commit();
    }
    return {view, change, outfit, available, familyLook};
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {createLookbook};
  if (!world?.document) return;

  let book, live;
  function button(text, className, action) {
    const element = make('button', {type:'button', class:className}, text);
    element.onclick = action;
    return element;
  }
  function currentBook() {
    return book ||= createLookbook({storage:mimiStorage, scope:mimiProfile?.scope, current:mimiCanStore,
      finishes:MimiFinishes, companions:KMCompanion, count:dressingCount, family:MimiFamily, locks:navigator.locks});
  }
  function addCover(button) {
    let view;
    try { view=currentBook().view(); } catch { return; }
    const saved=view.slots.find(Boolean);
    if(!saved)return;
    const cover=make('canvas',{class:'looks-cover',width:60,height:60,'aria-hidden':'true'});
    button.prepend(cover);
    MimiPortrait.paint(cover,'welcome',book.outfit(view.form,saved.look),()=>cover.isConnected)
      .catch(()=>cover.remove());
  }
  function mount(panel) {
    currentBook();
    const host = make('section', {class:'looks-panel', 'aria-labelledby':'looks-heading'});
    const title = make('h3', {class:'dress-object-title', id:'looks-heading', tabindex:'-1'}, 'Mes tenues');
    const back = button('‹ Habiller ' + MimiNames.bird(), 'dress-back', () => MimiDressing.open('mimi'));
    const intro = make('p', {class:'looks-intro'});
    const grid = make('div', {class:'looks-grid'});
    const editor = make('div', {class:'looks-editor'});
    const status = make('p', {class:'looks-status', role:'status'});
    host.append(back, title, intro, grid, editor, status);
    panel.append(host);
    const active = () => host.isConnected && live?.host === host;
    let state, editing = null, busy = false;

    function announce(text) { status.textContent = text; }
    function focusSlot(index) {
      const card = grid.children[index];
      (card?.querySelector('button:not(:disabled)') || card?.querySelector('h4'))?.focus({preventScroll:true});
    }
    async function change(action, index, view, name) {
      if (busy) return;
      busy = true;
      let result;
      try { result = await book.change(action, view, index, name, active); }
      catch { result = 'error'; }
      busy = false;
      if (!active()) return;
      if (result === 'ok' && action === 'apply') {
        restoreDressing(); rememberPortrait(); MimiWorkshop.update();
        say('J’ai enfilé ma tenue « ' + view.slots[index].look.name + ' » !', 'happy', false);
        chime([659, 784]);
      }
      editing = null;
      draw();
      if (result === 'ok') {
        announce({save:'Tenue gardée !', rename:'Le nom de ta tenue est enregistré.', apply:'Tenue enfilée !', undo:'Ta tenue précédente est revenue.'}[action]);
      } else {
        announce(({profile:'Rouvre la chambre depuis ton profil pour garder tes tenues.',
          stale:'La tenue a changé. Regarde-la avant de réessayer.',
          locked:'Une pièce de cette tenue est indisponible.'})[result] || 'La tenue n’a pas pu être enregistrée. Réessaie.');
      }
      focusSlot(index);
    }
    function edit(index, rename = false) {
      const slot = state.slots[index], snapshot = state;
      editing = {index, snapshot};
      const form = make('form', {class:'looks-form'});
      const label = make('label', {for:'look-name'}, slot && !rename ? 'Remplacer « ' + slot.look.name + ' » par la tenue portée ?' : 'Comment s’appelle cette tenue ?');
      const input = make('input', {id:'look-name', type:'text', maxlength:'24', autocomplete:'off',
        'aria-label':'Nom de la tenue', placeholder:'Tenue ' + (index + 1), dir:'auto'});
      input.value = slot?.look.name || '';
      const submit = make('button', {class:'looks-action', type:'submit'}, rename ? 'Renommer' : slot ? 'Remplacer' : 'Garder');
      const cancel = button('Annuler', 'looks-link', () => { editing = null; editor.replaceChildren(); focusSlot(index); });
      form.append(label, input, submit, cancel);
      form.onsubmit = event => { event.preventDefault(); change(rename ? 'rename' : 'save', index, snapshot, input.value); };
      editor.replaceChildren(form);
      announce('');
      input.focus();
    }
    function card(slot, index) {
      const headingId = 'look-title-' + index;
      const article = make('article', {class:'looks-card' + (slot ? '' : ' is-empty'), 'aria-labelledby':headingId});
      const heading = make('h4', {id:headingId, tabindex:'-1'}, slot?.look.name || 'Tenue ' + (index + 1));
      if (!slot) {
        const save = button('', 'looks-empty', () => change('save', index, state));
        save.setAttribute('aria-label', 'Garder la tenue portée dans l’emplacement ' + (index + 1));
        save.append(make('span', {class:'looks-plus', 'aria-hidden':'true'}, '+'), make('span', {}, 'Garder ici'));
        article.append(heading, save);
        return article;
      }
      const outfit = book.outfit(state.form, slot.look);
      const pieces = Object.entries(outfit).flatMap(([key,id]) => {
        const group = MimiFinishes.groups[key];
        if (!group || ['aucun','aucune','original','nature'].includes(id)) return [];
        if (id === MimiFinishes.sakuraId) return [MimiFinishes.sakura[key]];
        const item = group.items.find(row => row[0] === id);
        return item ? [group.label + ' ' + item[1]] : [];
      });
      const preview = make('canvas', {class:'looks-portrait', width:'128', height:'128', role:'img',
        'aria-label':[MimiNames.bird(), ...pieces].join(', ')});
      const worn = same(slot.look.wear, state.wear), allowed = book.available(slot.look);
      const lockedLabel = book.familyLook(slot.look) && !MimiFamily.allowed() ? 'Famille' : 'Indisponible';
      const apply = button(worn ? 'Portée ✓' : allowed ? 'Enfiler' : lockedLabel, 'looks-action', () => change('apply', index, state));
      apply.disabled = worn || !allowed;
      apply.setAttribute('aria-label', apply.textContent + ' · ' + slot.look.name);
      apply.classList.add('looks-wear');
      apply.prepend(preview);
      if(!allowed)apply.append(MimiFamily.lock());
      article.append(heading, apply);
      const editLook = button(worn ? 'Renommer' : 'Remplacer', 'looks-link', () => edit(index, worn));
      editLook.setAttribute('aria-describedby', headingId);
      article.append(editLook);
      if (slot.previous) article.append(button('Annuler le remplacement', 'looks-link looks-undo', () => change('undo', index, state)));
      MimiPortrait.paint(preview, 'welcome', outfit, () => active() && preview.isConnected).catch(() => {
        if (preview.isConnected) preview.replaceWith(make('span', {class:'looks-fallback'}, 'Aperçu indisponible'));
      });
      return article;
    }
    function draw() {
      try { state = book.view(); }
      catch {
        grid.replaceChildren(); editing = null; editor.replaceChildren();
        announce('Tes tenues ne peuvent pas être ouvertes pour le moment.'); return;
      }
      intro.textContent = state.slots.every(Boolean) ? 'Touche une tenue pour l’enfiler.' :
        'Touche le + pour garder la tenue de ' + MimiNames.bird() + '.';
      grid.replaceChildren(...state.slots.map(card));
      if (editing && (state.form !== editing.snapshot.form || !same(state.wear, editing.snapshot.wear) ||
          !same(state.slots[editing.index], editing.snapshot.slots[editing.index]))) {
        editing = null; announce('La tenue a changé. Choisis à nouveau un emplacement.');
      }
      if (!editing) editor.replaceChildren();
    }
    live = {host, draw};
    draw();
  }
  function refresh() { if (live?.host.isConnected) live.draw(); }
  world.addEventListener('storage', event => {
    const key = mimiLogicalKey(event.key);
    if (event.key === null || key === wardrobeKey || key?.startsWith(prefix)) refresh();
  });
  document.addEventListener('km-family-access', refresh);
  world.MimiLookbook = {mount, refresh, addCover};
})(typeof window !== 'undefined' ? window : null);
