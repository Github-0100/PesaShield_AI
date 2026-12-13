/**
 * PesaShield AI — Forward chaining expert system.
 * Receives NLP facts and declarative compound rules. Resolves the agenda by
 * priority, specificity, then rule ID. Fires each rule once, asserts derived
 * facts and combines the strongest positive and negative CF per evidence
 * family to reduce double-counting. Scores are heuristic, not probabilities.
 */
export class InferenceEngine {
  constructor(kb){this.rules=kb.rules;}
  evaluate(input){
    const facts={...input.facts}, fired=[], used=new Set(), families={};
    while(true){
      const agenda=this.rules.filter(r=>!used.has(r.id)&&r.all.every(k=>facts[k]===true)&&(r.none||[]).every(k=>!facts[k]))
        .sort((a,b)=>b.priority-a.priority||b.all.length-a.all.length||a.id.localeCompare(b.id));
      if(!agenda.length)break;
      const r=agenda[0];used.add(r.id);
      for(const f of r.assert||[])facts[f]=true;
      const group=families[r.family]??={positive:0,negative:0};
      if(r.cf>=0)group.positive=Math.max(group.positive,r.cf);else group.negative=Math.min(group.negative,r.cf);
      fired.push({...r});
    }
    const p=1-Object.values(families).reduce((a,g)=>a*(1-g.positive),1);
    const n=1-Object.values(families).reduce((a,g)=>a*(1+g.negative),1);
    const denominator=1-Math.min(p,n);
    const cf=denominator>1e-9?(p-n)/denominator:0;
    const score=Math.round(Math.max(0,cf)*100);
    const level=score>=70?'HIGH':score>=35?'MEDIUM':'LOW';
    return {facts,fired,cf,score,level,families,recommendation:level==='HIGH'?'Do not respond or disclose credentials. Verify independently.':level==='MEDIUM'?'Exercise caution. Verify the sender independently.':'Few detected warning signs. This does not prove authenticity.'};
  }
}
