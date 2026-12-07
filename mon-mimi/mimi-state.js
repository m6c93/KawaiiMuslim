/* Capture this screen's profile. An older tab cannot write another child's rewards. */
const mimiProfile = window.KMActivityProgress;
const mimiStoragePrefix = mimiProfile?.scope ? 'kmw.monmimi.profile:' + mimiProfile.scope + ':' : '';
const mimiCanStore = () => Boolean(mimiStoragePrefix && mimiProfile.isCurrent());
const mimiLogicalKey = key => typeof key === 'string' && key.startsWith(mimiStoragePrefix) && mimiStoragePrefix
  ? key.slice(mimiStoragePrefix.length) : null;

const mimiStorage = {
  get length() { return mimiCanStore() ? localStorage.length : 0; },
  key(index) { return mimiCanStore() ? mimiLogicalKey(localStorage.key(index)) : null; },
  getItem(key) { return mimiCanStore() ? localStorage.getItem(mimiStoragePrefix + key) : null; },
  setItem(key, value) {
    if (!mimiCanStore()) throw new Error('Profil indisponible');
    localStorage.setItem(mimiStoragePrefix + key, value);
  }
};

const mimiProgress = createMimiProgress(mimiStorage, navigator.locks);
function getOnTimePrayerCount() { return mimiProgress.count(); }

function mirrorMimiPrayer(slot) {
  if (!mimiCanStore() || !mimiProfile.scope.startsWith('child:') || !mimiProgress.has(slot)) return;
  // Today keeps a local completion flag; only mirror a newly verified Mimi check-in.
  try { localStorage.setItem('km-prayer-done:' + mimiProfile.scope.slice(6) + ':' + slot.date + ':' + slot.key, '1'); } catch {}
}

function updateMimiProfile() {
  if (mimiProfile && !mimiProfile.isCurrent()) location.reload();
}
window.KMMimiProfileStore = {storage: mimiStorage, progress: mimiProgress, isCurrent: mimiCanStore, mirror: mirrorMimiPrayer};
if (/^\/mon-mimi(?:\/|$)/.test(location.pathname)) {
  window.addEventListener('km-profile-selected', updateMimiProfile);
  window.addEventListener('pageshow', updateMimiProfile);
  window.addEventListener('storage', event => {
    if (event.key === null || event.key === 'km-active-profile-v2') updateMimiProfile();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) updateMimiProfile();
  });
}
