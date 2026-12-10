/* The family previews are local to this screen until the child confirms a name and a friend. */
const MimiAdopt=(()=>{
  let previewKey=null;
  function mount(panel){
    let selected=KMCompanion.id(prefs.companion);
    const form=make('form',{class:'adopt-form'});
    const title=make('h3',{class:'dress-object-title',tabindex:'-1'},'Choisis ton compagnon');
    const kinds=make('div',{class:'pet-kinds',role:'group','aria-label':'Ton animal'});
    const coats=make('div',{class:'pet-forms',role:'group','aria-label':'Son apparence'});
    const label=make('label',{for:'pet-first-name'},'Comment s’appelle ton compagnon ?');
    const input=make('input',{id:'pet-first-name',name:'pet-name',type:'text',required:'',autocomplete:'off',dir:'auto',placeholder:'Son prénom'});
    input.value=MimiNames.bird();
    if(input.value==='Mimi' && !KMCompanion.read().custom)input.value='';
    const status=make('p',{class:'pet-status',role:'status'});
    const submit=make('button',{class:'choice primary',type:'submit'},'C’est mon compagnon !');
    const back=choose('Retour à la chambre',()=>openSection('home'));
    function choices(container,options,match,select){
      container.replaceChildren();
      for(const [key,text] of options){
        const b=make('button',{type:'button',class:'pet-choice','aria-pressed':String(match(key))});
        b.append(make('img',{src:KMCompanion.src(key),alt:'',width:72,height:72}),make('span',{},text));
        b.onclick=()=>select(key);container.append(b);
      }
    }
    function draw(focus){
      previewKey=selected;drawSprite();
      const species=KMCompanion.forms[selected].species;
      const all=Object.entries(KMCompanion.forms);
      choices(kinds,[['mimi','Oiseau'],['chat-creme','Chat'],['chien-beagle','Chien']],key=>KMCompanion.forms[key].species===species,key=>{
        if(KMCompanion.forms[key].species!==species){selected=key;draw(kinds);}
      });
      choices(coats,all.filter(([,f])=>f.species===species).map(([id,f])=>[id,f.label]),key=>key===selected,key=>{selected=key;draw(coats);});
      focus?.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
    }
    form.onsubmit=e=>{
      e.preventDefault();
      if(!mimiCanStore()){status.textContent='Rouvre la chambre depuis ton profil.';return;}
      const name=MimiNames.validate(input.value);
      if(!name){status.textContent='Choisis un prénom de 1 à 20 caractères.';input.focus();return;}
      try{
        const saved=JSON.parse(mimiStorage.getItem(dressingStorage)||'{}')||{};
        mimiStorage.setItem(dressingStorage,JSON.stringify({...saved,companion:selected,companionName:name}));
      }catch{status.textContent='Le choix n’a pas pu être enregistré. Réessaie.';return;}
      restoreDressing();MimiNames.reload();KMCompanion.refresh();rememberPortrait();
      if(location.hash==='#compagnon')history.replaceState(null,'',location.pathname+location.search);
      openSection('home');
      if(!MimiRoomPrayer.visible() && !MimiBedtime.asleep())say('Salam ! C’est moi, '+name+' !','happy');
    };
    draw();form.append(title,kinds,coats,label,input,submit,status,back);panel.append(form);
  }
  return {mount,preview:()=>previewKey};
})();
