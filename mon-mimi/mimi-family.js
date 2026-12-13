const MimiFamily=(()=>{
  function lock(){
    return littleIcon('lock','lock','#b693a0');
  }
  function parentAction(context='mimi'){
    const status=KMFamilyAccess.status();
    if(status==='checking' || status==='unavailable'){
      const retry=choose(status==='checking'?'Vérification en cours…':'Réessayer la vérification',()=>KMFamilyAccess.refresh(true));
      retry.disabled=status==='checking';
      return retry;
    }
    const a=make('a',{class:'choice mimi-parent-link',href:'/Compte.dc.html?abonnement=requis',target:'_top'},'Découvrir avec un parent');
    a.dataset.familyOffer=context;
    return a;
  }
  return {...KMFamilyAccess,lock,parentAction};
})();
