/* One touch moves the same scarf in three different games. */
const MimiScarf = (() => {
  const games = {
    Chien:{scene:'fetch',ask:'Tu me lances le foulard ?',action:'Lancer le foulard',reply:'Je te le rapporte !',again:'Encore un lancer ?'},
    Chat:{scene:'pounce',ask:'Tu fais bouger le bout du foulard ?',action:'Agiter le foulard',reply:'Je guette… et hop, attrapé !',again:'Tu le fais bouger encore ?'},
    Oiseau:{scene:'fly',ask:'Tu me tends le foulard ?',action:'Tendre le foulard',reply:'Je l’emporte sur mon perchoir !',again:'On le fait voler encore ?'}
  };
  let toy, timer, game;
  function art(){
    const style=visibleStyle('scarf');
    const color=MimiFinishes.get(style)?.color || dressingGroups.scarf.items.find(([id])=>id===style)?.[2] || '#83bc9e';
    const cloth=make('canvas',{width:26,height:18,'aria-hidden':'true',class:'item-icon'});
    const rows=[
      '..........................','...............eeeee......','.............eeclllde.....',
      '...........eecllccdde.....','.........eecllcceeede.....','.....eeeecllccee..ede.....',
      '...eecllllccce....edde....','..eclllllccee......edde...','.eclllcccee........edwde..',
      '.eccwwcce..........edwde..','eclwwcce...........edcce..','ecwwcce............edcccde',
      '.ecccce.............eewwde','.ecccce.............eewwde','..ewewe.............e.c.e.',
      '..e.e.e...................','..........................','..........................'
    ];
    drawStylePixels(cloth.getContext('2d'),[rows,{e:tint(color,'#503a51',.63),c:color,l:tint(color,'#fff5d9',.48),d:tint(color,'#6a505a',.28),w:'#fff4db'}],0,0,1);
    return cloth;
  }
  function play(){
    if(!toy || timer)return;
    const view=document.querySelector('.view');
    view.classList.remove('scarf-finished');
    say(game.reply,'happy',false);chime([587,784]);
    view.classList.add('scarf-moving');
    timer=setTimeout(()=>{
      timer=null;
      view.classList.remove('scarf-moving');
      view.classList.add('scarf-finished');
      say(game.again,'welcome',false);
    },1400);
  }
  function enter(){
    leave();
    const view=document.querySelector('.view');
    game=games[KMCompanion.forms[prefs.companion]?.species] || games.Oiseau;
    view.dataset.scarf=game.scene;
    toy=make('button',{class:'mimi-scarf-toy',type:'button','aria-label':game.action});
    toy.append(art());
    toy.onclick=play;view.append(toy);
    say(game.ask,'welcome',false);
    toy.focus({preventScroll:true});
  }
  function panel(box){
    box.append(choose(game.action,play,true),choose('Retour à la chambre',()=>openSection('home')));
  }
  function leave(){
    clearTimeout(timer);timer=null;
    toy?.remove();toy=null;
    const view=document.querySelector('.view');
    delete view.dataset.scarf;view.classList.remove('scarf-moving','scarf-finished');
  }
  return {enter,panel,leave,art};
})();
