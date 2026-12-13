/** Offline Node regression tests: load declarative files, check NLP features,
 * expected risk bands, rule count and forward chaining. No browser needed. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {NLPEngine} from './js/NLPEngine.js';
import {InferenceEngine} from './js/InferenceEngine.js';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const n=new NLPEngine(read('data/lexicon.json')),kb=read('data/kb.json'),e=new InferenceEngine(kb);
assert.ok(kb.rules.length>=25);assert.ok(kb.rules.every(r=>r.all.length>=2&&Math.abs(r.cf)<=1));
assert.equal(n.process('Usitume PIN yako').facts.credentialRequest,false);
assert.ok(n.process('AB12CD34EF paybill 123456 till 12345 KES 500 *123#').entities.length>=5);
assert.ok(n.process('Tuma chapaa chapchap').stems.includes('money'));
let fails=0;
for(const t of read('data/testCases.json').cases){const r=e.evaluate(n.process(t.message,t.sender));console.log(t.name,r.level,r.score,r.fired.map(x=>x.id).join(','));if(r.level!==t.expected){fails++;console.error('Expected',t.expected);}}
assert.equal(fails,0);
