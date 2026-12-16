/* Recorded French announcements, for a tap on Mimi or an enabled reminder. */
(function () {
  "use strict";
  var context, recordings, generation = 0, sources = [];

  function stop() {
    generation++;
    sources.forEach(function (source) {
      source.onended = null;
      try { source.stop(); } catch {}
      source.disconnect();
    });
    sources = [];
  }

  async function load() {
    var responses = await Promise.all([
      fetch("audio/prayer/reperes.json"),
      fetch("audio/prayer/annonces-fr.mp3")
    ]);
    if (responses.some(function (response) { return !response.ok; })) throw new Error("audio_unavailable");
    var index = await responses[0].json();
    var audio = await context.decodeAudioData(await responses[1].arrayBuffer());
    return { index: index, audio: audio };
  }

  async function unlock() {
    var AudioEngine = window.AudioContext || window.webkitAudioContext;
    if (!AudioEngine) throw new Error("audio_unavailable");
    if (!context || context.state === "closed") context = new AudioEngine();
    if (context.state !== "running") await context.resume();
  }

  async function play(parts, onEnd) {
    stop();
    var request = generation;
    var resume = unlock();
    if (!context) return resume;
    if (!recordings) recordings = load().catch(function (error) { recordings = null; throw error; });
    var timer, result;
    try {
      // Some mobile browsers leave resume() pending until a much later tap.
      result = await Promise.race([
        Promise.all([resume, recordings]),
        new Promise(function (_, reject) {
          timer = setTimeout(function () { reject(new Error("audio_timeout")); }, 4500);
        })
      ]);
    } finally { clearTimeout(timer); }
    if (request !== generation) return;
    var data = result[1];
    var clips = parts.map(function (key) { return data.index[key]; });
    if (!clips.length || clips.some(function (clip) { return !clip || clip[0] + clip[1] > data.audio.duration + 0.05; })) throw new Error("audio_unavailable");
    var when = context.currentTime + 0.035;
    clips.forEach(function (clip, i) {
      var source = context.createBufferSource();
      source.buffer = data.audio;
      source.connect(context.destination);
      sources.push(source);
      if (i === clips.length - 1) source.onended = function () {
        if (request !== generation) return;
        stop();
        onEnd();
      };
      source.start(when, clip[0], clip[1]);
      when += clip[1] + 0.075;
    });
  }

  window.KMPrayerVoice = { play: play, stop: stop, unlock: unlock };
})();
