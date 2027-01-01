import test from 'node:test';
import assert from 'node:assert/strict';
import {applyQuestion9 as apply,createV9Session as create,submitV9Answer as answer,
  skipV9,writerHandoff9,MODEL} from './v9.mjs';
import {cases} from './development.mjs';
import {runInitial} from './runner.mjs';
const ready={gate:'ready',reply:'none',question:'',missing:'',evidence:[],reason:'complete'};
const ask=(question,span='print')=>({...ready,gate:'missing_fact',question,missing:'visible change',evidence:[span]});
const state=create({thought:'Cotton aur linen print ka farak',language:'Hinglish'});
for(const [lang,q,pass] of [
  ['Hinglish','Cotton aur linen mein kya difference hai?',true],
  ['Hinglish','X aur Y mein kya difference hai?',true],
  ['Hinglish','Dono print mein kya farak tha?',true],
  ['Hinglish','Kya hua aur kyun hua?',false],
  ['Hinglish','Kaunsa print liya aur price kya tha?',false],
  ['Hinglish','Aapne kya liya? Kyun?',false],
  ['Hindi','लाल और हरे में क्या अंतर था?',true],
  ['Hindi','क्या बदला और क्यों बदला?',false],
  ['English','What changed between A and B?',true],
  ['English','What changed and how did you notice?',false],
  ['English','Did you stay and what happened next?',false],
  ['English','What changed and did you stay?',false]
]) test(q,()=>assert.equal(apply(create({thought:'print',language:lang}),ask(q)).status,pass?'ask':'ready'));
test('open choice uses missing fact, unsupported conflict fails',()=>{
  const s=create({thought:'Reveal which glaze I picked'});
  const d=ask('Which glaze did you pick?','which glaze');
  assert.equal(apply(s,d).pending.slot,'specific_detail');
  assert.equal(apply(s,{...d,gate:'conflict'}).fallback,true);
});
test('two conflicting requirements and skip',()=>{
  const s=create({thought:'Must be silent. Must have narration.'});
  const a=apply(s,{...ask('Should the video be silent or narrated?'),gate:'conflict',evidence:['Must be silent','Must have narration']});
  assert.equal(a.status,'ask');
  assert.equal(writerHandoff9(skipV9(a)).needsConflictOmission,true);
});
const first=apply(state,ask('Print mein kya farak tha?'));
test('decline and skip cannot add facts',()=>{
  for(const s of [skipV9(first),answer(first,'q1','skip'),apply(answer(first,'q1','Private hai'),{...ready,reply:'declined'})]){
    assert.equal(s.status,'ready');assert.deepEqual(writerHandoff9(s).answers,[]);
  }
});
test('partial fact survives narrower question and two-question limit',()=>{
  const partial=answer(first,'q1','Cotton dark tha');
  const next=apply(partial,{...ask('Linen ka shade kya tha?','Cotton dark tha'),missing:'linen shade',reply:'partial'});
  assert.equal(next.status,'ask');
  assert.equal(writerHandoff9(skipV9(next)).answers[0].a,'Cotton dark tha');
  const end=apply(answer(next,'q2','Light tha'),{...ask('Aur kya tha?'),reply:'informative'});
  assert.equal(end.status,'ready');assert.equal(end.asked.length,2);assert.equal(end.accepted.length,2);
});
test('repeat after vague answer blocked',()=>assert.equal(apply(answer(first,'q1','Umm'),{...ask(first.pending.question),reply:'vague'}).fallback,true));
test('unverified evidence blocked',()=>assert.equal(apply(state,ask('Print kaisa tha?','absent')).fallback,true));
test('invalid response conservative',()=>assert.equal(apply(state,'{').fallback,true));
test('balanced cases and three independent requests per candidate with labels withheld',async()=>{
  for(const lang of ['English','Hindi','Hinglish']) for(const target of ['ask','ready'])
    assert.equal(cases.filter(c=>c.input.language===lang&&c.expected===target).length,4);
  const rows=[];
  const totals=await runInitial(cases,async r=>{
    assert.equal(r.model,MODEL);assert.equal(r.allowFallback,false);assert.equal('expected' in r.input,false);
    assert.deepEqual(r.generationConfig,{temperature:0,maxOutputTokens:6000,responseMimeType:'application/json',thinkingConfig:{thinkingLevel:'medium'}});
    return {model:MODEL,raw:ready};
  },row=>rows.push(row));
  assert.equal(rows.length,72);assert.equal(totals.v9.ready,72);
});
test('three frozen-comparison adapters distinguish errors from decisions',async()=>{
  const totals=await runInitial(cases.slice(0,1),async()=>({model:MODEL,raw:'{'}),()=>{},['v6','v81','v9']);
  for(const t of Object.values(totals)){assert.equal(t.errors,3);assert.equal(t.fallbacks,3);assert.equal(t.ready,0);}
});
test('wrong provider model stops run',async()=>assert.rejects(runInitial(cases,async()=>({model:'other',raw:ready}),()=>{}),/model_mismatch/));
test('two quoted alternatives alone cannot trigger conflict',()=>{
  const s=create({thought:'I picked red or gold'});
  const end=apply(s,{...ask('Which did you pick?'),gate:'conflict',evidence:['red','gold']});
  assert.equal(end.reason,'open_choice');assert.equal(end.unresolved,false);
});
test('two yes/no questions blocked',()=>assert.equal(apply(create({thought:'print'}),ask('Did you print it and did you sell it?')).reason,'compound'));
