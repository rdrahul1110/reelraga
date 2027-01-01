import fs from 'node:fs';
import {createSession,applyDecision} from './intake.mjs';
import {languageFixtures} from './language-fixtures.mjs';
const runs=JSON.parse(fs.readFileSync(new URL('./language-results.json',import.meta.url),'utf8'));
// Editorial assessment on observed questions (relevance, grounding, single detail, language/format, payoff).
// All completed questions passed all five except V5 l05, which failed language fidelity.
const reviewed={v5:{l01:true,l02:true,l03:true,l04:true,l05:false,l07:true,l09:true,l10:true},v6:{l01:true,l02:true,l03:true,l04:true,l05:true,l07:true,l09:true,l10:true}};
for(const [version,run] of Object.entries(runs)){
 const details=languageFixtures.map(f=>{
  const find=row=>JSON.parse(row.input.context).thought===f.thought;
  const first=run.first.find(find),retry=run.retry.find(find);
  const row=first?.error?retry:first;
  const output=row?.output;
  const valid=output?applyDecision(createSession(f),output):null;
  const completed=Boolean(output&&!row?.error);
  const decisionPass=completed&&!valid.fallback&&valid.status===f.expected;
  const pass=decisionPass&&(f.expected==='ready'||reviewed[version][f.id]===true);
  return {id:f.id,retried:!!first?.error,completed,decisionPass,pass,question:output?.question};
 });
 console.log(JSON.stringify({version,initialCompleted:run.first.filter(r=>!r.error&&r.output).length,completed:details.filter(r=>r.completed).length,decisionPass:details.filter(r=>r.decisionPass).length,strictPass:details.filter(r=>r.pass).length,details},null,2));
}
