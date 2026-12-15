import {check,record,copy,integer,validateCampaign} from './campaign-state.mjs';

const READY=new Set(['combat','intercept','shadow']);
const mission=f=>f.mission??'combat';
const sameHex=(a,b)=>a?.kind==='system'&&b?.kind==='system'&&a.systemId===b.systemId&&a.hexId===b.hexId;
const sorted=xs=>[...xs].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);

// No client-supplied roster, position, outcome, or condition is trusted.
export function encounterPlan(s,encounterId,actorId){
 validateCampaign(s);
 check(s.setup?.consent?.some(c=>c.id===actorId&&c.accepted),'Encounter not found');
 const e=s.movement?.encounters.find(e=>e.id===encounterId&&e.decisions.some(d=>d.ownerId===actorId));
 check(e,'Encounter not found');
 const existing=s.battleLinks.find(b=>b.encounterId===e.id);
 if(existing)return {existing};
 check(s.status==='awaiting-battle'&&e.status==='battle-requested','Encounter has not requested combat');
 const fleets=sorted(s.taskForces.filter(f=>e.taskForceIds.includes(f.id)));
 check(fleets.length===e.taskForceIds.length&&fleets.every(f=>sameHex(f.location,e.location)),'Encounter fleets no longer occupy the same hex');
 const owners=[...new Set(fleets.map(f=>f.ownerId))].sort();
 check(owners.length===2&&owners.includes(actorId),'Encounter not found');
 const players=owners.map((user_id,i)=>({user_id,role:i===0?'host':'player'}));
 const units=sorted(s.units.filter(u=>e.taskForceIds.includes(u.taskForceId)&&u.condition.destroyed!==true&&u.condition.derelict!==true));
 check(units.every(u=>u.kind==='ship'),'Independent fighter deployment requires the campaign fighter adapter');
 check(players.every(p=>units.some(u=>u.ownerId===p.user_id)&&units.filter(u=>u.ownerId===p.user_id).length<=17),'Encounter requires legal opposing ship rosters');
 const entries=units.map(u=>{
  const f=fleets.find(f=>f.id===u.taskForceId),m=mission(f),opponents=fleets.filter(x=>x.ownerId!==f.ownerId);
  const ambushed=opponents.some(x=>mission(x)==='ambush');
  const surprised=ambushed&&!READY.has(m);
  return {unit:u,mission:m,readiness:surprised?'surprised':m==='convoy'?'cruise':m==='silent-running'?'unarmed':'ready',jumpCold:ambushed||m==='silent-running'};
 });
 return {encounter:e,players,entries};
}
export function prepareCampaignBattle(s,encounterId,actorId,gameId,engine){
 const plan=encounterPlan(s,encounterId,actorId);if(plan.existing)return plan;
 const {encounter,players,entries}=plan;
 // The actual battle engine must implement these states, not simply label
 // a fully armed battle "surprised" or "cruise". Fail before any DB writes.
 check(entries.every(x=>!['surprised','cruise'].includes(x.readiness)),'Encounter requires tactical-surprise or cruise-station rules not yet integrated');
 const sides=new Map(players.map((p,i)=>[p.user_id,i])),counts=new Map();
 const rows=[],unitMap=[];
 for(const x of entries){
  const u=x.unit;check(record(u.purchase)&&u.purchase.catalogId===u.catalogId,'Campaign ship purchase missing');
  check(u.condition.initial===true&&Object.keys(u.condition).length===1,'Persistent combat condition import requires the aftermath adapter; cannot reset damage or consumables');
  const hull=engine.lookup(u.catalogId);check(hull?.selectable&&hull.automaticCombatReady&&u.dataRevision===(hull.dataRevision??null),'Campaign hull revision unavailable');
  const i=counts.get(u.ownerId)??0;counts.set(u.ownerId,i+1);const side=sides.get(u.ownerId);
  const position={q:i,r:side===0?0:31,facing:side===0?2:5,speed:0};
  const battleUnitId=engine.newId();
  const row=engine.makeRow({unit:u,hull,position,battleUnitId});rows.push(row);
  unitMap.push({campaignUnitId:u.id,battleUnitId,ownerId:u.ownerId,taskForceId:u.taskForceId});
 }
 engine.validateRows(rows,players,s.definition.year);
 const battle=engine.create(rows,players,sides=>engine.die(sides,s));
 check(battle.status==='active'&&battle.turn===1&&battle.phase==='power'&&battle.ships.length===rows.length,'Invalid tactical battle initialisation');
 for(const x of entries){const map=unitMap.find(m=>m.campaignUnitId===x.unit.id),ship=battle.ships.find(u=>u.id===map.battleUnitId);check(ship&&ship.owner_id===x.unit.ownerId,'Battle ship mapping mismatch');engine.applyReadiness(ship,x);}
 const link={id:encounter.id,encounterId:encounter.id,gameId,pulse:s.pulse,taskForceIds:[...encounter.taskForceIds],unitMap,status:'active'};
 s.battleLinks.push(link);encounter.battleId=gameId;encounter.status='battle-active';s.journal.push({type:'campaign-battle-created',audience:players.map(p=>p.user_id),message:'Tactical battle created for this encounter'});
 return {battle,link,players,rows};
}
// Authoritative, server-only finished-state handoff. No campaign aftermath
// is applied here: Stage 6 will consume this exact snapshot and revision.
export function finishedBattleHandoff(link,stored,game){
 check(stored&&game&&game.id===link.gameId&&stored.revision===game.revision,'Tactical battle snapshot unavailable');
 const state=JSON.parse(stored.state_json);
 check(state.status==='finished'&&game.status==='finished','Tactical battle is not finished');
 const allowed=new Set(link.unitMap.map(m=>m.ownerId));
 check(state.winner==null||allowed.has(state.winner),'Unexpected tactical winner');
 check(Array.isArray(state.ships)&&state.ships.length===link.unitMap.length&&link.unitMap.every(m=>state.ships.some(u=>u.id===m.battleUnitId)),'Tactical roster changed unexpectedly');
 return {gameId:link.gameId,battleRevision:stored.revision,winner:state.winner??null,state,unitMap:copy(link.unitMap)};
}
