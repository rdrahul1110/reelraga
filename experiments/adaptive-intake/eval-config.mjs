// Prints the reproducible offline Braintrust input and task configuration.
// Does not make network calls or use credentials. Run with Node.
import {SYSTEM_PROMPT, createSession, modelInput} from './intake.mjs';
import {fixtures} from './fixtures.mjs';
const selected = process.argv.slice(2);
const data = fixtures.filter(f=>!selected.length || selected.includes(f.id)).map(({id,expected,...context})=>({input:{context:JSON.stringify(modelInput(createSession(context)))},expected,metadata:{case_id:id}}));
console.log(JSON.stringify({
  data:{data},
  task:{function_type:"llm",name:"Adaptive Intake v4",inline_prompt:{
    prompt:{type:"chat",messages:[{role:"system",content:SYSTEM_PROMPT},{role:"user",content:"{{input.context}}"}]},
    options:{model:"openai/gpt-oss-120b",params:{temperature:0,max_completion_tokens:1500,response_format:{type:"json_object"}}}
  }},
  trial_count:1,max_concurrency:1,timeout:120000,scores:[]
},null,2));
