// The two home screens are classic scripts. Load only the record reader, never the game loop.
window.MimiFlyLink = (() => {
  const params = new URLSearchParams(location.search);
  let record;
  function refresh() {
    const label = document.querySelector('[data-fly-record]');
    if (label && record) label.textContent = record.metres(record.savedBest());
  }
  import('./flight-record.mjs?v=1').then(module => {
    record = module;
    refresh();
  }).catch(() => { /* Keep the link usable if the record is unavailable. */ });
  window.addEventListener('pageshow', refresh);
  window.addEventListener('storage', event => {
    if (!event.key || event.key === record?.bestKey) refresh();
  });
  document.addEventListener('km-app-active', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });

  function href(from) {
    const url = new URL('/applications/mimi/', location.origin);
    url.searchParams.set('from', from);
    if (from === 'mon-mimi' && params.get('from') === 'apps') url.searchParams.set('roomFrom', 'apps');
    for (const key of ['guest', 'preview']) {
      if (params.get(key) === '1') url.searchParams.set(key, '1');
    }
    const theme = params.get('theme');
    if (theme === 'boy' || theme === 'girl') url.searchParams.set('theme', theme);
    return url.href;
  }
  function create(from) {
    const link = document.createElement('a');
    link.className = 'mimi-fly-link';
    link.href = href(from);
    link.target = '_top';
    link.innerHTML = `
      <img src="/applications/mimi/icon-192.png?v=6" width="46" height="46" alt="">
      <span class="fly-details">Mimi Fly
        <span class="fly-best">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5H2q0 7 6 7m10-7h4q0 7-6 7M12 15v5m-4 1h8"/><path fill="#ffcf60" d="M6 3h12v4q0 8-6 8T6 7Z"/></svg>
          Ton record <b data-fly-record>0 m</b>
        </span>
      </span>
      <span class="fly-play">Jouer <span aria-hidden="true">›</span></span>`;
    if (record) link.querySelector('[data-fly-record]').textContent = record.metres(record.savedBest());
    return link;
  }
  return {create, href};
})();
