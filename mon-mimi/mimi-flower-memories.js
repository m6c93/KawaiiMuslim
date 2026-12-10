/* Render keepsakes already earned by a child in earlier versions. */
const MimiFlowerMemories=(()=>{
  const {createGarden,seeds}=MimiGardenData;
  const {summary,collection}=createGarden({storage:mimiStorage});
  const el=(tag,cls,label)=>{
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(label!==undefined)node.textContent=label;
    return node;
  };
  const plants = {
    rose:['....ddd....','..ddlldd...','.dlmmmlldd.','.dmmdddmld.','ddmmdlldmd.','dmmddmmmd..','.ddmmmdd...','...dddd....'],
    bleuet:['.dl..dl..ld','dlmddlldml.','.dmmmllmld.','ddmmddmmdd.','.lmmdydmml.','..ddmmdld..','.dllmmdml..','..dld..dd..'],
    tournesol:['...dl.dl...','.dllllmlld.','..lmdddlm..','dllmdydmlld','dllmdydmlld','..lmdddlm..','.dlllmllld.','...dl.dl...']
  };
  Object.assign(plants,{
    paquerette:['....ll.....','..llmll.l..','.lmmllmll..','lllmymmmll.','.lmyyymlll.','..llmllm...','..lml.lll..','...l...l...'],
    lavande:['.....dd....','....dlm....','..dmmd.....','..dlmdld...','...dmldm...','..dlmdd....','...dmld....','....dd.....'],
    cosmos:['.dll...lld.','dllmd.dmlld','.llmm.mmll.','..dmmyymd..','.lmmyyyml..','dllmd.dmll.','.dld...dld.','..d.....d..'],
    tulipe:['.d...d...d.','.ld.dld.dm.','.lmmlmmmlm.','.dllmmmmd..','..dlmmmd...','...dmmd....','....dd.....','...........'],
    coquelicot:['..lll..dd..','.lmmldlmmd.','dlmmmlmmmd.','dmmmmmlmmmd','.dmmdddmmmd','..dmdddmmd.','...dmmmmd..','....ddd....'],
    aster:['.l..m..l...','..l.m.ll.m.','m.llmll.l..','.mmmymmmll.','lllyyymmmm.','..lmyml.l..','.ll.m.ll.l.','...lm...l..'],
    perceneige:['.....gggg..','....go..go.','...og...ogo','..dld...ogo','.dllmd..og.','dlmllmd.og.','ldlmlml.go.','..d.d...g..']
  });
  const leaf = {o:'#386853',g:'#62a980',h:'#a4d5a0',s:'#88c19a'};
  function pixels(ctx,rows,ox,oy,palette) {
    rows.forEach((row,y)=>[...row].forEach((ch,x)=>{
      if(palette[ch]) {ctx.fillStyle=palette[ch];ctx.fillRect(x+ox,y+oy,1,1);}
    }));
  }
  function flower(ctx,id,x,y) {
    const [d,m,l]=seeds[id].petals;
    pixels(ctx,plants[id],x,y,{d,m,l,y:'#ce914b',...leaf});
  }
  function sprig(id) {
    const canvas=el('canvas','garden-pixel');
    canvas.width=16;canvas.height=22;canvas.setAttribute('aria-hidden','true');
    const ctx=canvas.getContext('2d');
    if(ctx){
      pixels(ctx,['....og....','....og....','oh..og....','.oh.og....','..ogog..go','...oog.ggo','....ogogo.','....ogg...','....og....','....og....'],3,9,leaf);
      flower(ctx,id,3,2);
    }
    return canvas;
  }
  function bouquetArt(ids) {
    const canvas=el('canvas','garden-bouquet-art');
    canvas.width=32;canvas.height=27;canvas.setAttribute('aria-hidden','true');
    const ctx=canvas.getContext('2d');
    if(!ctx)return canvas;
    const palette={g:leaf.o,p:'#f6c6d0',l:'#fff0df',d:'#b47d85'};
    pixels(ctx,['g.......g','.g.....g.','..g...g..','...g.g...','....g....'],10,9,palette);
    ids.forEach((id,i)=>flower(ctx,id,4+12*i,3-i*2));
    pixels(ctx,['dlllllppppppd','.dllllpppppd.','..dlllppppd..','...dllpppd...','....dpppd....','...ppddpp....','.....dd......','.....dg......'],9,13,palette);
    return canvas;
  }
  return {summary,collection,bouquetArt,sprig};
})();
