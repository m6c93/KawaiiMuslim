/* One plate at a time. The same action works by tap, drag or keyboard. */
(function (world) {
  'use strict';
  let stage = 'start', turn = 0, visit = 0, busy = false, plate;
  let dragging = null;
  let lastWordAt = -Infinity, lastWordId = null;
  let reactionTimer, wagFrame, wordTimer, wordOverlay;
  const fruitLines = {
    fraise:['Miam, une fraise !','Oh, nos fraises !'],
    poire:['Miam, une poire !','Oh, nos poires !'],
    myrtilles:['Miam, des myrtilles !','Oh, nos myrtilles !']
  };

  function resetDrag() {
    if(!dragging)return;
    dragging.preview?.remove();
    dragging.button.classList.remove('is-dragging');
    get('bird').classList.remove('mimi-waiting-for-food');
    dragging = null;
  }
  function removePlate() {
    resetDrag();
    plate?.remove();
    plate = null;
  }
  function leave() {
    visit++;
    busy = false;
    stage = 'start';
    lastWordAt = -Infinity;
    lastWordId = null;
    removePlate();
    clearTimeout(wordTimer);
    wordOverlay?.remove();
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
    stage=needs.wantsFood?'start':'free';
    const line=needs.wantsFood ? 'Avant de manger, on dit Bismillah !' : 'On dit un mot de dhikr ensemble ?';
    say(line,needs.wantsFood?'hunger':'happy',false);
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
    caption.append(make('span'));
    wrapper.append(caption,make('meter',{class:'mimi-food-gauge',min:'0',max:'100','aria-label':'Goûter de '+MimiNames.bird()}));
    updateGauge(wrapper,needs);
    return wrapper;
  }
  function move(next, line, sprite) {
    stage = next;
    say(line,sprite);
    drawPanel();
  }
  function showReaction() {
    const view=get('bird').closest('.view');
    const bounds=view.getBoundingClientRect();
    const top=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    if(bounds.top<top || bounds.bottom>innerHeight)view.scrollIntoView({block:'nearest'});
    return view;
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
    clearTimeout(wordTimer);wordOverlay?.remove();
    if(result.status==='fed') {
      turn=result.state.mealTurn;
      const [taste,recall]=fruitLines[foodId];
      const line=result.remembers ? recall+(MimiLetter.sharedFruit(foodId) ? ' Comme avec Aya !' : ' Mon goûter préféré !') : taste+' On dit Al-hamdoulillah ?';
      const ownFruit=foodId==='fraise' && KMCompanion.forms[prefs.companion]?.species==='Oiseau';
      move('thanks',line,ownFruit?'snack':'gentle');
      showReaction();
      const bird=get('bird'), fruit=foodIcon(foodId);
      bird.dataset.mealSpecies=KMCompanion.forms[prefs.companion]?.species || 'Oiseau';
      fruit.id='mimi-tasted-fruit';if(!ownFruit)bird.append(fruit);bird.dataset.meal='peck';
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
      get('panel').querySelector('[data-dhikr="alhamdoulillah"]')?.focus({preventScroll:true});chime([659,784,988]);return;
    }
    if(result.status==='changed' || result.status==='full'){
      open(); drawPanel(); return;
    }
    move('choose','On réessaie dans un instant ?','gentle');
  }
  function showPlate(foodId) {
    if(plate?.isConnected) return;
    const view=document.querySelector('.scene-card .view');
    if(!view) return;
    const button=make('button',{type:'button',class:'mimi-feeding-plate','aria-label':'Donner '+MimiCare.foods[foodId].article+' à '+MimiNames.bird()});
    button.append(foodIcon(foodId));
    bindFruit(button,foodId);
    view.append(button);plate=button;
  }
  // Use the same gesture on the small plate in the scene and all three fruit cards.
  function bindFruit(button,foodId) {
    let justDragged=false;
    button.addEventListener('pointerdown',event=>{
      if(!event.isPrimary || event.button!==0 || busy || dragging) return;
      justDragged=false;
      dragging={button,id:event.pointerId,x:event.clientX,y:event.clientY};
      button.setPointerCapture?.(event.pointerId);
    });
    button.addEventListener('pointermove',event=>{
      if(!dragging || event.pointerId!==dragging.id) return;
      const dx=event.clientX-dragging.x,dy=event.clientY-dragging.y;
      if(!dragging.preview){
        if(Math.hypot(dx,dy)<10)return;
        justDragged=true;
        dragging.preview=foodIcon(foodId);
        dragging.preview.classList.add('mimi-drag-fruit');
        document.body.append(dragging.preview);
        button.classList.add('is-dragging');
        get('bird').classList.add('mimi-waiting-for-food');
      }
      dragging.preview.style.left=event.clientX+'px';
      dragging.preview.style.top=event.clientY+'px';
    });
    button.addEventListener('pointerup',event=>{
      if(!dragging || event.pointerId!==dragging.id) return;
      const box=get('bird').getBoundingClientRect();
      const landed=event.clientX>=box.left-12 && event.clientX<=box.right+12 && event.clientY>=box.top-12 && event.clientY<=box.bottom+12;
      resetDrag();
      if(justDragged && landed) give(foodId);
    });
    button.addEventListener('lostpointercapture',event=>{
      if(event.pointerId===dragging?.id){justDragged=true;resetDrag();}
    });
    button.addEventListener('pointercancel',event=>{
      if(event.pointerId===dragging?.id){justDragged=true;resetDrag();}
    });
    button.addEventListener('click',event=>{
      if(!justDragged || event.detail===0) give(foodId);
      justDragged=false;
    });
  }
  function showWord(label) {
    clearTimeout(wordTimer);
    wordOverlay?.remove();
    wordOverlay=make('div',{class:'mimi-dhikr-overlay','aria-hidden':'true'});
    wordOverlay.append(make('strong',{class:'mimi-dhikr-word'},label));
    showReaction().append(wordOverlay);
    wordTimer=setTimeout(()=>wordOverlay?.remove(),2200);
  }
  async function shareWord(id) {
    if (busy || dragging || section!=='snack') return;
    const time=performance.now();
    if (id===lastWordId && time-lastWordAt<550) return;
    lastWordId=id;
    lastWordAt=time;
    busy=true;
    const token=visit, label=MimiCare.dhikr[id];
    let result;
    try { result=await MimiCare.shareDhikr(id, turn); }
    catch { result={status:'unavailable'}; }
    if (token!==visit || section!=='snack') return;
    busy=false;
    if (result.status==='changed') { open(); drawPanel(); return; }
    if (result.status==='unavailable') {
      say('Essaie encore dans un petit moment.','gentle',false); return;
    }
    clearTimeout(reactionTimer);cancelAnimationFrame(wagFrame);
    get('mimi-tasted-fruit')?.remove();
    delete get('bird').dataset.meal;
    const favorite=result.state.favoriteFruit;
    if(stage==='start'){
      move('choose',favorite?'Tu te souviens ? J’adore '+MimiCare.foods[favorite].article+' !':'Touche un fruit ou glisse-le vers moi !','welcome');
    }else if(stage==='thanks'){
      move('done',result.state.wantsFood?'Encore un petit fruit ?':'Merci pour ce bon goûter !','thanks');
    }else {
      say(label+' !',id==='alhamdoulillah'?'thanks':'happy',false);
    }
    const panel=get('panel');
    const next=panel.querySelector('[data-food="'+(favorite||'fraise')+'"],[data-more-fruit],.meal-finish,[data-dhikr="'+id+'"]');
    next?.focus({preventScroll:true});
    showWord(label);
  }
  function wordButton(id,primary=false){
    const button=make('button',{type:'button',class:primary?'choice primary meal-word':'mimi-dhikr-choice','data-dhikr':id},MimiCare.dhikr[id]);
    if(primary)button.prepend(icon('heart'));
    button.onclick=()=>shareWord(id);
    return button;
  }
  function render(box) {
    const needs=MimiCare.state();
    box.classList.add('mimi-kitchen');
    box.dataset.step=stage;
    const gauge=renderGauge(needs);
    const step=['start','choose','thanks'].indexOf(stage);
    if(step>=0)gauge.append(make('span',{class:'meal-step'},(step+1)+' / 3'));
    box.append(gauge);
    if(stage==='start'||stage==='thanks'){
      box.append(wordButton(stage==='start'?'bismillah':'alhamdoulillah',true));
    }else if(stage==='choose'){
      box.append(fruitChoices());
      showPlate(needs.favoriteFruit||'fraise');
    }else{
      removePlate();
      if(stage==='free'){
        const group=make('div',{class:'mimi-dhikr-choices',role:'group','aria-label':'Les mots du dhikr'});
        for(const id of Object.keys(MimiCare.dhikr))group.append(wordButton(id));
        box.append(group);
      }
      const actions=make('div',{class:'meal-actions'});
      if(needs.wantsFood){
        const more=choose('Encore un fruit',()=>{
          move('choose','Choisis un autre fruit !','welcome');
          get('panel').querySelector('[data-food]')?.focus({preventScroll:true});
        });
        more.prepend(icon('snack'));
        more.dataset.moreFruit='';
        actions.append(more);
      }
      const back=choose('J’ai fini',()=>openSection('home'),true);
      back.classList.add('meal-finish');
      back.prepend(icon('home'));actions.append(back);
      box.append(actions);
    }
  }
  function fruitChoices() {
    const basket=make('div',{class:'mimi-food-basket',role:'group','aria-label':'Donner un fruit'});
    for(const [id,food] of Object.entries(MimiCare.foods)){
      const button=make('button',{type:'button',class:'mimi-food-choice','data-food':id,
        'aria-label':'Donner '+food.article+' à '+MimiNames.bird()});
      button.append(foodIcon(id),make('strong',{},food.name));
      bindFruit(button,id);
      basket.append(button);
    }
    return basket;
  }
  function refresh() {
    if(section!=='snack' || busy || document.hidden) return;
    const wrapper=get('panel').querySelector('.mimi-appetite');
    if(!wrapper) return;
    const needs=MimiCare.state();
    const offering=stage==='choose' || stage==='start';
    if(needs.mealTurn!==turn || (offering && !needs.wantsFood) || (stage==='free' && needs.wantsFood)){
      open(); drawPanel();
    } else updateGauge(wrapper,needs);
  }
  document.addEventListener('mimi-care-change',refresh);
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('pageshow',refresh);
  setInterval(refresh,60000);
  world.MimiFood={open,leave,render};
})(globalThis);

