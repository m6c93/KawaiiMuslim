import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createQAServer} from './qa-server.mjs';
test('isolated fixture restricts data/payment paths and supports media ranges',async()=>{
 const root=await mkdtemp(path.join(tmpdir(),'kmw-qa-'));
 await mkdir(path.join(root,'applications/coran/data'),{recursive:true});
 await writeFile(path.join(root,'index.html'),'<p>Local QA</p>');
 await writeFile(path.join(root,'test.mp3'),Buffer.from('0123456789'));
 await writeFile(path.join(root,'applications/coran/data/1.json'),'{}');
 await writeFile(path.join(root,'applications/coran/data/2.json'),'{}');
 const server=await createQAServer(root);await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const base='http://127.0.0.1:'+server.address().port;
 try{
  assert.deepEqual(await (await fetch(base+'/__qa_health')).json(),{isolated:true,source:'pinned-checkout',payments:false});
  assert.equal((await fetch(base+'/')).status,200);
  assert.match(await (await fetch(base+'/km-config.js')).text(),/family\.invalid/);
  assert.equal((await fetch(base+'/api/mimi-family')).status,401);
  assert.equal((await fetch(base+'/api/create-checkout-session',{method:'POST'})).status,404);
  assert.equal((await fetch(base+'/applications/coran/data/1.json')).status,200);
  assert.equal((await fetch(base+'/applications/coran/data/2.json')).status,403);
  const a=await fetch(base+'/test.mp3',{headers:{Range:'bytes=2-5'}});
  assert.equal(a.status,206);assert.equal(await a.text(),'2345');
  const cities=await (await fetch(base+'/api/prayer-cities',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:'93200'})})).json();
  assert.equal(cities.results[0].countryCode,'FR');
 }finally{await new Promise(ok=>server.close(ok));await rm(root,{force:true,recursive:true})}
});
