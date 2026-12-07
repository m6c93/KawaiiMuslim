/* A prayer invitation belongs in the room only while Mimi and the child are there. */
const MimiRoomPrayer = (() => {
  const opening = 20 * 60 * 1000;
  const dismissedKey = 'room.prayer.dismissed.v1';
  let lastDismissed = '';
  let schedule = null;
  let flight = null;
  let shown = '';

  function dismiss(id) {
    lastDismissed = id;
    try { mimiStorage.setItem(dismissedKey, id); } catch {}
    clear();
  }

  function clear() {
    const restoreSpeech = Boolean(shown) && section === 'home' && !document.querySelector('.view.is-playing') && !MimiBedtime.asleep();
    shown = '';
    get('mimi-call-controls').replaceChildren();
    if (restoreSpeech) MimiRoom.enter();
  }

  function eligible() {
    return section === 'home' && !document.hidden && !MimiBedtime.asleep() && !document.querySelector('.view.is-playing');
  }

  function display(slot) {
    if (shown === slot.id) return;
    shown = slot.id;
    say('C’est le moment de la prière de ' + slot.name + '. Tu viens voir ton tapis ?', 'prayer', false);
    const open = choose('Voir ma prière', () => openSection('pray'), true);
    const later = choose('Plus tard', () => dismiss(slot.id));
    get('mimi-call-controls').replaceChildren(open, later);
  }

  async function check() {
    const place = meeting.place;
    if (!place || !eligible()) { clear(); return; }
    if (flight) return;
    flight = (async () => {
      try {
        const now = MimiClock.estimate() ?? await MimiClock.refresh();
        const date = MimiTime.localDate(place.timezone, now);
        const cached = [meeting.schedule, schedule].find(s => s?.date === date && s.placeId === place.id);
        const next = cached || await MimiTime.load(place, now);
        if (!eligible() || meeting.place !== place) return;
        schedule = next;
        const timestamp = MimiClock.estimate();
        const slot = MimiTime.current(schedule, timestamp).active;
        let dismissed = lastDismissed;
        try { dismissed = mimiStorage.getItem(dismissedKey) || lastDismissed; } catch {}
        if (slot && timestamp - slot.startsAt < opening && !mimiProgress.has(slot) && slot.id !== dismissed) display(slot);
        else clear();
      } catch { clear(); }
    })();
    try { await flight; } finally { flight = null; }
  }

  function bind() {
    window.addEventListener('pageshow', check);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('storage', e => {
      const key = mimiLogicalKey(e.key);
      if (e.key === null || key === dismissedKey || (key && mimiProgress.isProgressKey(key))) check();
    });
    setInterval(() => { if (!document.hidden && section === 'home') check(); }, 60000);
  }
  return {bind, check, clear, visible: () => Boolean(shown)};
})();
