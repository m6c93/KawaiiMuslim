(() => {
  'use strict';
  const player=new Audio();
  let active=null;
  function stop(){
    active?.classList.remove('speaking');
    active=null;
    player.pause();
    player.currentTime=0;
  }
  addEventListener('aya:leave',stop);
  addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  function attach(root,key,singleWord=false,autoplay=true){
    stop();
    const button=root.matches('button')?root:root.querySelector('[data-question-audio]');
    if(!button)return;
    const label=button.textContent;
    const src='media/'+(singleWord?'':'questions/')+key+'.mp3?v=fr-ar-2';
    function play(){
      stop();
      active=button;
      if(!button.dataset.replay)button.textContent=label;
      player.src=src;
      player.onplaying=()=>{if(active===button)button.classList.add('speaking');};
      player.onended=()=>button.classList.remove('speaking');
      player.play().catch(()=>{
        if(active===button && player.paused){
          button.classList.remove('speaking');
          if(!button.dataset.replay)button.textContent='♪ Toucher pour écouter';
        }
      });
    }
    button.onclick=play;
    if(autoplay)play();
  }
  window.AyaQuestionAudio={attach,stop};
})();
