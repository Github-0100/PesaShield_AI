/**
 * PesaShield AI — A-Frame bridge. Custom registered components receive
 * analysis events and mutate the gauge, phone text and floating XAI panel.
 * A-Frame is an external rendering library, not an NLP service.
 */
if (window.AFRAME) {
  AFRAME.registerComponent('phone-console',{
    init(){this.onClick=()=>document.dispatchEvent(new Event('next-example'));this.el.addEventListener('click',this.onClick);},
    remove(){this.el.removeEventListener('click',this.onClick);}
  });
  AFRAME.registerComponent('threat-meter',{
    init(){this.updateMeter=e=>{const d=e.detail;const height=Math.max(.08,d.result.score/100*2.5);this.el.setAttribute('height',height);this.el.setAttribute('position',{x:0,y:height/2,z:0});this.el.setAttribute('color',d.result.level==='HIGH'?'#f43f5e':d.result.level==='MEDIUM'?'#f59e0b':'#22c55e');document.querySelector('#gauge-label').setAttribute('value',d.result.score+'% '+d.result.level);const selected=d.nlp.tags.filter(t=>!t.negated&&['pin','otp','block','urgent','immediately','reverse','quickly','fee','password'].includes(t.token)).map(t=>t.token);document.querySelector('#suspicious-text').setAttribute('value',[...new Set([...selected,...(d.nlp.phraseMatches||[])])].slice(0,4).join(' / ')||'No highlighted terms');};document.addEventListener('analysis',this.updateMeter);},
    remove(){document.removeEventListener('analysis',this.updateMeter);}
  });
  AFRAME.registerComponent('reasoning-hud',{
    init(){this.pages=['Awaiting analysis'];this.index=0;this.render=()=>document.querySelector('#hud').setAttribute('value',this.pages[this.index]);this.onClick=()=>{this.index=(this.index+1)%this.pages.length;this.render();};this.onAnalysis=e=>{const {nlp,result}=e.detail;const lines=['TOKENS / POS',...nlp.tags.map(x=>x.token+' '+x.pos+(x.negated?' NEG':'')),'NER',...nlp.entities.map(x=>x.type+' '+x.value),'RULE CHAIN',...result.fired.map(x=>x.id+' '+x.name+' CF '+x.cf),'FINAL CF '+result.cf.toFixed(3),'URGENCY '+nlp.urgency.toFixed(2),'COERCION '+nlp.coercion.toFixed(2)];this.pages=[];for(let i=0;i<lines.length;i+=9)this.pages.push(lines.slice(i,i+9).join('\n'));this.index=0;this.render();};this.el.addEventListener('click',this.onClick);document.addEventListener('analysis',this.onAnalysis);},
    remove(){this.el.removeEventListener('click',this.onClick);document.removeEventListener('analysis',this.onAnalysis);}
  });
}
