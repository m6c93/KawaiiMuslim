/* One plate at a time. The same action works by tap, drag or keyboard. */
(function (world) {
  'use strict';
  let stage = 'choose', turn = 0, visit = 0, busy = false, plate;
  let dragging = null, justDragged = false;
  let reactionTimer, wagFrame;
  const fruitLines = {
    fraise:['Miam, une fraise !','Oh, nos fraises !'],
    poire:['Miam, une poire !','Oh, nos poires !'],
    myrtilles:['Miam, des myrtilles !','Oh, nos myrtilles !']
  };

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
    stage = 'choose';
    removePlate();
    clearTimeout(reactionTimer);
    cancelAnimationFrame(wagFrame);
    get('mimi-tasted-fruit')?.remove();
    delete get('bird').dataset.meal;
    delete get('bird').dataset.mealSpecies;
  }
  function open() {
    leave();
    const needs = MimiCare.state();
    turn = needs.mealTurn;
    const line=needs.wantsFood ? 'Bismillah ! Touche le fruit que tu veux me donner.' : 'Mon ventre est bien rempli !';
    say(line,needs.wantsFood?'gentle':'happy',false);
  }
  function foodIcon(id) {
    const canvas=make('canvas',{'aria-hidden':'true',class:'mimi-food-icon'});
    MimiFoodArt.draw(canvas,id);
    return canvas;
  }
  function updateGauge(wrapper, needs) {
    wrapper.classList.toggle('is-low',needs.bellyLow);
    wrapper.querySelector('.mimi-appetite-text span').textContent=needs.hungerLabel;
    const meter=wrapper.querySelector('meter');
    meter.value=needs.fullness;
    meter.setAttribute('aria-valuetext',needs.hungerLabel+', '+needs.fullness+' sur 100');
  }
  function renderGauge(needs) {
    const wrapper = make('div',{class:'mimi-appetite'});
    const caption = make('div',{class:'mimi-appetite-text'});
    caption.append(make('strong',{},'Petit ventre'),make('span'));
    wrapper.append(caption,make('meter',{class:'mimi-food-gauge',min:'0',max:'100','aria-label':'Petit ventre'}));
    updateGauge(wrapper,needs);
    return wrapper;
  }
  function move(next, line, sprite) {
    stage = next;
    say(line,sprite);
    drawPanel();
  }
  function wagTail(token){
    if(visit!==token || section!=='snack' || pose!=='happy' || !prefs.companion.startsWith('chien-') || matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const sprite=get('sprite'), ctx=sprite.getContext('2d');
    const original=make('canvas',{width:sprite.width,height:sprite.height});
    original.getContext('2d').drawImage(sprite,0,0);
    const tail=make('canvas',{width:sprite.width,height:sprite.height}), t=tail.getContext('2d');
    // Isolate only the visible tail, following the seated silhouette of each dog.
    const spitz=prefs.companion==='chien-spitz';
    const outline=spitz?[[155,159],[156,141],[179,123],[240,126],[244,231],[169,232],[177,213],[173,186]] :
      [[188,186],[201,166],[206,141],[240,140],[240,225],[181,224],[185,212]];
    const pivot=spitz?[173,207]:[187,207];
    const path=new Path2D();outline.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));path.closePath();
    t.clip(path);t.drawImage(original,0,0);
    const body=make('canvas',{width:sprite.width,height:sprite.height}), base=body.getContext('2d');
    base.drawImage(original,0,0);base.globalCompositeOperation='destination-out';base.fill(path);
    const start=performance.now();
    function frame(time){
      if(visit!==token || section!=='snack' || pose!=='happy')return;
      const progress=Math.min(1,(time-start)/820);
      ctx.clearRect(0,0,sprite.width,sprite.height);
      if(progress>=1){ctx.drawImage(original,0,0);return;}
      const angle=Math.sin(progress*Math.PI*7)*Math.sin(progress*Math.PI)*.17;
      ctx.save();ctx.translate(...pivot);ctx.rotate(angle);ctx.drawImage(tail,-pivot[0],-pivot[1]);ctx.restore();
      ctx.drawImage(body,0,0);wagFrame=requestAnimationFrame(frame);
    }
    wagFrame=requestAnimationFrame(frame);
  }
  async function give(foodId) {
    if (busy || stage !== 'choose' || section !== 'snack') return;
    busy=true;
    const token=visit;
    let result;
    try { result=await MimiCare.feed(foodId,turn,prefs.companion); }
    catch { result={status:'unavailable'}; }
    if (token!==visit || section!=='snack') return;
    busy=false;
    removePlate();
    if(result.status==='fed') {
      const [taste,recall]=fruitLines[foodId];
      const line=result.remembers ? recall+(MimiLetter.sharedFruit(foodId) ? ' Comme au pique-nique avec Aya !' : ' Mon goûter préféré !') : taste+' Al-hamdoulillah !';
      move('done',line,'gentle');
      const bird=get('bird'), fruit=foodIcon(foodId);
      bird.dataset.mealSpecies=KMCompanion.forms[prefs.companion]?.species || 'Oiseau';
      fruit.id='mimi-tasted-fruit';bird.append(fruit);bird.dataset.meal='peck';
      reactionTimer=setTimeout(()=>{
        if(token!==visit || section!=='snack')return;
        fruit.remove();bird.dataset.meal='wings';pose='happy';drawSprite().then(()=>wagTail(token));
        if(bird.dataset.mealSpecies==='Chien'){
          reactionTimer=setTimeout(()=>{
            if(token!==visit || section!=='snack')return;
            say('Je pose ma tête contre ta main…','gentle',false);
            bird.dataset.meal='nestle';sparkle(true);
          },950);
        }
      },650);
      get('panel').querySelector('.choice')?.focus({preventScroll:true});chime([659,784,988]);return;
    }
    if(result.status==='changed' || result.status==='full'){
      open(); drawPanel(); return;
    }
    move('choose','Le goûter attend un instant. Tu pourras réessayer.','gentle');
  }
  function showPlate(foodId) {
    if(plate?.isConnected) return;
    const view=document.querySelector('.scene-card .view'), bird=get('bird');
    if(!view || !bird) return;
    const button=make('button',{type:'button',class:'mimi-feeding-plate','aria-label':'Donner '+MimiCare.foods[foodId].article+' à '+MimiNames.bird()});
    const fruit=foodIcon(foodId);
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
      if(justDragged && landed) give(foodId);
    });
    button.addEventListener('pointercancel',()=>{justDragged=true;resetDrag()});
    button.addEventListener('lostpointercapture',()=>{if(dragging){justDragged=true;resetDrag()}});
    button.addEventListener('click',event=>{
      if(!justDragged || event.detail===0) give(foodId);
      justDragged=false;
    });
  }
  function render(box) {
    const needs=MimiCare.state();
    box.classList.add('mimi-kitchen');
    box.append(renderGauge(needs));
    if(stage==='done' || !needs.wantsFood){
      removePlate();
      if(stage==='done' && needs.wantsFood){
        const more=choose('Encore un fruit',()=>{open();drawPanel()},true);
        more.dataset.moreFruit='';
        box.append(more);
      }
      box.append(choose('Retour à la chambre',()=>openSection('home'),!needs.wantsFood));
      return;
    }
    const basket=make('div',{class:'mimi-food-basket',role:'group','aria-label':'Donner un fruit'});
    for(const [id,food] of Object.entries(MimiCare.foods)){
      const button=make('button',{type:'button',class:'mimi-food-choice','data-food':id,
        'aria-label':'Donner '+food.article+' à '+MimiNames.bird()});
      button.append(foodIcon(id),make('strong',{},food.name));
      button.onclick=()=>give(id);
      basket.append(button);
    }
    box.append(make('p',{class:'mimi-food-tip'},'Bismillah ! Touche un fruit.'),basket);
    showPlate(needs.favoriteFruit || 'fraise');
  }
  function refresh() {
    if(section!=='snack' || busy || document.hidden) return;
    const wrapper=get('panel').querySelector('.mimi-appetite');
    if(!wrapper) return;
    const needs=MimiCare.state();
    const optionsVisible=Boolean(get('panel').querySelector('.mimi-food-basket,[data-more-fruit]'));
    if(optionsVisible!==needs.wantsFood || (stage==='choose' && needs.mealTurn!==turn)){
      open(); drawPanel();
    } else updateGauge(wrapper,needs);
  }
  document.addEventListener('mimi-care-change',refresh);
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('pageshow',refresh);
  setInterval(refresh,60000);
  world.MimiFood={open,leave,render};
})(globalThis);

