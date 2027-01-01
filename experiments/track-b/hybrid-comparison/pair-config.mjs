import fs from 'node:fs';
const {rows}=JSON.parse(fs.readFileSync(new URL('./comparison-results.json',import.meta.url)));
const render=s=>[s.title,'Hook: '+s.hook?.channel+' — '+s.hook?.text,...(s.beats??[]).map(b=>JSON.stringify(b)),s.caption].join('\n');
const cases=rows.map((r,i)=>{const map=i%2?{A:'hybrid',B:'general'}:{A:'general',B:'hybrid'};return{id:r.id,brief:r.brief,A:render(r[map.A].script),B:render(r[map.B].script),map}});
fs.writeFileSync(new URL('./pair-key.json',import.meta.url),JSON.stringify(cases.map(x=>({id:x.id,map:x.map})),null,2));
const data=[0,3,6,9,12].map(i=>({input:{batch:i/3+1,context:JSON.stringify(cases.slice(i,i+3).map(({map,...x})=>x))}}));
const prompt='Blind script preference review. Compare A and B independently against the creator brief, not the writer identity. Prefer the script that is materially more faithful to the idea and creator facts, specific, filmable, naturally worded and format-correct. Do not reward invented personal details or speech in visual/performance. If both similarly usable or similarly flawed, choose tie. If genuinely unclear, tie. Return only compact JSON {"cases":[{"id":"R01","winner":"A" or "B" or "tie","reason":"one short concrete reason"}]}. One result per case. Do not reproduce the scripts or protected material.';
console.log(JSON.stringify({prompt,data}));
