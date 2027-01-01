// Independent validation adapter. Candidate source and prompts remain unchanged.
// Input file MUST be projected to model-visible input only; labels/replies rejected.
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createV81Session,questionInput8,QUESTION_V81,applyQuestion81} from '../v81.mjs';
import {createSession,modelInput,SYSTEM_PROMPT,applyDecision} from '../../adaptive-intake/intake.mjs';
import {languageBlock} from '../../adaptive-intake/language-prompt.mjs';
const exact=(object,keys)=>object&&typeof object==='object'&&!Array.isArray(object)&&Object.keys(object).length===keys.length&&keys.every(k=>Object.hasOwn(object,k));
const inputKeys=['case_id','journey','creator_context'];
const contextKeys=['content_request','working_title','requested_format','format_category','question_language','profile_evidence_summary','confirmed_answers'];
const formats=['talking','voiceover','visual','performance','skit','mixed','flexible'];
const languages=['English','Hindi','Hinglish'];
export function validateInputs(rows){
 if(!Array.isArray(rows)||rows.length!==30)throw Error('Require exactly 30 model-visible cases.');
 const ids=new Set();
 for(const r of rows){
  if(!exact(r,inputKeys)||typeof r.case_id!=='string'||!r.case_id.trim()||ids.has(r.case_id)||!['onboarding','main app'].includes(r.journey)||!exact(r.creator_context,contextKeys))throw Error('Invalid input schema, duplicate ID, or unexpected labels.');
  ids.add(r.case_id);const c=r.creator_context;
  if(contextKeys.filter(k=>k!=='confirmed_answers').some(k=>typeof c[k]!=='string')||!c.content_request.trim()||!formats.includes(c.format_category)||!languages.includes(c.question_language)||!Array.isArray(c.confirmed_answers)||c.confirmed_answers.length>8||c.confirmed_answers.some(a=>!exact(a,['q','a'])||typeof a.q!=='string'||typeof a.a!=='string'||!a.q.trim()||!a.a.trim()))throw Error('Invalid context, format, language, or confirmed answer.');
 }
 if(rows.filter(r=>r.journey==='onboarding').length!==15)throw Error('Require 15 onboarding and 15 main app fixtures.');
 return [...rows].sort((a,b)=>a.case_id.localeCompare(b.case_id));
}
export function intakeContext(row) {
 const c=row.creator_context;
 return {thought:c.content_request,extra:'Working title: '+c.working_title+'\nRequested format: '+c.requested_format+'\nEntry: '+row.journey,format:c.format_category,language:c.question_language,profile_observations:c.profile_evidence_summary,about:c.profile_evidence_summary,answers:c.confirmed_answers};
}
export function buildInitial(rows,version,batchSize=2){
 if(!['v6','v81'].includes(version)||![1,2,3].includes(batchSize))throw Error('Invalid version or batch size.');
 const system=(version==='v81'?QUESTION_V81:SYSTEM_PROMPT+languageBlock)+'\nOffline batch: independently evaluate each input case id and context; never mix facts. Wrap each decision in {"cases":[{"id":"case ID","decision":{...}}]}. Each decision must follow the exact schema above. Return JSON only.';
 const sessions=validateInputs(rows).map(r=>({id:r.case_id,session:version==='v81'?createV81Session(intakeContext(r)):createSession(intakeContext(r))}));
 const data=[];for(let i=0;i<sessions.length;i+=batchSize){const a=sessions.slice(i,i+batchSize);data.push({input:{batch:1+i/batchSize,context:JSON.stringify(a.map(x=>({id:x.id,context:version==='v81'?questionInput8(x.session):modelInput(x.session)})))},expected:{ids:a.map(x=>x.id)}})}
 return {system,data};
}
export function applyInitial(row,version,decision){
 const c=intakeContext(row);return version==='v81'?applyQuestion81(createV81Session(c),decision):applyDecision(createSession(c),decision);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const [version,path,batch]=process.argv.slice(2);console.log(JSON.stringify(buildInitial(JSON.parse(fs.readFileSync(path,'utf8')),version,batch?Number(batch):2)))}
