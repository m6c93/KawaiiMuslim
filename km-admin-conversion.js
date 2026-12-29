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
  const origins={instagram:'Instagram',tiktok:'TikTok',youtube:'YouTube',bio:'Page de liens',accueil:'Accueil',appli:'Appli',boutique:'Boutique',qr:'QR code',partenaire:'Partenaires',partage:'Partage',direct:'Lien direct'};
  function campaign(data,counters) {
    const wrap=show('section',figures,'','aya-report');
    show('h3',wrap,'Les trois soirs d’Aya');
    const order=data.aya?.all;
    const fmt=n=>Number.isSafeInteger(n)?n.toLocaleString('fr-FR'):'—';
    const note=show('p',wrap,'');
    note.textContent=order?.paid==null?'Les factures de la campagne sont indisponibles pour le moment.':
      order.paid===0?'Aucun règlement positif confirmé pour ces nouveaux parcours web.':
      fmt(order.paid)+(order.paid===1?' famille a payé':' familles ont payé')+' sur le site après avoir ouvert une formule depuis Aya.';
    const box=show('div',wrap,'','aya-grid');
    box.tabIndex=0;
    box.setAttribute('role','region');
    box.setAttribute('aria-label','Résultats de l’enquête par origine du lien');
    const table=show('table',box,'');
    const tr=table.createTHead().insertRow();
    for(const label of ['Origine','Ouvertures 1','Audio 1','Audio 2','Audio 3','Offre 4','Clics','Vers Stripe','Essais','Payants']) {
      show('th',tr,label).scope='col';
    }
    const rows=table.createTBody();
    const total={};
    const counts=['view_1','start_1','start_2','start_3','offer_4','trial_click'];
    function row(name,label,events,orders) {
      const r=rows.insertRow();
      show('th',r,label).scope='row';
      for(const k of counts) {
        const val=events?.[k]||0;
        if(name!=='all') total[k]=(total[k]||0)+val;
        r.insertCell().textContent=counters?fmt(val):'—';
      }
      for(const k of ['opened','trials','paid']){
        r.insertCell().textContent=data.aya && (k!=='paid'||order?.paid!=null)?fmt(orders?.[k]||0):'—';
      }
    }
    for (const [key,label] of Object.entries(origins)) {
      if(counters?.[key]||data.aya?.[key])row(key,label,counters?.[key],data.aya?.[key]);
    }
    row('all','Total',total,order);
    if(counters) {
      const sum=k=>Object.values(counters).reduce((a,r)=>a+(r[k]||0),0);
      show('p',wrap,'Fins audio atteintes sur les trois soirs  •  '+[1,2,3].map(n=>fmt(sum('finish_'+n))).join(' / ')+'. Dernières pages affichées  •  '+[1,2,3].map(n=>fmt(sum('read_'+n))).join(' / ')+'.');
    }
    const help=show('details',wrap,'');
    show('summary',help,'Comment lire les chiffres ?');
    show('p',help,'Ouvertures du premier épisode, démarrages du son, offres et clics sont des actions, une fois par page chargée. Les retours peuvent compter plusieurs fois. Période en jours calendaires de Paris. Les fins audio incluent les avances rapides.');
    show('p',help,'Les trois dernières colonnes comptent des comptes parents distincts sur le site. Seules les sessions Stripe créées sur la période glissante choisie depuis un épisode réservé sont suivies. Un essai compte après validation. Un payant a une facture positive réglée pour le même abonnement. Attends la fin des 7 jours gratuits pour juger les résultats. Les achats Apple ne sont pas inclus.');
    show('p',help,'Le total déduplique les comptes entre les canaux. L’origine est celle du lien utilisé. Un tiret indique une donnée indisponible. Les paiements correspondent aux factures avant remboursements éventuels.');
    const share=show('details',wrap,'');
    show('summary',share,'Liens à partager pour le premier soir');
    for(const [key,label] of Object.entries(origins)){
      if (['appli','accueil','bio','direct'].includes(key)) continue;
      const line=show('p',share,label+' · ');
      const url='https://www.kawaiimuslimworld.com/aya?utm_source='+key;
      const a=show('a',line,url);a.href=url;a.target='_blank';a.rel='noopener';
    }
  }
  async function load(){
    if (reload.disabled || panel.hidden) return;
    reload.disabled=picker.disabled=true;figures.replaceChildren();
    status.textContent='Vérification des chiffres…';
    try {
      const days=Number(picker.value);
      const [{data,error},activity]=await Promise.all([
        KMAuth.client().functions.invoke('admin-subscriptions',{body:{days,aya:true}}),
        Promise.resolve().then(()=>KMAuth.client().rpc('admin_aya_daily',{p_days:days})).catch(()=>null)
      ]);
      if(error||data?.days!==days)throw error||Error('No data');
      const gap=Number.isInteger(data.confirmed)?Math.max(0,data.accounts-data.confirmed):null;
      status.textContent=gap ? gap + (gap===1?' adresse à confirmer parmi les nouvelles inscriptions.':' adresses à confirmer parmi les nouvelles inscriptions.') : 'Dernière lecture à '+new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
      campaign(data,activity?.error?null:activity?.data);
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
