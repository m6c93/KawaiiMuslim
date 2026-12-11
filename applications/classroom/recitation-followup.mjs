import {assignReview,emptyTree,validate} from './model.mjs';

export function feedbackFor(student,item){
 return student.trees?.[item.surah]?.recitationReviews?.find(review=>review.recordingId===item.id);
}

const time=value=>Date.parse(value)||0;
const sameRange=(a,b)=>a.from===b.from&&a.to===b.to;

// Teacher decisions belong to a recording. The assigned passage can change
// independently while a teacher is listening to an earlier recording.
export function reviewRecording(student,item,total,{decision,note='',audioId='',teacher,at=new Date().toISOString()}){
 if(!['validate','revise'].includes(decision))throw Error('Choisissez une réponse.');
 if(!Number.isInteger(total)||total<1||!Number.isInteger(item.from)||!Number.isInteger(item.to)||item.from<1||item.from>item.to||item.to>total)throw Error('Ces versets ne sont pas valides.');
 if(feedbackFor(student,item))throw Error('Ce retour a déjà été enregistré.');
 const trees=student.trees??={};
 const tree=trees[item.surah]??=emptyTree();
 const assignment=tree.assignment;
 const preserve=assignment&&(!sameRange(item,assignment)||time(assignment.at)>time(item.at));
 const priorReview=tree.review;
 if(decision==='validate'){
  validate(tree,item.from,item.to,total,teacher,at);
  if(preserve){tree.assignment=assignment;tree.review=priorReview}
 }else if(!preserve){
  assignReview(tree,item.from,item.to,total,teacher,note,at);
 }
 const review={recordingId:item.id,decision,note,audioId,teacher,at};
 (tree.recitationReviews??=[]).push(review);
 item.listenedAt||=at;
 return review;
}

export function gardenRecording(student,task,explicit,seen){
 const items=(student.submissions||[]).slice().reverse().sort((a,b)=>time(b.at)-time(a.at));
 const assignment=task&&student.trees?.[task.id]?.assignment;
 const matching=assignment&&items.find(item=>item.surah===task.id&&sameRange(item,assignment));
 const relevant=matching&&(time(matching.at)>=time(assignment.at)||time(feedbackFor(student,matching)?.at)>=time(assignment.at));
 if(explicit&&assignment)return relevant?matching:null;
 const mostRecent=new Set();
 const unansweredView=items.filter(item=>{
  const key=[item.surah,item.from,item.to].join('/');
  if(mostRecent.has(key))return false;
  mostRecent.add(key);
  const review=feedbackFor(student,item);
  return review&&!seen(review);
 }).sort((a,b)=>time(feedbackFor(student,b).at)-time(feedbackFor(student,a).at))[0];
 const latest=items[0];
 const pending=latest&&!feedbackFor(student,latest)&&(!assignment||time(latest.at)>time(assignment.at))?latest:null;
 if(unansweredView&&time(feedbackFor(student,unansweredView).at)>=Math.max(relevant?time(matching.at):0,pending?time(pending.at):0))return unansweredView;
 if(pending&&(!relevant||time(pending.at)>time(matching.at)))return pending;
 return relevant?matching:null;
}

export function nextRecording(students,studentId){
 const waiting=students.flatMap(student=>(student.submissions||[]).filter(item=>!item.listenedAt&&!feedbackFor(student,item)).map(item=>({student,item})));
 waiting.sort((a,b)=>time(a.item.at)-time(b.item.at));
 return waiting.find(entry=>entry.student.id!==studentId)||waiting[0]||null;
}
