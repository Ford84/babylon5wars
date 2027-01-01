import {scsSystemDescriptors} from './compact-scs.mjs';
// Simulator policy for dated configurations reconstructed from the same SCS.
// Reactor output is relative to the original demand, not reactor damage boxes.
function demand(h){
 const systems=scsSystemDescriptors(h.scs), mounts=h.weaponMounts, weapons=h.weapons;
 if(!Array.isArray(systems)||!Array.isArray(mounts)||!Array.isArray(weapons)||systems.filter(s=>s.kind==='reactor').length!==1)return null;
 if(h.class==='base'||h.class==='starbase'||h.dedicatedWeaponPowerByMount||h.vorlon||h.shadow)return null;
 const cards=new Map(weapons.map(w=>[w.id,w]));
 const ids=new Set(mounts.map(m=>m.id));
 if(ids.size!==mounts.length||cards.size!==weapons.length||weapons.some(w=>w.mounts!==undefined&&w.mounts!==mounts.filter(m=>m.weaponId===w.id).length))return null;
 const costs=mounts.map(m=>cards.get(m.weaponId)?.powerRequired);
 for(const s of systems)if(!ids.has(s.id)&&s.kind!=='weapon'&&s.powerRequired!=null)costs.push(s.powerRequired);
 if(costs.some(n=>!Number.isInteger(n)||n<0))return null;
 return costs.reduce((a,b)=>a+b,0);
}
const sameSource=(a,b)=>!!a.source?.sha256&&a.source.sha256===b.source?.sha256&&a.source.page===b.source.page;
const year=h=>h.servicePeriod?.start;
export function applyHistoricalReactorRefits(records){
 const byId=new Map(records.map(h=>[h.id,h])),families=new Map(),updates=new Map();
 for(const h of records){
  const parent=byId.get(h.historicalRefitOf);
  // Separate published sheets (even named upgrades) retain their own rating.
  if(!parent||parent.historicalRefitOf||!sameSource(parent,h)||!Number.isInteger(year(h))||!Number.isInteger(year(parent))||year(h)<=year(parent))continue;
  if(!families.has(parent.id))families.set(parent.id,[]);
  families.get(parent.id).push(h);
 }
 for(const [id,children] of families){
  const root=byId.get(id),originalDemand=demand(root);
  if(originalDemand===null||!Number.isInteger(root.extraPower))continue;
  const ordered=children.slice().sort((a,b)=>year(a)-year(b));
  if(new Set(ordered.map(year)).size!==ordered.length)continue;
  let floor=root.extraPower,printed=root.extraPower,capacity=originalDemand+floor;
  for(const h of ordered){
   const load=demand(h);
   // Missing source power data cannot safely be bridged by a later refit.
   if(load===null||!Number.isInteger(h.extraPower))break;
   if(h.extraPower!==printed){
    // An explicitly different printed balance supersedes the inferred history.
    printed=h.extraPower;floor=printed;capacity=load+printed;continue;
   }
   const previousCapacity=capacity;
   capacity=Math.max(capacity,load+floor);
   const effective=capacity-load;
   if(capacity!==originalDemand+root.extraPower||effective!==h.extraPower){
    updates.set(h.id,{...h,extraPower:effective,historicalReactorRefit:Object.freeze({
     sourceExtraPower:h.extraPower,originalDemand,equipmentDemand:load,
     capacityIncrease:capacity-(originalDemand+root.extraPower),
     refitIncrease:capacity-previousCapacity
    })});
   }
  }
 }
 return records.map(h=>updates.get(h.id)??h);
}
export function historicalReactorRefitNote(hull){
 const r=hull?.historicalReactorRefit;
 if(!r)return null;
 const sign=n=>n>0?'+'+n:String(n);
 return 'Cumulative Reactor Refit (Game Rule): Extra Power '+sign(hull.extraPower)+'; printed '+sign(r.sourceExtraPower)+'; net reactor output change '+sign(r.capacityIncrease)+'. Original SCS artwork retained.';
}
