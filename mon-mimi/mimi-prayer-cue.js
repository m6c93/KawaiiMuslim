/* Both home screens use the same two windows around a prayer's scheduled start. */
const MimiPrayerCue = (() => {
  const before = 10 * 60000;
  const after = 20 * 60000;

  function at(now, active, next, referenceCity) {
    if (!Number.isFinite(now)) return null;
    const untilNext = next ? next.startsAt - now : Infinity;
    const sinceStart = active ? now - active.startsAt : Infinity;
    const isCurrent = sinceStart >= 0 && sinceStart < after && now < (active.endsAt ?? Infinity);
    // When two times are unusually close, announce the exact start first.
    const soon = untilNext > 0 && untilNext <= before && !(isCurrent && sinceStart < 60000);
    if (!soon && !isCurrent) return null;
    const slot = soon ? next : active;
    const name = (/^[aeiouéèêîï]/i.test(slot.name) ? 'd’' : 'de ') + slot.name;
    return {
      slot, phase: soon ? 'soon' : 'now',
      line: (soon ? 'Attention, c’est bientôt l’heure ' : 'C’est l’heure ') + name + (referenceCity ? ' à ' + referenceCity : '') + ' !'
    };
  }

  function boundary(now, active, next) {
    const times = [];
    if (active) times.push(active.startsAt + 60000, active.startsAt + after, active.endsAt);
    if (next) times.push(next.startsAt - before, next.startsAt);
    return Math.min(...times.filter(time => Number.isFinite(time) && time > now));
  }
  return {at, boundary};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = MimiPrayerCue;
