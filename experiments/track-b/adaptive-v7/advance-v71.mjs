import fs from 'node:fs';import {scenarios} from './scenarios.mjs';import {createV71Session,applyV71Decision,submitV7Answer,skipV7,writerHandoffV7} from './v71.mjs';
const stage=Number(process.argv[2]),file=process.argv[3],editorial=JSON.parse(fs.readFileSync(process.argv[4]));
const path=new URL('./sessions-v71.json',import.meta.url);
const cases=stage===1?scenarios.map(c=>({id:c.id,session:createV71Session(c.context),events:[],turn:0,stopped:false})):JSON.parse(fs.readFileSync(path));
const by=new Map();
for(const r of JSON.parse(fs.readFileSync(file)))if(!r.error)for(const c of r.output?.cases??[])by.set(c.id,c.decision);
for(const x of cases){
 if(x.session.status!=='review'||x.stopped)continue;
 const spec=scenarios.find(c=>c.id===x.id), raw=by.get(x.id),e=editorial[x.id];
 if(!raw||!e){x.stopped=true;x.events.push({stage,error:'missing decision or editorial'});continue;}
 const before=x.session, expected=stage===1?spec.initial:spec.turns[x.turn-1]?.expected;
 const expectedReply=stage===1?'none':spec.turns[x.turn-1]?.replyState;
 x.session=applyV71Decision(before,raw);
 const normalized=x.session.normalizations??[];const effectiveReply=stage===1?'none':normalized.includes('explicit_correction_marker')&&raw.reply_state==='informative'?'correction':raw.reply_state; const correct=x.session.status===expected&&!x.session.fallback&&effectiveReply===expectedReply&&e.pass;
 x.events.push({stage,expected,expectedReply,raw,guardStatus:x.session.status,fallback:x.session.fallback,normalizations:x.session.normalizations,reason:e.reason,pass:correct});
 if(x.session.status!=='ask')continue;
 // Simulate only relevant ask matching actual hidden response; don't answer an unrelated or unnecessary question.
 if(!e.answerable||!spec.turns[x.turn]){x.session=skipV7(x.session);x.stopped=true;x.events.push({stage,action:'skip_unexpected_question'});continue;}
 const t=spec.turns[x.turn++];
 x.session=t.action==='skip'?skipV7(x.session):submitV7Answer(x.session,x.session.pending.id,t.reply);
 x.events.push({stage,action:t.action??'answer',reply:t.reply??null,after:x.session.status,deterministic:t.deterministic??false,pass:t.deterministic?x.session.status===t.expected&&!x.session.fallback:undefined});
}
fs.writeFileSync(path,JSON.stringify(cases,null,2));
console.log(JSON.stringify(cases.map(x=>({id:x.id,status:x.session.status,questions:x.session.asked.length,accepted:x.session.accepted.length,rejected:x.session.rejected.length,events:x.events.map(e=>({stage:e.stage,pass:e.pass,action:e.action,fallback:e.fallback,reason:e.reason})),mode:writerHandoffV7(x.session)?.mode})),null,2));
