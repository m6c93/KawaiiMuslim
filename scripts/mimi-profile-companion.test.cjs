const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.join(__dirname,'..');
function page(){
  const data=new Map(), profile={scope:'child:one',isCurrent:()=>true};
  const document={documentElement:{style:{setProperty(){},removeProperty(){}},dataset:{}},addEventListener(){},querySelectorAll:()=>[]};
  const window={KMActivityProgress:profile,dispatchEvent(){},addEventListener(){}};
  vm.runInNewContext(fs.readFileSync(path.join(root,'km-companion.js'),'utf8'),{window,document,Image:class {},CustomEvent:class {},localStorage:{getItem:key=>data.get(key)}});
  return {api:window.KMCompanion,profile,data};
}
test('the chosen species, name and portable portrait belong to the current child',()=>{
  const {api,profile,data}=page(),prefix='kmw.monmimi.profile:child:one:';
  data.set(prefix+'names.bird.v1','Ancien prénom');
  assert.equal(api.read().key,'mimi');
  assert.equal(api.read().name,'Ancien prénom');
  const outfit={companion:'chat-lilas',companionName:'Perle'};
  data.set(prefix+'kmw.monmimi.dressing.v1',JSON.stringify(outfit));
  assert.equal(api.read().src,'/mon-mimi/pets/chat-lilas-hello.webp');
  const mini='data:image/webp;base64,AAAA';
  data.set(prefix+api.miniKey,JSON.stringify({signature:api.signature(outfit),src:mini}));
  assert.equal(api.read().src,mini);
  assert.equal(api.read().name,'Perle');
  data.set(prefix+'kmw.monmimi.dressing.v1',JSON.stringify({...outfit,companion:'chien-spitz'}));
  assert.equal(api.read().src,'/mon-mimi/pets/chien-spitz-hello.webp');
  profile.isCurrent=()=>false;
  assert.equal(api.read().key,'mimi');assert.equal(api.read().name,'Mimi');
  profile.scope='child:two';profile.isCurrent=()=>true;
  assert.equal(api.read().custom,false);
});
test('all animal forms have real files for play, quiet moments and sleep',()=>{
  const {api}=page();
  for(const key of Object.keys(api.forms))for(const pose of ['hello','calm','sleep']){
    assert.ok(fs.existsSync(path.join(root,api.src(key,pose))));
  }
  assert.equal(api.id('unknown'),'mimi');
});
