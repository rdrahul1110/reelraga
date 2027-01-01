import {SYSTEM_PROMPT,createSession,modelInput} from './intake.mjs';
import {languageFixtures} from './language-fixtures.mjs';
import {languageBlock} from './language-prompt.mjs';
export {languageBlock};
const [version='v6',...ids]=process.argv.slice(2);
if(!['v5','v6'].includes(version))throw Error('Unknown version');
const data=languageFixtures.filter(f=>!ids.length||ids.includes(f.id)).map(({id,expected,target,...context})=>({input:{context:JSON.stringify(modelInput(createSession(context)))},expected,metadata:{case_id:id}}));
console.log(JSON.stringify({data:{data},task:{function_type:'llm',name:'Adaptive Intake '+version+' language stress',inline_prompt:{prompt:{type:'chat',messages:[{role:'system',content:SYSTEM_PROMPT+(version==='v6'?languageBlock:'')},{role:'user',content:'{{input.context}}'}]},options:{model:'openai/gpt-oss-120b',params:{temperature:0,max_completion_tokens:1500,response_format:{type:'json_object'}}}}},trial_count:1,max_concurrency:1,timeout:120000,scores:[]},null,2));
