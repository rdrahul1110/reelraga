import test from 'node:test';
import assert from 'node:assert/strict';
import {MODEL,createV91Session,applyQuestion91,skipV9,writerHandoff9,submitV9Answer} from './v91.mjs';
import {run91} from './sequential.mjs';
import {stress} from './stress.mjs';
const pair=['exactly 8 seconds','exactly 30 seconds'];
const start=createV91Session(stress[1].input);
const ready={gate:'ready',incompatible:[],reply:'none',missing:'',question:'',reason:'complete',evidence:[]};
const conflict={...ready,gate:'conflict',incompatible:pair,evidence:pair,missing:'duration',question:'Should it last eight or thirty seconds?'};
for(const gate of ['ready','missing_fact']) test('blocks ignored identified contradiction: '+gate,()=>{
 const end=applyQuestion91(start,{...conflict,gate,evidence:[pair[0]],question:'What topic should the video cover?'});
 assert.equal(end.fallback,true);assert.equal(end.asked.length,0);assert.equal(writerHandoff9(end).needsConflictOmission,true);
});
test('conflict survives skip, real answer clears it',()=>{
 const a=applyQuestion91(start,conflict);
 assert.equal(a.status,'ask');assert.equal(writerHandoff9(skipV9(a)).needsConflictOmission,true);
 const end=applyQuestion91(submitV9Answer(a,'q1','8 seconds'),{...ready,reply:'informative'});
 assert.equal(end.unresolved,false);assert.equal(end.accepted[0].a,'8 seconds');
});
test('open alternatives are not incompatible',()=>{
 const p=['blue','green'];
 const s=applyQuestion91(createV91Session({thought:'Pick blue or green'}),{...conflict,incompatible:p,evidence:p});
 assert.equal(s.reason,'open_choice');assert.equal(s.unresolved,false);
});
test('missing pair cannot authorize a conflict question',()=>{
 assert.equal(applyQuestion91(start,{...conflict,incompatible:[]}).fallback,true);
});
test('unrelated question never receives a simulated answer by default',async()=>{
 const rows=[];
 await run91([stress[1]],async()=>({model:MODEL,raw:conflict}),r=>rows.push(r));
 assert.equal(rows.length,3);assert.ok(rows.every(r=>r.skip.needsConflictOmission));
});
test('three trials of a partial answer, narrower second question and terminal handoff',async()=>{
 const rows=[];
 const first={...ready,gate:'missing_fact',evidence:['both jars'],missing:'contents',question:'What did the jars contain?'};
 const second={...first,reply:'partial',evidence:['mint'],missing:'second filling',question:'What was in the second jar?'};
 await run91([stress[3]],async r=>{
   assert.equal(r.allowFallback,false);assert.equal(r.input.target,undefined);
   return {model:MODEL,raw:[first,second,{...ready,reply:'informative'}][r.input.asked_questions.length]};
 },r=>rows.push(r),r=>r.turn===1?'First was mint':'Tea');
 assert.equal(rows.length,9);
 for(const r of rows) {
   if(r.turn===2) assert.equal(r.skip.answers.length,1);
   if(r.turn===3) assert.equal(writerHandoff9(r.end).answers.length,2);
 }
});
test('decline stays private and no new question follows',async()=>{
 const rows=[];
 await run91([stress[1]],async()=>({model:MODEL,raw:conflict}),r=>rows.push(r),()=> 'skip');
 assert.equal(rows.filter(r=>r.local&&r.handoff.needsConflictOmission&&r.handoff.answers.length===0).length,3);
});
test('stress set balanced across languages and gates',()=>{
 for(const language of ['English','Hindi','Hinglish']) for(const gate of ['conflict','ready','missing_fact'])
 assert.equal(stress.filter(x=>x.input.language===language&&x.gate===gate).length,2);
});
test('transport error logged and treated as fallback',async()=>{
 const rows=[];
 await run91([stress[0]],async()=>{throw Error('private');},r=>rows.push(r));
 assert.equal(rows.filter(r=>r.error==='provider_error'&&r.fallback).length,3);
});
