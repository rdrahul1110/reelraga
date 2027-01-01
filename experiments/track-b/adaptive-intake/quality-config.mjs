import {SYSTEM_PROMPT,SYSTEM_PROMPT_V3,SYSTEM_PROMPT_V4,createSession,modelInput} from './intake.mjs';
import {qualityFixtures} from './quality-fixtures.mjs';
const [split='development',version='v5',...ids]=process.argv.slice(2);
if(!['v3','v4','v5'].includes(version)) throw Error('Unknown version');
const prompt=version==='v3'?SYSTEM_PROMPT_V3:version==='v4'?SYSTEM_PROMPT_V4:SYSTEM_PROMPT;
const chosen=qualityFixtures.filter(f=>f.split===split&&(!ids.length||ids.includes(f.id)));
if(!chosen.length) throw Error('No selected cases');
const data=chosen.map(({id,expected,target,avoid,split,...context})=>({input:{context:JSON.stringify(modelInput(createSession(context)))},expected,metadata:{case_id:id}}));
console.log(JSON.stringify({data:{data},task:{function_type:'llm',name:'Adaptive Intake '+version,inline_prompt:{prompt:{type:'chat',messages:[{role:'system',content:prompt},{role:'user',content:'{{input.context}}'}]},options:{model:'openai/gpt-oss-120b',params:{temperature:0,max_completion_tokens:1500,response_format:{type:'json_object'}}}}},trial_count:1,max_concurrency:1,timeout:120000,scores:[]},null,2));
