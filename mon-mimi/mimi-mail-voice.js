/* French guidance follows the room’s sound switch. Recitation uses its own audio player. */
const MimiMailVoice = (() => {
  const line = 'Oh ! Aya nous a écrit !';
  let utterance = null;
  function stop(){
    if(!utterance)return;
    const speech=window.speechSynthesis;
    utterance=null;
    try{speech?.cancel();}catch{}
  }
  function speak(text){
    stop();
    if(!text || document.hidden || !prefs.sound || !window.speechSynthesis || !window.SpeechSynthesisUtterance)return;
    try{
      const speech=window.speechSynthesis;
      const voice=new SpeechSynthesisUtterance(text);
      const voices=speech.getVoices();
      const french=voices.find(v=>v.lang.toLowerCase()==='fr-fr') || voices.find(v=>/^fr\b/i.test(v.lang));
      if(french)voice.voice=french;
      voice.lang='fr-FR';voice.rate=.98;voice.pitch=1.14;
      utterance=voice;
      voice.onend=voice.onerror=()=>{if(utterance===voice)utterance=null;};
      speech.speak(voice);
    }catch{utterance=null;}
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('pagehide',stop);
  function play(body=''){speak(body ? line+' '+body : line);}
  return {line,play,speak,stop};
})();
