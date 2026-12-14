// Gated DEW ship combat. Stationary weapons are not registered ships or
// ballistic salvos. Snapshot their committed fire before the conventional
// tier applies damage; apply the already-rolled Standard particle volleys
// after that tier, before later fighter fire and critical checks.
import {dewWeaponProfile,rollDewFire} from './dew-mine-fire.mjs';
import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition,projectTrial} from './ship-condition.mjs';
import {crewDefence} from './crew-rules.mjs';
import {facingDirections} from './weapon-targeting.mjs';
import {shieldSelectionForAttack,jammerBlocksLink,interceptorWebForAttack,applyExposure} from './advanced-defences.mjs';
import {elintAttackEffects} from './elint.mjs';
import {phaseDefenceModifier} from './shadow-phasing.mjs';
import {validateDefensiveAssignment} from './fire-orders.mjs';
import {interceptModifiers} from './weapon-interception.mjs';
import {advanceBallisticShipAttack} from './ballistic-ship-impact.mjs';
import {segmentedAttackId} from './shadow-slicer.mjs';
import {rollDice} from './dice.mjs';
const need=(v,m)=>{if(!v)throw new RangeError(m)};
const trial=u=>u?.private_state?.trial;
const live=(u,t)=>!!trial(u)&&!u.withdrawn&&!u.escaped&&!effectiveCondition(trial(u),t).shipDestroyed;
const record=(s,type,fields)=>s.journal.push({turn:s.turn,phase:s.phase,type,...fields});
const ident=(s,m)=>JSON.stringify(['dew-mine',s.turn,m.id]);
const key=segmentedAttackId;
function sourceFor(s,m,target){
 const source={id:JSON.stringify(['dew-source',m.id]),owner_id:m.side,label:m.name+' Mine',kind:'mine',q:m.q,r:m.r,facing:0,ewAllocation:{offensive:{},defensive:0},sameHexPrevious:{}};
 const last=s.lastHexEntry?.[target.id];
 if(last&&m.q===target.q&&m.r===target.r&&(last.q!==m.q||last.r!==m.r))source.sameHexPrevious[target.id]={shooter:{q:m.q,r:m.r},target:{q:last.q,r:last.r}};
 return source;
}
export function dewShipEntries(s,units=s.ships,playerId=null){
 if(!s.minefield?.dewShipCombatResearch)return [];
 return s.minefield.mines.flatMap(m=>{
  const p=m.pending;if(m.kind!=='dew'||m.destroyed||p?.turn!==s.turn||p.targetClass==='fighter')return [];
  const target=units.find(u=>u.id===p.targetId);
  if(!live(target,s.turn)||playerId!==null&&target.owner_id!==playerId)return [];
  const source=sourceFor(s,m,target),aspect=facingDirections(source,target);
  const shield=shieldSelectionForAttack({attacker:source,target,turn:s.turn});
  return [{id:ident(s,m),mine:m,source,target,aspect,shield,weapon:dewWeaponProfile(m.cardId)}];
 });
}
// Reuse the ordinary reserved-gun geometry and interception rating machinery.
// The existing independent attack interface accepts a source/target pair
// (also used for fighter attacks). A DEW is a single non-ballistic shot, not
// a fighter flight: flightSize=1 prevents any multi-fighter reduction.
function attackRow(e,direction){
 return {id:e.id,source:e.source,target:e.target,direction,interceptable:true,technologyOrigin:'younger-race',weaponCategory:'particle',flightSize:1};
}
function defenseContext(s,units,entries,directions={}){
 const attacks=entries.map(e=>attackRow(e,directions[e.id]??e.aspect.direction)),sources=entries.map(e=>e.source);
 return {ships:[...units,...sources],declarations:s.declarations??[],fighterAttacks:attacks,directions:Object.fromEntries(entries.map(e=>[e.source.id+':'+e.target.id,directions[e.id]??e.aspect.direction]))};
}
export function dewDefenceView(s,units,playerId){
 if(s.phase!=='fire_resolution'||s.dewTier||s.dewResolvedTurn===s.turn)return [];
 const entries=dewShipEntries(s,units,playerId);
 const reserves=(s.declarations??[]).filter(d=>d.playerId===playerId).flatMap(d=>d.fire.shots.filter(o=>o.role==='defensive'));
 return entries.map(e=>{
  const directions=e.aspect.requiresChoice?e.aspect.choices??[]:[e.aspect.direction];
  const allowedGuns=reserves.filter(r=>directions.some(direction=>{
   try{return validateDefensiveAssignment({playerId,...defenseContext(s,units,[e],{[e.id]:direction}),assignments:[{shipId:r.shipId,mountId:r.mountId,gun:r.gun,...(r.slicerSegment!==undefined?{slicerSegment:r.slicerSegment}:{}),attackId:e.id}]}).assignments.length>0;}catch{return false;}
  })).map(key);
  return {id:e.id,sourceLabel:e.source.label,targetId:e.target.id,targetLabel:e.target.label,origin:{q:e.source.q,r:e.source.r},weaponLabel:e.weapon.name,allowedGuns,requiresAspect:e.aspect.requiresChoice===true,aspectChoices:e.aspect.choices??[],shieldChoices:e.shield.requiresChoice?e.shield.choices:[]};
 });
}
export function validateDewDefence(s,units,playerId,command,ordinary=[]){
 const assignments=command.dewAssignments??[],directions=command.dewDirections??{},shieldChoices=command.dewShieldChoices??{};
 need(Array.isArray(assignments)&&assignments.length<=100&&directions&&typeof directions==='object'&&!Array.isArray(directions)&&shieldChoices&&typeof shieldChoices==='object'&&!Array.isArray(shieldChoices),'Invalid DEW defence');
 const entries=dewShipEntries(s,units,playerId),ids=new Set(entries.map(e=>e.id)),used=new Set(ordinary.map(key));
 need(Object.keys(directions).every(id=>ids.has(id))&&Object.keys(shieldChoices).every(id=>ids.has(id)),'Unknown DEW defence target');
 for(const e of entries){
  if(e.aspect.requiresChoice)need(e.aspect.choices?.includes(directions[e.id]),'Choose the DEW incoming aspect');
  else need(directions[e.id]===undefined||directions[e.id]===e.aspect.direction,'Invalid DEW incoming aspect');
  if(e.shield.requiresChoice)need(e.shield.choices.some(c=>c.id===shieldChoices[e.id]),'Choose the covering DEW shield');
  else need(shieldChoices[e.id]===undefined||shieldChoices[e.id]===e.shield.shield?.id,'Invalid DEW shield');
 }
 for(const a of assignments){need(a&&ids.has(a.attackId)&&!used.has(key(a)),'DEW interception must use a unique reserved gun');used.add(key(a));}
 const valid=validateDefensiveAssignment({playerId,...defenseContext(s,units,entries,directions),assignments});
 return {assignments:valid.assignments,directions:structuredClone(directions),shieldChoices:structuredClone(shieldChoices)};
}
function reserveSurvives(s,a){
 const u=s.ships.find(x=>x.id===a.shipId),t=trial(u);
 if(!live(u,s.turn)||!t)return false;
 const c=effectiveCondition(t,s.turn);
 return !c.powerOff&&!c.commandDisabled&&!c.destroyedSystems.includes(a.mountId)&&!c.weapons[a.mountId]?.destroyedGuns?.includes(a.gun)&&!t.powerAllocation?.deactivated?.includes(a.mountId)&&(s.declarations??[]).some(d=>d.fire.shots.some(x=>x.role==='defensive'&&key(x)===key(a)))&&!(s.defences??[]).some(d=>(d.ballistic?.assignments??[]).some(x=>key(x)===key(a)));
}
// Snapshot before stationary mine fire or normal ship damage. If a mine is
// destroyed during that same tier its rolled shot is retained.
export function prepareDewShipTier(s,units,die){
 if(!s.minefield?.dewShipCombatResearch||s.dewTier||s.dewResolvedTurn===s.turn)return;
 const entries=dewShipEntries(s,units),attacks=[],spent=[];
 for(const e of entries){
  const d=(s.defences??[]).find(d=>d.playerId===e.target.owner_id)?.dew??{assignments:[],directions:{},shieldChoices:{}};
  const direction=e.aspect.requiresChoice?d.directions[e.id]:e.aspect.direction;
  need(direction&&(!e.aspect.requiresChoice||e.aspect.choices?.includes(direction)),'DEW aspect is unresolved');
  const shield=shieldSelectionForAttack({attacker:e.source,target:e.target,turn:s.turn,selectedId:d.shieldChoices[e.id]});
  need(!shield.requiresChoice,'DEW shield choice unresolved');
  const assignments=d.assignments.filter(a=>a.attackId===e.id&&reserveSurvives(s,a));
  const {ships,fighterAttacks}=defenseContext(s,units,[e],{[e.id]:direction});
  const modifiers=interceptModifiers({declarations:s.declarations??[],defences:[{playerId:e.target.owner_id,defence:{assignments},directions:{}}],ships,fighterAttacks,scenario:s.scenario});
  const hull=hullProfile(trial(e.target).libraryId),baseDefence=crewDefence(hull,e.target)[direction]+phaseDefenceModifier(e.target,s.turn,false);
  const ew=elintAttackEffects({shooter:e.source,target:e.target,units,initial:s.ewSnapshot??units,disruptions:s.elintDisruptions??[],baseDefence,turn:s.turn});
  const result=rollDewFire(e.mine,{turn:s.turn,targetId:e.target.id,targetClass:e.mine.pending.targetClass,baseDefence,defensiveEW:(trial(e.target).ewAllocation?.defensive??0)+ew.defensive,lockOn:!jammerBlocksLink(e.source,e.target,s.turn),shieldPenalty:shield.shield?.strength??0,otherModifier:interceptorWebForAttack({attacker:e.source,target:e.target,turn:s.turn})??0,committedInterception:modifiers[e.id]??{total:0,contributions:[]}},die);
  // Only spend defensive reserves when an actual shot is fired.
  if(result.fired)spent.push(...assignments);
  Object.assign(e.mine,result.mine);delete e.mine.pending;
  record(s,'dew_mine_fire',{mineId:e.mine.id,targetId:e.target.id,weaponId:e.weapon.weaponId,roll:result.roll,toHit:result.toHit,hit:result.hit,fired:result.fired,damage:result.damage,damageDice:result.damageDice,visibleTo:[e.mine.side,e.target.owner_id]});
  if(!result.hit)continue;
  const [locationRoll]=rollDice(die,20,1,{actorId:e.mine.side,unitId:e.source.id,targetId:e.target.id,attackId:e.id,label:'DEW Hit Location'});
  attacks.push({salvo:{id:e.id,turn:s.turn,sourceId:e.source.id,ownerId:e.mine.side,targetId:e.target.id,weaponId:e.weapon.weaponId},preview:{origin:e.source,incoming:e.aspect,direction,shield:shield.shield,defenderId:e.target.owner_id,turn:s.turn,targetGeometry:{id:e.target.id,q:e.target.q,r:e.target.r,facing:e.target.facing,public_state:{rolled:trial(e.target).movement?.state?.rolled??false}}},result:{roll:result.roll,hits:1},volleys:[{damage:result.damage,damageDice:result.damageDice,locationRoll,primaryRoll:null}]});
 }
 for(const a of spent){const t=trial(s.ships.find(u=>u.id===a.shipId)),history=t?.weaponReadiness?.[a.mountId]?.[a.gun];if(history)history.lastFiredTurn=s.turn;}
 s.dewTier={turn:s.turn,attacks,index:0,choices:{}};
}
export function settleDewShipTier(s,die){
 if(!s.minefield?.dewShipCombatResearch||s.dewResolvedTurn===s.turn)return true;
 const tier=s.dewTier;if(!tier)return true;
 while(tier.index<tier.attacks.length){
  const a=tier.attacks[tier.index],target=s.ships.find(u=>u.id===a.salvo.targetId);
  if(!target||trial(target).condition.damage.shipDestroyed){tier.index++;continue;}
  const t=trial(target),result=advanceBallisticShipAttack(a,t.condition.damage,{die,turn:s.turn,choices:{0:tier.choices[a.salvo.id]??{}},adaptiveArmour:t.advancedSystems?.adaptiveArmour??null,baseSectionLedger:s.baseSectionChoices??{},standardDamageCategory:'particle',standardDamageOrigin:'younger-race',locationLabel:'DEW'});
  tier.attacks[tier.index]=result.attack;
  if(!result.complete){s.dewPending={...result.pending,choiceType:result.pending.choiceType};return false;}
  t.condition.damage=result.state;for(const e of result.exposures??[])applyExposure(t,{...e,turn:s.turn});
  target.private_state.trial=projectTrial(t,s.turn);
  if(result.baseSectionLedger)s.baseSectionChoices=result.baseSectionLedger;
  record(s,'dew_mine_damage',{attackId:a.salvo.id,targetId:target.id,trace:result.trace,visibleTo:[a.salvo.ownerId,target.owner_id]});tier.index++;
 }
 delete s.dewPending;delete s.dewTier;s.dewResolvedTurn=s.turn;return true;
}
export function chooseDewShipDamage(s,playerId,command){
 const p=s.dewPending,tier=s.dewTier;
 need(p&&tier&&p.actorId===playerId&&command.type==='dew-choice'&&command.attackId===p.attackId&&p.choices.includes(command.value),'Choose the current DEW defender decision');
 const c=tier.choices[p.attackId]??={};
 if(p.choiceType==='hitChart')c.sideChoice=command.value;
 else if(p.choiceType==='system')c.systemChoice=command.value;
 else if(p.choiceType==='diffuser')(c.diffuserJournal??=[]).push(command.value);
 else need(false,'Unsupported DEW damage choice');
 delete s.dewPending;
}
export function dewPendingView(s,viewer){const p=s.dewPending;return p?p.actorId===viewer?{...p}: {waiting:true}:null;}
