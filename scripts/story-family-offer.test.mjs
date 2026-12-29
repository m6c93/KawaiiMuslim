import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {setImmediate as flush} from 'node:timers/promises';
import {runInNewContext} from 'node:vm';

const base = '/applications/kawaii-muslim-story/';
const source = await readFile(new URL('..'+base+'series.js',import.meta.url),'utf8');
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
  const document = {
    createElement:node, querySelector:node,
    getElementById:id=>({notice,back})[id] || node(id)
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
    events,requests,imports,links,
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
