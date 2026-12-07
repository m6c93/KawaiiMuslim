/* One plate at a time. The same action works by tap, drag or keyboard. */
(function (world) {
  'use strict';
  let stage = 'choose', selected = '', turn = 0, visit = 0, busy = false, plate;
  let dragging = null, justDragged = false;

  function removePlate() {
    plate?.remove();
    plate = null;
    dragging = null;
    justDragged = false;
    document.getElementById('bird')?.classList.remove('mimi-waiting-for-food');
  }
  function leave() {
    visit++;
    busy = false;
    selected = '';
    stage = 'choose';
    removePlate();
  }
  function open() {
    leave();
    const needs = MimiCare.state();
    turn = needs.mealTurn;
    const line=needs.hunger>=55 ? 'J’ai faim ! Tu me choisis un fruit ?' : needs.wantsFood ? 'J’ai un petit creux. On goûte ?' : 'Mon ventre est bien rempli !';
    say(line,needs.wantsFood?'gentle':'happy',false);
  }
  function foodIcon(id) {
    const canvas=make('canvas',{'aria-hidden':'true',class:'mimi-food-icon'});
    MimiFoodArt.draw(canvas,id);
    return canvas;
  }
  function renderGauge(needs) {
    const wrapper = make('div',{class:'mimi-appetite'});
    const caption = make('div',{class:'mimi-appetite-text'});
    caption.append(make('strong',{},'Faim de Mimi'),make('span',{},needs.hungerLabel));
    const meter = make('meter',{class:'mimi-food-gauge',min:'0',max:'100',value:needs.hunger,
      'aria-label':'Faim de Mimi','aria-valuetext':needs.hungerLabel+' ('+needs.hunger+' sur 100)'});
    wrapper.append(caption,meter);
    return wrapper;
  }
  function move(next, line, sprite) {
    stage = next;
    say(line,sprite);
    drawPanel();
  }
  function selectFood(id) {
    const needs=MimiCare.state();
    if (!needs.wantsFood) { open(); drawPanel(); return; }
    turn=needs.mealTurn;
    selected=id;
    move('bismillah','Avant la première bouchée, qu’est-ce qu’on dit ?','welcome');
  }
  function layTable() {
    move('give','Bismillah ! Approche '+MimiCare.foods[selected].article+' de mon bec.','gentle');
    chime([620,740]);
    const target=plate;
    // Keep the touch gesture within the same small scene, also on a phone.
    if (target) {
      const area=target.getBoundingClientRect();
      if(area.top<0 || area.bottom>window.innerHeight) target.scrollIntoView({block:'center',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    }
  }
  async function give() {
    if (busy || stage !== 'give' || section !== 'snack') return;
    busy=true;
    const token=visit;
    let result;
    try { result=await MimiCare.feed(selected,turn); }
    catch { result={status:'unavailable'}; }
    if (token!==visit || section!=='snack') return;
    busy=false;
    removePlate();
    if(result.status==='fed') {
      const line=result.state.wantsFood
        ? 'Miam, al-hamdoulillah ! Il me reste un petit creux.'
        : 'Al-hamdoulillah ! Mon ventre est bien rempli.';
      move('done',line,'happy'); sparkle(); chime([659,784,988]); return;
    }
    if(result.status==='changed' || result.status==='full'){
      move('choose','On regarde si j’ai encore faim ?','welcome'); return;
    }
    move('choose','Le goûter attend un instant. Tu pourras réessayer.','gentle');
  }
  function showPlate() {
    if(plate?.isConnected) return;
    const view=document.querySelector('.scene-card .view'), bird=get('bird');
    if(!view || !bird) return;
    const button=make('button',{type:'button',class:'mimi-feeding-plate','aria-label':'Donner '+MimiCare.foods[selected].article+' à Mimi'});
    const fruit=foodIcon(selected);
    button.append(fruit);
    view.append(button);plate=button;
    button.addEventListener('pointerdown',event=>{
      if(!event.isPrimary || event.button!==0 || busy) return;
      justDragged=false;
      dragging={id:event.pointerId,x:event.clientX,y:event.clientY};
      button.setPointerCapture?.(event.pointerId);
    });
    function resetDrag() {
      button.classList.remove('is-dragging');
      fruit.style.transform='';
      bird.classList.remove('mimi-waiting-for-food');
      dragging=null;
    }
    button.addEventListener('pointermove',event=>{
      if(!dragging || event.pointerId!==dragging.id) return;
      const dx=event.clientX-dragging.x,dy=event.clientY-dragging.y;
      if(Math.hypot(dx,dy)>6) justDragged=true;
      if(justDragged){
        button.classList.add('is-dragging');bird.classList.add('mimi-waiting-for-food');
        fruit.style.transform='translate('+dx+'px,'+dy+'px)';
      }
    });
    button.addEventListener('pointerup',event=>{
      if(!dragging || event.pointerId!==dragging.id) return;
      const box=bird.getBoundingClientRect();
      const landed=event.clientX>=box.left-5 && event.clientX<=box.right+5 && event.clientY>=box.top-5 && event.clientY<=box.bottom+5;
      resetDrag();
      if(justDragged && landed) give();
    });
    button.addEventListener('pointercancel',()=>{justDragged=true;resetDrag()});
    button.addEventListener('lostpointercapture',()=>{if(dragging){justDragged=true;resetDrag()}});
    button.addEventListener('click',event=>{
      if(!justDragged || event.detail===0) give();
      justDragged=false;
    });
  }
  function render(box) {
    const needs=MimiCare.state();
    box.classList.add('mimi-kitchen');
    box.append(renderGauge(needs));
    if(stage==='done' || !needs.wantsFood){
      if(stage!=='done') removePlate();
      if(stage==='done' && needs.wantsFood) box.append(choose('Choisir un autre fruit',()=>{open();drawPanel()},true));
      box.append(choose('Retour à la chambre',()=>openSection('home'),!needs.wantsFood));
      return;
    }
    if(stage==='choose'){
      const basket=make('div',{class:'mimi-food-basket',role:'group','aria-label':'Choisir un fruit'});
      for(const [id,food] of Object.entries(MimiCare.foods)){
        const button=make('button',{type:'button',class:'mimi-food-choice','data-food':id});
        button.append(foodIcon(id),make('strong',{},food.name));
        button.onclick=()=>selectFood(id);
        basket.append(button);
      }
      box.append(basket);
    } else if(stage==='bismillah'){
      const row=make('div',{class:'mimi-chosen-food'});
      row.append(foodIcon(selected),make('span',{},MimiCare.foods[selected].name));
      box.append(row,choose('Bismillah !',layTable,true),choose('On le dit ensemble',()=>{
        move('together','Bismillah… بِسْمِ اللَّهِ','gentle');
      }));
    } else if(stage==='together'){
      const words=make('p',{class:'mimi-bismillah'});
      words.append(make('b',{lang:'ar',dir:'rtl'},'بِسْمِ اللَّهِ'),make('span',{},'Bismillah'));
      box.append(words,choose('À table !',layTable,true));
    } else if(stage==='give'){
      showPlate();
      box.append(make('p',{class:'mimi-food-tip'},'Glisse le fruit jusqu’à Mimi ou touche-le dans son assiette.'));
      const feedButton=choose('Donner '+MimiCare.foods[selected].article+' à Mimi',give,true);
      feedButton.dataset.feed=selected;
      box.append(feedButton);
    }
  }
  world.MimiFood={open,leave,render};
})(globalThis);
