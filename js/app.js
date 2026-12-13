/**
 * PesaShield AI — Application controller. Loads JSON, connects the NLP
 * and inference modules, renders safe text-only evidence, dispatches 3D
 * events, manages synthetic presets and evaluates expected test results.
 */
import {NLPEngine} from './NLPEngine.js';
import {InferenceEngine} from './InferenceEngine.js';
const $=id=>document.getElementById(id);
let nlp,engine,examples=[],current=-1;
const load=async path=>{const r=await fetch(path);if(!r.ok)throw Error(path);return r.json();};
function analyze(){
 const message=$('message').value.trim();if(!message){$('feedback').textContent='Enter an SMS first.';return;}
 const n=nlp.process(message,$('sender').value),r=engine.evaluate(n);
 $('score').textContent=r.score+'%';$('score').className='score '+r.level.toLowerCase();
 $('meter').value=r.score;$('level').textContent=r.level;$('advice').textContent=r.recommendation;
 $('fuzzy').textContent='Urgency '+n.urgency.toFixed(2)+' | Coercion '+n.coercion.toFixed(2)+' | N-gram '+n.ngramScore.toFixed(2)+' | CF '+r.cf.toFixed(3);
 $('tokens').replaceChildren();
 for(const t of n.tags){const span=document.createElement('span');span.className='tag'+(!t.negated&&['pin','otp','password','block','urgent','immediately','reverse','quickly','fee'].includes(t.token)?' danger':'');span.textContent=t.token+' / '+t.pos+(t.negated?' [NEG]':'');$('tokens').append(span);}
 $('entities').textContent=n.entities.map(e=>e.type+': '+e.value).join('\n')||'None';
 $('ngrams').textContent='Matches: '+(n.phraseMatches.join(', ')||'None')+'\n'+n.ngrams.join(' | ');
 $('rules').textContent=r.fired.map(x=>x.id+' '+x.name+' | CF '+x.cf+' | IF '+x.all.join(' + ')).join('\n')||'No rules fired.';
 if(window.AFRAME){$('phone-text').setAttribute('value',message.slice(0,180));document.dispatchEvent(new CustomEvent('analysis',{detail:{nlp:n,result:r}}));}
 $('feedback').textContent='Analysis completed locally.';
}
function choose(i){if(!examples.length)return;current=i;const e=examples[i];$('preset').value=String(i);$('sender').value=e.sender;$('message').value=e.message;analyze();}
$('analyze').onclick=analyze;
$('clear').onclick=()=>{$('sender').value='';$('message').value='';$('preset').value='';$('score').textContent='—';$('score').className='score';$('meter').value=0;$('level').textContent='Awaiting input';$('advice').textContent='Scores are heuristic.';for(const id of ['fuzzy','entities','ngrams','rules','test-result'])$(id).textContent='';$('tokens').replaceChildren();$('feedback').textContent='Cleared.';if(window.AFRAME){$('phone-text').setAttribute('value','Awaiting input');document.dispatchEvent(new CustomEvent('analysis',{detail:{nlp:{tags:[],entities:[],urgency:0,coercion:0},result:{score:0,level:'LOW',cf:0,fired:[]}}}));}};
$('preset').onchange=()=>{if($('preset').value!=='')choose(Number($('preset').value));};
document.addEventListener('next-example',()=>choose((current+1)%examples.length));
$('test').onclick=()=>{const results=examples.map(e=>{const r=engine.evaluate(nlp.process(e.message,e.sender));return {name:e.name,actual:r.level,expected:e.expected};});$('test-result').textContent=results.filter(x=>x.actual===x.expected).length+'/'+results.length+' tests passed. '+results.map(x=>x.name+': '+x.actual+' (expected '+x.expected+')').join(' | ');};
try{nlp=await NLPEngine.create();engine=new InferenceEngine(await load('data/kb.json'));examples=(await load('data/testCases.json')).cases;for(const [i,e] of examples.entries()){$('preset').add(new Option(e.name,String(i)));}$('analyze').disabled=false;$('status').textContent='NLP online';$('feedback').textContent='Ready.';}catch(e){$('feedback').textContent='Initialization failed: '+e.message;}
if(!window.AFRAME)$('scene-warning').textContent='A-Frame not installed. Follow vendor/README.txt; NLP dashboard remains available.';
