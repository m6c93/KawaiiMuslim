// Recorded examples always win. Use the device's language-specific voice only
// for gaps, never the default French voice for an Arabic passage.
(() => {
  'use strict';
  const recorded=new Map();
  const key=text=>String(text).normalize('NFC').trim().replace(/[.!؟،…]+$/u,'');
  const put=(text,file)=>recorded.set(key(text),file);
  // Keep the existing Arabic device voice for both lengths of a pair until
  // its consonant has been checked by a speaker. Never substitute a letter name.
  const pending=new Set('ثَ ثُ ثِ ذِ رِ صِ ضَ ضُ ضِ ظَ ظُ ظِ غِ غُ يِ'.split(' '));
  window.ReadArabic.letters.forEach(([letter],index)=>{
    const number=String(index+1).padStart(2,'0');
    put(letter,'letter-'+number);
    // Curriculum order is fatḥa, kasra, ḍamma. The lesson presents them in a different order.
    window.KMCurriculum.syllables[index].forms.forEach((vowel,i)=>{
      if(pending.has(vowel))return;
      put(vowel,'sound-'+number+'-'+'aiu'[i]);
      put(index===0&&i===0?'آ':vowel+'ايو'[i],'long-'+number+'-'+'aiu'[i]);
    });
  });
  for (const word of window.KMCurriculum.units[14].missions) {
    const {ar,audio}=word.tasks[0];
    if(audio)put(ar,audio);
  }
  const recording=text=>recorded.get(key(text));
  let active, source, timeout, api;
  function cancel(){
    clearTimeout(timeout);
    source?.classList.remove('voice-active');
    source=null;
    if(active) {
      active=null;
      window.speechSynthesis?.cancel();
    }
  }
  function voices(){
    try{return window.speechSynthesis?.getVoices()||[];}catch{return [];}
  }
  const matches=(voice,language)=>voice.lang.toLowerCase().split(/[-_]/)[0]===language;
  function available(language){
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return false;
    const all=voices();
    return !all.length||all.some(voice=>matches(voice,language));
  }
  function speak(text,language,button,events={}){
    if (!text || !api) return false;
    const clip=language==='ar'&&recording(text);
    if (clip) {api.play(clip,button,events);return true;}
    api.stop();
    const missing=()=>events.fail?events.fail():api.notify(language==='ar'?
      'Voix arabe indisponible sur cet appareil. Tu peux continuer sans son.':
      'La voix française est indisponible sur cet appareil.');
    if (!available(language)) {missing();return false;}
    const lang=language==='ar'?'ar-SA':'fr-FR';
    const list=voices().filter(v=>matches(v,language));
    const voice=list.find(v=>v.lang===lang&&v.localService)||list.find(v=>v.lang===lang)||list.find(v=>v.localService)||list[0];
    try{
      const speech=new window.SpeechSynthesisUtterance(text);
      active=speech;
      speech.lang=voice?.lang||lang;
      if(voice)speech.voice=voice;
      speech.rate=language==='ar' ? .78 : .92;
      source=button;
      source?.classList.add('voice-active');
      const finish=()=>{
        if(active!==speech)return;
        active=null;
        cancel();
      };
      const fail=()=>{
        if(active!==speech)return;
        cancel();missing();
      };
      speech.onstart=()=>{if(active===speech){clearTimeout(timeout);events.start?.()}};
      speech.onend=finish;
      speech.onerror=fail;
      timeout=setTimeout(fail,6000);
      window.speechSynthesis.speak(speech);
      return true;
    }catch{cancel();missing();return false;}
  }
  window.KMVoix={recording,available,cancel,connect:callbacks=>{api=callbacks},
    ar:(text,button,events)=>speak(text,'ar',button,events),
    fr:(text,button,events)=>speak(text,'fr',button,events)};
})();
