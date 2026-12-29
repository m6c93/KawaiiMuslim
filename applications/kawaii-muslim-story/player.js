(() => {
  'use strict';
  const progress = window.KMActivityProgress;
  const reported = new Set();
  function reportOnce(id,action) {
    const evening = /^(?:mystere|nuit)-([123])$/.exec(id)?.[1];
    if (!evening) return;
    const event = action+'_'+evening;
    if (reported.has(event)) return;
    reported.add(event);
    try { window.KMAya?.event?.(event); } catch { /* Optional reporting. */ }
  }
  function preference(key) { try { return progress?.storage.getItem(key); } catch { return null; } }
  function remember(key,value) { try { progress?.storage.setItem(key,value); } catch {} }

  function enableAudio(id,src) {
    const audio = document.getElementById('audio');
    const play = document.getElementById('play');
    const label = document.getElementById('play-label');
    const seek = document.getElementById('seek');
    const rewind = document.getElementById('rewind');
    const elapsed = document.getElementById('elapsed');
    const duration = document.getElementById('duration');
    const message = document.getElementById('message');
    const key = 'story.position.'+id+'.v1';
    const follow = document.querySelector('.follow-up');
    audio.src = src;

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
      rewind.disabled = seek.disabled || at < 1;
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
      if (audio.error) {
        resume = audio.currentTime || Math.max(0,lastSaved) || resume;
        restored = false;
        audio.load();
      }
      if (audio.ended) audio.currentTime = 0;
      try {
        await audio.play();
        progress?.remember(location.href, 'Kawaii Muslim Story');
      } catch (error) {
        if (error.name !== 'AbortError') reportError();
      }
    });
    rewind.addEventListener('click', () => {
      if (!seek.disabled) {
        audio.currentTime = Math.max(0, audio.currentTime - 10);
        update();
        save();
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
    let started = false;
    audio.addEventListener('playing', () => {
      started = true;
      reportOnce(id,'start');
    });
    audio.addEventListener('ended', () => {
      if (started) reportOnce(id,'finish');
      if (!follow || id === 'ines') return;
      follow.hidden = false;
      // Avoid interrupting a parent who is reading along with the audio.
      if (/^(?:mystere-[123]|nuit-[1-6])$/.test(id) && !document.querySelector('.transcript').open) {
        follow.scrollIntoView({block:'nearest'});
      }
    });
    audio.addEventListener('error', reportError);
    function leave() { save(); audio.pause(); }
    window.addEventListener('pagehide', leave);
    document.addEventListener('km-app-inactive', leave);
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
    audio.controls = false;
    document.getElementById('player').hidden = false;
    ready();
    if (audio.error) reportError();
  }

  function enableReading(id,hasAudio) {
    const details = document.querySelector('.transcript');
    const follow = document.querySelector('.follow-up');
    const parts = [];
    for (const paragraph of details.querySelectorAll('.pages p')) {
      if (paragraph.dataset.scene) parts.push({title:paragraph.dataset.scene, paragraphs:[]});
      parts[parts.length-1].paragraphs.push(paragraph);
    }
    const positionKey = 'story.reading.'+id+'.v1';
    const sizeKey = 'story.text.large.v1';
    let part = Number(preference(positionKey));
    if (!Number.isInteger(part) || !parts[part]) part = 0;
    const heading = document.getElementById('part-title');
    const prev = document.getElementById('prev-part');
    const next = document.getElementById('next-part');
    const size = document.getElementById('large-text');
    function showPart(moveFocus) {
      parts.forEach((section,i)=>section.paragraphs.forEach(p=>p.hidden=i!==part));
      heading.textContent = parts[part].title;
      document.getElementById('read-label').textContent = part ? 'Reprendre ma lecture' : 'Lire l’histoire';
      document.getElementById('part-count').textContent = 'Partie '+(part+1)+' sur '+parts.length;
      prev.disabled = part===0;
      next.textContent = part===parts.length-1 ? 'Relire depuis le début' : 'Lire la suite →';
      if (id !== 'ines') follow.hidden = part !== parts.length-1 && !document.getElementById('audio').ended;
      if (details.open && part===parts.length-1) reportOnce(id,'read');
      if (moveFocus) {
        remember(positionKey,part);
        progress?.remember(location.href,'Kawaii Muslim Story');
        heading.focus();
        heading.scrollIntoView({block:'start'});
      }
    }
    prev.onclick = () => { if(part>0) { part--; showPart(true); } };
    next.onclick = () => { part=(part+1)%parts.length; showPart(true); };
    function textSize(large) {
      details.classList.toggle('large-type',large);
      size.setAttribute('aria-pressed',String(large));
    }
    textSize(preference(sizeKey)==='1');
    size.onclick = () => {
      const large=!details.classList.contains('large-type');
      textSize(large); remember(sizeKey,large?'1':'0');
    };
    document.getElementById('reader-tools').hidden=false;
    document.getElementById('reader-steps').hidden=false;
    showPart(false);
    if (!hasAudio) details.open = true;
    details.addEventListener('toggle', () => {
      if (details.open) {
        if (part===parts.length-1) reportOnce(id,'read');
        progress?.remember(location.href,'Kawaii Muslim Story');
      }
    });
  }
  window.KMStoryPlayer = {enableAudio,enableReading};
})();
