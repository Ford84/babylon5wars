import {shadowRepairForbidden} from './shadow-stage1.mjs';
import {selfRepairLockedSystems,isRepairLocked} from './repair-restoration.mjs';
export {selfRepairLockedSystems} from './repair-restoration.mjs';
import {hasVorlonRepairModifiers,vorlonRepairRate} from './vorlon-power.mjs';
import {systemDamageCapacity} from './starbase-rules.mjs';
// B5W Second Edition Rules Compendium, Self-Repair Systems;
// Kitchen Sink 10.18.2 and 7.4.14. Ordinary ship self-repair, not fighter
// recovery or special structure regeneration. Call with server-owned state.
const integer=n=>Number.isInteger(n)&&n>=0;
const fail=message=>{throw new RangeError(message);};
const byId=hull=>new Map(hull.scs.systems.map(s=>[s.id,s]));
const marked=(damage,s,hull)=>{const n=damage.tracks[s.id]?.marked;if(!integer(n)||n>systemDamageCapacity(hull,s))fail('Invalid damage track '+s.id);return n;};
const repairSystems=hull=>hull.scs.systems.filter(s=>s.kind==='self-repair');
const unavailable=new Set(['self-repair','structure-self-repair','fighter','shuttle','lifeboat','pilot']);
// Box repair and critical repair are distinct: a damaged repair system cannot
// restore its own physical boxes, but its rate-halving critical is repairable.
const criticalUnavailable=new Set(['fighter','shuttle','lifeboat','pilot']);
// Shadow diffuser criticals destroy a segment permanently (Kitchen Sink §§7.4.16,10.18.2.1).
// The diffuser resolver, not repair orders, records this authoritative ID list.
export function recordDiffuserSegmentLoss(damage,segmentId){
 if(typeof segmentId!=='string'||!segmentId||!damage||typeof damage!=='object')fail('Invalid destroyed diffuser segment');
 return {...damage,diffuserDestroyedSegments:[...new Set([...(damage.diffuserDestroyedSegments??[]),segmentId])]};
}
const permanentSegmentLoss=(condition,id)=>(condition.damage.diffuserDestroyedSegments??[]).includes(id);
const lostSection=(hull,condition,section)=>(condition.damage.destroyedSections??[]).includes(section)||(condition.damage.sectionsLost??[]).includes(section)||hull.scs.systems.some(s=>s.kind==='structure'&&s.section===section&&marked(condition.damage,s,hull)===systemDamageCapacity(hull,s));
export function selfRepairCritical(total){return total>=19;}
export function criticalRepairCost(system){return system.kind==='command'?4:1;}
// Start-of-turn snapshot must precede every damage source, including ballistic fire.
export function beginSelfRepairTurn(hull,condition,turn){
 if(!integer(turn)||!turn)fail('Invalid repair turn');
 if(!repairSystems(hull).length)return condition;
 const n=structuredClone(condition),old=n.selfRepair;
 if(old?.turn===turn)return n;
 if(old?.turn>turn)fail('Cannot rewind repair ledger');
 const d=n.damage,systems=hull.scs.systems;
 n.selfRepair={turn,committed:false,spent:{...old?.spent},restoring:[...new Set([...(old?.restoring??[]),...systems.filter(s=>!unavailable.has(s.kind)&&s.kind!=='structure'&&marked(d,s,hull)===systemDamageCapacity(hull,s)).map(s=>s.id)])],eligible:Object.fromEntries(systems.map(s=>[s.id,marked(d,s,hull)]))};
 return n;
}
export function selfRepairBudget(hull,condition,systemId){
 const s=byId(hull).get(systemId);if(s?.kind!=='self-repair')fail('Not a self-repair system');
 const intact=s.boxes-marked(condition.damage,s,hull),rate=s.repairRate??s.iconValue;
 if(!integer(rate)||rate===0)fail('Invalid repair rating');
 const halvings=condition.effects?.selfRepair?.[systemId]?.halvings??0;
 const spent=condition.selfRepair?.spent?.[systemId]??0;
 if(!integer(halvings)||!integer(spent))fail('Invalid repair ledger');
 const lifetime=intact*10;
 // Fractional repair points cannot restore a damage box. Multiple halvings
 // compound here; source does not specify rounding or repeated criticals.
 const racial=hasVorlonRepairModifiers(hull),mods=racial?condition.vorlonRepairModifiers??{}:{};
 const perTurn=intact&&!isRepairLocked(condition,s.id)?(racial?vorlonRepairRate(rate,{...mods,halvings}):Math.floor(rate/2**halvings)):0;
 return {systemId,intact,lifetime,spent,remaining:Math.max(0,lifetime-spent),perTurn,available:Math.min(perTurn,Math.max(0,lifetime-spent))};
}
function eligible(hull,condition,s,repair){
 const d=condition.damage;
 if(unavailable.has(s.kind)||shadowRepairForbidden(hull,s)||permanentSegmentLoss(condition,s.id)||s.kind==='structure'&&repair.limitedSelfRepair===true)return 0;
 if(lostSection(hull,condition,s.section))return 0;
 if(s.kind==='structure'&&marked(d,s,hull)===systemDamageCapacity(hull,s))return 0;
 return Math.min(marked(d,s,hull),condition.selfRepair?.eligible?.[s.id]??0);
}
function eligibleCritical(hull,condition,systems,hit,turn){
 const target=systems.get(hit.systemId);
 return target&&!criticalUnavailable.has(target.kind)&&!shadowRepairForbidden(hull,target)&&!permanentSegmentLoss(condition,target.id)&&!lostSection(hull,condition,target.section)&&hit.turn<turn&&hit.completedTurn===undefined&&integer(hit.cost)&&integer(hit.paid)&&hit.paid<hit.cost;
}
export function selfRepairOptions(hull,condition,turn){
 if(condition.selfRepair?.turn!==turn||condition.selfRepair.committed||condition.damage.shipDestroyed)return [];
 return repairSystems(hull).map(r=>({...selfRepairBudget(hull,condition,r.id),targets:hull.scs.systems.map(s=>({systemId:s.id,boxes:eligible(hull,condition,s,r)})).filter(t=>t.boxes>0),criticals:(condition.repairCriticals??[]).filter(h=>eligibleCritical(hull,condition,byId(hull),h,turn)).map(({id,systemId,label,cost,paid,turn:hitTurn})=>({id,systemId,label,cost,paid,remaining:cost-paid,turn:hitTurn}))}));
}
// One atomic allocation per ship per turn, including an explicit empty choice.
// Never accept caller-supplied damage snapshots, capacities or expenditure.
export function applySelfRepair(hull,condition,turn,allocations){
 if(condition.selfRepair?.turn!==turn||condition.selfRepair.committed||condition.damage.shipDestroyed)fail('Repair phase unavailable');
 if(!Array.isArray(allocations))fail('Repair allocations must be an array');
 const n=structuredClone(condition),ledger=n.selfRepair,systems=byId(hull),usage={},targetUsage={},criticalUsage={},hits=new Map((n.repairCriticals??[]).map(h=>[h.id,h])),restoring=new Set(ledger.restoring);
 for(const a of allocations){
  if(!a)fail('Invalid repair allocation');
  if(a.criticalId!==undefined){
   if(a.boxes!==undefined||a.systemId!==undefined||!integer(a.points)||!a.points)fail('Invalid critical repair allocation');
   const repair=systems.get(a.repairSystemId),hit=hits.get(a.criticalId);
   if(repair?.kind!=='self-repair'||!hit||!eligibleCritical(hull,condition,systems,hit,turn))fail('Ineligible critical repair');
   const budget=selfRepairBudget(hull,condition,repair.id);
   usage[repair.id]=(usage[repair.id]??0)+a.points;
   criticalUsage[hit.id]=(criticalUsage[hit.id]??0)+a.points;
   if(usage[repair.id]>budget.available||criticalUsage[hit.id]>hit.cost-hit.paid)fail('Critical repair budget exceeded');
   continue;
  }
  if(a.points!==undefined||!integer(a.boxes)||!a.boxes)fail('Invalid repair quantity');
  const repair=systems.get(a.repairSystemId),target=systems.get(a.systemId);
  if(repair?.kind!=='self-repair'||!target)fail('Unknown repair system or target');
  const budget=selfRepairBudget(hull,condition,repair.id);
  usage[repair.id]=(usage[repair.id]??0)+a.boxes;
  targetUsage[target.id]=(targetUsage[target.id]??0)+a.boxes;
  if(usage[repair.id]>budget.available)fail('Repair budget exceeded');
  if(targetUsage[target.id]>eligible(hull,condition,target,repair))fail('Ineligible damage or duplicate allocation');
 }
 for(const [id,count] of Object.entries(targetUsage)){
  const s=systems.get(id),track=n.damage.tracks[id];
  if(track.marked===systemDamageCapacity(hull,s)&&s.kind!=='structure')restoring.add(id);
  track.marked-=count;ledger.eligible[id]-=count;
  // Restore an ionic shutdown after its physical damage is fully repaired.
  // A warp nacelle's separate battle-long disable checkpoint is retained.
  if(track.marked===0&&n.damage.ionicShutdown)delete n.damage.ionicShutdown[id];
  if(track.marked===0)restoring.delete(id);
 }
 for(const [id,count] of Object.entries(criticalUsage)){const hit=hits.get(id);hit.paid+=count;if(hit.paid===hit.cost)hit.completedTurn=turn;}
 for(const [id,count] of Object.entries(usage))ledger.spent[id]=(ledger.spent[id]??0)+count;
 ledger.restoring=[...restoring];ledger.committed=true;
 return n;
}
