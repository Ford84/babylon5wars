import {sectionalRecoverySupply} from './campaign-readiness.mjs';
// Exact WCR V2 p1 special note: angled systems belong to both adjoining
// physical sections and fall off only after both are lost. No fictitious
// fifth/eighth side chart or duplicated damage track is permitted.
export const WORTHUS_ID='centauri-worthus-v2-2e-wcr';
export const WORTHUS_SHA='052dabfa284e97a0bb05dd2223101162da8f09fe8175e5a037ac90534c4f060c';
const groups=[['forward_port',['forward','port'],1,21,22,270,0],['forward_starboard',['forward','starboard'],2,23,24,0,90],['aft_port',['aft','port'],3,25,26,180,270],['aft_starboard',['aft','starboard'],4,27,28,90,180]];
const expected=new Map(groups.flatMap(([region,sections,...nums])=>[['hangar_'+region,{region,sections,kind:'hangar',boxes:6}],...nums.slice(0,3).map((n,i)=>['weapon_'+n,{region,sections,kind:'weapon',boxes:i===0?8:2,start:nums[3],end:nums[4]}]) ]));
export const isWorthusSource=h=>h?.id===WORTHUS_ID&&h.source?.sha256===WORTHUS_SHA;
const data=h=>h?.sourceMechanics?.find(m=>m.id==='worthus-shared-sections')?.printedData;
export function worthusAttachment(h,s){if(!isWorthusSource(h))return null;const e=expected.get(s?.id);return e&&s.section===e.region?[...e.sections]:null;}
export const baseSystemSections=(h,s)=>worthusAttachment(h,s)??[s.section];
export const baseSystemInSection=(h,s,section)=>baseSystemSections(h,s).includes(section);
export const baseSystemLost=(h,s,lost)=>baseSystemSections(h,s).every(sec=>lost.includes(sec));
export function baseOverflowSection(h,s,hitSection){const a=worthusAttachment(h,s);if(!a)return s.section;if(!a.includes(hitSection))throw new RangeError('Shared system overflow must follow its selected facing section');return hitSection;}
export function worthusMountArc(h,m){if(!isWorthusSource(h))return null;const e=expected.get(m.id);return e?.kind==='weapon'&&e.region===m.section?{arcStart:e.start,arcEnd:e.end,armour:5}:null;}
export function worthusCellPolygon(h,box){if(!isWorthusSource(h))return null;return data(h)?.sourcePolygons?.[box.id]??null;}
export function validateWorthusLayout(h){
 if(!isWorthusSource(h))throw new RangeError('Exact Worthus source required');
 const d=data(h),ss=h.scs?.systems??[],physical=['forward','port','starboard','aft','primary'];
 if(!d||Object.keys(d.attachedSectionsBySystem??{}).length!==16||Object.keys(d.sourcePolygons??{}).length!==72||ss.length!==51)throw new RangeError('Incomplete Worthus shared geometry');
 const seen=new Set();
 for(const [id,e] of expected){const s=ss.find(x=>x.id===id),a=d.attachedSectionsBySystem[id];if(!s||s.section!==e.region||s.kind!==e.kind||s.boxes!==e.boxes||s.armour!==5||JSON.stringify(a)!==JSON.stringify(e.sections))throw new RangeError('Invalid Worthus shared system '+id);
  for(const b of s.damageBoxes){const p=d.sourcePolygons[b.id];if(!Array.isArray(p)||p.length!==4||p.some(v=>!Array.isArray(v)||v.length!==2||!v.every(Number.isFinite))||seen.has(b.id))throw new RangeError('Invalid rotated Worthus cell '+b.id);seen.add(b.id);const xs=p.map(v=>v[0]),ys=p.map(v=>v[1]),rect=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];if(rect.some((v,i)=>Math.abs(v-b.rect[i])>.002))throw new RangeError('Worthus cell extent mismatch '+b.id);const area=Math.abs(p.reduce((n,v,i)=>{const w=p[(i+1)%4];return n+v[0]*w[1]-w[0]*v[1];},0))/2;if(area<40||area>50)throw new RangeError('Worthus cell area mismatch '+b.id);}
 }
 if(seen.size!==72||ss.some(s=>!physical.includes(s.section)&&!expected.has(s.id)))throw new RangeError('Unexpected Worthus section or polygon');
 return true;
}
// The printed zero surplus and rotationally identical four side loads imply
// equal nominal side reactor capacity. The source does not state how an
// angled consumer is powered after isolation; this solver is an explicitly
// identified implementation convention, NOT a quoted tabletop rule.
// It treats each shared consumer as attached to both reactors. A connected
// reactor pool is a single supplier; isolated reactors serve local members
// only. Integral max flow prevents duplicate demand and power transfer via
// a shared device. No arbitrary choice of a preferred side is made.
export const WORTHUS_POWER_POLICY='worthus-symmetric-shared-reactors-v1';
export function worthusPowerPlan({hull,systemPower,damage,reactors={},deactivated=[],extraDemand={},extraSupply={},surpriseTurn=null}){
 validateWorthusLayout(hull);
 const sections=['forward','port','starboard','aft','primary'],ss=hull.scs.systems;
 const nonnegative=n=>Number.isSafeInteger(n)&&n>=0;
 if(Object.keys(systemPower).some(id=>!ss.some(s=>s.id===id))||!Object.values(systemPower).every(nonnegative)||Object.keys(extraDemand).some(k=>!sections.includes(k))||!Object.values(extraDemand).every(nonnegative)||Object.values(extraSupply).some(n=>n!==0))throw new RangeError('Invalid Worthus power input');
 const fixed=Object.fromEntries(sections.map(sec=>[sec,ss.filter(s=>s.section===sec).reduce((n,s)=>n+(systemPower[s.id]??0),0)]));
 const angled=ss.filter(s=>worthusAttachment(hull,s)),sharedNormal=angled.reduce((n,s)=>n+(systemPower[s.id]??0),0);
 if(new Set(sections.slice(0,4).map(sec=>fixed[sec])).size!==1||sharedNormal%4!==0||new Set(groups.map(([region])=>angled.filter(s=>s.section===region).reduce((n,s)=>n+(systemPower[s.id]??0),0))).size!==1)throw new RangeError('Worthus normal reactor supply must retain source symmetry');
 const rows=sections.map(section=>{const r=ss.find(s=>s.kind==='reactor'&&s.section===section),e=reactors[r.id]??{},dead=(damage.tracks[r.id]?.marked??0)>=r.boxes,normal=fixed[section]+(section==='primary'?0:sharedNormal/4),powerLoss=e.powerLoss??0;if(!nonnegative(powerLoss))throw new RangeError('Invalid reactor power loss');return {section,reactorId:r.id,normal,supply:dead?0:sectionalRecoverySupply(normal,powerLoss,surpriseTurn),demand:0,isolated:dead||!!e.isolated||!!e.containmentBreach||!!powerLoss,destroyed:dead,balance:0};});
 const demands=ss.filter(s=>(systemPower[s.id]??0)>0&&!deactivated.includes(s.id)&&(damage.tracks[s.id]?.marked??0)<s.boxes).map(s=>({id:s.id,power:systemPower[s.id],sections:baseSystemSections(hull,s)}));
 for(const [sec,power] of Object.entries(extraDemand))if(power)demands.push({id:'extra:'+sec,power,sections:[sec]});
 // Max flow: source -> suppliers -> consumers -> sink, integer capacities.
 const suppliers=rows.filter(r=>r.isolated&&!r.destroyed).map(r=>({id:r.section,sections:[r.section],supply:r.supply}));
 const pooled=rows.filter(r=>!r.isolated);if(pooled.length)suppliers.push({id:'pool',sections:pooled.map(r=>r.section),supply:pooled.reduce((n,r)=>n+r.supply,0)});
 const source='source',sink='sink',adj=new Map(),caps=new Map();const key=(a,b)=>JSON.stringify([a,b]);
 const edge=(a,b,n)=>{if(!adj.has(a))adj.set(a,[]);if(!adj.has(b))adj.set(b,[]);adj.get(a).push(b);adj.get(b).push(a);caps.set(key(a,b),n);caps.set(key(b,a),0);};
 for(const r of suppliers)edge(source,'r:'+r.id,r.supply);
 for(const d of demands){edge('d:'+d.id,sink,d.power);for(const r of suppliers)if(d.sections.some(sec=>r.sections.includes(sec)))edge('r:'+r.id,'d:'+d.id,d.power);}
 let flow=0;while(true){const prev=new Map([[source,null]]),q=[source];for(let i=0;i<q.length&&!prev.has(sink);i++){for(const b of adj.get(q[i])??[])if(!prev.has(b)&&caps.get(key(q[i],b))>0){prev.set(b,q[i]);q.push(b);}}if(!prev.has(sink))break;let n=Infinity;for(let b=sink;b!==source;b=prev.get(b))n=Math.min(n,caps.get(key(prev.get(b),b)));for(let b=sink;b!==source;b=prev.get(b)){const a=prev.get(b);caps.set(key(a,b),caps.get(key(a,b))-n);caps.set(key(b,a),caps.get(key(b,a))+n);}flow+=n;}
 const allocations=Object.fromEntries(demands.map(d=>[d.id,Object.fromEntries(suppliers.map(r=>[r.id,caps.get(key('d:'+d.id,'r:'+r.id))??0]).filter(([,n])=>n>0))]));
 const unmet=demands.filter(d=>caps.get(key('d:'+d.id,sink))>0).map(d=>({id:d.id,sections:d.sections,remaining:caps.get(key('d:'+d.id,sink))}));
 const poolRemaining=caps.get(key(source,'r:pool'))??0;
 // Pooled row demand is informational: allocate total pool use across rows
 // without changing the real connected-pool balance. Isolated rows exact.
 let poolUse=(suppliers.find(r=>r.id==='pool')?.supply??0)-poolRemaining;
 for(const r of rows){r.demand=r.isolated?r.supply-(caps.get(key(source,'r:'+r.section))??0):Math.min(poolUse,r.supply);if(!r.isolated)poolUse-=r.demand;r.balance=r.supply-r.demand;}
 const shortage=demands.reduce((n,d)=>n+d.power,0)-flow;
 return {sections:rows,pooledBalance:poolRemaining,shortage,valid:shortage===0,allocations,unmet,policy:WORTHUS_POWER_POLICY};
}
