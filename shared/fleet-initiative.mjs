import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition} from './ship-condition.mjs';
// Primus Maximus 2E/V4 p1, Kitchen Sink 9.2 Leader/Command Ship.
// Same fleet (owner) and faction, including the command ship itself.
// No range requirement. Strongest operational command source applies.
export function fleetInitiativeSupport(state,recipient){
 const none={bonus:0,sources:[]};
 if(!recipient||recipient.kind==='shuttle'||recipient.kind==='fighter-flight'||recipient.withdrawn)return none;
 const hull=hullProfile(recipient.private_state?.trial?.libraryId);
 if(!hull||effectiveCondition(recipient.private_state.trial,state.turn).shipDestroyed)return none;
 let bonus=0,sources=[];
 for(const ship of state.ships??[]){
  if(ship.withdrawn||ship.owner_id!==recipient.owner_id)continue;
  const t=ship.private_state?.trial,h=hullProfile(t?.libraryId),n=h?.fleetInitiativeBonus;
  if(h?.faction!==hull.faction||!Number.isSafeInteger(n)||n<=0)continue;
  const c=effectiveCondition(t,state.turn);
  if(c.shipDestroyed||c.commandDisabled||c.powerOff)continue;
  if(n>bonus){bonus=n;sources=[ship.id];}
  else if(n===bonus)sources.push(ship.id);
 }
 return {bonus,sources:sources.sort()};
}
