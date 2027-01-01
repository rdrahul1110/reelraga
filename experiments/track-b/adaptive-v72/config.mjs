import fs from 'node:fs';import {createV72Session,questionInput72,replyInput72,QUESTION_PROMPT,REPLY_PROMPT} from './v72.mjs';
const inputs=JSON.parse(fs.readFileSync(new URL('./trackc-inputs.json',import.meta.url))).sort((a,b)=>a.case_id.localeCompare(b.case_id));
export function formatFromText(v){
 const x=v.toLowerCase();
 if(/modality unresolved|text or voice|voice or captions/.test(x))return 'flexible';
 if(/spoken setup then|speech then/.test(x))return 'mixed';
 if(/silent|no voice|no text or dialogue|caption-only|captioned montage|still-image|ambient montage/.test(x))return 'visual';
 if(/vocal-only|guitar audio only|instrumental/.test(x))return 'performance';
 if(/voiceover|audio diary/.test(x))return 'voiceover';
 if(/sketch/.test(x))return 'skit';
 return 'talking';
}
export const initial=inputs.map(r=>({id:r.case_id,journey:r.journey,session:createV72Session({thought:r.creator_context.content_request,extra:'Working title: '+r.creator_context.working_title+'\nRequested format: '+r.creator_context.requested_format+'\nEntry: '+r.journey,format:formatFromText(r.creator_context.requested_format),language:r.creator_context.requested_language.startsWith('Not specified')?'English':r.creator_context.requested_language,profile_observations:r.creator_context.profile_evidence_summary})}));
const stage=process.argv[2]??'initial';
const sessions=stage==='initial'?initial:JSON.parse(fs.readFileSync(new URL('./sessions.json',import.meta.url))).filter(x=>x.session.status==='review'&&!x.stopped&&(stage==='reply'?x.session.latestReply&&!x.session.replyAssessment:!!x.session.replyAssessment));
const base=stage==='reply'?REPLY_PROMPT:QUESTION_PROMPT;
const system=base+'\nOffline batch: process independent cases one by one, returning exactly {"cases":[{"id":"case ID","decision":{...}}]}. Do not mix context between cases. Each decision uses the exact schema specified above; never output expected labels or scripts.';
const mapper=stage==='reply'?replyInput72:questionInput72;const data=Array.from({length:Math.ceil(sessions.length/5)},(_,i)=>({input:{batch:i+1,context:JSON.stringify(sessions.slice(i*5,i*5+5).map(x=>({id:x.id,context:mapper(x.session)})))},expected:{ids:sessions.slice(i*5,i*5+5).map(x=>x.id)}}));
if(process.argv[1]?.endsWith('config.mjs'))console.log(JSON.stringify({system,data}));
