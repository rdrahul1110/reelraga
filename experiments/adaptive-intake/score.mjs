// Evaluate exported root rows (array or {data:[]}) and apply app guardrails.
import fs from 'node:fs';
import {createSession,applyDecision} from './intake.mjs';
const source=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const rows=Array.isArray(source)?source:source.data;
const scores=rows.map(row=>{
  const context=JSON.parse(row.input.context);
  if(row.error || row.output==null) return {thought:context.thought,expected:row.expected,providerError:true};
  const actual=applyDecision(createSession(context),row.output);
  return {thought:context.thought,expected:row.expected,actual:actual.status,question:actual.pending,valid:!actual.fallback,match:!actual.fallback&&actual.status===row.expected};
});
console.log(JSON.stringify({total:scores.length,completed:scores.filter(s=>!s.providerError).length,valid:scores.filter(s=>s.valid).length,matched:scores.filter(s=>s.match).length,rows:scores},null,2));
