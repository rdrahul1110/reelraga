// Offline scoring of exported synthetic experiment root rows.
// Editorial judgments are recorded separately; exact status is not enough.
import fs from 'node:fs';
import {createSession,applyDecision} from './intake.mjs';
import {qualityFixtures} from './quality-fixtures.mjs';
const rubricKeys=['relevance','grounding','single_detail','language_format','payoff'];
export function qualityReport(rows, judgments, split, selectedIds=[]) {
  const fixtures=qualityFixtures.filter(f=>f.split===split&&(!selectedIds.length||selectedIds.includes(f.id)));
  if(!fixtures.length) throw Error("No selected cases");
  const results=fixtures.map(f=>{
    const matches=rows.filter(r=>{try{return JSON.parse(r.input.context).thought===f.thought}catch{return false}});
    if(matches.length!==1 || matches[0].error || matches[0].output==null) return {id:f.id,expected:f.expected,completed:false,pass:false,error:matches.length!==1?'Missing or duplicate result':'Provider error'};
    const row=matches[0]; let raw;
    try {raw=typeof row.output==='string'?JSON.parse(row.output):row.output;} catch {return {id:f.id,expected:f.expected,completed:true,pass:false,error:'Invalid model JSON'};}
    const decision=applyDecision(createSession(f),raw);
    const match=raw?.status===f.expected;
    const guardMatch=!decision.fallback&&decision.status===f.expected;
    const judgment=judgments[f.id];
    // Assess raw questions separately; overall pass also requires guard acceptance.
    const assessed=raw?.status==='ask'&&rubricKeys.every(k=>typeof judgment?.[k]==='boolean');
    const questionPass=assessed&&rubricKeys.every(k=>judgment[k]);
    const pass=match&&guardMatch&&(f.expected==='ready'||questionPass);
    return {id:f.id,expected:f.expected,completed:true,raw:raw?.status,shown:decision.status,question:raw?.question||'',fallback:decision.fallback,match,guardMatch,assessed,questionPass,pass,notes:judgment?.notes||''};
  });
  return {total:results.length,completed:results.filter(x=>x.completed).length,rawMatches:results.filter(x=>x.match).length,guardMatches:results.filter(x=>x.guardMatch).length,questionAssessed:results.filter(x=>x.assessed).length,questionPasses:results.filter(x=>x.questionPass).length,overallPasses:results.filter(x=>x.pass).length,results};
}
if(process.argv[1]?.endsWith('quality-score.mjs')){
  const [rowsPath,judgmentPath,split,...ids]=process.argv.slice(2);
  const parsed=JSON.parse(fs.readFileSync(rowsPath,'utf8'));
  console.log(JSON.stringify(qualityReport(Array.isArray(parsed)?parsed:parsed.data,JSON.parse(fs.readFileSync(judgmentPath,'utf8')),split,ids),null,2));
}
