/* Each local day and prayer has one storage entry, shared across the browser's tabs. */
function createMimiProgress(storage, locks) {
  const prefix = 'kmw.monmimi.prayer.v2.';
  const validEntry = /^\d{4}-\d{2}-\d{2}\.(Fajr|Dhuhr|Asr|Maghrib|Isha)$/i;
  function storageKey(slot) {
    if (!slot) return '';
    const canonical = /^(Fajr|Dhuhr|Asr|Maghrib|Isha)$/i.test(slot.key) ? slot.key : slot.id;
    const entry = slot.date + '.' + canonical;
    return validEntry.test(entry) ? prefix + entry.toLowerCase() : '';
  }
  function count() {
    try {
      let total = 0;
      for (let i = 0; i < storage.length; i++) {
        const name = storage.key(i);
        if (name && name.startsWith(prefix) && validEntry.test(name.slice(prefix.length)) &&
            storage.getItem(name) === '1') total++;
      }
      return total;
    } catch { return 0; }
  }
  function has(slot) {
    try { return !!storageKey(slot) && storage.getItem(storageKey(slot)) === '1'; }
    catch { return false; }
  }
  async function credit({expected, getNow, resolveActive, isCurrent = () => true}) {
    const key = storageKey(expected);
    const result = status => ({status, count: count()});
    const write = async () => {
      if (!key || !isCurrent()) return result('expired');
      const now = await getNow();
      if (!Number.isFinite(now)) return result('unavailable');
      const active = resolveActive(now);
      if (!isCurrent() || !active || key !== storageKey(active) ||
          !Number.isFinite(active.startsAt) || !Number.isFinite(active.endsAt) ||
          now < active.startsAt || now >= active.endsAt) return result('expired');
      if (has(active)) return result('already');
      storage.setItem(key, '1');
      return result('earned');
    };
    try {
      return locks && key ? await locks.request(key, write) : await write();
    } catch { return result('unavailable'); }
  }
  return {count, has, credit, isProgressKey: key => key === null || !!key && key.startsWith(prefix)};
}
if (typeof module !== 'undefined' && module.exports) module.exports = {createMimiProgress};
