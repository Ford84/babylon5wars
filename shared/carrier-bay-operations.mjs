// Adapter between physical hangar transactions and the existing battle lifecycle.
import {allocateHangarGroups,bayFits,describeHangarBays,hangarBayStates,hangarBayDefinitions,hasIndependentBays,planHangarTransaction} from './hangar-bays.mjs';
import {fighterFlightData} from './fighter-catalog.mjs';
import {capturedFighter,tractorFighterBayCraft} from './fighter-tractor-capture.mjs';
import {survivingFighter} from './fighter-support.mjs';
import {fighterRepairOccupants} from './fighter-repair.mjs';
import {isBreachingPod} from './breaching-pod-rules.mjs';
import {isCombatFlyer} from './flyer-shuttle.mjs';
import {isEliteArmedShuttle} from './elite-shuttle.mjs';
import {isCargoFlyer} from './cargo-rules.mjs';
const fail=m=>{throw new RangeError(m);};
export function shuttleBayCraft(x){
 return {id:x.id,label:x.label,kind:isCargoFlyer(x)?'cargoFlyer':isBreachingPod(x)?'pod':isCombatFlyer(x)&&!isEliteArmedShuttle(x)?'assaultShuttle':'shuttle',podSlot:x.podSlot,craftType:x.craftType,bayId:x.hangarBayId};
}
export function fighterBayCraft(f,slot){
 return {id:f.id+':'+slot,label:f.label+' · Fighter '+slot,kind:'fighter',flightId:f.id,slot,flightType:f.flightType,fighterClass:fighterFlightData(f.flightType).class,bayId:f.hangarBayId};
}
const flightOccupants=f=>[...f.fighters.filter(x=>survivingFighter(x,fighterFlightData(f.flightType))),...fighterRepairOccupants(f)].filter((x,i,a)=>a.findIndex(y=>y.slot===x.slot)===i);
export function carrierBayGroups(s,ship){
 return [...(s.shuttles??[]).filter(c=>c.carrierId===ship.id&&c.status==='aboard'||c.capturedBy===ship.id&&c.status==='captured').map(c=>({id:c.id,bayId:c.hangarBayId,craft:[shuttleBayCraft(c)],unit:c})),
 ...(s.fighterFlights??[]).filter(f=>capturedFighter(f)&&f.capturedBy===ship.id).map(f=>({id:f.id,bayId:f.hangarBayId,craft:[tractorFighterBayCraft(f,ship,null)],unit:f})),
 ...(s.fighterFlights??[]).filter(f=>f.carrierId===ship.id&&f.status==='aboard').map(f=>({id:f.id,bayId:f.hangarBayId,craft:flightOccupants(f).map(x=>fighterBayCraft(f,x.slot)),unit:f})).filter(g=>g.craft.length)];
}
export function initialiseCarrierBayAssignments(s,ship,hull){
 if(!hasIndependentBays(hull))return;
 const groups=carrierBayGroups(s,ship);
 const assignments=allocateHangarGroups(hull,hangarBayDefinitions(hull),groups);
 for(const g of groups)g.unit.hangarBayId=assignments[g.id];
}
export function carrierBayOccupants(s,ship){
 return carrierBayGroups(s,ship).flatMap(g=>g.craft.map(c=>({...c,bayId:g.bayId})));
}
export function carrierBayOptions(s,ship,hull,bays,o){
 const occupants=carrierBayOccupants(s,ship),byId=new Map(occupants.map(c=>[c.id,c]));
 const candidates={};
 for(const id of [...o.recover,...(o.tractorRecover??[]).map(x=>x.id)]){
  const craft=(s.shuttles??[]).find(c=>c.id===id);if(craft)candidates[id]=shuttleBayCraft(craft);
  else {const f=(s.fighterFlights??[]).find(c=>c.id===id),link=(s.tractorLinks??[]).find(l=>l.targetId===id&&l.sourceId===ship.id);if(f&&link)candidates[id]=tractorFighterBayCraft(f,ship,link);}
 }
 for(const x of o.fighterSupport.recover){const f=s.fighterFlights.find(f=>f.id===x.flightId);if(f)candidates[x.id]=fighterBayCraft(f,x.slot);}
 const recoveryBays=Object.fromEntries(Object.entries(candidates).map(([id,c])=>[id,bays.filter(b=>b.available&&bayFits(hull,b,[c])&&(!o.tractorRecover?.find(x=>x.id===id)?.pilotBayIds||o.tractorRecover.find(x=>x.id===id).pilotBayIds.includes(b.systemId))).map(b=>b.systemId)]));
 o.recover=o.recover.filter(id=>recoveryBays[id]?.length);o.tractorRecover=(o.tractorRecover??[]).filter(x=>recoveryBays[x.id]?.length);
 return {bays:describeHangarBays(bays,occupants),recoveryBays,recoveryCandidates:candidates,occupantBays:Object.fromEntries([...byId].map(([id,c])=>[id,c.bayId]))};
}
export function validateCarrierBayOrders(hull,o,orders){
 if(!o.bays)return null;
 const {loss,launch,launchFighters,launchFighterSlots,recover,tractorRecover,recoverFighters,recoveryBays={}}=orders;
 const incomingIds=[...recover,...tractorRecover,...recoverFighters];
 if(!recoveryBays||typeof recoveryBays!=='object'||Array.isArray(recoveryBays)||Object.keys(recoveryBays).some(id=>!incomingIds.includes(id)))fail('Invalid hangar recovery destinations');
 const incoming=incomingIds.map(id=>{
  const candidate=o.recoveryCandidates[id],bayId=recoveryBays[id];
  if(!candidate||!o.recoveryBays[id]?.includes(bayId))fail('Choose a compatible available bay for '+id);
  return {...candidate,bayId};
 });
 const departures=[...launch,...(launchFighterSlots??o.fighterSlots.filter(x=>launchFighters.includes(x.flightId)&&!loss.includes(x.id)).map(x=>x.id))];
 // A flight undergoing dropout repair cannot launch as a whole.
 for(const flightId of launchFighters){
  const count=o.fighterAboard.find(f=>f.id===flightId)?.count;
  const all=o.fighterSlots.filter(x=>x.flightId===flightId);
  if(all.length!==count)fail('A flight containing repairing fighters cannot launch');
 }
 const occupants=o.bays.flatMap(b=>b.occupants);
 const plan=planHangarTransaction(hull,o.bays,occupants,{loss,launch:departures,recover:incoming});
 return {plan,destinations:Object.fromEntries(incoming.map(c=>[c.id,c.bayId]))};
}

// Whole-rail destruction bypasses the individual box escape roll.
export function leastOccupiedRail(s,ship,ids){
 const groups=carrierBayGroups(s,ship);
 const count=id=>groups.filter(g=>g.bayId===id&&g.unit.status==='aboard'&&g.unit.fighters).reduce((n,g)=>n+g.craft.length,0);
 return [...ids].sort((a,b)=>count(a)-count(b))[0];
}
export function applyRailLoss(s,ship,result){
 if(!result.destroyedRail)return;
 for(const {bayId,unit,craft} of carrierBayGroups(s,ship)){
  if(bayId!==result.destroyedRail||unit.status!=='aboard'||!unit.fighters)continue;
  for(const {slot} of craft){
   const fighter=unit.fighters.find(x=>x.slot===slot);
   fighter.destroyed=true;
   fighter.damage=fighterFlightData(unit.flightType).structureBoxes;
   s.journal.push({turn:s.turn,phase:s.phase,type:'fighter_lost_in_hangar',shipId:ship.id,bayId,flightId:unit.id,slot});
  }
  unit.status='destroyed';
 }
}
