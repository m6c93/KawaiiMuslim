/* French announcements are loaded only when the family touches Mimi. */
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

  async function play(parts, onEnd) {
    stop();
    var request = generation;
    var AudioEngine = window.AudioContext || window.webkitAudioContext;
    if (!AudioEngine) throw new Error("audio_unavailable");
    if (!context) context = new AudioEngine();
    var resume = context.resume();
    if (!recordings) recordings = load().catch(function (error) { recordings = null; throw error; });
    var result = await Promise.all([resume, recordings]);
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

  window.KMPrayerVoice = { play: play, stop: stop };
})();
