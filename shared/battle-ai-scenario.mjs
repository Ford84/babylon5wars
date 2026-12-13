import {MAP_PRESETS,boardContains} from './battle-setup.mjs';

// Stage 3 scenario model. Public clear-space operations only.
// Controller policy (passive/basic) and diplomatic relationship are independent.
export const NPC_RELATIONSHIPS=Object.freeze(['hostile','neutral','allied']);
export const NPC_SCENARIO_RELEASED=true; // public clear-space operations only
export const NPC_OBJECTIVE_TYPES=Object.freeze(['protect','escort','escape']);
const fail=message=>{throw new RangeError(message);};
const own=(o,k)=>Object.hasOwn(o,k);
const plain=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
const allowed=(o,keys)=>plain(o)&&Object.keys(o).every(k=>keys.includes(k));
const idString=x=>typeof x==='string'&&x.length>0;
const pair=(a,b)=>[a,b].sort();
const pairKey=(a,b)=>JSON.stringify(pair(a,b));

// Relationships are explicit, reciprocal and non-transitive. Omitted pairs
// preserve the Stage 2 hostile default. Never use diplomacy as an ownership
// or private-state permission check.
export function npcRelationship(scenario,a,b){
 if(!idString(a)||!idString(b))return null;
 if(a===b)return 'own';
 return scenario?.relationships?.find(r=>pairKey(r.a,r.b)===pairKey(a,b))?.relation??'hostile';
}
export function npcHostile(scenario,a,b){return npcRelationship(scenario,a,b)==='hostile';}
// Use in existing enemy-only options without changing any legacy eligibility.
export function npcAttackAllowed(state,a,b){return !state.scenario?.npcScenario||npcHostile(state.scenario.npcScenario,a,b);}

export function validateNpcScenario(draft,members,ships,mapPreset){
 if(draft===undefined||draft===null)return null;
 const map=MAP_PRESETS[mapPreset],owners=new Map(members.map(m=>[m.user_id,m])),units=new Map(ships.map(s=>[s.id,s]));
 if(!own(MAP_PRESETS,mapPreset)||!map||owners.size!==members.length||owners.size<2||owners.size>4||!members.some(m=>m.role==='passive'))fail('NPC scenario requires a valid battle with an AI participant');
 if(!allowed(draft,['agreed','relationships','objectives','victoryMode','turnLimit'])||draft.agreed!==true||!Array.isArray(draft.relationships)||!Array.isArray(draft.objectives)||draft.relationships.length>6||draft.objectives.length>12)fail('Explicit agreed NPC scenario required');
 const seenPairs=new Set(),relationships=draft.relationships.map(r=>{
  if(!allowed(r,['a','b','relation'])||!idString(r.a)||!idString(r.b)||r.a===r.b||!owners.has(r.a)||!owners.has(r.b)||!NPC_RELATIONSHIPS.includes(r.relation))fail('Invalid participant relationship');
  const [a,b]=pair(r.a,r.b),key=pairKey(a,b);
  if(seenPairs.has(key))fail('Duplicate participant relationship');
  seenPairs.add(key);
  return {a,b,relation:r.relation};
 }).sort((a,b)=>pairKey(a.a,a.b).localeCompare(pairKey(b.a,b.b)));
 const victoryMode=draft.victoryMode??'elimination';
 if(!['elimination','objectives'].includes(victoryMode))fail('Invalid NPC victory mode');
 if(victoryMode==='objectives'&&(!draft.objectives.length||!Number.isInteger(draft.turnLimit)||draft.turnLimit<1||draft.turnLimit>99))fail('Objective victory requires missions and a turn limit of 1–99');
 if(victoryMode==='elimination'&&own(draft,'turnLimit'))fail('Turn limit requires objective victory mode');
 const scenario={agreed:true,relationships,objectives:[],...(own(draft,'victoryMode')?{victoryMode}:{}),...(victoryMode==='objectives'?{turnLimit:draft.turnLimit}:{})};
 const seenIds=new Set();
 for(const o of draft.objectives){
  if(!allowed(o,['id','ownerId','type','shipId','escortId','destination','untilTurn'])||!idString(o.id)||o.id.length>60||seenIds.has(o.id)||owners.get(o.ownerId)?.role!=='passive'||!NPC_OBJECTIVE_TYPES.includes(o.type)||!units.has(o.shipId))fail('Invalid NPC objective or objective owner');
  seenIds.add(o.id);
  const target=units.get(o.shipId),relation=npcRelationship(scenario,o.ownerId,target.owner_id);
  if(!['own','allied'].includes(relation))fail('Objective target must belong to the NPC or an explicitly allied fleet');
  const base={id:o.id,ownerId:o.ownerId,type:o.type,shipId:o.shipId};
  if(o.type==='protect'){
   if(!Number.isInteger(o.untilTurn)||o.untilTurn<1||o.untilTurn>99||own(o,'destination')||own(o,'escortId'))fail('Protect requires a completed-turn deadline from 1 to 99');
   scenario.objectives.push({...base,untilTurn:o.untilTurn});continue;
  }
  if(own(o,'untilTurn')||!allowed(o.destination,['q','r'])||!Number.isInteger(o.destination.q)||!Number.isInteger(o.destination.r)||!boardContains(map,o.destination))fail('Escort or escape requires a valid destination hex');
  if(o.type==='escape'){
   if(relation!=='own'||own(o,'escortId'))fail('Escape requires the NPC’s own ship');
   scenario.objectives.push({...base,destination:{q:o.destination.q,r:o.destination.r}});continue;
  }
  const escort=units.get(o.escortId);
  if(!escort||escort.owner_id!==o.ownerId||escort.id===target.id)fail('Escort requires a distinct ship belonging to the NPC');
  scenario.objectives.push({...base,escortId:escort.id,destination:{q:o.destination.q,r:o.destination.r}});
 }
 return scenario;
}

// Evaluate authoritative, already-projected unit snapshots only. Do not use
// unrevealed orders or a client's report of movement/damage. Callers must
// supply the actual completed turn, not the turn being played. A missing
// unit is not assumed destroyed: an incomplete snapshot is not evidence.
// Status is latched once resolved; this module does not yet decide victory.
const unavailable=u=>!!(u.destroyed||u.withdrawn||u.escaped||u.public_state?.condition?.shipDestroyed);
const distance=(a,b)=>(Math.abs(a.q-b.q)+Math.abs(a.r-b.r)+Math.abs(a.q-b.q+a.r-b.r))/2;
export function advanceNpcObjectives(scenario,{units,completedTurn},previous=[]){
 if(!scenario)return [];
 if(!Array.isArray(units)||!Number.isInteger(completedTurn)||completedTurn<0)fail('Authoritative NPC objective snapshot required');
 const byId=new Map(units.map(u=>[u.id,u])),prior=new Map(previous.map(x=>[x.id,x]));
 return scenario.objectives.map(o=>{
  const old=prior.get(o.id);
  if(old&&['achieved','failed'].includes(old.status))return {...old};
  const target=byId.get(o.shipId),escort=o.escortId?byId.get(o.escortId):null;
  let status='pending';
  if(target&&(unavailable(target)||!['own','allied'].includes(npcRelationship(scenario,o.ownerId,target.owner_id))||o.type==='escape'&&target.owner_id!==o.ownerId)||escort&&(unavailable(escort)||escort.owner_id!==o.ownerId))status='failed';
  else if(target&&o.type==='protect'&&completedTurn>=o.untilTurn)status='achieved';
  else if(target&&o.destination&&target.q===o.destination.q&&target.r===o.destination.r&&(o.type==='escape'||escort&&distance(target,escort)<=1))status='achieved';
  return {id:o.id,ownerId:o.ownerId,status};
 });
}

 // This validates voluntary direct attacks only. Normal rule validation must
 // still validate the action, ownership, arcs, power, range and readiness.
 // Incidental or compulsory damage is deliberately not treated as an attack.
export function assertNpcHostileTargets(scenario,actorId,targetIds,units){
 if(!scenario)return;
 const byId=new Map(units.map(u=>[u.id,u]));
 for(const id of targetIds){const unit=byId.get(id);if(!unit||!npcHostile(scenario,actorId,unit.owner_id))fail('Voluntary attack requires a hostile target');}
}
export function npcScenarioStatus(scenario,units,completedTurn,previous=[]){
 const objectives=advanceNpcObjectives(scenario,{units,completedTurn},previous).map(o=>o.status==='pending'&&scenario?.victoryMode==='objectives'&&completedTurn>=scenario.turnLimit?{...o,status:'failed'}:o);
 return {objectives,changes:objectives.filter(o=>o.status!=='pending'&&previous.find(p=>p.id===o.id)?.status!==o.status)};
}
// Scenario victory is deliberately independent of mission success; it does
// not turn allied ships into the same owner or grant shared order authority.
export function npcHostilePairs(scenario,ownerIds){
 const owners=[...new Set(ownerIds)],pairs=[];
 for(let i=0;i<owners.length;i++)for(let j=i+1;j<owners.length;j++)if(npcHostile(scenario,owners[i],owners[j]))pairs.push(pair(owners[i],owners[j]));
 return pairs;
}

// Navigation goals are separate from weapon targets. Only identified,
// visible positions of own or allied vessels may inform a mission.
export function npcMissionGoal(scenario,actorId,ship,positions,previous=[]){
 if(!scenario||ship?.owner_id!==actorId||unavailable(ship))return null;
 const pending=scenario.objectives.filter(o=>o.ownerId===actorId&&!previous.some(p=>p.id===o.id&&p.status!=='pending'));
 const find=id=>positions.find(p=>p.id===id&&!unavailable(p)&&!p.contactOnly&&Number.isInteger(p.q)&&Number.isInteger(p.r));
 const waypoint=(o,p,radius)=>({objectiveId:o.id,type:o.type,q:p.q,r:p.r,radius});
 // An explicit escape order takes priority over general defence.
 for(const o of pending)if(o.type==='escape'&&o.shipId===ship.id)return waypoint(o,o.destination,0);
 for(const o of pending)if(o.type==='escort'){
  if(o.shipId===ship.id)return waypoint(o,o.destination,0);
  if(o.escortId===ship.id){const target=find(o.shipId);if(target)return waypoint(o,target,1);}
 }
 for(const o of pending)if(o.type==='protect'){
  const target=find(o.shipId);if(target)return waypoint(o,target,ship.id===o.shipId?0:1);
 }
 return null;
}

// Alternative victory does not transfer authority or private information.
// In objective mode, each faction with missions succeeds only if all of
// its assigned objectives succeed; other factions have no mission score.
export function npcScenarioOutcome(scenario,initialOwners,survivingOwners,status,completedTurn){
 if(!scenario)return null;
 if(scenario.victoryMode==='objectives'){
  if(survivingOwners.length&&status.some(o=>o.status==='pending')&&completedTurn<scenario.turnLimit)return null;
  const owners=[...new Set(scenario.objectives.map(o=>o.ownerId))];
  return {reason:completedTurn>=scenario.turnLimit?'mission-deadline':'missions-resolved',winners:owners.filter(id=>scenario.objectives.filter(o=>o.ownerId===id).every(o=>status.some(x=>x.id===o.id&&x.status==='achieved')))};
 }
 if(npcHostilePairs(scenario,survivingOwners).length)return null;
 const combatants=new Set(npcHostilePairs(scenario,initialOwners).flat()),remaining=[...new Set(survivingOwners)].filter(id=>combatants.has(id));
 const allied=remaining.every((a,i)=>remaining.slice(i+1).every(b=>npcRelationship(scenario,a,b)==='allied'));
 return {reason:'hostilities-ended',winners:allied?remaining:[]};
}
