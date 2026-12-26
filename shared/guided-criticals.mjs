import {criticalBonusBreakdown} from './ship-enhancement-rules.mjs';
import {hullSystems,hullProfile} from './vorchar.mjs';
import {applyRailLoss,leastOccupiedRail} from './carrier-bay-operations.mjs';
import {attachedRails,criticalChecksForShip,resolveShipCritical,projectTrial} from './ship-condition.mjs';
import {replayMagazineExplosion} from './missile-magazine.mjs';
import {burstCriticalModifier,ionicCriticalModifier} from './burst-beam-rules.mjs';
const record=(s,type,details)=>s.journal.push({turn:s.turn,phase:s.phase,type,...details});
const shipFor=(s,r)=>s.ships.find(x=>x.id===r.check.shipId);
const reviewer=(s,r)=>r.rollerId===s.passivePlayerId?s.ships.find(x=>x.owner_id!==s.passivePlayerId).owner_id:r.rollerId;
function next(s){
 const r=s.criticalResolution;
 while(++r.index<r.queue.length){
  const check=r.queue[r.index],ship=s.ships.find(x=>x.id===check.shipId),marked=ship.private_state.trial.condition.damage.tracks[check.systemId].marked;
  if(check.kind==='external-rail'&&!attachedRails(ship.private_state.trial,check.systemId).length)continue;
  if(!['officers','magazine','control-destroyed','external-rail'].includes(check.kind)&&marked>=hullSystems(ship.private_state.trial.libraryId).find(system=>system.id===check.systemId).boxes)continue;
  Object.assign(r,{check:{...check,marked,modifier:check.kind==='external-rail'?0:marked+check.excess},stage:'critical_roll',rollerId:ship.owner_id,actorId:ship.owner_id,roll:null,secondaryRoll:null,result:null,requiresSecondary:false,railPending:null,magazinePending:null,magazineJournal:null,magazineBase:null,diffuserPending:null,diffuserSegments:[],blastPending:null,blastSelection:{}});return false;
 }
 s.criticalResolution=null;return true;
}
export function beginCriticals(s){
 const queue=s.ships.flatMap(ship=>criticalChecksForShip(ship.private_state.trial,s.turn).map(check=>({...check,id:ship.id+':'+check.id,shipId:ship.id})));
 if(!queue.length)return false;
 s.phase='critical_resolution';s.locks={};s.criticalResults=[];s.criticalResolution={queue,index:-1};next(s);record(s,'phase_advanced',{to:s.phase});return true;
}
export function advanceCriticals(s,playerId,command,die){
 const r=s.criticalResolution;
 if(!r||r.actorId!==playerId||r.check.id!==command.checkId||r.stage!==command.stage)throw new RangeError('This critical prompt has changed');
 const ship=shipFor(s,r),t=ship.private_state.trial;
 function settleRail(id){
  const resolved=resolveShipCritical(t,s.turn,r.check,r.roll,null,null,null,id);
  ship.private_state.trial=resolved.trial;
  applyRailLoss(s,ship,resolved.result);
  s.criticalResults.push({shipId:ship.id,...resolved.result});
  record(s,'external_rail_critical_resolved',{shipId:ship.id,result:resolved.result});
  return next(s);
 }
 if(r.stage==='rail_critical_choice'){
  if(command.type!=='critical-choice'||!r.railPending.includes(command.value))throw new RangeError('Choose an attached external rail');
  return settleRail(command.value);
 }
 if(r.stage==='blast_critical_choice'){
  const p=r.blastPending,type=command.value;if(command.type!=='critical-choice'||!['basic','penetrating','cluster'].includes(type)||(r.blastSelection[type]??0)>=p.ammo[type])throw new RangeError('Choose available blast ammunition');
  const selection={...r.blastSelection,[type]:(r.blastSelection[type]??0)+1};if(Object.values(selection).reduce((a,b)=>a+b,0)<p.required){r.blastSelection=selection;return false;}
  const resolved=resolveShipCritical(t,s.turn,r.check,r.roll,r.secondaryRoll,null,selection);ship.private_state.trial=resolved.trial;s.criticalResults.push({shipId:ship.id,...resolved.result});record(s,'blast_critical_resolved',{shipId:ship.id,result:resolved.result});return next(s);
 }
 if(r.stage==='diffuser_critical_choice'){
  const pending=r.diffuserPending;if(command.type!=='critical-choice'||!pending.choices.includes(command.value)||r.diffuserSegments.includes(command.value))throw new RangeError('Choose an eligible attached tendril');
  const selected=[...r.diffuserSegments,command.value];if(selected.length<pending.required){r.diffuserSegments=selected;return false;}
  const resolved=resolveShipCritical(t,s.turn,r.check,r.roll,r.secondaryRoll,selected);ship.private_state.trial=resolved.trial;s.criticalResults.push({shipId:ship.id,...resolved.result});record(s,'diffuser_critical_resolved',{shipId:ship.id,result:resolved.result});return next(s);
 }
 if(r.stage==='magazine_roll'||r.stage==='magazine_choice'){
  const p=r.magazinePending,choice=p.kind==='system';
  if(command.type!==(choice?'critical-choice':'critical-roll')||choice&&!p.choices.includes(command.value))throw new RangeError('Invalid magazine decision');
  r.magazineJournal.push({kind:p.kind,volley:p.volley,value:choice?command.value:die(20)});
  return advanceMagazine(s);
 }
 if(command.type==='critical-roll'&&['critical_roll','secondary_roll'].includes(r.stage)){
  if(r.stage==='critical_roll')r.roll=die(20);else r.secondaryRoll=die(20);
  const resolved=resolveShipCritical(t,s.turn,r.check,r.roll,r.secondaryRoll);r.result=resolved.result;r.railPending=resolved.railPending??null;r.requiresSecondary=resolved.requiresSecondary;r.diffuserPending=resolved.diffuserPending??null;r.blastPending=resolved.blastPending??null;
  r.stage=r.secondaryRoll===null?'critical_result':'secondary_result';r.actorId=reviewer(s,r);
  record(s,'critical_rolled',{shipId:ship.id,checkId:r.check.id,result:r.result,requiresSecondary:r.requiresSecondary});
 }else if(command.type==='critical-ok'&&['critical_result','secondary_result'].includes(r.stage)){
  record(s,'critical_acknowledged',{shipId:ship.id,checkId:r.check.id,stage:r.stage});
  if(r.railPending){
   if(r.rollerId===s.passivePlayerId)return settleRail(leastOccupiedRail(s,ship,r.railPending));
   r.stage='rail_critical_choice';r.actorId=r.rollerId;return false;
  }
  if(r.check.kind==='external-rail')return settleRail(null);
  if(r.blastPending){
   if(r.rollerId===s.passivePlayerId){const selection={};let left=r.blastPending.required;for(const type of ['basic','cluster','penetrating']){selection[type]=Math.min(left,r.blastPending.ammo[type]);left-=selection[type];}const resolved=resolveShipCritical(t,s.turn,r.check,r.roll,r.secondaryRoll,null,selection);ship.private_state.trial=resolved.trial;s.criticalResults.push({shipId:ship.id,...resolved.result});record(s,'blast_critical_resolved',{shipId:ship.id,result:resolved.result});return next(s);}
   r.stage='blast_critical_choice';r.actorId=r.rollerId;return false;
  }
  if(r.diffuserPending){r.stage='diffuser_critical_choice';r.actorId=r.rollerId;return false;}
  if(r.requiresSecondary){r.stage='secondary_roll';r.actorId=r.rollerId;return false;}
  const resolved=resolveShipCritical(t,s.turn,r.check,r.roll,r.secondaryRoll);if(resolved.result.magazineExplosion){r.magazineBase=resolved.trial;r.magazineJournal=[];r.result=resolved.result;return advanceMagazine(s);}ship.private_state.trial=resolved.trial;s.criticalResults.push({shipId:ship.id,...resolved.result});return next(s);
 }else throw new RangeError('Invalid critical action');
 return false;
}
function advanceMagazine(s){
 const r=s.criticalResolution,ship=shipFor(s,r),replay=replayMagazineExplosion({state:r.magazineBase.condition.damage,explosion:r.result.magazineExplosion,journal:r.magazineJournal});
 r.magazinePending=replay.pending;
 if(!replay.complete){r.stage=replay.pending.kind==='system'?'magazine_choice':'magazine_roll';r.actorId=ship.owner_id;return false;}
 const trial=structuredClone(r.magazineBase);trial.condition.damage=replay.state;ship.private_state.trial=projectTrial(trial,s.turn);
 r.result.magazineTrace=replay.trace;s.criticalResults.push({shipId:ship.id,...r.result});record(s,'magazine_explosion_resolved',{shipId:ship.id,explosion:r.result.magazineExplosion,trace:replay.trace});return next(s);
}
export function criticalView(s,playerId){const r=s.criticalResolution;if(!r)return null;const t=shipFor(s,r).private_state.trial,check=r.check;const modifierBreakdown=check.kind==='external-rail'?{}:r.result?.modifierBreakdown??{marked:check.marked,excess:check.kind==='overthrust'?check.excess:0,...criticalBonusBreakdown(hullProfile(t.libraryId),t,check.systemId),...(check.kind!=='overthrust'&&burstCriticalModifier(t,s.turn,check.systemId)?{burst:burstCriticalModifier(t,s.turn,check.systemId)}:{}),...(check.kind!=='overthrust'&&ionicCriticalModifier(t,s.turn,check.systemId)?{ionic:ionicCriticalModifier(t,s.turn,check.systemId)}:{})};return {...(r.railPending&&playerId===r.rollerId?{railPending:r.railPending}:{}),...(r.blastPending&&playerId===r.rollerId?{blastPending:r.blastPending,blastSelection:r.blastSelection}:{}),...(r.diffuserPending?{diffuserPending:r.diffuserPending,diffuserSegments:r.diffuserSegments}:{}),...(r.magazinePending?{magazinePending:r.magazinePending}:{}),modifierBreakdown,stage:r.stage,actorId:r.actorId,rollerId:r.rollerId,check:r.check,result:r.result,requiresSecondary:r.requiresSecondary,roll:r.roll,secondaryRoll:r.secondaryRoll,index:r.index+1,total:r.queue.length};}
