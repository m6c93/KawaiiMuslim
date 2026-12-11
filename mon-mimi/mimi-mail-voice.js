/* The envelope uses the existing sound preference. Its line is always visible in the scene. */
const MimiMailVoice = (() => {
  const line = 'Oh ! Aya nous a écrit !';
  let utterance = null;
  function stop(){
    if(!utterance)return;
    const speech=window.speechSynthesis;
    utterance=null;
    try{speech?.cancel();}catch{}
  }
  function play(body=''){
    stop();
    if(!prefs.sound || !window.speechSynthesis || !window.SpeechSynthesisUtterance)return;
    try{
      const speech=window.speechSynthesis;
      const voice=new SpeechSynthesisUtterance(body ? line+' '+body : line);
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
  return {line,play,stop};
})();
