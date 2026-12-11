const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createMimiCare}=require('../mon-mimi/mimi-care.js');
const {createLetter}=require('../mon-mimi/mimi-letter.js');

function storage(){
  const data=new Map();
  return {getItem:key=>data.get(key)??null,setItem:(key,v)=>data.set(key,v)};
}

test('remember only a fruit actually eaten by the chosen companion',async()=>{
  const saved=storage(), options={storage:saved,now:()=>100};
  saved.setItem('care.appetite.v1',JSON.stringify({turn:3,hunger:80,at:95}));
  const care=createMimiCare(options);
  assert.equal(care.lastSnack(),null);
  await care.feed('poire',3,'chien-beagle');
  await care.feed('fraise',3,'chat-lilas');
  assert.deepEqual(createMimiCare(options).lastSnack(),{fruit:'poire',turn:4,at:100,companion:'chien-beagle'});
});

test('one snack invitation per turn, preserves a partly packed basket and cannot duplicate fruit',async()=>{
  const saved=storage(), letter=createLetter({storage:saved});
  assert.equal(await letter.change('snack',{fruit:'poire',turn:1}),true);
  assert.deepEqual(letter.summary().basket,['poire']);
  assert.equal(await letter.change('snack',{fruit:'poire',turn:1}),false);
  await letter.change('toggle','fraise');
  assert.equal(await letter.change('snack',{fruit:'myrtilles',turn:2}),true);
  assert.deepEqual(createLetter({storage:saved}).summary().basket,['poire','fraise']);
});

test('pin the selected picnic; replay and profile changes cannot rewrite it',async()=>{
  const saved=storage();let t=100;
  const letter=createLetter({storage:saved,now:()=>t});
  async function finish(fruit,name,companion,mimi){
    await letter.change('toggle',fruit);await letter.change('toggle','myrtilles');
    return letter.change('finish',{basket:[fruit,'myrtilles'],name,companion,mimi});
  }
  await letter.change('accept');await finish('poire','Biscuit','chien-beagle','data:image/png;base64,QQ==');
  const first=letter.photo(false);assert.equal(await letter.change('pin',first),true);
  await letter.change('replay');t++;
  await finish('fraise','Plume','chat-lilas','data:image/png;base64,Qg==');
  assert.deepEqual(createLetter({storage:saved}).pinned(),first);
  assert.equal(letter.photo(true).name,'Biscuit');
  assert.equal(letter.photo(false).name,'Plume');
  assert.equal(await letter.change('pin',{...first,mimi:'data:image/png;base64,WA=='}),false);
  assert.equal(await letter.change('pin',letter.photo(false)),true);
  assert.equal(letter.pinned().name,'Plume');
  assert.equal(createLetter({storage:storage()}).pinned(),null);
});

test('Aya leaves one follow-up on a later visit, based on the first shared fruits',async()=>{
  const saved=storage(), letter=createLetter({storage:saved,now:()=>200});
  assert.equal(letter.hasNote(300),false);
  await letter.change('snack',{fruit:'poire',turn:1});
  await letter.change('toggle','fraise');
  await letter.change('finish',{basket:['poire','fraise'],mimi:'data:image/png;base64,QQ=='});
  assert.equal(letter.hasNote(100),false);
  assert.equal(letter.hasNote(300),true);
  assert.equal(await letter.change('readNote'),true);
  assert.equal(createLetter({storage:saved}).hasNote(400),false);
});

test('dhikr satisfies hunger once per turn and preserves a real picnic snack from an older save', async()=>{
  const saved=storage();
  saved.setItem('care.appetite.v1',JSON.stringify({turn:3,hunger:80,at:95,fruit:'poire',companion:'chien-beagle'}));
  const options={storage:saved,now:()=>100};
  const care=createMimiCare(options);
  const oldSnack=care.lastSnack();
  assert.equal((await care.shareDhikr('inconnu',3)).status,'unavailable');
  const results=await Promise.all([care.shareDhikr('bismillah',3),care.shareDhikr('alhamdoulillah',3)]);
  assert.deepEqual(results.map(r=>r.status).sort(),['changed','fed']);
  assert.ok(care.state().fullness>20);
  assert.equal((await care.shareDhikr('alhamdoulillah',4)).status,'fed');
  assert.equal((await care.shareDhikr('subhanallah',5)).status,'full');
  assert.equal(care.state().mealTurn,5);
  assert.deepEqual(createMimiCare(options).lastSnack(),oldSnack);
  assert.equal(care.state().lastReviewedAt,null);
});
