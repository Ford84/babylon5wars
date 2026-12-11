import {hasPrimordialShadow} from './shadow-primordial.mjs';
// Shadow rules, Compendium "Shadow Ship Layout", "Energy Diffusers and
// Tendrils", "Shadow Pilots"; Kitchen Sink §§10.18.9–11.
// The trusted hull registry supplies the physical layout. The same canonical
// damage snapshot is used by preview, guided decisions and final tier replay.
import {createDiffuserState,diffuserOptions,absorbDiffuserVolley,createIntegratedPilot,recordIntegratedPilotDamage,integratedPilotCondition} from './shadow-equipment.mjs';
const check=(ok,m)=>{if(!ok)throw new RangeError(m)};
const nat=n=>Number.isSafeInteger(n)&&n>=0;
export const primaryOnlyShadow=h=>h?.shadowEquipment?.primaryOnly===true;
export function newSpecialistDamage(hull){
 const cfg=hull?.shadowEquipment;if(!cfg)return {};
 const systems=hull.scs?.systems??[],pilot=systems.find(s=>s.id===cfg.pilotId&&s.kind==='pilot'&&s.verified===true);
 check(pilot&&Number.isSafeInteger(pilot.boxes)&&pilot.boxes>0,'Verified pilot track required');
 const diffuserSystems=cfg.diffusers.map(d=>{const s=systems.find(s=>s.id===d.id&&s.kind==='energy-diffuser'&&s.verified===true);check(s&&Number.isSafeInteger(s.boxes)&&s.boxes>0,'Verified diffuser track required');return {id:s.id,boxes:s.boxes,dischargeRate:d.dischargeRate};});
 return {specialist:{pilot:createIntegratedPilot(pilot.boxes),diffusers:createDiffuserState({systems:diffuserSystems,segments:cfg.segments}),observedMarks:Object.fromEntries(systems.map(s=>[s.id,0]))}};
}
// Reconciliation uses actual marked box deltas. The main volley path calls it
// immediately, so a later repair cannot erase a penetrating hit or wound.
export function reconcileSpecialistDamage(hull,damage,turn){
 if(!hull?.shadowEquipment)return damage;
 check(Number.isSafeInteger(turn)&&turn>0,'Specialist damage needs an authoritative turn');
 const s=damage.specialist;check(s,'Missing specialist damage checkpoint');
 const cfg=hull.shadowEquipment,prior=s.observedMarks,marks=Object.fromEntries(hull.scs.systems.map(x=>[x.id,damage.tracks[x.id]?.marked??0]));
 check(Object.values(marks).every(nat),'Invalid specialist physical damage');
 const pilotWounds=marks[cfg.pilotId],wounds=Math.max(0,pilotWounds-s.pilot.wounds);
 check(pilotWounds>=s.pilot.wounds,'Integrated pilot wounds cannot be repaired');
 const penetrating=Object.keys(marks).reduce((n,id)=>n+Math.max(0,marks[id]-(prior[id]??0)),0);
 if(penetrating||wounds)s.pilot=recordIntegratedPilotDamage(s.pilot,{turn,penetratingDamage:penetrating,wounds});
 for(const d of s.diffusers.systems)d.marked=marks[d.id];
 s.observedMarks=marks;
 // Any damage which penetrated to an actively phasing drive is fatal,
 // even if the same turn later offers a repair.
 if(s.phasing?.turn===turn&&marks[cfg.phasingDriveId]>(prior[cfg.phasingDriveId]??0))s.phasing.destroyed=true;
 if(s.pilot.destroyed||s.phasing?.destroyed)damage.shipDestroyed=true;
 return damage;
}
export function specialistCondition(hull,damage,turn){
 if(!hull?.shadowEquipment)return {fireModifier:0,initiativeModifier:0,freeThrustLoss:0,shipDestroyed:false};
 check(damage.specialist,'Missing specialist checkpoint');
 return integratedPilotCondition(damage.specialist.pilot,turn,{painDivisor:hasPrimordialShadow(hull)?20:10});
}
class AwaitDiffuser extends Error{constructor(prompt){super('Defender diffuser decision required');this.prompt=prompt;}}
export function specialistDamagePort(hull,{turn,attackerId,incoming,journal=[]}){
 if(!hull?.shadowEquipment)return null;
 check(Number.isSafeInteger(turn)&&turn>0&&typeof attackerId==='string'&&attackerId.length>0&&['forward','aft','port','starboard'].includes(incoming)&&Array.isArray(journal)&&journal.every(x=>typeof x==='string'),'Specialist damage needs verified source, aspect, turn and journal');
 let cursor=0;
 const choose=(choices,prompt)=>{
  if(cursor>=journal.length)throw new AwaitDiffuser({...prompt,choices});
  const value=journal[cursor++];check(choices.includes(value),'Invalid recorded diffuser choice');return value;
 };
 return {absorb(next,systemId,netDamage,flash){
   if(!netDamage)return {absorbed:0,remainder:0,repeat:false};
   reconcileSpecialistDamage(hull,next,turn);
   const state=next.specialist.diffusers,prior=state.indeterminateAspects[attackerId],indeterminate=['forward','aft'].includes(incoming);
   let side=incoming;
   if(indeterminate){
    if(prior?.turn===turn)side=prior.side;
    else {
     const sides=['port','starboard'].filter(d=>diffuserOptions(state,{turn,attackerId,side:d}).length);
     if(!sides.length)return {absorbed:0,remainder:netDamage,repeat:false};
     // Even if just one side has room, the defender can select the other.
     side=choose(['side:port','side:starboard'],{kind:'aspect',netDamage,systemId}).slice(5);
     state.indeterminateAspects={...state.indeterminateAspects,[attackerId]:{turn,side}};
    }
   }
   const options=diffuserOptions(state,{turn,attackerId,side,indeterminate});
   if(!options.length)return {absorbed:0,remainder:netDamage,repeat:false};
   const value=choose(['damage',...options.map(o=>'segment:'+o.id)],{kind:'absorb',netDamage,systemId,side,segments:options});
   const result=absorbDiffuserVolley(state,{turn,attackerId,side,indeterminate,netDamage,segmentId:value==='damage'?null:value.slice(8),mode:flash?'flash':'standard'});
   next.specialist.diffusers=result.state;
   return {absorbed:result.absorbed,remainder:result.remainder,repeat:result.remainderMode==='new-volley'};
  },finish(next){reconcileSpecialistDamage(hull,next,turn);check(cursor===journal.length,'Unused diffuser choices');},pending(error){if(!(error instanceof AwaitDiffuser))throw error;return {requiresChoice:true,choiceType:'diffuser',...error.prompt}}};
}
