// Development-only revision; V8 stays frozen. Do not treat regression scores as independent.
import {createV8Session,applyQuestion8,QUESTION_V8,questionInput8,replyInput8,applyReply8,REPLY_V8,submitV7Answer,skipV7,writerHandoffV7} from './v8.mjs';
const parse=v=>{try{return typeof v==='string'?JSON.parse(v):v}catch{return null}};
export const QUESTION_V81=QUESTION_V8+`\nFinal contract clarification: a reason is optional ONLY for gate sufficient or optional, because the application can supply a neutral reason. For missing_fact/conflict, include anchor, slot, question, missing_detail and reason, all nonempty. A conflict question must neutrally restate the conflicting choices already expressed by the creator, not invent a new alternative. For example, if a creator asks both for a fixed overhead angle and exclusively a front-facing shot, ask which of those two angles should be used; missing_detail is the chosen angle. Do not ask additional creative questions. Never treat profile observations as confirmed.`;
export const createV81Session=(raw={})=>({...createV8Session(raw),version:'v8.1',normalizations81:[]});
export function applyQuestion81(s,raw){
 if(s.status!=='review')return s;
 const v=parse(raw);if(!v||typeof v!=='object'||Array.isArray(v))return applyQuestion8(s,raw);
 let next=v,notes=[];
 // Neutral application-generated reason only; must not manufacture evidence or accept invalid ask.
 if(['sufficient','optional'].includes(v.gate)&&v.reason===''&&['slot','anchor','question','missing_detail'].every(k=>v[k]==='')){
  next={...v,reason:v.gate==='sufficient'?'Proceed with the supplied creator context.':'Proceed without the optional extra detail.'};notes.push('empty_ready_reason');
 }
 let r=applyQuestion8({...s,normalizations81:[...(s.normalizations81??[]),...notes]},next);
 // If an anchored candidate identifies a conflict but the question is unsafe/invalid, omit dispute conservatively.
 const anchor=typeof v.anchor==='string'?v.anchor.trim():'';
 if(r.fallback&&v.gate==='conflict'&&anchor&&[s.context.thought,...s.accepted.map(x=>x.a)].some(x=>x.includes(anchor))){
  r={...r,unresolved:true,mode:'conflict',normalizations81:[...(r.normalizations81??[]),'anchored_conflict_fallback']};
 }
 return r;
}
export {questionInput8,replyInput8,applyReply8,REPLY_V8,submitV7Answer,skipV7,writerHandoffV7};
