import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyTree} from '../applications/classroom/model.mjs';
import {feedbackFor, gardenRecording, nextRecording, reviewRecording} from '../applications/classroom/recitation-followup.mjs';

const day=n=>new Date(Date.UTC(2026,0,n)).toISOString();
const recording=(id,from,to,n)=>({id,surah:1,from,to,at:day(n)});
const pupil=()=>({id:'student',trees:{1:emptyTree()},submissions:[]});
const unseen=()=>false;
const task={id:1};
const assign=(tree,from,to,n)=>{tree.assignment={from,to,at:day(n)}};
const decide=(s,item,decision,n)=>reviewRecording(s,item,7,{decision,note:'Consigne',audioId:'fichier',teacher:'Enseignante',at:day(n)});

test('valider les versets du fichier conserve tout autre travail et empêche un double retour',()=>{
 const s=pupil(),t=s.trees[1],r=recording('a',2,3,2);
 assign(t,4,5,3);t.review=true;
 const review=decide(s,r,'validate',4);
 assert.deepEqual(t.verses,[2,3]);
 assert.equal(t.assignment.from,4);assert.equal(t.review,true);
 assert.equal(r.listenedAt,day(4));assert.equal(feedbackFor(s,r),review);assert.equal(review.audioId,'fichier');
 assert.throws(()=>decide(s,r,'revise',5));assert.equal(t.recitationReviews.length,1);
});

test('redemander un passage exact sans faire grandir l’arbre, y compris si l’arbre est neuf',()=>{
 const s={id:'legacy'},r=recording('a',2,4,2);
 decide(s,r,'revise',3);
 assert.deepEqual(s.trees[1].verses,[]);assert.equal(s.trees[1].assignment.to,4);
 assign(s.trees[1],1,2,4);
 decide(s,recording('b',2,4,3),'revise',5);
 assert.equal(s.trees[1].assignment.from,1);
 assert.throws(()=>decide(s,recording('c',1,8,2),'validate',6));
 assert.equal(s.trees[1].recitationReviews.length,2);
});

test('un nouvel envoi remplace le retour précédent sur le même passage',()=>{
 const s=pupil(),prior=recording('a',2,4,2),later=recording('b',2,4,5);
 s.submissions.push(prior);decide(s,prior,'revise',3);
 assert.equal(gardenRecording(s,task,false,unseen),prior);
 s.submissions.push(later);
 assert.equal(gardenRecording(s,task,false,unseen),later);
 assert.equal(gardenRecording(s,task,true,unseen),later);
});

test('un envoi libre est visible après retour, un choix explicite ou un nouveau devoir garde sa priorité',()=>{
 const s=pupil(),r=recording('a',2,3,3);s.submissions.push(r);
 assign(s.trees[1],4,5,2);
 assert.equal(gardenRecording(s,task,false,unseen),r);
 assert.equal(gardenRecording(s,task,true,unseen),null);
 assign(s.trees[1],4,5,4);
 assert.equal(gardenRecording(s,task,false,unseen),null);
});

test('un retour non lu reste accessible et le travail plus récent réapparaît après lecture',()=>{
 const s=pupil(),r=recording('a',2,3,2);s.submissions.push(r);
 decide(s,r,'validate',3);assign(s.trees[1],4,5,4);
 assert.equal(gardenRecording(s,task,false,unseen),r);
 assert.equal(gardenRecording(s,task,false,()=>true),null);
});

test('le passage suivant privilégie un autre élève avec un enregistrement à écouter',()=>{
 const s=pupil(),other={...pupil(),id:'other'};
 s.submissions.push(recording('a',1,1,1));
 const r=recording('b',2,2,2);other.submissions.push(r);
 assert.equal(nextRecording([s,other],s.id).item,r);
 decide(other,r,'validate',3);assert.equal(nextRecording([s,other],s.id).student,s);
 s.submissions[0].listenedAt=day(4);assert.equal(nextRecording([s,other],s.id),null);
});

test('le jardin montre l’envoi le plus récent puis revient au choix de sourate après lecture des retours',()=>{
 const s=pupil(),r=recording('a',2,3,2),free=recording('b',4,5,4);
 s.submissions.push(r,free);
 decide(s,r,'validate',3);
 assert.equal(gardenRecording(s,null,false,unseen),free);
 decide(s,free,'validate',5);
 assert.equal(gardenRecording(s,null,false,()=>true),null);
});
