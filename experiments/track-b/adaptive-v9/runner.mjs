// Private harness supplies the provider callback and private persistence.
// No credentials, URLs, automatic retries, alternate models or file writes here.
import {MODEL,generationConfig,QUESTION_V9,questionInput9,applyQuestion9,createV9Session} from './v9.mjs';
import {SYSTEM_PROMPT,modelInput,createSession,applyDecision} from '../adaptive-intake/intake.mjs';
import {languageBlock} from '../adaptive-intake/language-prompt.mjs';
import {QUESTION_V81,questionInput8,createV81Session,applyQuestion81} from '../adaptive-v8/v81.mjs';
const candidates = {
  v6:[SYSTEM_PROMPT+languageBlock,createSession,modelInput,applyDecision],
  v81:[QUESTION_V81,createV81Session,questionInput8,applyQuestion81],
  v9:[QUESTION_V9,createV9Session,questionInput9,applyQuestion9]
};
export async function runInitial(cases,invoke,savePrivate,arms=['v9']) {
  const totals = {};
  for (const arm of arms) {
    if (!Object.hasOwn(candidates,arm)) throw Error('unknown candidate');
    totals[arm]={requests:0,rawAsk:0,rawReady:0,shown:0,ready:0,errors:0,fallbacks:0};
  }
  for (const {id,input} of cases) for (let trial=1;trial<=3;trial++) for (const arm of arms) {
    const [system,create,project,apply] = candidates[arm];
    const state=create({...input,profile_observations:'',about:''});
    const t=totals[arm];
    t.requests++;
    let raw=null,decision=null,error=null,model=null;
    try {
      const result=await invoke({model:MODEL,generationConfig,system,input:project(state),allowFallback:false});
      model=result.model;
      raw=result.raw;
      if (model!==MODEL) throw Error('model_mismatch');
      const d=typeof raw==='string'?JSON.parse(raw):raw;
      const action=arm==='v6'?d?.status:({missing_fact:'ask',conflict:'ask',ready:'ready',sufficient:'ready',optional:'ready'})[d?.gate];
      if (!['ask','ready'].includes(action) || (arm==='v81' && d.gate==='ready') ||
          (arm==='v9' && ['sufficient','optional'].includes(d.gate))) throw Error('invalid_action');
      decision=d;
      t[action==='ask'?'rawAsk':'rawReady']++;
    } catch(e) {
      error=e instanceof SyntaxError?'invalid_json':e.message||'provider_error';
      t.errors++;
    }
    const end=apply(state,decision);
    if (end.fallback) t.fallbacks++;
    else if (end.status==='ready') t.ready++;
    if (end.status==='ask') t.shown++;
    await savePrivate({id,trial,arm,model,raw,error,postGuard:end.status,pending:end.pending,
      fallback:end.fallback,reason:end.reason});
    if (error==='model_mismatch') throw Error(error);
  }
  return totals;
}
