(() => {
  'use strict';
  const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

  // Keep the union of played intervals. A repeated passage adds listening
  // time, but it never fills a gap left by skipping forward.
  function cover(ranges, from, to) {
    let i = ranges.findIndex(pair => pair[1] >= from);
    if (i < 0) { ranges.push([from,to]); return; }
    while (i < ranges.length && ranges[i][0] <= to) {
      const pair = ranges.splice(i,1)[0];
      from = Math.min(from,pair[0]);
      to = Math.max(to,pair[1]);
    }
    ranges.splice(i,0,[from,to]);
  }

  window.KMStoryListening = function (episode, getSession) {
    const progress = window.KMActivityProgress;
    const scope = progress?.scope;
    const profile = /^(child|parent):(.+)$/.exec(scope || '');
    if (!profile || !uuid.test(profile[2]) || !window.crypto?.randomUUID ||
        !/^(?:mystere-[1-5]|(?:nuit|photo)-[1-6]|ines)$/.test(episode)) return;
    const current = () => progress.scope === scope && progress.isCurrent();
    if (!current()) return;
    const child = profile[1] === 'child' ? profile[2] : null;
    let pending, session;
    function authenticate() {
      if (!pending) {
        pending = getSession().then(result => {
          session = current() && result?.access_token && result.user?.id &&
            (child || result.user.id === profile[2]) ? result : null;
          return session;
        }).catch(() => session = null).finally(() => { pending = null; });
      }
      return pending;
    }

    // Only cumulative snapshots leave the device. Never queue requests for
    // later delivery under a possibly different account.
    async function send(event, play, seconds=0, duration=0, covered=0, leaving=false) {
      try {
        if (!current() || navigator.onLine === false) return;
        const auth = leaving && session?.expires_at > Date.now()/1000 ? session : await authenticate();
        if (!auth || !current()) return;
        const {supabaseUrl,supabaseAnonKey} = window.KM_CONFIG;
        await fetch(supabaseUrl+'/rest/v1/rpc/track_story_listening', {
          method:'POST', keepalive:true, cache:'no-store', credentials:'omit',
          headers:{apikey:supabaseAnonKey, Authorization:'Bearer '+auth.access_token, 'Content-Type':'application/json'},
          body:JSON.stringify({p_episode:episode, p_child:child, p_play:play, p_event:event,
            p_seconds:seconds, p_duration:duration, p_covered:covered})
        });
      } catch { /* Optional reporting must never interrupt the player. */ }
    }

    let accessReported = false;
    function access(event) {
      if (accessReported || !current() || !/^(?:mystere-[45]|(?:nuit|photo)-[456])$/.test(episode) ||
          !['opened','blocked'].includes(event)) return;
      accessReported = true;
      void send(event, window.crypto.randomUUID());
    }

    function attach(audio) {
      if (!audio || !current()) return;
      const key = 'story.listening.'+episode+'.v1';
      let play, anchor, lastSent, nextReport, nextSave;
      function start() {
        // Match player.js's resume conditions. A new complete replay gets
        // a fresh UUID even when the previous ended request is still in flight.
        try {
          const position = Number(progress.storage.getItem('story.position.'+episode+'.v1'));
          const saved = JSON.parse(progress.storage.getItem(key));
          if (position > 1 && position < audio.duration - 1 && uuid.test(saved?.id) &&
              saved.duration === Math.round(audio.duration) && Number.isFinite(saved.seconds) &&
              saved.seconds >= 0 && saved.seconds <= 86400 && Array.isArray(saved.ranges) &&
              saved.ranges.length <= 512 && saved.ranges.every(([a,b],i) =>
                Number.isFinite(a) && Number.isFinite(b) && a >= 0 && a < b && b <= audio.duration &&
                (!i || saved.ranges[i-1][1] <= a))) play = saved;
        } catch { /* A missing or unreadable local checkpoint is harmless. */ }
        play ||= {id:window.crypto.randomUUID(), seconds:0, ranges:[]};
        nextSave = play.seconds + 5;
        nextReport = play.seconds >= 3 ? play.seconds + 15 : 3;
        lastSent = '';
      }

      function checkpoint(ended) {
        try {
          if (ended) progress.storage.removeItem(key);
          else if (session) progress.storage.setItem(key,JSON.stringify(play));
        } catch { /* Storage may be disabled. */ }
        nextSave = play.seconds + 5;
      }

      function update(flush=false, ended=false, leaving=false) {
        if (!current() || !play) return;
        const at = audio.currentTime;
        const now = performance.now();
        if (anchor && !audio.seeking) {
          const delta = at - anchor.at;
          // Discard discontinuities even if a WebView omitted the seeking event.
          const elapsed = (now - anchor.time) / 1000;
          if (delta > 0 && delta <= elapsed * audio.playbackRate + 0.35 &&
              Number.isFinite(audio.duration) && at <= audio.duration) {
            play.seconds = Math.min(86400, play.seconds + delta);
            cover(play.ranges,anchor.at,at);
          }
          anchor = {at,time:now};
        }
        const duration = Math.round(audio.duration);
        if (!Number.isFinite(duration) || duration < 3 || duration > 3600) return;
        play.duration = duration;
        const report = play.seconds >= 3 && (flush || play.seconds >= nextReport);
        if (flush || report || play.seconds >= nextSave) checkpoint(ended);
        if (!report) return;
        const total = play.ranges.reduce((sum,[a,b]) => sum + (b-a),0);
        const complete = ended && total >= audio.duration * 0.9;
        const seconds = Math.floor(play.seconds);
        const covered = Math.min(duration, seconds+1, complete ? Math.ceil(total) : Math.round(total));
        const event = complete ? 'ended' : 'progress';
        const signature = [seconds,covered,event].join(':');
        if (signature === lastSent) return;
        lastSent = signature;
        nextReport = play.seconds + 15;
        void send(event,play.id,seconds,duration,covered,leaving);
      }

      function playing() {
        if (!current() || audio.paused || audio.seeking || audio.ended) return;
        if (!play) start();
        anchor = {at:audio.currentTime,time:performance.now()};
        void authenticate();
      }
      audio.addEventListener('playing',playing);
      audio.addEventListener('timeupdate',() => update());
      audio.addEventListener('seeking',() => { anchor = null; });
      audio.addEventListener('seeked',() => {
        if (play && !audio.paused && !audio.ended) anchor = {at:audio.currentTime,time:performance.now()};
      });
      for (const event of ['waiting','pause','error']) {
        audio.addEventListener(event,() => {
          // A natural end fires pause immediately before ended. Send just
          // the final snapshot in that case, keeping the final time sample.
          if (event === 'pause' && audio.ended) return;
          update(event !== 'waiting');
          anchor = null;
        });
      }
      audio.addEventListener('ended',() => {
        update(true,true);
        play = anchor = null;
      });
      window.addEventListener('pagehide',() => update(true,false,true));
      document.addEventListener('visibilitychange',() => { if (document.hidden) update(true,false,true); });
      document.addEventListener('km-app-inactive',() => update(true,false,true));
    }
    return {access,attach};
  };
})();
