// Counts application-owned renderer lifecycles, not browser-wide GPU contexts.
export function createContextAudit(storage,clock=()=>Date.now()){
 const key='b5w_webgl_context_audit_v1';let totals={created:0,disposed:0,lost:0,failed:0,peak:0},events=[],active=new Map(),next=0;
 try{const saved=JSON.parse(storage?.getItem(key)||'{}');totals={...totals,...saved.totals};events=saved.events??[];}catch{}
 const snapshot=()=>({totals:{...totals},active:[...active.values()].map(x=>({...x})),events:events.slice()});
 const log=(kind,owner,id,reason)=>{events=[...events,{kind,owner,id,reason,time:clock()}].slice(-100);try{storage?.setItem(key,JSON.stringify(snapshot()));}catch{}};
 return {snapshot,failed(owner,reason){totals.failed++;log('failed',owner,null,String(reason).slice(0,300));},open(owner){const id=++next;active.set(id,{id,owner,lost:false});totals.created++;totals.peak=Math.max(totals.peak,active.size);log('created',owner,id);return {lose(reason){const row=active.get(id);if(!row||row.lost)return;row.lost=true;totals.lost++;log('lost',owner,id,String(reason).slice(0,300));},close(){if(!active.delete(id))return;totals.disposed++;log('disposed',owner,id);}};}};
}
let storage;try{storage=globalThis.localStorage;}catch{}
export const webglContextAudit=createContextAudit(storage);
