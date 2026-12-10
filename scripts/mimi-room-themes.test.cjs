const {test}=require('node:test');
const assert=require('node:assert/strict');
const themes=require('../mon-mimi/mimi-room-themes.js');

// Capture painted pixels independently of colour so a palette swap cannot pass as a new shape.
function raster() {
  const pixels=new Map();
  return {pixels,save(){},restore(){},fillRect(x,y,w,h){
    for(let i=x;i<x+w;i++)for(let j=y;j<y+h;j++)pixels.set(`${i},${j}`,this.fillStyle);
  }};
}
const options=themes.options.map(o=>o.id);

test('older rooms and unknown decorations keep the original scene',()=>{
  assert.equal(new Set(options).size,4);
  for(const id of [undefined,null,'ancienne-theme','chambre']){
    const ctx=raster();
    assert.equal(themes.resolve(id),'chambre');
    themes.drawRoom(ctx,id);themes.drawWindow(ctx,id,'matin');
    assert.equal(ctx.pixels.size,0);
  }
});

test('each furnished room adds a different silhouette around the existing interactive objects',()=>{
  const silhouettes=new Set();
  for(const id of options.filter(id=>id!=='chambre')){
    const ctx=raster();themes.drawRoom(ctx,id);
    silhouettes.add([...ctx.pixels.keys()].sort().join(';'));
    assert.ok(ctx.pixels.size>600,id);
    for(const key of ctx.pixels.keys()){
      const [x,y]=key.split(',').map(Number);
      // Two reserved decoration spaces leave the bed, stage, snack, photo and book accessible.
      assert.ok((x>=15&&x<80&&y>=108&&y<156) || (x>=212&&x<252&&y>=76&&y<145),id);
    }
  }
  assert.equal(silhouettes.size,3);
});

test('outdoor decorations stay inside the window and respond to nightfall',()=>{
  for(const id of options.filter(id=>id!=='chambre')){
    const day=raster(),night=raster();
    themes.drawWindow(day,id,'matin');themes.drawWindow(night,id,'nuit');
    assert.ok(day.pixels.size>0,id);
    assert.notDeepEqual(day.pixels,night.pixels,id);
    for(const key of day.pixels.keys()){
      const [x,y]=key.split(',').map(Number);
      assert.ok(x>=27 && x<93 && y>=33 && y<96,id);
    }
  }
});
