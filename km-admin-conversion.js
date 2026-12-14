(() => {
  const panel=document.querySelector('#conversionPanel');
  const status=panel.querySelector('#conversionStatus');
  const figures=panel.querySelector('#conversionFigures');
  const picker=panel.querySelector('#conversionDays');
  const reload=panel.querySelector('#refreshConversion');
  let loaded=false;
  function show(tag,parent,text,cls=''){
    const el=document.createElement(tag);
    el.className=cls;el.textContent=text;parent.append(el);return el;
  }
  function group(title,data,labels,caption) {
    show('h3',figures,title);
    const cards=show('div',figures,'','admin-stats');
    for (const [k,v] of Object.entries(labels)){
      const stat=show('div',cards,'','admin-stat');
      show('strong',stat,Number.isInteger(data[k])?data[k].toLocaleString('fr-FR'):'—');
      show('span',stat,v);
    }
    const note=show('p',figures,caption);
    note.style.cssText='font-size:14px;line-height:1.55;margin:6px 0 20px';
  }
  async function load(){
    if (reload.disabled || panel.hidden) return;
    reload.disabled=picker.disabled=true;figures.replaceChildren();
    status.textContent='Vérification des chiffres…';
    try {
      const days=Number(picker.value);
      const {data,error}=await KMAuth.client().functions.invoke('admin-subscriptions',{body:{days}});
      if(error||data?.days!==days)throw error||Error('No data');
      const gap=Number.isInteger(data.confirmed)?Math.max(0,data.accounts-data.confirmed):null;
      status.textContent=gap ? gap + (gap===1?' adresse à confirmer parmi les nouvelles inscriptions.':' adresses à confirmer parmi les nouvelles inscriptions.') : 'Dernière lecture à '+new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
      group('Comptes créés sur la période',data,{accounts:'inscriptions',confirmed:'adresses confirmées',linked:'avec un abonnement Stripe enregistré'},
        'Les confirmations et abonnements concernent ces nouveaux comptes uniquement. Un abonnement enregistré peut être en essai ou terminé.');
      group('Parcours de paiement sur le site',data,{started:'paiements ouverts',completed:'parcours validés',trials:'essais démarrés',paid:'familles ayant payé'},
        'Chaque famille compte une fois par étape, quelle que soit sa date d’inscription. Les paiements incluent les renouvellements avec une facture positive créée et réglée sur la période. Les essais à 0 € en sont exclus.');
      group('Situation actuelle',data,{current:'abonnements web actifs hors essai',trialing:'essais web en cours',stopping:'arrêts web programmés',pastDue:'impayés web',apple:'accès Apple en cours'},
        'Les arrêts programmés restent inclus dans les accès en cours. Les accès Apple incluent les essais et excluent les tests. Un tiret indique une donnée indisponible.');
      loaded=true;
    } catch {
      loaded=false;
      status.textContent='Chiffres indisponibles. Vérifie ta double authentification ou réessaie plus tard.';
    } finally {reload.disabled=picker.disabled=false;}
  }
  picker.onchange=reload.onclick=load;
  window.KMConversion={open(){if(!loaded) load();}};
})();
