// Render-local delivery index. It is a disposable snapshot, not persisted state.
// Never pass it across an await, into retry/recovery, or after mutating messages.
const deliveryPerformance = {enabled:true};
const emptyDeliveryAuthors = new Set();
function buildDeliveryRenderIndex(c){
  if(!deliveryPerformance.enabled || !Array.isArray(c.msgs))return null;
  const answers=new Map(),turns=new Set();
  for(const m of c.msgs){
    // Keep strict equality semantics for even malformed IDs/turn codes.
    if(!Number.isNaN(m.turn))turns.add(m.turn);
    if(!m.replaced&&!Number.isNaN(m.batch)){
      let authors=answers.get(m.batch);
      if(!authors){authors=new Set();answers.set(m.batch,authors)}
      authors.add(m.author)
    }
  }
  return {source:c.msgs,length:c.msgs.length,answers,turns}
}
function usableDeliveryRenderIndex(c,index){
  return deliveryPerformance.enabled&&index?.source===c.msgs&&index.length===c.msgs.length
}
function deliveryRenderAuthors(c,p,index){
  // Null tells caller to use the unchanged legacy scan.
  if(!usableDeliveryRenderIndex(c,index))return null;
  return index.answers.get(p.id)||emptyDeliveryAuthors
}
function deliveryRenderTurnSeen(c,code,index){
  if(!usableDeliveryRenderIndex(c,index))return null;
  return index.turns.has(code)
}
