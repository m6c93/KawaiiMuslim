import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {setImmediate as flush} from 'node:timers/promises';
import {runInNewContext} from 'node:vm';

const base = '/applications/kawaii-muslim-story/';
const source = await readFile(new URL('..'+base+'series.js',import.meta.url),'utf8');
const player = await readFile(new URL('..'+base+'player.js',import.meta.url),'utf8');
// Substitute the browser's dynamic module loader only. No experimental VM flags or network.
const reader = source.replace(/\bimport\s*\(/g,'loadModule(');

function node(tag) {
  return {
    tag, children:[], dataset:{}, content:{querySelector:node},
    cloneNode:node, querySelector:node,
    append(...items) { this.children.push(...items); },
    replaceChildren(...items) { this.children=items; },
    setAttribute(key,value) { this[key]=value; }
  };
}
const descendants = item => [item,...item.children.flatMap(descendants)];

async function openReader(episode,{guest=false,status=403,bridge,openAppleOffer}={}) {
  const location = new URL(base,'https://reader.invalid');
  location.searchParams.set('episode',episode);
  location.searchParams.set('next','https://unrelated.invalid/');
  if (guest) location.searchParams.set('guest','1');
  const notice=node('div'), back={href:location.href}, events=[], requests=[], imports=[];
  const article=node('article'), parts=new Map(), template=node('template');
  template.content.querySelector=()=>({cloneNode:()=>article});
  article.querySelector=key=>{
    if (!parts.has(key)) parts.set(key,node(key));
    return parts.get(key);
  };
  const document = {
    createElement:node, querySelector:node,
    getElementById:id=>({notice,back,reader:template})[id] || node(id)
  };
  const window = {
    ...bridge, addEventListener(){}, KM_CONFIG:{},
    supabase:{createClient:()=>({auth:{getSession:async()=>({data:{session:{access_token:'test'}}})}})},
    KMStoryListening:()=>({access:event=>events.push(event)}),
    KMStoryPlayer:{enableReading:id=>events.push(id),enableAudio(){}}
  };
  runInNewContext(reader,{
    window,document,location,URL,URLSearchParams,AbortController,setTimeout,clearTimeout,
    sessionStorage:{getItem:()=>null},
    loadModule:async url=>{ imports.push(new URL(url,location)); return {openAppleOffer}; },
    fetch:async url=>{
      requests.push(new URL(url,location));
      return {status,ok:status===200,json:async()=>({audio:false,scenes:[{title:'A',lines:[{text:'B'}]}]})};
    }
  });
  await flush();
  const links=()=>descendants(notice).filter(n=>n.tag==='a').map(n=>new URL(n.href,location));
  return {
    events,requests,imports,links,parts,notice,
    link:path=>links().find(url=>url.origin===location.origin && url.pathname===path),
    button:descendants(notice).find(n=>n.tag==='button')
  };
}

for (const episode of [4,5]) {
  test('guest trial and sign-in resume only episode '+episode,async()=>{
    const page=await openReader(episode,{guest:true});
    assert.equal(page.requests.length,0);
    const trial=page.link('/Inscription.dc.html');
    assert.equal(trial.searchParams.get('essai'),'1');
    for (const url of [trial,page.link('/Connexion.dc.html')]) {
      assert.equal(url.searchParams.get('next'),base+'?episode='+episode);
    }
    assert.ok(page.link(base));
    assert.equal(page.link('/Compte.dc.html'),undefined);
  });
}

test('a signed-in non-member keeps the existing account and can return to free stories',async()=>{
  const page=await openReader(5);
  const account=page.link('/Compte.dc.html');
  assert.equal(account.searchParams.get('abonnement'),'requis');
  assert.equal(account.searchParams.get('next'),base+'?episode=5');
  assert.equal(page.link('/Inscription.dc.html'),undefined);
  assert.ok(page.link(base));
  assert.deepEqual(page.events,['blocked']);
});

for (const [name,bridge] of [['Apple',{KMApple:{}}],['WKWebView',{webkit:{messageHandlers:{kmShell:{}}}}]]) {
  test(name+' opens the native offer on demand and permits retry without web checkout',async()=>{
    let attempts=0;
    const page=await openReader(4,{bridge,guest:name==='Apple',openAppleOffer:async()=>{
      if (++attempts===1) throw Error('offline');
    }});
    assert.equal(page.imports.length,0);
    assert.ok(page.link(base));
    assert.equal(page.link('/Inscription.dc.html'),undefined);
    assert.equal(page.link('/Compte.dc.html'),undefined);
    const pending=page.button.onclick();
    assert.equal(page.button.disabled,true);
    await pending;
    assert.equal(page.button.disabled,false);
    assert.equal(page.imports[0].pathname,'/km-apple-offer.js');
    await page.button.onclick();
    assert.equal(attempts,2);
    assert.equal(page.button.disabled,false);
    for (const url of page.links()) {
      assert.equal(url.origin,'https://reader.invalid');
      assert.ok([base,'/Connexion.dc.html'].includes(url.pathname));
    }
  });
}

test('expired sessions permit sign-in, service failures do not look like a subscription lock',async()=>{
  const expired=await openReader(4,{status:401});
  assert.equal(expired.link('/Connexion.dc.html').searchParams.get('next'),base+'?episode=4');
  const failed=await openReader(4,{status:503});
  assert.equal(failed.link('/Compte.dc.html'),undefined);
  assert.equal(failed.link('/Inscription.dc.html'),undefined);
  assert.equal(typeof failed.button.onclick,'function');
  assert.deepEqual(failed.events,[]);
});

test('free and entitled episodes open without a purchase prompt',async()=>{
  for (const episode of [1,2,3,4,5]) {
    const page=await openReader(episode,{guest:episode<4,status:200});
    assert.equal(page.link('/Inscription.dc.html'),undefined);
    assert.equal(page.link('/Compte.dc.html'),undefined);
    assert.deepEqual(page.events,['mystere-'+episode,...(episode>=4 ? ['opened'] : [])]);
  }
});

test('all three evenings retain attribution, including the free alternative and trial hand-off',async()=>{
  const recorded=[];
  const bridge={KMAya:{
    link:path=>{
      const url=new URL(path,'https://reader.invalid');
      url.searchParams.set('src','test');
      return url.pathname+url.search+url.hash;
    },
    event:name=>recorded.push(name)
  }};
  for (const episode of [1,2,3]) {
    const {parts}=await openReader(episode,{guest:true,status:200,bridge});
    const steps=parts.get('.evening-path').children.filter(n=>n.tag==='a');
    assert.equal(steps.length,3);
    assert.equal(steps[episode-1]['aria-current'],'step');
    for (const link of [...steps,parts.get('#follow-link')]) {
      assert.equal(new URL(link.href,'https://reader.invalid').searchParams.get('src'),'test');
    }
    const next=new URL(parts.get('#follow-link').href,'https://reader.invalid');
    assert.equal(next.searchParams.get('episode'),String(episode+1));
    if (episode===3) {
      const free=new URL(parts.get('.free-alternative').href,'https://reader.invalid');
      assert.equal(free.searchParams.get('episode'),'ines');
      assert.equal(free.searchParams.get('src'),'test');
    }
  }
  assert.deepEqual(recorded,[]);
  const gate=await openReader(4,{guest:true,bridge});
  assert.deepEqual(recorded,['offer_4']);
  for (const url of gate.links()) assert.equal(url.searchParams.get('src'),'test');
  const trial=descendants(gate.notice).find(n=>n.tag==='a' && n.onclick);
  trial.onclick();
  assert.deepEqual(recorded,['offer_4','trial_click']);
  const account=await openReader(4,{bridge});
  assert.equal(account.link('/Compte.dc.html').searchParams.get('src'),'test');
});

test('the actual player counts playing, end and the last open page once, never preload or a replay',()=>{
  for (const episode of [1,2,3,4,5]) {
    const recorded=[], elements=new Map();
    function element(key) {
      if (!elements.has(key)) elements.set(key,Object.assign(new EventTarget(),node(key),{
        classList:{toggle(){}},toggleAttribute(){},focus(){},scrollIntoView(){},
        querySelectorAll:()=>[{dataset:{scene:'A'}},{dataset:{scene:'B'}}]
      }));
      return elements.get(key);
    }
    const window={addEventListener(){},KMAya:{event:name=>recorded.push(name)}};
    const document={getElementById:element,querySelector:element,addEventListener(){}};
    runInNewContext(player,{window,document});
    const audio=Object.assign(element('audio'),{duration:15,currentTime:0,paused:true});
    const details=element('.transcript'), follow=element('.follow-up');
    const id='mystere-'+episode;
    window.KMStoryPlayer.enableReading(id,true);
    window.KMStoryPlayer.enableAudio(id,'local');
    audio.dispatchEvent(new Event('play'));
    assert.deepEqual(recorded,[]);
    assert.equal(follow.hidden,true);
    for (let i=0;i<2;i++) {
      audio.dispatchEvent(new Event('playing'));
      audio.dispatchEvent(new Event('ended'));
    }
    assert.equal(follow.hidden,false);
    details.open=true;
    details.dispatchEvent(new Event('toggle'));
    element('next-part').onclick();
    details.dispatchEvent(new Event('toggle'));
    assert.deepEqual(recorded,episode<=3 ? ['start_'+episode,'finish_'+episode,'read_'+episode] : []);
  }
});

test('Parent copy is deliberate and only carries the public first episode',async()=>{
  for (const n of [1,2,3]) {
    const written=[];
    const bridge={navigator:{clipboard:{writeText:async url=>written.push(url)}}};
    const {parts}=await openReader(n,{guest:true,status:200,bridge});
    assert.equal(parts.get('.parent-link').hidden,false);
    assert.deepEqual(written,[]);
    await parts.get('.copy-series').onclick();
    assert.deepEqual(written,['https://www.kawaiimuslimworld.com/aya?utm_source=partage']);
    assert.equal(parts.get('.copy-address').hidden,true);
    assert.match(parts.get('.copy-feedback').textContent,/Lien copié/);
  }
  for(const bridge of [{KMApple:{}},{webkit:{messageHandlers:{kmShell:{}}}}]) {
    assert.equal((await openReader(2,{guest:true,status:200,bridge})).parts.has('.copy-series'),false);
  }
  assert.equal((await openReader(4,{status:200})).parts.has('.copy-series'),false);
});

test('Clipboard denial offers a selectable address without claiming success',async()=>{
  const {parts}=await openReader(3,{guest:true,status:200,bridge:{navigator:{clipboard:{writeText:async()=>{throw Error('denied')}}}}});
  const address=parts.get('.copy-address');
  let selected=false;
  address.focus=()=>{};
  address.select=()=>{selected=true;};
  await parts.get('.copy-series').onclick();
  assert.equal(selected,true);
  assert.equal(address.value,'https://www.kawaiimuslimworld.com/aya?utm_source=partage');
  assert.equal(address.hidden,false);
  assert.equal(parts.get('.copy-series').disabled,false);
  assert.doesNotMatch(parts.get('.copy-feedback').textContent,/Lien copié/);
});
