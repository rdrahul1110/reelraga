import {cases} from './fixtures.mjs';
import {SYSTEM_PROMPT,createSession,modelInput} from '../adaptive-intake/intake.mjs';
import {languageBlock} from '../adaptive-intake/language-prompt.mjs';
const guides={
 fitness:'When a promised payoff is missing, clarify the actual technique, demonstration, or personal observation. Do not presume progress, medical benefits, gym access, or require equipment details.',
 fashion:'When a promised visual styling payoff is missing, ask about the actual garment, styling choice, or visible reveal. Never presume ownership, occasion role, products, or transformation.',
 grwm:'When a promised payoff is missing, distinguish getting-ready sequence from a personal story. Ask for the actual occasion, visible sequence or story moment only if central to the chosen intent. Do not assume products, events or outcomes.',
 singing:'When a promised payoff is missing, distinguish performance from spoken teaching. Clarify the actual vocal tip or planned performance framing only if needed. Do not request song lyrics, melodies, or assume an outcome.',
 guitar:'When a promised payoff is missing, clarify actual practice tip, observable comparison, or generic performance plan if needed; do not assume skill improvement, gear, song, or require protected music.'
};
export const system=SYSTEM_PROMPT+languageBlock+'\nEach case has trusted configuration fields intent and optional guide. The guide is a non-binding niche heuristic, never a required question; the selected idea, format, ready rules and creator facts always take priority. Each context is independent. Return {"cases":[{"id":"case ID","decision":{"status":"ask or ready","missing_detail":"","question":"","reason":"","skip_strategy":""}}]}. No extra keys, answer text, or script. For ready both missing_detail and question must be empty.';
const row=(slice,arm,batch)=>({input:{arm,batch,context:JSON.stringify(slice.map(c=>({id:c.id,intent:c.intent,guide:arm==='niche'?guides[c.niche]:null,context:modelInput(createSession({thought:c.thought,extra:c.extra,niche:c.niche,about:c.niche,talk:['talking','voiceover'].includes(c.format),format:c.format,language:c.language,answers:c.answers}))})))},expected:{ids:slice.map(c=>c.id)}});
export const data=[...([0,4,8].map((i)=>row(cases.slice(i,i+4),'general',i/4+1))),...([0,4].map(i=>row(cases.slice(i,i+4),'niche',i/4+1)))];
if(process.argv[2]==='config')console.log(JSON.stringify({system,data}));
