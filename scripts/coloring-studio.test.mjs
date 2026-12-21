import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {bow, templates, inTheme, drawingThemes, drawingPage} from '../coloring-templates.mjs';
const source=name=>fs.readFileSync(new URL('../'+name,import.meta.url),'utf8');

test('Workshop and editor share stable drawing keys and self-contained touch templates',()=>{
  assert.equal(new Set(templates.map(t=>t.source)).size,templates.length);
  assert.equal(bow.source,'builtin-coloring:mimi-noeud');
  assert.equal(bow.image,'/mon-mimi/atelier-noeud.svg');
  for(const slug of ['lune-ramadan','abeille-coran','tapis-priere']){
    const item=templates.find(t=>t.source==='builtin-coloring:'+slug);
    assert.equal(item.image,'/brand/assets/coloring-'+slug+'.png');
  }
  const drawings=templates.filter(t=>t.image.startsWith('/brand/colorings/'));
  assert(drawings.length>=28);
  for(const {source:key,title,theme,image} of drawings){
    assert(title && theme);
    assert.match(key,/^builtin-coloring:[a-z0-9-]+$/);
    assert.equal(image,'/brand/colorings/'+key.split(':')[1]+'.svg');
    const svg=source(image.slice(1));
    assert.match(svg,/width="1024" height="1024" viewBox="0 0 512 512"/);
    assert.match(svg,/stroke="#382d3b" stroke-width="8"/);
    assert.doesNotMatch(svg,/<(?:script|image|foreignObject|text)\b|href="(?!#)/i);
  }
  for(const file of ['Atelier.dc.html','Coloriage.dc.html']){
    assert(source(file).includes('from "/coloring-templates.mjs'));
  }
});

test('Landscapes are framed, keep their subject filter and never duplicate a saved drawing',()=>{
  const scenes=templates.filter(item=>inTheme(item,'Paysages'));
  assert(scenes.length>=12);
  assert(!inTheme(bow,'Paysages'));
  for(const item of scenes){
    assert(inTheme(item,'Tous'));
    assert(inTheme(item,item.theme));
    assert.match(source(item.image.slice(1)),/<rect x="12" y="12" width="488" height="488" rx="42"/);
  }
  assert(scenes.some(item=>item.theme==='Animaux' && item.source==='builtin-coloring:panda-lac'));
  assert(scenes.some(item=>item.source==='builtin-coloring:maison-pommier'));
  const catalog=file=>source(file).match(/from "(\/coloring-templates\.mjs[^"]*)"/)[1];
  assert.equal(catalog('Atelier.dc.html'),catalog('Coloriage.dc.html'));
});

test('Four seasons each offer an animal and a view of the same garden',()=>{
  const {items,pages}=drawingPage(templates,'Saisons');
  assert.equal(pages,1);
  assert.equal(items.length,8);
  for(const season of ['Printemps','Été','Automne','Hiver']){
    const pair=items.filter(t=>t.season===season);
    assert.deepEqual(pair.map(t=>t.theme),['Animaux','Nature']);
    assert(pair.every(t=>inTheme(t,'Paysages')));
    assert(pair[1].source.endsWith('-maison'));
  }
  assert(!inTheme(bow,'Saisons'));
});

test('Each illustrated theme has short pages and every drawing is reachable exactly once per theme',()=>{
  const icons=source('brand/atelier-themes.svg');
  assert.match(icons,/viewBox="0 0 512 64"/);
  const names=drawingThemes.map(t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase());
  assert.deepEqual([...icons.matchAll(/<g id="([^"]+)"/g)].map(m=>m[1]),names);
  const free=[1,2].map(n=>({source:'discovery-coloring:hijabi:'+n}));
  for(const list of [templates,[...free,...templates]]){
    for (const theme of drawingThemes){
      const {pages}=drawingPage(list,theme);
      const found=[];
      for(let page=1;page<=pages;page++){
        const batch=drawingPage(list,theme,page);
        assert.equal(batch.page,page);
        assert(batch.items.length>0 && batch.items.length<=8);
        found.push(...batch.items);
      }
      const expected=list.filter(t=>inTheme(t,theme));
      assert.equal(found.length,expected.length);
      assert.deepEqual(new Set(found),new Set(expected));
      assert.equal(drawingPage(list,theme,pages+1).page,1);
    }
  }
  const first=drawingPage([...free,...templates],'Tous').items;
  assert.deepEqual(first.slice(0,2),free);
  assert(first.includes(bow));
});

class Strips {
  rows=[];
  rect(x,y,width,height){assert.equal(height,1);this.rows.push([x,y,width]);}
  has(x,y){return this.rows.some(([a,b,w])=>b===y && x>=a && x<a+w);}
}
const env={window:{},Path2D:Strips};
vm.runInNewContext(source('km-paint.js'),env);
const {regions}=env.window.KMPaint;
test('The starting compartment alone receives the pen and bucket, even after another stroke',()=>{
  const walls=['#########','#...#...#','#.#.#.#.#','#.#.#.#.#','#...#...#','#########'];
  const at=regions(9,6,p=>walls[p/9|0][p%9]==='#');
  const area=at(1.5,2);
  assert(!area.edge);
  assert.equal(at(3,3),area);
  assert(!area.path.has(2,2));
  assert(area.path.has(3,4));
  assert(!area.path.has(5,2));
  assert.notEqual(at(5,2),area);
  assert.equal(at(4,1),null);
  assert.equal(at(9,1),null);
});
test('Corners do not leak, the exterior is distinguishable and the last row cannot wrap',()=>{
  const at=regions(5,5,i=>[7,11,13,17].includes(i));
  assert.equal(at(2,2).edge,false);
  assert.equal(at(0,0).edge,true);
  assert(!at(0,0).path.has(2,2));
  const split=regions(3,2,i=>i===1 || i===4);
  assert(!split(2,0).path.has(0,1));
});
test('All six albums hand a stable page identity to the common editor',()=>{
  const books=['hijabi-girls','aya-armure-de-lumiere','bubble-tea-time-hijabi',
    'animaux-du-coran','aliments-dans-le-coran','exploration-espace'];
  const viewer=source('LivreColoriage.dc.html'), editor=source('Coloriage.dc.html');
  for(const book of books){
    assert(source('Atelier.dc.html').includes('"'+book+'"'));
    assert(viewer.includes('"'+book+'":"'+book+'.html"'));
    const config=JSON.parse(source('books/'+book+'.html').match(/id="bookConfig">([\s\S]*?)<\/script>/)[1]);
    assert(config.pages.length>2);
    assert(config.pages.every(page=>/^\/shared-book-assets\/[a-f0-9]+\.(?:png|webp|jpe?g)$/.test(page)));
  }
  assert(viewer.includes('leaf:String(page.pageIndex)'));
  assert(viewer.includes('bookColoring:"1"'));
  assert(editor.includes('artworkSourceKey = saved.sourceKey'));
  assert(source('books/picture-reader.js').includes('hijabi-decouverte.html?guest=1&leaf="+index'));
});
test('The custom bow is private to the active wardrobe and uses the existing family check',()=>{
  const dress=src=>{
    const context={window:{KMMimiProfileStore:{storage:{getItem:k=>k==='atelier.ribbon.v1'?src:null}}},module:{exports:{}}};
    vm.runInNewContext(source('mon-mimi/mimi-finishes.js'),context); return context.module.exports;
  };
  const id='atelier-noeud', stored={ribbons:id}, mine=dress('data:image/png;base64,QQ==');
  assert.equal(mine.resolveDressing(stored,0,true).ribbons,id);
  assert.notEqual(mine.resolveDressing(stored,0,false).ribbons,id);
  assert.notEqual(dress(null).resolveDressing(stored,0,true).ribbons,id);
  assert(!dress('https://example.com').paintedBow);
});
