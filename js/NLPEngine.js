/**
 * PesaShield AI — Custom NLP pipeline.
 * Loads a declarative multilingual lexicon; preserves raw text for regex NER;
 * tokenizes, normalizes code switching, lemmatizes, filters stop words,
 * tags POS, detects negation, extracts bigrams/trigrams and builds fuzzy facts.
 * No cloud services or pretrained model. All scores are heuristic.
 */
export class NLPEngine {
  constructor(lexicon) { this.lexicon = lexicon; }
  static async create(url='data/lexicon.json') {
    const r=await fetch(url); if(!r.ok) throw Error('Lexicon unavailable');
    return new NLPEngine(await r.json());
  }
  process(message,sender='') {
    const l=this.lexicon;
    const raw=String(message);
    const normalized=raw.normalize('NFKC').toLowerCase().replace(/\bm[ -]?pesa\b/g,'mpesa').replace(/don['’]t/g,'do not').replace(/can['’]t/g,'cannot');
    // Keep boundaries and source offsets to highlight evidence safely.
    const tokens=[...normalized.matchAll(/https?:\/\/[^\s]+|\*\d+(?:\*\d+)*#|\+254\d{9}|[a-z0-9]+|[.!?;,]/g)].map(m=>m[0]);
    const canonical=tokens.flatMap(t=>Object.hasOwn(l.normalization,t)?l.normalization[t]:t).map(t=>l.lemmas[t]??t);
    const roots=new Set(Object.values(l.categories).flat());
    const stems=canonical.map(t=>{if(roots.has(t))return t;for(const s of ['ing','ed','es','s'])if(t.endsWith(s)&&roots.has(t.slice(0,-s.length)))return t.slice(0,-s.length);return t;});
    const tags=stems.map((token,i)=>{
      let pos='OTHER'; for(const [name,words] of Object.entries(l.pos))if(words.includes(token)){pos=name;break;}
      if(/^\d+$/.test(token))pos='NUM';
      // Negation scope lasts at most four tokens and ends at punctuation or contrast.
      let negated=false;
      for(let j=i-1;j>=Math.max(0,i-4);j--){if(/[.!?;,]/.test(stems[j])||['but','lakini'].includes(stems[j]))break;if(['not','never','no'].includes(stems[j])){negated=true;break;}}
      return {token,pos,negated};
    });
    const filtered=tags.filter(x=>!l.stopWords.includes(x.token)&&!/^[.!?;,]$/.test(x.token));
    const entities=[];
    // Extract from original case; transaction IDs are candidates, not authenticity proof.
    const patterns={PHONE:/\b(?:0[17]\d{8}|254[17]\d{8})\b|\+254[17]\d{8}\b/g,TRANSACTION:/\b(?=[A-Z0-9]{10}\b)(?=[A-Z0-9]*[A-Z])(?=[A-Z0-9]*\d)[A-Z0-9]{10}\b/g,PAYBILL:/\bpay\s?bill\s*[:#]?\s*\d{5,7}\b/gi,TILL:/\btill\s*[:#]?\s*\d{5,7}\b/gi,USSD:/\*\d+(?:\*\d+)*#/g,AMOUNT:/\b(?:KES|KSH\.?|Kshs)\s*\d[\d,]*(?:\.\d{1,2})?/gi,URL:/https?:\/\/[^\s]+/gi};
    for(const [type,re] of Object.entries(patterns))for(const m of raw.matchAll(re))entities.push({type,value:m[0],start:m.index});
    if(sender.trim())entities.push({type:'SENDER',value:sender.trim()});
    const ngrams=[];
    for(const n of [2,3])for(let i=0;i<=stems.length-n;i++){const w=stems.slice(i,i+n);if(!w.some(x=>/^[.!?;,]$/.test(x)))ngrams.push(w.join(' '));}
    // Only affirmative terms become risk features. Same-clause request detection
    // requires an action and target near each other, not just a random keyword.
    const active=tags.filter(x=>!x.negated).map(x=>x.token);
    const facts={};
    for(const [key,words] of Object.entries(l.categories))facts[key]=words.some(w=>active.includes(w));
    const near=(a,b)=>tags.some((x,i)=>!x.negated&&a.includes(x.token)&&tags.some((y,j)=>!y.negated&&b.includes(y.token)&&Math.abs(i-j)<=4&&!stems.slice(Math.min(i,j),Math.max(i,j)).some(z=>/^[.!?;,]$/.test(z))));
    facts.credentialRequest=near(l.categories.request,l.categories.credential);
    facts.moneyRequest=near(l.categories.request,['money','payment','fee','paybill','till']);
    facts.protective=tags.some(x=>x.negated&&l.categories.request.includes(x.token))||/never share|do not share|do not send/.test(stems.join(' '));
    facts.financialContext=stems.some(t=>l.categories.financial.includes(t));
    for(const e of entities)facts[e.type.toLowerCase()]=true;
    facts.personalSender=/^(?:\+?254|0)[17]\d{8}$/.test(sender.replace(/\s/g,''));
    facts.brandSender=/^(mpesa|m-pesa|safaricom)$/i.test(sender.trim());
    facts.unknownSender=!facts.personalSender&&!facts.brandSender;
    const phraseMatches=ngrams.filter(n=>l.riskPhrases.includes(n));
    // Add-one smoothed multinomial n-gram likelihood ratio over a tiny
    // hand-labelled illustrative phrase corpus; not a calibrated posterior.
    const corpus=l.ngramTraining;
    const vocab=new Set([...Object.keys(corpus.risk),...Object.keys(corpus.benign)]);
    const total=table=>Object.values(table).reduce((a,b)=>a+b,0);
    let logOdds=0;
    for(const g of new Set(ngrams))if(vocab.has(g)){
      logOdds+=Math.log(((corpus.risk[g]||0)+1)/(total(corpus.risk)+vocab.size))-Math.log(((corpus.benign[g]||0)+1)/(total(corpus.benign)+vocab.size));
    }
    const ngramScore=1/(1+Math.exp(-logOdds));
    facts.ngramRisk=ngramScore>=0.7;
    const count=words=>new Set(active.filter(t=>words.includes(t))).size;
    const urgency=Math.min(1,(count(l.categories.urgency)+0.5*count(['very','extremely'])+0.5*phraseMatches.length)/3);
    const coercion=Math.min(1,count(l.categories.coercion)/2);
    facts.highUrgency=urgency>=0.5;facts.highCoercion=coercion>=0.5;facts.riskPhrase=phraseMatches.length>0;
    return {raw,sender,tokens,canonical,stems,tags,filtered:filtered.map(x=>x.token),entities,ngrams,phraseMatches,ngramScore,urgency,coercion,facts};
  }
}
