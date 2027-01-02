import {MODEL,generationConfig,QUESTION_V91,createV91Session,applyQuestion91,questionInput9,
  submitV9Answer,skipV9,writerHandoff9} from './v91.mjs';

// Each callback receives one isolated turn. A reviewer supplies a matching synthetic
// reply only after checking the displayed question. No label reaches invoke.
export async function step91(state,invoke) {
  if(state.status!=='review') throw Error('review required');
  let raw=null,model=null,error=null,parsed=null;
  try {
    const result=await invoke({model:MODEL,generationConfig,allowFallback:false,
      system:QUESTION_V91,input:questionInput9(state)});
    model=result.model;
    raw=result.raw;
    if(model!==MODEL) throw Error('model_mismatch');
    parsed=typeof raw==='string'?JSON.parse(raw):raw;
    if(!['ready','conflict','missing_fact'].includes(parsed?.gate)) error='invalid_gate';
  } catch(e) {error=e instanceof SyntaxError?'invalid_json':e?.message==='model_mismatch'?'model_mismatch':'provider_error';}
  const end=applyQuestion91(state,error?null:parsed);
  if(!error && end.reason==='invalid_contract' && end.fallback) error='invalid_contract';
  return {raw,model,error,gate:parsed?.gate??null,postGuard:end.status,fallback:end.fallback,
    reason:end.reason,end,skip:end.status==='ask'?writerHandoff9(skipV9(end)):null};
}
export async function run91(cases,invoke,savePrivate,review=async()=>null) {
  for(const {id,input} of cases) for(let trial=1;trial<=3;trial++) {
    let s=createV91Session({...input,profile_observations:''});
    for(let turn=1;turn<=3;turn++) {
      const record=await step91(s,invoke);
      const row={id,trial,turn,...record};
      await savePrivate(row);
      if(record.error==='model_mismatch') throw Error('model_mismatch');
      if(record.end.status!=='ask') break;
      const reply=await review(row);
      if(typeof reply!=='string'||!reply.trim()) break;
      s=submitV9Answer(record.end,record.end.pending.id,reply);
      if(s.status!=='review'){
        await savePrivate({id,trial,turn,local:true,end:s,handoff:writerHandoff9(s)});
        break;
      }
    }
  }
}
