import test from 'node:test';import assert from 'node:assert/strict';import {createV81Session,applyQuestion81,writerHandoffV7} from './v81.mjs';
const s=()=>createV81Session({thought:'I want a caption-only Reel and no on-screen text.',format:'flexible'});
const ready={gate:'sufficient',anchor:'',slot:'',question:'',missing_detail:'',reason:''};
test('empty ready reason arrives at normal ready',()=>{const x=applyQuestion81(s(),ready);assert.equal(x.status,'ready');assert.equal(x.fallback,false);assert.deepEqual(x.normalizations81,['empty_ready_reason'])});
test('optional explanation normalization does not alter facts',()=>{const x=applyQuestion81(s(),{...ready,gate:'optional'});assert.deepEqual(writerHandoffV7(x).answers,[]);assert.equal(x.fallback,false)});
test('invalid ready question is still refused',()=>assert.equal(applyQuestion81(s(),{...ready,question:'What do you want?'}).fallback,true));
test('missing nonempty ask metadata still blocked, anchored conflict omitted',()=>{const x=applyQuestion81(s(),{gate:'conflict',anchor:'caption-only Reel and no on-screen text',slot:'conflict',question:'Do you want audio captions?',missing_detail:'',reason:'Conflict'});assert.equal(x.fallback,true);assert.equal(writerHandoffV7(x).needsConflictOmission,true)});
test('unanchored conflict stays fallback without new flag',()=>{const x=applyQuestion81(s(),{gate:'conflict',anchor:'not supplied',slot:'conflict',question:'Which color?',missing_detail:'',reason:'Conflict'});assert.equal(x.fallback,true);assert.equal(x.unresolved,false)});
