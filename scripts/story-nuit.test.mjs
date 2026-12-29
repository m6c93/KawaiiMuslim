import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile,access} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import story from '../api/story.js';

const base = '/applications/kawaii-muslim-story/';
const file = path => new URL('..'+path,import.meta.url);
const auth = await readFile(file('/km-auth.js'),'utf8');
const checkout = await readFile(file('/supabase/functions/create-checkout-session/index.ts'),'utf8');

for (const n of [1,2,3]) test('Night series, free content '+n,async()=>{
  const text = JSON.parse(await readFile(file(base+'nuit/'+n+'.json'),'utf8'));
  assert.ok(text.audio && text.scenes.length && text.scenes.every(s=>s.lines.length));
  await access(file(base+'nuit/'+n+'.m4a'));
});

for (const n of [4,5,6]) test('Night series, family content and return '+n,async()=>{
  for (const ext of ['json','m4a']) {
    await assert.rejects(access(file(base+'nuit/'+n+'.'+ext)),{code:'ENOENT'});
    await access(file(base+'media/nuit-'+n+'.'+ext+'.bin'));
    const res={setHeader(){},status(code){this.code=code;return this;},json(body){this.body=body;}};
    await story({method:'POST',query:{serie:'nuit',episode:String(n),audio:ext==='m4a'?'1':undefined},headers:{}},res);
    assert.equal(res.code,401);
    assert.equal(res.body.access,'signin');
  }
  const dest=base+'?serie=nuit&episode='+n;
  assert.ok(checkout.includes('"'+dest+'"'));
  for(const path of [dest+'&guest=1&aya_source=bio',...['Compte','Profils','Inscription','Connexion'].map(name=>'/'+name+'.dc.html?next='+encodeURIComponent(dest))]){
    const location=new URL('https://reader.invalid'+path);
    const window={location,addEventListener(){}};
    runInNewContext(auth,{window,location,document:{addEventListener(){},getElementById(){}},URL,URLSearchParams});
    assert.equal(window.KMAuth.checkoutTarget(),dest);
    assert.equal(new URL(window.KMAuth.withCheckoutTarget('/Profils.dc.html'),location).searchParams.get('next'),dest);
  }
});
