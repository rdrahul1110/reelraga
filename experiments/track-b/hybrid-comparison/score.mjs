import fs from 'node:fs';
import {cases} from './config.mjs';
import {validateScript} from '../hybrid-writer/hybrid.mjs';
const batches=JSON.parse(fs.readFileSync(new URL('./wave-results.json',import.meta.url)));
const outputs=new Map();
for(const batch of batches)if(!batch.error&&Array.isArray(batch.output?.cases))for(const row of batch.output.cases){if(cases.some(c=>c.id===row.id))outputs.set(batch.arm+':'+row.id,row.script);}
const rows=cases.map(c=>{const pair=Object.fromEntries(['general','hybrid'].map(arm=>{const script=outputs.get(arm+':'+c.id)??null;const validation=script?validateScript(script,c.route,c.brief.opening):null;return[arm,{script,valid:validation?.ok??false,errors:validation?.errors??['missing']}]}));return{id:c.id,niche:c.niche,format:c.route.format,brief:c.brief,baseline:c.baseline,...pair};});
const summary=Object.fromEntries(['general','hybrid'].map(arm=>[arm,{returned:rows.filter(x=>x[arm].script).length,valid:rows.filter(x=>x[arm].valid).length,errors:rows.filter(x=>x[arm].script&&!x[arm].valid).map(x=>({id:x.id,errors:x[arm].errors}))}]));
fs.writeFileSync(new URL('./comparison-results.json',import.meta.url),JSON.stringify({summary,rows},null,2));console.log(JSON.stringify(summary));
