import {dev} from './dev-fixtures.mjs';
import {createV8Session,questionInput8,QUESTION_V8} from './v8.mjs';
import {createSession,modelInput,SYSTEM_PROMPT} from '../adaptive-intake/intake.mjs';
import {languageBlock} from '../adaptive-intake/language-prompt.mjs';
const version=process.argv[2]||'v8';
const embedded=process.argv.slice(3);
const rows=dev.filter(r=>!embedded.length||embedded.includes(r.id)).map(r=>({id:r.id,context:version==='v8'?questionInput8(createV8Session(r.context)):modelInput(createSession({...r.context,about:r.context.profile_observations}))}));
const system=(version==='v8'?QUESTION_V8:SYSTEM_PROMPT+languageBlock)+'\nOffline batch: independently evaluate each input case id and context; never mix facts. Wrap each decision in {"cases":[{"id":"case ID","decision":{...}}]}. Each decision must follow the exact schema above. Return JSON only.';
const batchSize=3; const data=[];for(let i=0;i<rows.length;i+=batchSize){const a=rows.slice(i,i+batchSize);data.push({input:{batch:i/batchSize+1,context:JSON.stringify(a)},expected:{ids:a.map(x=>x.id)}})}
console.log(JSON.stringify({system,data}));
