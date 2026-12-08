(() => {
  'use strict';
  const audio = document.getElementById('audio');
  const play = document.getElementById('play');
  const label = document.getElementById('play-label');
  const seek = document.getElementById('seek');
  const elapsed = document.getElementById('elapsed');
  const duration = document.getElementById('duration');
  const message = document.getElementById('message');
  const progress = window.KMActivityProgress;
  const key = 'story.position.ines.v1';
  const params = new URLSearchParams(location.search);
  const back = new URL(document.getElementById('back').href);
  for (const field of ['guest','theme','preview']) {
    if (params.has(field)) back.searchParams.set(field,params.get(field));
  }
  if (progress?.scope === 'guest') back.searchParams.set('guest','1');
  back.searchParams.set('anchor','app-kawaii-muslim-story');
  document.getElementById('back').href = back.href;

  let resume = 0;
  let lastSaved = -1;
  let restored = false;
  try { resume = Number(progress?.storage.getItem(key)) || 0; } catch {}

  function clock(value) {
    const whole = Math.max(0, Math.floor(value));
    return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2,'0');
  }
  function save() {
    if (!restored || !Number.isFinite(audio.duration)) return;
    const second = audio.ended || audio.currentTime >= audio.duration - 1 ? 0 : Math.floor(audio.currentTime);
    if (second === lastSaved) return;
    try {
      if (second > 0) progress?.storage.setItem(key, second);
      else progress?.storage.removeItem(key);
      lastSaved = second;
    } catch {}
  }
  function update() {
    const length = audio.duration;
    const at = audio.currentTime;
    seek.disabled = !Number.isFinite(length) || length <= 0;
    if (!seek.disabled) {
      seek.max = Math.ceil(length);
      seek.value = Math.floor(at);
      duration.textContent = clock(length);
      const seconds = Math.floor(at % 60);
      seek.setAttribute('aria-valuetext', Math.floor(at / 60) + ' min ' + seconds + ' s');
    }
    elapsed.textContent = clock(at);
    play.toggleAttribute('data-playing', !audio.paused && !audio.ended);
    label.textContent = !audio.paused && !audio.ended ? 'Mettre en pause'
      : audio.ended ? 'Réécouter l’histoire' : at > 1 || (!restored && resume > 1) ? 'Continuer l’histoire' : 'Écouter l’histoire';
  }
  function ready() {
    if (!restored && Number.isFinite(audio.duration) && audio.duration > 0) {
      if (resume > 1 && resume < audio.duration - 1) audio.currentTime = resume;
      restored = true;
    }
    update();
  }
  function reportError() {
    message.hidden = false;
    message.textContent = 'L’audio ne s’est pas chargé. Touche Écouter pour réessayer.';
    label.textContent = 'Écouter l’histoire';
    play.removeAttribute('data-playing');
  }
  play.addEventListener('click', async () => {
    if (!audio.paused) { audio.pause(); return; }
    message.hidden = true;
    if (audio.error) audio.load();
    if (audio.ended) audio.currentTime = 0;
    try {
      await audio.play();
      progress?.remember(location.href, 'Kawaii Muslim Story');
    } catch (error) {
      if (error.name !== 'AbortError') reportError();
    }
  });
  seek.addEventListener('input', () => {
    if (Number.isFinite(audio.duration)) audio.currentTime = Math.min(Number(seek.value),audio.duration);
  });
  audio.addEventListener('loadedmetadata', ready);
  audio.addEventListener('durationchange', ready);
  audio.addEventListener('timeupdate', () => {
    update();
    if (Math.abs(Math.floor(audio.currentTime) - lastSaved) >= 5) save();
  });
  for (const event of ['pause','seeked','ended']) audio.addEventListener(event, () => { update(); save(); });
  audio.addEventListener('play', update);
  audio.addEventListener('error', reportError);
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  audio.controls = false;
  document.getElementById('player').hidden = false;
  ready();
  if (audio.error) reportError();
})();
