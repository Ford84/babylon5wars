import {weaponTechnologyOrigin} from './first-one-technology.mjs';
import {graviticShieldConfig} from './gravitic-shields.mjs';
import {isConfederationHybridShield} from './confederation-rules.mjs';
import {advancedEMImmune} from './advanced-armour.mjs';
import {lcvFacingHitCandidates} from './lcv-hit-geometry.mjs';
// AoG 2E Compendium PDF pp87–88; Kitchen Sink 8.6.2.
import {hullProfile} from './hull-registry.mjs';
import {fighterFlightStatus,fighterFlightData} from './centauri-combat-data.mjs';
import {facingDirections} from './weapon-targeting.mjs';
import {vorchanHitToken} from './vorchan-damage.mjs';
import {fixedSystemPower,shockReactorCapacityForHull} from './advanced-ship-state.mjs';
import {crewJumpDelay,crewQuality} from './crew-rules.mjs';
import {applyBurstBeamHit,burstFighterChoices} from './burst-beam-rules.mjs';
export const isBurstBeam=w=>w?.id==='burst-beam';
const fail=m=>{throw new RangeError(m);};
const trial=u=>u?.private_state?.trial;
const hull=u=>hullProfile(u.public_state?.libraryId??trial(u)?.libraryId);
export function burstTargetEligible(target){
 if(target?.kind==='fighter-flight')return target.status==='deployed'&&!/super[- ]heavy/i.test(fighterFlightData(target.flightType).class);
 // Standard Burst Beam rules explicitly specify ships and fighters; do not
 // extrapolate the separate EP Gun's shuttle-specific rules.
 return !!trial(target)&&(!target.kind||target.kind==='ship')&&!target.withdrawn;
}
export function replayBurstBeamHit({source,target,state,attack,turn,journal=[],effects=[],incoming=null,automaticDie=null,environmental=false,avoidSystemIds=[],structureNoEffect=false,absorbWithEmShield=false,deactivationTurnOffset=1}){
 if(!source||!target||!state||!Array.isArray(journal)||!burstTargetEligible(target))fail('Ineligible Burst Beam target');
 let cursor=0;
 class Await extends Error{constructor(prompt){super('Burst Beam decision required');this.prompt=prompt;}}
  const read=(kind,choices=[],extra={})=>{
  const roll=['location','primary'].includes(kind),e=journal[cursor];
  if(!e&&automaticDie)return roll?automaticDie(20,kind,extra):choices[automaticDie(choices.length,kind,extra)-1];
  if(e)cursor++;
  if(!e)throw new Await({kind,choices,actorId:roll?source.owner_id:target.owner_id,...extra});
  if(e.kind!==kind||(roll?!Number.isSafeInteger(e.value)||e.value<1||e.value>20:!choices.includes(e.value)))fail('Invalid Burst Beam replay entry');
  return e.value;
 };
 const done=(next,result,dropout=null)=>{if(cursor!==journal.length)fail('Unused Burst Beam decisions');return {complete:true,state:next,result,dropout,pending:null};};
 const result={attackId:attack.id,targetId:target.id,damage:0,weaponId:'burst-beam'};
 const targetProfile=target.kind==='fighter-flight'?fighterFlightData(target.flightType):hull(target);
 const sourceHull=hull(source),mount=sourceHull?.weaponMounts?.find(m=>m.id===attack.mountId),weapon=sourceHull?.weapons?.find(w=>w.id===mount?.weaponId)??null;
 if(!environmental&&advancedEMImmune(targetProfile,sourceHull,weapon))return done(state,{...result,immune:true,skipped:true});
 try{
  if(target.kind==='fighter-flight'){
   const slots=burstFighterChoices({activeSlots:fighterFlightStatus(state).activeSlots,alreadyForced:effects.filter(e=>e.targetId===target.id).map(e=>e.slot)});
   if(!slots.length)return done(state,{...result,skipped:true});
   const slot=slots.length===1?slots[0]:read('fighter',slots);
   const dropout={...result,slot,effect:true,dropoutAtEndOfTurn:true,...(weaponTechnologyOrigin(weapon,sourceHull)==='first-one'?{weaponOrigin:'first-one'}:{})};
   return done(state,{...dropout,kind:'fighter-dropout'},dropout);
  }
  if(state.shipDestroyed)return done(state,{...result,skipped:true});
  const h=hull(target),t={...structuredClone(trial(target)),condition:{...structuredClone(trial(target).condition),damage:structuredClone(state)}};
  const power=fixedSystemPower(h),byId=new Map(h.scs.systems.map(s=>[s.id,s])),alive=id=>byId.has(id)&&state.tracks[id]&&state.tracks[id].marked<byId.get(id).boxes;
  const selectedShield=attack.breakdown?.shield?.id,shield=byId.get(selectedShield);
  // Current standard shield generators are EM; never treat an explicitly
  // different shield type as EM. Additional shield classes require acceptance.
  const hybrid=isConfederationHybridShield(h,shield);
  const em=shield?.kind==='shield'&&!graviticShieldConfig(h)&&(hybrid?environmental&&absorbWithEmShield:!/gravitic|energy|shading/i.test(String(shield.shieldType??shield.displayName??'')));
  let selected=em&&alive(selectedShield)?selectedShield:null;
  if(!selected){
   const dir=facingDirections(source,target,{sameHexPrevious:source.sameHexPrevious?.[target.id]}),direction=dir.requiresChoice?(dir.choices.includes(incoming)?incoming:read('aspect',dir.choices)):dir.direction;
   let section=direction;
   if(!h.hitCharts[section]){
    if(h.hitCharts.forward&&h.hitCharts.aft&&['port','starboard'].includes(section)){
     section=Number.isFinite(dir.relative)&&Math.abs(dir.relative-90)>1e-8&&Math.abs(dir.relative-270)>1e-8?(dir.relative<90||dir.relative>270?'forward':'aft'):read('section',['forward','aft']);
    }else section='primary';
   }
   if(state.sectionsLost?.includes(section))section='primary';
   const roll=read('location',[],{chart:section});
   let hit=vorchanHitToken({incoming:direction,locationRoll:roll,libraryId:h.id,forcedChart:section});
   if(hit.requiresChoice&&hit.choiceType==='primaryRoll')hit=vorchanHitToken({incoming:direction,locationRoll:roll,primaryRoll:read('primary',[],{chart:'primary'}),libraryId:h.id,forcedChart:section});
   if(hit.requiresChoice)fail('Unverified Burst Beam location');
   let choices=lcvFacingHitCandidates({hull:h,candidates:hit.candidates.filter(alive),attacker:source,target});
   const already=state.burstBeam?.hitsTurn===turn?state.burstBeam.poweredHits:{};
   const fresh=choices.filter(id=>!Object.hasOwn(power,id)||!Object.hasOwn(already,id));
   if(fresh.length)choices=fresh;
   if(avoidSystemIds.length){const unused=choices.filter(id=>!avoidSystemIds.includes(id));if(unused.length)choices=unused;}
   if(!choices.length){
    const structure=byId.has(hit.section+'_structure')?hit.section+'_structure':'primary_structure';
    choices=alive(structure)?[structure]:alive('primary_structure')?['primary_structure']:[];
   }
   if(!choices.length)return done(state,{...result,skipped:true});
   selected=choices.length===1?choices[0]:read('system',choices,{chart:hit.section,token:hit.token});
  }
  const chosenSystem=byId.get(selected);
  if(absorbWithEmShield&&selectedShield&&selected===selectedShield)return done(state,{...result,kind:'storm-shield-absorbed',systemId:selected,shielded:true});
  if(structureNoEffect&&chosenSystem.kind==='structure')return done(state,{...result,kind:'storm-structure-hit-no-effect',systemId:selected});
  const jumpDelay=h.jumpDelay==null?null:crewJumpDelay(h.jumpDelay,crewQuality(h));
  if(byId.get(selected).kind==='jump-engine'&&!t.jump)t.jump={readyTurn:turn};
  const applied=applyBurstBeamHit({trial:t,hull:h,turn,systemId:selected,systemPower:power,reactorCapacity:shockReactorCapacityForHull(h),jumpDelay,deactivationTurnOffset});
  const next=applied.trial.condition.damage;
  if(applied.effect.kind==='jump-recharge-reset')next.burstBeam.jumpReset={turn,readyTurn:applied.trial.jump.readyTurn};
  return done(next,{...result,...applied.effect});
 }catch(e){if(e instanceof Await)return {complete:false,state,result,pending:e.prompt};throw e;}
}
export function applyBurstJumpReset(t,turn){
 const reset=t.condition?.damage?.burstBeam?.jumpReset;
 if(reset?.turn===turn&&t.jump)t.jump.readyTurn=reset.readyTurn;
}
