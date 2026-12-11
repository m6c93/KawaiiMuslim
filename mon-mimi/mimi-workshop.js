/* Select real room furnishings to edit them beside the scene. */
const MimiWorkshop = (() => {
  const propKeys = {snack:'tableware', review:'bookCover', sleep:'pillow'};
  const zones = [
    ['windowFrame',19,27,13,35], ['curtain',7,26,8,39], ['curtain',30,26,8,39], ['garland',50,10,26,17],
    ['frame',75,15,12,17], ['shelf',83,31,25,11],
    ['stool',88,69,18,14], ['cushion',51,84,38,12],
    ['floor',79,93,30,11]
  ];
  const bookColors = {lilas:[.76,.39], framboise:[.94,.52]};
  const bookPictures = new Map();

  function recolorBook(style) {
    if (!bookPictures.has(style)) {
      const job = new Promise((resolve,reject) => {
        const image = new Image();
        image.onerror = reject;
        image.onload = () => {
          try {
            const canvas = make('canvas',{width:image.naturalWidth,height:image.naturalHeight});
            const ctx = canvas.getContext('2d');
            ctx.drawImage(image,0,0);
            const pixels = ctx.getImageData(0,0,canvas.width,canvas.height);
            const finish=MimiFinishes.get(style);
            const tint=finish && MimiFinishes.rgb(finish.color);
            const [hue,saturation]=bookColors[style]||[];
            for (let i=0;i<pixels.data.length;i+=4) {
              const [r,g,b] = [pixels.data[i],pixels.data[i+1],pixels.data[i+2]];
              if (g-r<6 || g-b<2 || !pixels.data[i+3]) continue;
              const light = (Math.max(r,g,b)+Math.min(r,g,b))/510;
              if(tint){
                for(let k=0;k<3;k++)pixels[i+k]=light<.5?tint[k]*light*2:tint[k]+(255-tint[k])*(2*light-1);
                continue;
              }
              const amplitude = saturation*Math.min(light,1-light);
              for (let channel=0;channel<3;channel++) {
                const k = (channel*8 + hue*12)%12;
                pixels.data[i+channel]=255*(light-amplitude*Math.max(-1,Math.min(k-3,9-k,1)));
              }
            }
            ctx.putImageData(pixels,0,0);
            resolve(canvas.toDataURL('image/png'));
          } catch(error) {reject(error);}
        };
        image.src='room-book.webp';
      }).catch(() => {bookPictures.delete(style); return 'room-book.webp';});
      bookPictures.set(style,job);
    }
    return bookPictures.get(style);
  }
  function paintBook() {
    const style=prefs.bookCover;
    const image=document.querySelector('.room-book img');
    if(image.dataset.cover===style) return;
    image.dataset.cover=style;
    if(!bookColors[style] && !MimiFinishes.get(style)) {image.src='room-book.webp';return;}
    recolorBook(style).then(src=>{if(image.dataset.cover===style)image.src=src;});
  }
  function paintSnackBasket(canvas){
    const ctx=canvas.getContext('2d');
    const [,wicker]=MimiFinishes.modelArt('satchel','pastel-miel');
    ctx.imageSmoothingEnabled=false;
    ctx.beginPath();ctx.moveTo(6,25);ctx.bezierCurveTo(7,-3,40,-3,42,25);
    ctx.strokeStyle=wicker.e;ctx.lineWidth=4;ctx.stroke();
    ctx.strokeStyle=wicker.l;ctx.lineWidth=1.5;ctx.stroke();
    const fruit=make('canvas');
    for(const [id,x,y,size] of [['poire',17,8,20],['myrtilles',26,12,16],['fraise',5,9,21]]){
      MimiFoodArt.draw(fruit,id);
      ctx.drawImage(fruit,x,y,size,size);
    }
    const front=[
      '.eeeeeeeeeeeeeeeeeeee.', 'ellwllwllwllwllwllwlle',
      '.edddddddddddddddddde.', '.elccllcllccllcllccee.',
      '..eclldclldclldcllde..', '..elldclldclldclldde..',
      '...eccdlccdlccdlcde...', '....edddddddddddde....',
      '.....eeeeeeeeeeee.....'
    ];
    MimiPortrait.drawStylePixels(ctx,[front,wicker],2,22,2);
  }
  function select(key){
    if (dressingGroups[key]) MimiDressing.open(dressingGroups[key].space,key);
  }
  function update(){
    const editing=section==='dress' && dressingSpace==='room';
    const view=document.querySelector('.view');
    view.classList.toggle('editing-room',editing);
    get('mimi-decorate').hidden=section!=='home' || view.classList.contains('is-playing');
    view.querySelectorAll('.dress-zone').forEach(button=>button.hidden=!editing);
    view.querySelectorAll('.mimi-room-object').forEach(button=>{
      if(section==='dress') button.hidden=!editing;
      const destination=button.dataset.destination;
      const waking=destination==='sleep' && section==='home' && MimiBedtime.asleep();
      let action=button.dataset.actionLabel;
      if(editing)action='Personnaliser · '+dressingGroups[propKeys[destination]].label;
      else if(waking)action='Réveiller doucement '+MimiNames.bird();
      button.setAttribute('aria-label',action);
    });
    const pillow=view.querySelector('.room-pillow');
    if(pillow.dataset.style!==prefs.pillow){
      const [id,,color]=dressingGroups.pillow.items.find(([id])=>id===prefs.pillow) || dressingGroups.pillow.items[0];
      pillow.replaceChildren(littleIcon('pillow',id,color));
      pillow.dataset.style=prefs.pillow;
    }
    paintBook();
  }
  function bind(){
    const view=document.querySelector('.view');
    const basket=view.querySelector('.room-fruit-basket');
    if(basket)paintSnackBasket(basket);
    get('mimi-decorate').onclick=()=>MimiDressing.open('room');
    for(const [key,x,y,w,h] of zones){
      const b=make('button',{type:'button',class:'dress-zone','aria-label':'Personnaliser · '+dressingGroups[key].label});
      b.hidden=true;
      Object.assign(b.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});
      b.onclick=()=>select(key);view.append(b);
    }
    view.querySelectorAll('.mimi-room-object').forEach(b=>{
      b.dataset.actionLabel=b.getAttribute('aria-label');
      b.onclick=()=>section==='dress'?select(propKeys[b.dataset.destination]):MimiRoom.act(b.dataset.destination);
    });
  }
  return {bind,update};
})();
