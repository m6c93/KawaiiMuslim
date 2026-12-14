/* Fit the room to the available space without cropping the interactive furniture.
   Only the empty wallpaper and boards repeat beyond the original 320 × 206 scene. */
const MimiStage = (() => {
  const view=document.querySelector('.view');
  const surround=get('room-surround');
  const empty=document.createElement('canvas');
  empty.width=320;
  empty.height=206;
  let previous=null;

  function extend(){
    const scene=view.getBoundingClientRect();
    const area=surround.getBoundingClientRect();
    if(!scene.width || !scene.height || !area.width || !area.height)return;
    const sx=320/scene.width,sy=206/scene.height;
    const w=Math.ceil(area.width*sx),h=Math.ceil(area.height*sy);
    const x=Math.round((scene.left-area.left)*sx),y=Math.round((scene.top-area.top)*sy);
    if(w>4096 || h>4096)return;
    if(surround.width!==w)surround.width=w;
    if(surround.height!==h)surround.height=h;
    const ctx=surround.getContext('2d');
    ctx.imageSmoothingEnabled=false;
    for(let left=x-Math.ceil(x/320)*320;left<w;left+=320){
      for(let top=y-133;top>-133;top-=133)
        ctx.drawImage(empty,0,0,320,133,left,top,320,133);
      ctx.drawImage(empty,left,y);
      for(let top=y+206;top<h;top+=55)
        ctx.drawImage(empty,0,151,320,55,left,top,320,55);
    }
  }
  function backdrop(room){
    empty.getContext('2d').drawImage(room,0,0);
    extend();
  }
  function bind(){
    const observer=new ResizeObserver(extend);
    for(const element of [surround,view,view.parentElement,document.querySelector('.scene-card')])
      observer.observe(element);
    // When a tall menu is scrolled the close button and Mimi stay in view.
    const panel=get('panel');
    panel.addEventListener('focusin',event=>{
      const item=event.target;
      const rect=item.getBoundingClientRect(),box=panel.getBoundingClientRect();
      if(rect.height<=box.height && (rect.top<box.top || rect.bottom>box.bottom))
        item.scrollIntoView({block:'nearest'});
    });
  }
  function title(heading){
    if(get('app').dataset.activity==='home')return;
    get('sheet-title').textContent=get('app').dataset.activity==='game'?'En jeu':heading.textContent;
  }
  function restore(){
    const target=previous;
    previous=null;
    return target?.isConnected && !target.disabled && target.getClientRects().length?target:null;
  }
  return {bind,backdrop,title,remember:target=>{previous=target;},restore};
})();
