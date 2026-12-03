// Combat Flyers use the shuttle lifecycle, NOT fighter-flight formations.
// The subtype and stats are constructed by the server from the reviewed SCS.
import {COMBAT_FLYER,createCombatFlyers,flyerPurchase,moveCombatFlyer} from './combat-flyers.mjs';
export const isCombatFlyer=x=>x?.kind==='combat-flyer'||x?.craftType===COMBAT_FLYER.id;
export function combatFlyerCapacity(hull){
 const capacity=hull?.combatFlyers?.capacity??hull?.hangar?.flyers??0;
 if(!Number.isInteger(capacity)||capacity<0||capacity>2)throw new RangeError('Invalid reviewed Combat Flyer capacity');
 if(capacity&&hull.combatFlyers?.combatPointsEach!==undefined&&hull.combatFlyers.combatPointsEach!==COMBAT_FLYER.cost)throw new RangeError('Unreviewed Combat Flyer cost');
 return capacity;
}
export function combatFlyerPurchase(hull,count=0){
 const capacity=combatFlyerCapacity(hull);
 const p=flyerPurchase(count,{capacity,hullCost:hull?.combatPoints??0});
 return {...p,capacity,points:p.craftCost};
}
export function carrierFlyers(ship,hull,count=0){
 combatFlyerPurchase(hull,count);
 if(!count)return [];
 return createCombatFlyers(ship,count).map(x=>({...x,kind:'shuttle',craftType:COMBAT_FLYER.id,label:ship.label+' · Combat Flyer '+x.slot,stats:structuredClone(COMBAT_FLYER)}));
}
export function shuttleBoxes(x){const n=isCombatFlyer(x)?COMBAT_FLYER.boxes:x?.stats?.boxes??10;if(!Number.isInteger(n)||n<1)throw new RangeError('Invalid shuttle damage track');return n;}
export const shuttleDefence=x=>isCombatFlyer(x)?COMBAT_FLYER.defence:x?.stats?.defence;
export const shuttleInitiativeBonus=x=>isCombatFlyer(x)?COMBAT_FLYER.initiativeBonus:9;
export function shuttleDamageState(x){return {shuttleDamage:x.damage,shipDestroyed:x.damage>=shuttleBoxes(x)};}
export function applyShuttleVolleys(craft,state,damage){
 const cap=shuttleBoxes(craft),armour=isCombatFlyer(craft)?COMBAT_FLYER.armour:craft.stats?.armour??0;
 const effective=damage.matter?0:damage.plasma?Math.floor(armour/2):armour;
 const volleys=damage.pulse?damage.pulseVolleys:[damage.damage];
 if(!Array.isArray(volleys)||volleys.some(n=>!Number.isInteger(n)||n<0))throw new RangeError('Invalid shuttle damage');
 let marked=state.shuttleDamage,trace=[];
 for(const amount of volleys){
  const next=Math.min(cap,marked+Math.max(0,amount-effective));
  trace.push({systemId:'shuttle_hull',armour:damage.pulse?effective:armour,marked:next-marked,destroyed:next===cap});
  marked=next;
 }
 return {state:{shuttleDamage:marked,shipDestroyed:marked===cap},trace};
}
export function applyShuttleDamageState(craft,state,turn){
 const old=craft.damage;craft.damage=state.shuttleDamage;
 if(state.shipDestroyed)craft.status='destroyed';
 if(isCombatFlyer(craft)&&craft.damage>old)craft.lastDamagedTurn=turn;
}
export function flyerCombatPivotForShuttle(craft,steps,turn){
 if(!isCombatFlyer(craft)||craft.movement?.remaining!==0||craft.movement.combatPivot)throw new RangeError('Combat Flyer combat pivot unavailable');
 // Adapt existing shuttle movement state to the individual Flyer rule helper.
 const x={...craft,kind:'combat-flyer',movement:{...craft.movement,turn,complete:true,history:craft.movement.history??[]}};
 const n=moveCombatFlyer(x,{type:'combat-pivot',steps},{turn,phase:'combat-pivot',allMovementComplete:true});
 return {...n,kind:'shuttle'};
}

export const activeCombatFlyers=s=>(s.shuttles??[]).filter(x=>isCombatFlyer(x)&&x.status==='deployed'&&x.escapedTurn!==s.turn&&x.damage<16);
