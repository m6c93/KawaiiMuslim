(() => {
  'use strict';
  const trigger = document.querySelector('#kmPersonalize');
  if (!trigger) return;
  const route = document.querySelector('#kmWeek');
  const dialog = document.querySelector('#kmPreferences');
  const choices = dialog.querySelector('.week-choices');
  const guest = new URLSearchParams(location.search).get('guest') === '1';
  const progress = window.KMActivityProgress;
  const storageKey = progress?.scope && 'km-home-choice-1:' + progress.scope;
  const scopes = {
    salah: ['Apprendre la prière','/applications/salah/art/sit.webp','Les gestes de la prière','Essaie une position avec le petit guide.','/applications/salah/?from=today'],
    quran: ['Découvrir le Coran','/brand/app-illustrations/coran.webp','Écouter Al-Fâtiha','Écoute le premier verset, puis répète-le doucement.','/applications/coran/'],
    letters: ['Apprendre l’arabe','/brand/app-illustrations/lettres.webp','Mes premières lettres','Découvre le son de la lettre Alif et trace-la.','/books/colorie-ecris-apprends.html'],
    art: ['Créer et colorier','/brand/mobile/aya-mimi-atelier.webp','Un coloriage à inventer','Choisis un dessin et essaie les motifs sakura.','/Atelier.dc.html#choisir'],
    story: ['Découvrir l’islam en histoires','/brand/discovery/tawakkul-1.jpg','Tawakkul avec Aya','Lis le début de l’histoire avec quelqu’un que tu aimes.','/books/tawakkul.html','/books/tawakkul-decouverte.html'],
    mimi: ['Un peu de tout','/mon-mimi/mimi-accueil.webp','Rencontrer Mimi','Passe voir Mimi dans sa chambre et choisis sa tenue.','/mon-mimi/?from=today'],
    prophets: [null,'/brand/app-illustrations/prophetes.webp','Les histoires des prophètes','Découvre l’histoire d’Adam en famille.','/prophetes/?from=apps']
  };
  const order = ['mimi','story','letters','salah','art','prophets','quran'];
  const day = () => {
    const now = new Date();
    return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
  };
  function load() {
    try {
      if (!storageKey || !progress.isCurrent()) return null;
      const data = JSON.parse(localStorage.getItem(storageKey));
      if (data && order.includes(data.topic) && scopes[data.topic][0] && Number.isInteger(data.start)) return data;
    } catch {}
    return null;
  }
  let preference = load();
  const tabs = route.querySelector('.week-days');
  const start = route.querySelector('a');
  const reset = dialog.querySelector('.week-reset');
  function option(topic, label, art) {
    const choice = document.createElement('button');
    choice.type = 'button';
    const icon = document.createElement('img');
    icon.width = 44; icon.height = 44; icon.alt = ''; icon.src = art;
    choice.append(icon, document.createTextNode(label));
    choice.dataset.topic = topic;
    choice.addEventListener('click', () => select(topic));
    return choice;
  }
  function showPreferences() {
    if (!choices.children.length) {
      for (const [topic,[label,art]] of Object.entries(scopes)) if (label) choices.append(option(topic,label,art));
    }
    for (const choice of choices.children) choice.setAttribute('aria-pressed', String(preference?.topic === choice.dataset.topic));
    reset.hidden = !preference;
    dialog.showModal();
  }
  function select(topic) {
    if (progress && !progress.isCurrent()) return;
    if (preference?.topic !== topic) preference = topic ? { topic, start: day() } : null;
    let persisted = false;
    try {
      if (storageKey) {
        if (preference) localStorage.setItem(storageKey,JSON.stringify(preference));
        else localStorage.removeItem(storageKey);
        persisted = true;
      }
    } catch {}
    route.querySelector('.week-volatile').hidden = persisted;
    dialog.close();
    paint();
    if (preference) {
      route.scrollIntoView({block:'start'});
      start.focus({preventScroll:true});
    } else trigger.focus();
  }
  function display(index) {
    const first = preference.topic;
    const topic = [first, ...order.filter(t => t!==first)][index];
    const [,art,title,description,memberPath,guestPath] = scopes[topic];
    const href = new URL((guest && guestPath) || memberPath, location.origin);
    if (guest) href.searchParams.set('guest','1');
    route.querySelector('h2').textContent = title;
    route.querySelector('.week-idea').textContent = description;
    route.querySelector('img').src = art;
    route.querySelector('.week-label').textContent = 'Jour ' + (index+1) + ' sur 7';
    start.href = href.href;
    start.setAttribute('aria-label','Ouvrir l’activité · ' + title);
    for (const [i,tab] of [...tabs.children].entries()) tab.setAttribute('aria-pressed',String(i===index));
  }
  function paint() {
    route.hidden = !preference;
    if (!preference) return;
    const index = Math.max(0, day()-preference.start) % order.length;
    tabs.replaceChildren(...order.map((_,i) => {
      const tab = document.createElement('button');
      tab.type='button';
      tab.textContent = i+1;
      tab.setAttribute('aria-label','Jour ' + (i+1) + (index===i ? ' · aujourd’hui' : ''));
      if (index===i) tab.setAttribute('aria-current','date');
      tab.onclick=()=>display(i);
      return tab;
    }));
    display(index);
  }
  route.querySelector('.week-edit').onclick = trigger.onclick = showPreferences;
  dialog.querySelector('.week-close').onclick=()=>dialog.close();
  reset.onclick=()=>select(null);
  let today=day();
  function refresh() {
    if (today!==day()) {today=day();paint();}
  }
  addEventListener('pageshow',refresh);
  document.addEventListener('km-app-active',refresh);
  document.addEventListener('visibilitychange',refresh);
  addEventListener('storage',e=>{ if(e.key===storageKey || e.key===null){preference=load();paint();} });
  paint();
})();
