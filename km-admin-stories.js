(() => {
  'use strict';
  const panel = document.getElementById('view-stories');
  const picker = document.getElementById('storiesDays');
  const reload = document.getElementById('refreshStories');
  const status = document.getElementById('storiesStatus');
  const figures = document.getElementById('storiesFigures');
  const rows = document.getElementById('storiesRows');
  const catalog = [
    ['mystere-1', 'Un mystérieux cadeau'],
    ['mystere-2', 'L’enquête commence'],
    ['mystere-3', 'L’incroyable découverte'],
    ['mystere-4', 'Ce qu’Aya avait oublié'],
    ['mystere-5', 'La plus belle des récompenses'],
    ['ines', 'La blague qu’Inès voulait raconter']
  ];
  const metrics = ['listeners', 'plays', 'avg_seconds', 'completed'];
  const date = new Intl.DateTimeFormat('fr-FR', { timeZone:'Europe/Paris', dateStyle:'medium' });
  const hour = new Intl.DateTimeFormat('fr-FR', { timeZone:'Europe/Paris', timeStyle:'short' });

  function format(item, key) {
    if (key === 'avg_seconds') {
      if (!item.plays || item.avg_seconds == null) return '—';
      const seconds = Math.round(item.avg_seconds);
      return seconds < 60 ? seconds + ' s'
        : Math.floor(seconds / 60) + ' min ' + String(seconds % 60).padStart(2, '0') + ' s';
    }
    return (item[key] ?? 0).toLocaleString('fr-FR');
  }

  function render(data) {
    const start = new Date(data.since);
    const end = new Date(data.as_of);
    const period = date.formatRange ? date.formatRange(start, end) : date.format(start) + ' – ' + date.format(end);
    const byId = new Map(data.episodes.map(item => [item.episode, item]));
    figures.querySelectorAll('[data-story-stat]').forEach(node => {
      node.textContent = format(data.total, node.dataset.storyStat);
    });
    const headers = panel.querySelectorAll('thead th');
    rows.replaceChildren();
    catalog.forEach(([id, title], index) => {
      const row = rows.insertRow();
      const header = document.createElement('th');
      header.scope = 'row';
      const label = document.createElement('span');
      label.textContent = id === 'ines' ? 'Hors-série' : 'Épisode ' + (index + 1) + (index >= 3 ? ' · Famille' : '');
      header.append(label, title);
      row.append(header);
      const item = byId.get(id) || {};
      metrics.forEach((key, i) => {
        const cell = row.insertCell();
        cell.dataset.label = headers[i + 1].textContent;
        cell.textContent = format(item, key);
      });
    });
    status.textContent = period + ' · Mise à jour à ' + hour.format(end) + ' (Paris)';
    figures.hidden = false;
  }

  async function load() {
    if (panel.hidden || reload.disabled) return;
    reload.disabled = picker.disabled = true;
    figures.hidden = true;
    status.classList.remove('stories-error');
    status.textContent = 'Chargement des écoutes…';
    try {
      const { data, error } = await KMAuth.client().rpc('admin_story_stats', { p_days:Number(picker.value) });
      if (error || !data?.total || !Array.isArray(data.episodes)) throw error || Error('Invalid report');
      render(data);
    } catch {
      status.classList.add('stories-error');
      status.textContent = 'Écoutes indisponibles. Réessaie avec « Actualiser » ou vérifie ta double authentification.';
    } finally {
      reload.disabled = picker.disabled = false;
    }
  }

  picker.addEventListener('change', load);
  reload.addEventListener('click', load);
  window.KMStories = { open:load };
})();
