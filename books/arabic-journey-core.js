(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.KMArabicJourney=api})(typeof window!=='undefined'?window:globalThis,function(){'use strict';
const LETTERS=[['ا','Alif'],['ب','Bâ'],['ت','Tâ'],['ث','Thâ'],['ج','Jîm'],['ح','Ḥâ'],['خ','Khâ'],['د','Dâl'],['ذ','Dhâl'],['ر','Râ'],['ز','Zây'],['س','Sîn'],['ش','Shîn'],['ص','Ṣâd'],['ض','Ḍâd'],['ط','Ṭâ'],['ظ','Ẓâ'],['ع','‘Ayn'],['غ','Ghayn'],['ف','Fâ'],['ق','Qâf'],['ك','Kâf'],['ل','Lâm'],['م','Mîm'],['ن','Nûn'],['ه','Hâ'],['و','Wâw'],['ي','Yâ']];
// Repères pour les formes isolées utilisées dans cet atelier.
const SHAPE_CUES=[
  'Un seul trait debout.',
  'Un point sous la lettre.',
  'Deux points au-dessus de la lettre.',
  'Trois points au-dessus de la lettre.',
  'Un point au creux de la grande courbe.',
  'Une grande courbe ouverte, sans point.',
  'Un point au-dessus de la grande courbe.',
  'Un petit coude, sans point.',
  'Un petit coude avec un point au-dessus.',
  'Un trait qui descend en courbe, sans point.',
  'Une courbe qui descend avec un point au-dessus.',
  'Trois petites dents avant la grande courbe.',
  'Trois petites dents et trois points au-dessus.',
  'Une boucle allongée avant la grande courbe.',
  'Une boucle allongée avec un point au-dessus.',
  'Un grand trait debout au-dessus de la boucle.',
  'Le grand trait et la boucle portent un point au-dessus.',
  'Une petite courbe ouverte au-dessus de la grande.',
  'Deux courbes et un point au-dessus.',
  'Un point au-dessus de la petite boucle.',
  'Deux points au-dessus de la petite boucle.',
  'Un petit signe à l’intérieur de la grande forme.',
  'Un grand trait debout qui se termine en courbe.',
  'Une petite tête arrondie et un trait qui descend.',
  'Une grande courbe avec un point au-dessus.',
  'Une petite boucle fermée, sans point.',
  'Une petite boucle avec une queue qui descend.',
  'Deux points sous la lettre.'
];
const STEPS=['Je découvre','Je distingue','Je trace','Je colorie','De mémoire'];
const FAMILIES=[[1,2,3],[4,5,6],[7,8],[9,10],[11,12],[13,14],[15,16],[17,18],[19,20],[0,22],[24,27],[23,25,26]];
function siblings(i,limit){
  const family=FAMILIES.find(group=>group.includes(i))||[];
  return family.filter(index=>index!==i && index<limit);
}
function writtenCount(state,limit){
  let count=0;
  for(let i=0;i<limit;i++)if(state.letters[i]?.memoryAt)count++;
  return count;
}
function nextWriter(state,limit,after=-1){
  for(let offset=1;offset<=limit;offset++){
    const i=(after+offset)%limit;
    if(!state.letters[i]?.memoryAt)return i;
  }
  return (after+1)%limit;
}
function fresh(){return {version:2,letters:{},resume:null,sessions:0}}
function parseState(raw,limit){let saved;try{saved=JSON.parse(raw)}catch{}const state=fresh();if(!saved||saved.version!==2)return state;state.sessions=Math.max(0,Number(saved.sessions)||0);for(let i=0;i<limit;i++){const item=saved.letters?.[i];if(!item)continue;state.letters[i]={seen:!!item.seen,memoryAt:typeof item.memoryAt==='string'?item.memoryAt:'',guidedAt:typeof item.guidedAt==='string'?item.guidedAt:'',writingReview:!!item.writingReview,listen:!!item.listen,visual:!!item.visual,write:!!item.write,color:!!item.color,firstLearned:typeof item.firstLearned==='string'?item.firstLearned:(item.listen?item.lastAt||'':''),nextReview:typeof item.nextReview==='string'?item.nextReview:'',confusions:item.confusions&&typeof item.confusions==='object'?item.confusions:{},manualReview:!!item.manualReview,pendingReview:!!item.pendingReview,writeSource:item.writeSource==='paper'?'paper':'screen',colorSource:item.colorSource==='paper'?'paper':'screen',checks:(Array.isArray(item.checks)?item.checks:[]).filter(c=>c&&[1,4].includes(c.stage)&&typeof c.assisted==='boolean').slice(-30),sessions:Math.max(0,Number(item.sessions)||0),lastAt:typeof item.lastAt==='string'?item.lastAt:''}}const r=saved.resume;if(r&&Number.isInteger(r.letter)&&r.letter>=0&&r.letter<limit&&Number.isInteger(r.step)&&r.step>=0&&r.step<=5)state.resume={letter:r.letter,step:r.step,assisted:!!r.assisted};const run=r?.review;if(state.resume&&run&&Array.isArray(run.queue)&&run.queue.length<=2&&run.queue.every(i=>Number.isInteger(i)&&i>=0&&i<limit)&&Number.isInteger(run.index)&&run.index>=0&&run.index<run.queue.length&&Number.isInteger(run.focus)&&run.focus>=0&&run.focus<limit)state.resume.review={queue:run.queue,index:run.index,focus:run.focus,assisted:!!run.assisted};return state}
function letterState(state,i){return state.letters[i]||(state.letters[i]={seen:false,listen:false,write:false,color:false,manualReview:false,checks:[],sessions:0,lastAt:''})}
function recordCheck(state,i,stage,assisted,date){const item=letterState(state,i);item.checks.push({stage,assisted:!!assisted,date});item.checks=item.checks.slice(-30);item.lastAt=date}
function needsReview(item){if(!item)return false;return !!item.writingReview||!!item.manualReview||!!item.pendingReview||!!item.checks?.at(-1)?.assisted}
function recognized(item){const last=item?.checks?.at(-1);return !!last&&!last.assisted}
function suggestion(state,limit){for(let i=0;i<limit;i++)if(needsReview(state.letters[i]))return i;for(let i=0;i<limit;i++)if(!state.letters[i]?.sessions)return i;return state.resume?.letter??0}
function stats(state,limit){let discovered=0,independent=0,review=0;for(let i=0;i<limit;i++){const item=state.letters[i];if(item?.listen||item?.visual||item?.guidedAt||item?.memoryAt)discovered++;if(recognized(item))independent++;if(needsReview(item))review++}return {discovered,independent,review}}
function choices(target,limit,shuffle){let pool=Array.from({length:limit},(_,i)=>i).filter(i=>i!==target);if(target===1&&limit>2)pool=[2,...pool.filter(i=>i!==2)];else if(target===2&&limit>1)pool=[1,...pool.filter(i=>i!==1)];else pool=shuffle(pool);return shuffle([target,...pool.slice(0,Math.min(2,limit-1))])}
// Scheduling is an app rule, not a claim of scientifically certified mastery.
function dayKey(value){const d=new Date(value);if(!Number.isFinite(d.getTime()))return '';return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function addDays(value,days){const d=new Date(value);d.setDate(d.getDate()+days);return dayKey(d)}
function confirmed(item){if(!item||needsReview(item))return false;const days=new Set();for(const c of [...(item.checks||[])].reverse()){if(c.kind!=='review')continue;if(c.assisted)break;if(dayKey(c.date)>dayKey(item.firstLearned))days.add(dayKey(c.date))}return days.size>=2}
function recordProbe(state,i,assisted,now){const entry=letterState(state,i),today=dayKey(now);const existing=entry.checks.find(c=>c.kind==='review'&&dayKey(c.date)===today);if(existing){existing.assisted=existing.assisted||!!assisted;existing.date=now}else entry.checks.push({stage:4,kind:'review',assisted:!!assisted,date:now});entry.checks=entry.checks.slice(-30);entry.lastAt=now;entry.pendingReview=false;const successDays=new Set(entry.checks.filter(c=>c.kind==='review'&&!c.assisted).map(c=>dayKey(c.date))).size;entry.nextReview=addDays(now,assisted?1:successDays<=1?3:7)}
function markLesson(state,i,now){const entry=letterState(state,i);if(!entry.firstLearned)entry.firstLearned=now;if(!entry.nextReview||entry.nextReview<=dayKey(now))entry.nextReview=addDays(now,1)}
function planSession(state,limit,now){const today=dayKey(now),due=[];for(let i=0;i<limit;i++){const e=state.letters[i];if((e?.listen||e?.visual)&&(needsReview(e)||!(e.nextReview>today))&&(!e.firstLearned||dayKey(e.firstLearned)<today)&&!e.checks?.some(c=>c.kind==='review'&&dayKey(c.date)===today))due.push(i)}due.sort((a,b)=>Number(needsReview(state.letters[b]))-Number(needsReview(state.letters[a]))||(state.letters[a].nextReview||'').localeCompare(state.letters[b].nextReview||''));const weak=Array.from({length:limit},(_,i)=>i).find(i=>needsReview(state.letters[i]));const fresh=Array.from({length:limit},(_,i)=>i).find(i=>!state.letters[i]?.sessions);return {reviews:due.slice(0,2),focus:weak??fresh??due[0]??state.resume?.letter??0}}
function recognitionChoices(state,target,limit,shuffle){const entry=state.letters[target],last=entry?.checks?.at(-1);const count=needsReview(entry)||!last?2:3;const confused=Object.entries(entry?.confusions||{}).filter(([i])=>Number(i)!==target&&Number(i)>=0&&Number(i)<limit).sort((a,b)=>b[1]-a[1]).map(([i])=>Number(i));const learned=Array.from({length:limit},(_,i)=>i).filter(i=>i!==target&&(state.letters[i]?.listen||state.letters[i]?.visual));const ordered=[...new Set([...confused,...shuffle(siblings(target,limit)),...shuffle(learned),...choices(target,limit,shuffle).filter(i=>i!==target)])];return shuffle([target,...ordered.slice(0,Math.min(count-1,limit-1))])}
function recordConfusion(state,target,chosen){const e=letterState(state,target);e.confusions=e.confusions||{};e.confusions[chosen]=Math.min(100,(Number(e.confusions[chosen])||0)+1)}
function reviewStats(state,limit){let confirmedCount=0;for(let i=0;i<limit;i++)if(confirmed(state.letters[i]))confirmedCount++;return {confirmed:confirmedCount}}
// Find a closed region in the original line art. Existing paint is deliberately
// excluded from the boundary mask, so recolouring does not create tiny islands.
function closedRegion(mask,width,height,startX,startY){const x=Math.floor(startX),y=Math.floor(startY);if(x<0||y<0||x>=width||y>=height)return null;const start=y*width+x;if(mask[start])return null;const visited=new Uint8Array(width*height),queue=new Int32Array(width*height);let head=0,tail=1,edge=false;queue[0]=start;visited[start]=1;while(head<tail){const p=queue[head++],px=p%width,py=Math.floor(p/width);if(px===0||py===0||px===width-1||py===height-1)edge=true;for(const n of [px>0?p-1:-1,px<width-1?p+1:-1,py>0?p-width:-1,py<height-1?p+width:-1])if(n>=0&&!visited[n]&&!mask[n]){visited[n]=1;queue[tail++]=n}}return edge?null:queue.slice(0,tail)}
return {LETTERS,SHAPE_CUES,STEPS,siblings,nextWriter,writtenCount,fresh,parseState,letterState,recordCheck,needsReview,recognized,suggestion,stats,choices,dayKey,addDays,confirmed,recordProbe,markLesson,planSession,recognitionChoices,recordConfusion,reviewStats,closedRegion};
});
