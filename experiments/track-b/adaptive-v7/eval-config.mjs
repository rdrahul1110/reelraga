import fs from 'node:fs';import {scenarios} from './scenarios.mjs';import {createV7Session,v7Input,SYSTEM_V7} from './v7.mjs';
export const system=SYSTEM_V7+'\nOffline batch: independently evaluate each input case id and context, never mix facts. Wrap each decision in {"cases":[{"id":"case ID","decision":{"status":"...","reply_state":"...","slot":"...","missing_detail":"...","question":"...","reason":"..."}}]}. Return JSON only.';
const stage=process.argv[2]??'initial';
const sessions=stage==='initial'?scenarios.map(c=>({id:c.id,session:createV7Session(c.context)})):JSON.parse(fs.readFileSync(new URL('./sessions.json',import.meta.url))).filter(x=>x.session.status==='review'&&!x.stopped);
const data=Array.from({length:Math.ceil(sessions.length/3)},(_,i)=>({input:{batch:i+1,context:JSON.stringify(sessions.slice(i*3,i*3+3).map(({id,session})=>({id,context:v7Input(session)})))},expected:{ids:sessions.slice(i*3,i*3+3).map(x=>x.id)}}));
console.log(JSON.stringify({system,data}));
