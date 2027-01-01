// V7.1 regression candidate. The original V7 model prompt and guards remain intact.
import {SYSTEM_V7,createV7Session,v7Input,applyV7Decision,skipV7,submitV7Answer,writerHandoffV7} from './v7.mjs';
export const SYSTEM_V71=SYSTEM_V7+`
FINAL CONTRACT: latest_reply=null means reply_state must be none, even if the brief is vague. A ready decision has empty slot, question and missing_detail. If remaining_questions=0 classify the actual latest reply but return ready, not ask. When two conflicting versions are explicitly stated, use conflict slot for a neutral resolution. An explicit contrasting correction (e.g. "actually X, not Y") is correction rather than informative. When a reply is too vague, do not just rephrase the previous broad question. If a genuinely narrower, concrete missing detail can be asked, use a distinct slot (specific_detail when appropriate); otherwise choose ready conservatively. If a visual/performance sequence is already specific and shootable, choose ready rather than ask which exercise or equipment.`;
const parse=v=>{try{return typeof v==='string'?JSON.parse(v):v}catch{return null}};
// Narrow cues, not general semantic contradiction detection. A server-owned knownConflict flag is allowed only from validated context, never an untrusted client override.
const explicitConflictCue=t=>/\b(?:conflicting|contradictory|contradiction|one (?:note|message|version).{0,120}\banother)\b/i.test(t??'');
const resolutionCue=q=>/\b(?:correct|actual|which.{0,50}(?:true|accurate))\b/i.test(q??'');
const correctionCue=a=>/^\s*(?:correction\s*:|actually\b.*\b(?:not|instead of|rather than)\b)/i.test(a??'')&&!/\b(?:not sure|do not know|don.t know)\b/i.test(a??'');
export function createV71Session(raw={}){
 const x=createV7Session(raw);
 return {...x,version:'v7.1',unresolved:raw.knownConflict===true||explicitConflictCue(x.context.thought),normalizations:[]};
}
export function applyV71Decision(s,raw){
 if(s.status!=='review')return s;
 const v=parse(raw);if(!v||typeof v!=='object'||Array.isArray(v))return applyV7Decision(s,raw);
 const next={...v},notes=[];
 // Ignore only inactive metadata when state already determines its meaning; retain raw output for scoring.
 if(!s.latestReply&&['informative','insufficient','declined','correction','conflict'].includes(next.reply_state)){next.reply_state='none';notes.push('inactive_reply_state');}
 if(next.status==='ready'&&next.question===''&&next.missing_detail===''&&typeof next.slot==='string'&&next.slot!==''){next.slot='';notes.push('inactive_ready_slot');}
 if(s.unresolved&&next.status==='ask'&&resolutionCue(next.question)&&next.slot!=='conflict'){next.slot='conflict';notes.push('explicit_conflict_slot');}
 // Only upgrade an already model-accepted informative reply with a narrow explicit correction marker; no fact extraction.
 if(s.latestReply&&next.reply_state==='informative'&&correctionCue(s.latestReply.a)){next.reply_state='correction';notes.push('explicit_correction_marker');}
 // After vague reply, a same-slot paraphrase is not sufficient grounds for another interruption. Ask distinct slot or stop.
 if(s.latestReply&&next.reply_state==='insufficient'&&next.status==='ask'&&next.slot===s.latestReply.slot){next.status='ready';next.slot='';next.question='';next.missing_detail='';next.reason='Same missing detail remains unspecified; continue with a conservative plan.';notes.push('same_slot_after_insufficient_stop');}
 return applyV7Decision({...s,normalizations:[...(s.normalizations??[]),...notes]},next);
}
export {v7Input,skipV7,submitV7Answer,writerHandoffV7};
