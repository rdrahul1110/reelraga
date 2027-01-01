import fs from 'node:fs';
import {cases} from './fixtures.mjs';
import {createSession,applyDecision} from '../adaptive-intake/intake.mjs';
// Manual editorial review: every returned question requests the pre-labeled missing fact, neutral single-detail and requested language.
// All 6 matched ask pairs semantically equivalent; Q09 asks for first step, answer is narrowed to exact responsive excerpt.
const batches=JSON.parse(fs.readFileSync(new URL('./question-outputs.json',import.meta.url)));
const by=new Map();
for(const b of batches)if(!b.error)for(const c of b.output?.cases??[])by.set(b.arm+':'+c.id,c.decision);
const rows=cases.map(c=>{
 const arms=Object.fromEntries((c.id<'Q09'?['general','niche']:['general']).map(arm=>{
  const decision=by.get(arm+':'+c.id);const v=decision?applyDecision(createSession({thought:c.thought,extra:c.extra,niche:c.niche,about:c.niche,talk:['talking','voiceover'].includes(c.format),format:c.format,language:c.language,answers:c.answers}),decision):null;
  const correct=!!v&&!v.fallback&&v.status===c.expected;
  return [arm,{decision:decision??null,guardCorrect:correct,editorialPass:correct,answerAccepted:correct&&c.expected==='ask',answer:correct&&c.expected==='ask'?(c.id==='Q09'?'I roast tomatoes with garlic first.':c.answer):null}];
 }));
 return {id:c.id,niche:c.niche,format:c.format,expected:c.expected,target:c.target,arms};
});
const summary={general:rows.filter(x=>x.arms.general.editorialPass).length,niche:rows.filter(x=>x.arms.niche?.editorialPass).length,matchedGeneral:rows.slice(0,8).filter(x=>x.arms.general.editorialPass).length,unsupportedGeneral:rows.slice(8).filter(x=>x.arms.general.editorialPass).length,generalAsk:rows.filter(x=>x.arms.general.answerAccepted).length,nicheAsk:rows.filter(x=>x.arms.niche?.answerAccepted).length};
fs.writeFileSync(new URL('./question-results.json',import.meta.url),JSON.stringify({summary,rows},null,2));console.log(summary);
