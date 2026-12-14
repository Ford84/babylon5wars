import {npcAttackAllowed} from './battle-ai-scenario.mjs';
import {thresholdExplanation,boardingExplanation,boardingModifierParts,CRASH_DAMAGE_TABLE} from './roll-presentation.mjs';
// Registered racial assault-shuttle crash-landing assaults, followed by sabotage before criticals.
// Other mission and pod tables live in boarding-rules; do not expose unsupported actions.
import {canWreakHavoc,marineQuality,applyHavoc,rescueObjectives,satelliteEligible,captureGarrison,captureDefenderLoss,captureMorale,captureHit,transferCapturedShip} from './marine-mission-effects.mjs';
import {vorchanHitToken} from './vorchan-damage.mjs';
import {retreatToPod} from './breaching-pod-battle.mjs';
import {inherentMarines,boardingModifier,missionOutcome,crashLandingGeometry,crashLandingResult,crashLandingModifier} from './boarding-rules.mjs';
import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition,projectTrial} from './ship-condition.mjs';
import {officerModifiers,officerState} from './officer-rules.mjs';
import {isAssaultShuttle,armedShuttleProfile} from './combat-flyers.mjs';
import {rollDice} from './dice.mjs';
const trial=x=>x.private_state.trial, hull=x=>hullProfile(trial(x).libraryId);
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const event=(s,type,data)=>s.journal.push({turn:s.turn,phase:s.phase,type,...data});
const live=(s,x)=>x&&!x.withdrawn&&!effectiveCondition(trial(x),s.turn).shipDestroyed;
const ship=(s,id)=>s.ships.find(x=>x.id===id);
const security=x=>officerModifiers(hull(x),officerState(trial(x),hull(x))).boardingShift;
export const reserve=x=>trial(x).marineReserve??inherentMarines(hull(x));
export function marineLoadOptions(s,carrier){return {reserve:reserve(carrier),eligible:(s.shuttles??[]).filter(x=>x.carrierId===carrier.id&&isAssaultShuttle(x)&&x.status==='aboard'&&!x.marineLoaded).map(x=>x.id)};}
export function validateMarineLoad(s,carrier,load,launch,loss){
 const o=marineLoadOptions(s,carrier);check(Array.isArray(load)&&new Set(load).size===load.length&&load.length<=o.reserve&&load.every(id=>o.eligible.includes(id)&&launch.includes(id)&&!loss.includes(id)),'Invalid Marine loading');return load;
}
export function loadMarines(s,carrier,ids){if(!ids.length)return;trial(carrier).marineReserve=reserve(carrier)-ids.length;for(const id of ids){s.shuttles.find(x=>x.id===id).marineLoaded=true;event(s,'marine_loaded',{carrierId:carrier.id,craftId:id});}}
export function crashOptions(s,ownerId){
 if(!s.operations||s.mapEnvironment==='hyperspace')return [];
 return (s.shuttles??[]).filter(x=>x.owner_id===ownerId&&isAssaultShuttle(x)&&x.marineLoaded&&x.crashAttemptTurn!==s.turn&&x.status==='deployed'&&x.movement?.turn===s.turn&&x.movement.remaining===0&&!(s.tractorLinks??[]).some(l=>l.targetId===x.id)).flatMap(x=>s.ships.filter(y=>y.owner_id!==ownerId&&npcAttackAllowed(s,ownerId,y.owner_id)&&live(s,y)&&crashLandingGeometry(x,{...y,class:hull(y).class},{hangarIntact:effectiveCondition(trial(y),s.turn).hangarCapacity>0&&hull(y).scs.systems.some(b=>b.id==='hangar'&&b.kind==='hangar'&&trial(y).condition.damage.tracks[b.id]?.marked<b.boxes),hangarFacing:hull(y).hangarFacing??null})).map(y=>({craftId:x.id,craftLabel:x.label,targetId:y.id,targetLabel:y.label})));
}
export function crashActors(s){return [...new Set((s.shuttles??[]).map(x=>x.owner_id))].filter(id=>!s.locks[id]&&crashOptions(s,id).length);}
function directDamage(s,target,id,amount,ignoreArmour){
 const t=trial(target),d=t.condition.damage,sys=hull(target).scs.systems.find(x=>x.id===id),track=d.tracks[id];
 check(sys&&track&&Number.isInteger(amount)&&amount>=0,'Invalid boarding damage');
 const armour=ignoreArmour?0:Math.max(0,sys.armour-(d.armourLoss?.[id]??0)),marked=Math.min(sys.boxes-track.marked,Math.max(0,amount-armour));
 track.marked+=marked;if(marked&&!d.criticalCandidates.includes(id))d.criticalCandidates.push(id);
 target.private_state.trial=projectTrial(t,s.turn);return {systemId:id,amount,armour,marked};
}
export function commitCrash(s,ownerId,command,die){
 if(command.type==='boarding-approach-done'){s.locks[ownerId]=true;return;}
 const option=crashOptions(s,ownerId).find(o=>o.craftId===command.craftId&&o.targetId===command.targetId);
 check(command.type==='boarding-crash'&&option,'Illegal crash landing');
 const c=s.shuttles.find(x=>x.id===option.craftId),target=ship(s,option.targetId),h=hull(target),context={actorId:ownerId,unitId:c.id,targetId:target.id};
 const profile=armedShuttleProfile(c),craft={boxes:profile.boxes,armour:profile.armour,damage:c.damage},t={class:h.class,speed:target.speed},modifier=crashLandingModifier(t);
 const roll=rollDice(die,20,1,{...context,label:'Crash Landing Attempt',presentation:thresholdExplanation({title:'Crash Landing Results',threshold:13,comparison:'atLeast',modifier,lines:['Target Class: '+t.class.replaceAll('_',' '),'Target Speed: '+Math.abs(t.speed),'Class And Speed Modifier: '+modifier],success:'Successful Crash Landing',failure:'Crash Landing Fails'})})[0];
 const preview=crashLandingResult(craft,t,roll);
 c.crashAttemptTurn=s.turn;
 if(!preview.success){event(s,'boarding_crash_failed',{...option,...preview});return;}
 const geometry={frontFirstWithInitiative:(s.unitMoveOrder??[]).indexOf(c.id)>(s.unitMoveOrder??[]).indexOf(target.id)&&c.facing===(c.motionFacing??c.facing)&&c.speed>0,headOn:(c.facing+3)%6===target.facing},factor=Math.max(0,craft.boxes+craft.armour-craft.damage),damageModifier=1+Number(geometry.frontFirstWithInitiative)+Number(geometry.headOn);
 const presentation={kind:'operational',title:'Crash Landing Damage Results',modifier:damageModifier,lines:['Damage Factor: '+craft.boxes+' Structure + '+craft.armour+' Armour − '+craft.damage+' Damage = '+factor,'Base Modifier +1',...(geometry.frontFirstWithInitiative?['Front-First With Initiative +1']:[]),...(geometry.headOn?['Head-On +1']:[]),'Successful Crash Destroys The Shuttle'],rows:CRASH_DAMAGE_TABLE.map(([lo,hi,label],i)=>[lo,hi,label+' · '+Math.round(factor*[.25,.5,.75,1][i])+' Damage Before Armour'])};
 const damageRoll=rollDice(die,20,1,{...context,label:'Crash Landing Damage',presentation})[0],result=crashLandingResult(craft,t,roll,damageRoll,geometry);
 const damage=directDamage(s,target,'hangar',result.hangarDamage,false);
 c.status='destroyed';c.damage=profile.boxes;c.marineLoaded=false;
 (s.boardingParties??=[]).push({id:c.id+':marines',ownerId,sourceId:c.carrierId,targetId:target.id,section:h.scs.systems.find(x=>x.id==='hangar').section,status:'aboard',casualties:0,enteredTurn:s.turn});
 event(s,'boarding_crash_succeeded',{...option,...result,damage});
}
function partyLive(s,p){return p.status==='aboard'&&live(s,ship(s,p.targetId))&&ship(s,p.targetId).owner_id!==p.ownerId&&npcAttackAllowed(s,p.ownerId,ship(s,p.targetId).owner_id);}
function missionModifierInputs(s,p,target){return {casualties:p.casualties??0,attackerCanRam:!!s.scenario?.rammingPlayers?.includes(p.ownerId),defenderCanRam:!!s.scenario?.rammingPlayers?.includes(target.owner_id),attackerSoldiers:marineQuality(ship(s,p.sourceId)),defenderSoldiers:marineQuality(target)};}
function primaryDamage(s,target,p,die){
 const context={actorId:p.ownerId,unitId:p.id,targetId:target.id},h=hull(target);
 // Reroll structure on the printed primary chart, and choose a surviving
 // system if the result contains multiple candidates.
 if(!h.hitCharts.primary.some(row=>row[2]!=='primary_structure'&&row[2]!=='structure'))return null;
 for(let i=0;i<100;i++){
  const roll=rollDice(die,20,1,{...context,label:'Havoc Primary Hit Location'})[0];
  const hit=vorchanHitToken({incoming:'forward',locationRoll:roll,libraryId:h.id,forcedChart:'primary'});
  const candidates=(hit.candidates??[]).filter(id=>h.scs.systems.some(x=>x.id===id&&x.kind!=='structure'));
  if(!candidates.length)continue;
  const id=candidates.find(id=>trial(target).condition.damage.tracks[id].marked<h.scs.systems.find(x=>x.id===id).boxes)??candidates[0];
  const amount=rollDice(die,6,1,{...context,label:'Havoc System Damage'})[0];return directDamage(s,target,id,amount,true);
 }
 return null;
}
export function marineOptions(s,ownerId){
 return (s.boardingParties??[]).filter(p=>p.ownerId===ownerId&&partyLive(s,p)&&p.lastMissionTurn!==s.turn).map(p=>{
 const target=ship(s,p.targetId),t=trial(target),section=p.sectionAlreadyDestroyed?'primary':p.section;
 const systems=hull(target).scs.systems.filter(x=>x.section===section&&x.kind!=='structure'&&x.kind!=='passengers'&&t.condition.damage.tracks[x.id]?.marked<x.boxes).map(x=>({id:x.id,label:x.displayName??x.id.replaceAll('_',' ')}));
 return {partyId:p.id,targetId:p.targetId,targetLabel:target.label,casualties:p.casualties,canRetreat:!!p.podId&&p.mission!=='havoc',mission:p.mission??null,systems:p.mission?[]:systems,canHavoc:!p.mission&&canWreakHavoc(s,p),canCapture:(!p.mission||p.mission==='capture')&&!satelliteEligible(target),garrison:captureGarrison(target),objectives:!p.mission?rescueObjectives(s,p).map(o=>({id:o.id,label:o.label??o.id})):[],canDeactivate:!p.mission&&satelliteEligible(target)&&!t.marineSatellite};
 });
}
export function marineActors(s){return s.boardingPending?[s.boardingPending.actorId]:[...new Set((s.boardingParties??[]).map(p=>p.ownerId))].filter(id=>marineOptions(s,id).length);}
function settleMission(s,pending,shift,die){
 const p=s.boardingParties.find(x=>x.id===pending.partyId),target=ship(s,p.targetId),mission=pending.mission??'sabotage';
 if(mission==='capture'){
  p.captureHit=captureHit(pending.roll,marineQuality(ship(s,p.sourceId)),captureMorale(s,p.ownerId),shift);p.lastMissionTurn=s.turn;
  s.boardingPending=null;event(s,'marine_capture_attack',{partyId:p.id,targetId:target.id,roll:pending.roll,shift,hit:p.captureHit});return;
 }
 const r=missionOutcome(mission,pending.roll,pending.modifier,shift),context={actorId:p.ownerId,unitId:p.id,targetId:p.targetId};let damage=null,effect=null;
 if(mission==='sabotage'&&r.damageDice){const dice=rollDice(die,6,r.damageDice,{...context,label:'Marine Sabotage Damage',formula:r.damageDice+'D6+'+r.damageBonus});damage=directDamage(s,target,pending.systemId,dice.reduce((a,b)=>a+b,r.damageBonus),true);}
 if(mission==='havoc'){if(r.damageDice)damage=primaryDamage(s,target,p,die);if(r.temporary)effect=applyHavoc(target,r.temporary,s.turn,die,context);}
 if(mission==='rescue'&&r.outcome.startsWith('success')){(s.marineObjectiveResults??=[]).push({id:pending.objectiveId,ownerId:p.ownerId,targetId:target.id,turn:s.turn,result:r.outcome});if(r.outcome==='success'&&p.podId)retreatToPod(s,p);}
 if(mission==='satellite'&&r.outcome==='deactivated'){const controlled=hull(target).controlled!==false;trial(target).marineSatellite=controlled?{holdingPartyId:p.id}:{permanent:true};if(controlled)p.mission='satellite-hold';}
 if(mission==='satellite'&&r.outcome==='temporary-deactivation-killed')trial(target).marineSatellite={untilTurn:s.turn+1};
 p.lastMissionTurn=s.turn;p.casualties=(p.casualties??0)+r.casualtyPenalty;if(['killed','captured','success-killed','temporary-deactivation-killed'].includes(r.outcome))p.status=r.outcome==='captured'?'captured':'killed';
 s.boardingPending=null;event(s,'marine_'+mission,{partyId:p.id,targetId:p.targetId,...r,damage,effect,objectiveId:pending.objectiveId});
}
export function commitMarine(s,ownerId,command,die){
 if(s.boardingPending){const p=s.boardingPending;check(command.type==='boarding-security'&&ownerId===p.actorId&&Number.isInteger(command.shift)&&Math.abs(command.shift)<=security(ship(s,p.targetId)),'Invalid Security Officer adjustment');settleMission(s,p,command.shift,die);return;}
 const o=marineOptions(s,ownerId).find(o=>o.partyId===command.partyId);check(o,'Choose an active Marine contingent');
 const p=s.boardingParties.find(x=>x.id===o.partyId),target=ship(s,p.targetId);
 if(command.type==='marine-stand-down'){check(p.mission!=='havoc','Havoc cannot be abandoned');if(p.podId&&retreatToPod(s,p)){event(s,'marine_retreated',{partyId:p.id,targetId:p.targetId});return;}p.lastMissionTurn=s.turn;p.status='captured';event(s,'marine_surrendered',{partyId:p.id,targetId:p.targetId});return;}
 if(command.type==='marine-hold'&&p.mission==='satellite-hold'){p.lastMissionTurn=s.turn;return;}
 const mission=command.type.replace(/^marine-/,'');
 check(mission==='sabotage'&&!p.mission&&o.systems.some(x=>x.id===command.systemId)||mission==='havoc'&&(o.canHavoc||p.mission==='havoc')||mission==='capture'&&o.canCapture||mission==='rescue'&&o.objectives.some(x=>x.id===command.objectiveId)||mission==='satellite'&&o.canDeactivate,'Illegal Marine mission');
 if(mission==='havoc'||mission==='capture')p.mission=mission;
 const objective=mission==='rescue'?rescueObjectives(s,p).find(x=>x.id===command.objectiveId):null;
 const inputs=missionModifierInputs(s,p,target),elite=Number(marineQuality(ship(s,p.sourceId))===2),morale=Number(captureMorale(s,p.ownerId));
 const modifier=mission==='capture'?-elite-morale:boardingModifier(inputs)+(objective?(objective.guarded===false?-3:0)+(objective.modifier??0):0);
 const lines=mission==='capture'?[...(elite?['Elite Marines −1']:[]),...(morale?['Space Victory −1']:[])]:[...boardingModifierParts(inputs),...(objective?.guarded===false?['Unguarded Objective −3']:[]),...(objective?.modifier?['Objective Modifier '+objective.modifier]:[])];
 const presentation=boardingExplanation(mission,modifier,security(target),lines),roll=rollDice(die,10,1,{actorId:p.ownerId,unitId:p.id,targetId:p.targetId,label:'Marine '+mission,presentation})[0];
 const pending={presentation,mission,partyId:p.id,targetId:p.targetId,systemId:command.systemId,objectiveId:command.objectiveId,roll,modifier,actorId:target.owner_id};
 if(security(target)){s.boardingPending=pending;event(s,'marine_security_decision',{...pending});}else settleMission(s,pending,0,die);
}
export function resolveMarineCaptures(s,die){
 if(s.captureResolvedTurn===s.turn)return;
 const all=(s.boardingParties??[]).filter(p=>partyLive(s,p)&&p.mission==='capture'&&p.lastMissionTurn===s.turn);
 for(const targetId of new Set(all.map(p=>p.targetId))){
  const target=ship(s,targetId),parties=all.filter(p=>p.targetId===targetId&&p.ownerId!==target.owner_id);if(!parties.length)continue;
  const count=captureGarrison(target),rolls=count?rollDice(die,10,count,{actorId:target.owner_id,unitId:target.id,label:'Capture Defence',presentation:boardingExplanation('capture',-Number(marineQuality(target)===2)-Number(captureMorale(s,target.owner_id)),0,[count+' Defending Contingents',...(marineQuality(target)===2?['Elite Marines −1']:[]),...(captureMorale(s,target.owner_id)?['Space Victory −1']:[])])}):[];
  const killed=Math.min(parties.length,rolls.filter(r=>captureHit(r,marineQuality(target),captureMorale(s,target.owner_id))).length),defenderLoss=Math.min(count,parties.filter(p=>p.captureHit).length);
  captureDefenderLoss(target,defenderLoss);
  for(const p of parties.slice(0,killed))p.status='killed';
  const survivors=parties.filter(p=>p.status==='aboard');event(s,'marine_capture_round',{targetId,defenderRolls:rolls,attackerLoss:killed,defenderLoss,defendersRemaining:captureGarrison(target),attackersRemaining:survivors.length});
  if(!captureGarrison(target)&&survivors.length)event(s,'ship_captured',transferCapturedShip(s,target,survivors[0].ownerId,survivors));
 }
 s.captureResolvedTurn=s.turn;
}
export function boardingView(s,ownerId){return {approaches:s.phase==='boarding_approach'?crashOptions(s,ownerId):[],missions:s.phase==='marine_attack'&&!s.boardingPending?marineOptions(s,ownerId):[],pending:s.boardingPending??null,parties:(s.boardingParties??[]).filter(x=>x.ownerId===ownerId||ship(s,x.targetId)?.owner_id===ownerId)};}
