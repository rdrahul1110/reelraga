import fs from 'node:fs';
import { initial } from './config.mjs';
import { SYSTEM_PROMPT, createSession, modelInput } from '../adaptive-intake/intake.mjs';
import { languageBlock } from '../adaptive-intake/language-prompt.mjs';
import { questionInput72 } from './v72.mjs';
export const initial6=initial.map(r=>{const x=questionInput72(r.session);return {id:r.id,session:createSession({thought:x.thought,extra:x.extra,about:x.profile_observations,format:x.format,language:x.language,niche:x.niche})}});
const system=SYSTEM_PROMPT+languageBlock+'\nOffline batch: process independent cases one by one, returning exactly {"cases":[{"id":"case ID","decision":{...}}]}. Do not mix context between cases. Each decision uses the exact schema specified above; never output expected labels or scripts.';
const data=[];for(let i=0;i<initial6.length;i+=3){const a=initial6.slice(i,i+3);data.push({input:{batch:i/3+1,context:JSON.stringify(a.map(r=>({id:r.id,context:modelInput(r.session)})))},expected:{ids:a.map(r=>r.id)}})}
if(process.argv[1]?.endsWith('v6-compare-config.mjs'))console.log(JSON.stringify({system,data}));
