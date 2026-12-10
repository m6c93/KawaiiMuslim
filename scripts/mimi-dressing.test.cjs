const {test}=require('node:test');
const assert=require('node:assert/strict');
const finishes=require('../mon-mimi/mimi-finishes.js');
const {borders,ornaments}=require('../mon-mimi/mimi-garden.js');
test('every dressing element has ten immediately usable visual styles in addition to the remove action',()=>{
  for(const [key,group] of Object.entries(finishes.groups)){
    const ids=group.items.map(([id])=>id);
    assert.equal(new Set(ids).size,ids.length,key);
    const free=group.items.filter(([id,,,level])=>!['aucun','aucune'].includes(id) && level===0);
    assert.equal(free.length,10,key);
    assert.equal(new Set(free.map(row=>row[2])).size,10,key);
    for(const [id,,color] of free.filter(row=>row[0].startsWith('pastel-'))){
      assert.equal(finishes.get(id).color,color);
    }
  }
});
test('existing room selections and the 52 on-time prayer gifts retain their identifiers and milestones',()=>{
  assert.equal(finishes.groups.curtain.items[0][0],'rose');
  assert.equal(finishes.groups.curtain.items.find(([id])=>id==='menthe')[3],4);
  const levels=Object.values(finishes.groups).flatMap(g=>g.items.map(row=>row[3]).filter(Boolean)).sort((a,b)=>a-b);
  assert.deepEqual(levels,Array.from({length:52},(_,i)=>i+1));
});
test('the garden offers ten borders and ten ornaments before any bouquet has been made',()=>{
  assert.equal(Object.keys(borders).length,10);
  assert.equal(Object.entries(ornaments).filter(([id,o])=>id!=='simple'&&!o.after).length,10);
  assert.deepEqual(Object.values(ornaments).map(o=>o.after).filter(Boolean),[1,3,6]);
});

test('free cut-outs have different silhouettes and use the same catalogue artwork in play',()=>{
  for(const key of ['accessory','satchel','cushion','wall','pot']){
    const outlines=new Set();
    for(const [id,,color,level] of finishes.groups[key].items){
      if(level || id==='aucun')continue;
      const model=finishes.modelArt(key,id);
      if(!model){assert.ok(['cushion','wall'].includes(key) && !id.startsWith('pastel-'));continue;}
      const [rows,palette]=model;
      for(const row of rows){
        assert.equal(row.length,rows[0].length);
        assert.ok([...row].every(pixel=>pixel==='.' || palette[pixel]));
      }
      assert.equal(palette.c,color);
      const outline=rows.map(row=>row.replace(/[^.]/g,'#')).join('/');
      assert.ok(!outlines.has(outline),key+' '+id);
      outlines.add(outline);
    }
    assert.ok(outlines.size>=9,key);
  }
  for(const id of ['terre','sauge','azur'])assert.ok(finishes.modelArt('pot',id));
});
