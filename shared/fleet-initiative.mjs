import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {fighterFlightData} from './fighter-catalog.mjs';
// Primus Maximus 2E/V4 p1, Kitchen Sink 9.2 Leader/Command Ship.
// Same fleet (owner) and faction, including the command ship itself.
// No range requirement. Strongest operational command source applies.
// Poseidon SCS: all EA ships in the scenario, not small craft.
export function commandScopeAllows(scope,craft,sameOwner){return scope==='scenario-faction-units'||(!craft&&(scope==='scenario-faction-ships'||sameOwner));}
export function fleetInitiativeSupport(state,recipient){
 const none={bonus:0,sources:[]};
 if(!recipient||recipient.withdrawn)return none;
 const craft=recipient.kind==='shuttle'||recipient.kind==='fighter-flight';
 let faction;
 if(craft){
  if(recipient.status!=='deployed'||recipient.escapedTurn===state.turn)return none;
  if(recipient.kind==='fighter-flight'){
   try{faction=fighterFlightData(recipient.flightType).faction;}catch{return none;}
  }else{
   const carrier=(state.ships??[]).find(x=>x.id===recipient.carrierId&&x.owner_id===recipient.owner_id);
   faction=hullProfile(carrier?.private_state?.trial?.libraryId)?.faction;
  }
 }else{
  const hull=hullProfile(recipient.private_state?.trial?.libraryId);
  if(!hull||effectiveCondition(recipient.private_state.trial,state.turn).shipDestroyed)return none;
  faction=hull.faction;
 }
 if(!faction)return none;
 let bonus=0,sources=[];
 for(const ship of state.ships??[]){
  if(ship.withdrawn)continue;
  const t=ship.private_state?.trial,h=hullProfile(t?.libraryId),n=h?.fleetInitiativeBonus;
  if(h?.faction!==faction||!Number.isSafeInteger(n)||n<=0)continue;
  // Drala Fi SCS: all Minbari units in scenario, interpreted literally.
  if(!commandScopeAllows(h.fleetInitiativeScope,craft,ship.owner_id===recipient.owner_id))continue;
  const c=effectiveCondition(t,state.turn);
  if(c.shipDestroyed||c.commandDisabled||c.powerOff)continue;
  if(n>bonus){bonus=n;sources=[ship.id];}
  else if(n===bonus)sources.push(ship.id);
 }
 return {bonus,sources:sources.sort()};
}
