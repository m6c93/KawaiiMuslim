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
    const cloth=make('canvas',{width:144,height:108,'aria-hidden':'true',class:'item-icon'});
    const ctx=cloth.getContext('2d');
    const edge=tint(color,'#503a51',.63);
    const clothPath=new Path2D('M8 84 Q25 75 33 46 C54 -17 99 30 134 8 Q139 38 114 60 L134 89 L99 85 L87 100 L75 62 Q49 74 37 97 Z');
    const fabric=ctx.createLinearGradient(64,12,81,91);
    [tint(color,'#fff5ed',.7),color,tint(color,'#6a505a',.28),color].forEach((tone,i)=>fabric.addColorStop(i/3,tone));
    ctx.fillStyle=fabric;ctx.fill(clothPath);
    ctx.strokeStyle=edge;ctx.lineWidth=3.5;ctx.lineJoin='round';ctx.stroke(clothPath);
    ctx.clip(clothPath);
    ctx.strokeStyle='#fff7e2';ctx.lineWidth=5;
    ctx.stroke(new Path2D('M5 72 Q32 71 46 88 M78 87 L95 73 L134 75'));
    ctx.strokeStyle='#fff7e2aa';ctx.lineWidth=3;
    ctx.stroke(new Path2D('M33 62 C67 8 95 59 134 15'));
    return cloth;
  }
  function play(){
    if(!toy || timer)return;
    const view=document.querySelector('.view');
    view.classList.remove('scarf-finished');
    say(game.reply,game.scene==='fly'?'fly':'happy',false);chime([587,784]);
    view.classList.add('scarf-moving');
    timer=setTimeout(()=>{
      timer=null;
      view.classList.remove('scarf-moving');
      view.classList.add('scarf-finished');
      MimiCare.completePlay();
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
    box.append(choose(game.action,play,true));
  }
  function leave(){
    clearTimeout(timer);timer=null;
    toy?.remove();toy=null;
    const view=document.querySelector('.view');
    delete view.dataset.scarf;view.classList.remove('scarf-moving','scarf-finished');
  }
  return {enter,panel,leave,art};
})();
