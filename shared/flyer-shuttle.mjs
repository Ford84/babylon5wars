// Combat Flyers use the shuttle lifecycle, NOT fighter-flight formations.
// The subtype and stats are constructed by the server from the reviewed SCS.
import {COMBAT_FLYER,LARISI,LAKRIT,lakritCapacityForHull,ASSAULT_FLYER,TKHAR,HADES,TROSHANTHI,assaultShuttleProfileForHull,armedShuttleProfile,armedShuttleName,createArmedShuttles,moveCombatFlyer} from './combat-flyers.mjs';
// Legacy API name; now means any individually armed shuttle, never a fighter flight.
export const isCombatFlyer=x=>!!armedShuttleProfile(x);
export function carrierArmedShuttleProfile(hull){return assaultShuttleProfileForHull(hull)??COMBAT_FLYER;}
export function combatFlyerCapacity(hull){
 const profile=carrierArmedShuttleProfile(hull),assault=profile===LAKRIT||profile===LARISI||profile===ASSAULT_FLYER||profile===TKHAR||profile===HADES||profile===TROSHANTHI,card=assault?hull?.assaultShuttleComplement:hull?.combatFlyers;
 if(hull?.assaultShuttleComplement&&!assault)throw new RangeError('Unknown assault shuttle profile');
 const capacity=card?.capacity??(assault?hull?.hangar?.assaultShuttles:hull?.hangar?.flyers)??0;
 const maximum=profile===TROSHANTHI?(hull.hangar?.assaultShuttles??0):profile===LAKRIT?lakritCapacityForHull(hull):profile===HADES?(hull.hangar?.bays??[]).reduce((n,b)=>n+(b.assaultShuttles??0),0):profile===TKHAR?12:profile===ASSAULT_FLYER?2:profile===LARISI?(hull.hangar?.bays?.length?hull.hangar.bays.reduce((n,b)=>n+(b.assaultShuttles??0),0):12):Math.max(2,card?.capacity===hull?.hangar?.flyers&&Number.isInteger(card?.capacity)?card.capacity:2);
 if(!Number.isInteger(capacity)||capacity<0||capacity>maximum)throw new RangeError('Invalid reviewed Combat Flyer capacity');
 if(capacity&&card?.combatPointsEach!==undefined&&card.combatPointsEach!==profile.cost&&!sourceFlyerCost(hull,profile))throw new RangeError('Unreviewed Combat Flyer cost');
 if(assault&&capacity!==hull?.hangar?.assaultShuttles)throw new RangeError('Assault shuttle hangar capacity mismatch');
 if(profile===LAKRIT&&(capacity!==maximum||card.damageBoxesEach!==profile.boxes||card.combatPointsEach!==profile.cost))throw new RangeError('Unreviewed Lakrit complement');
 if(profile===TROSHANTHI&&(card.damageBoxesEach!==profile.boxes||card.combatPointsEach!==profile.cost))throw new RangeError('Unreviewed Troshanthi complement');
 if(profile===HADES&&(!hull.hangar?.bays?.length||card.damageBoxesEach!==profile.boxes||card.combatPointsEach!==profile.cost))throw new RangeError('Unreviewed Hades complement');
 if(profile===ASSAULT_FLYER&&(hull.faction!=='Minbari'||card.damageBoxesEach!==profile.boxes||card.combatPointsEach!==profile.cost))throw new RangeError('Unreviewed Minbari Assault Flyer complement');
 return capacity;
}
// Black Star II 2E/G p1 prints 81 CP for the otherwise standard Combat Flyer.
const sourceFlyerCost=(hull,profile)=>profile===COMBAT_FLYER&&hull?.id==='minbari-black-star-ii-v1-2e-g'&&hull.source?.sha256==='75f7aaf7951889c4a80fafa7c7b5b52cf93c5a9a8b375ae8e0f6ef7b93f444fa'&&hull.combatFlyers?.combatPointsEach===81?81:0;
export function combatFlyerPurchase(hull,count=0){
 const capacity=combatFlyerCapacity(hull);
 const profile=carrierArmedShuttleProfile(hull),hullCost=hull?.combatPoints??0;
 if(!Number.isInteger(count)||count<0||count>capacity||!Number.isInteger(hullCost)||hullCost<0)throw new RangeError('Invalid Flyer complement');
 const craftCost=count*(sourceFlyerCost(hull,profile)||profile.cost);return {count,craftCost,totalCost:hullCost+craftCost,capacity,points:craftCost};
}
export function carrierFlyers(ship,hull,count=0){
 combatFlyerPurchase(hull,count);
 if(!count)return [];
 const profile=carrierArmedShuttleProfile(hull),craft=profile===LARISI?createArmedShuttles(ship,count,profile,combatFlyerCapacity(hull),hull.hangar?.bays?.length?hull.hangar.bays.reduce((n,b)=>n+(b.assaultShuttles??0),0):12):createArmedShuttles(ship,count,profile,combatFlyerCapacity(hull),combatFlyerCapacity(hull));
 return craft.map(x=>({...x,kind:'shuttle',craftType:profile.id,label:ship.label+' · '+armedShuttleName({craftType:profile.id})+' '+x.slot,stats:{...structuredClone(profile),cost:sourceFlyerCost(hull,profile)||profile.cost}}));
}
export function shuttleBoxes(x){const n=armedShuttleProfile(x)?.boxes??x?.stats?.boxes??10;if(!Number.isInteger(n)||n<1)throw new RangeError('Invalid shuttle damage track');return n;}
export const shuttleDefence=x=>armedShuttleProfile(x)?.defence??x?.stats?.defence;
export const shuttleInitiativeBonus=x=>armedShuttleProfile(x)?.initiativeBonus??x?.stats?.initiativeBonus??9;
export function shuttleDamageState(x){return {shuttleDamage:x.damage,shipDestroyed:x.damage>=shuttleBoxes(x)};}
export function applyShuttleVolleys(craft,state,damage){
 const cap=shuttleBoxes(craft),armour=armedShuttleProfile(craft)?.armour??craft.stats?.armour??0;
 const effective=damage.armourBypass||damage.ignorePermanentArmour||damage.matter||damage.shock?0:damage.plasma?Math.floor(armour/2):armour;
 const volleys=damage.pulse?damage.pulseVolleys:[damage.damage];
 if(!Array.isArray(volleys)||volleys.some(n=>!Number.isInteger(n)||n<0))throw new RangeError('Invalid shuttle damage');
 let marked=state.shuttleDamage,trace=[];
 for(const amount of volleys){
  const next=Math.min(cap,marked+Math.max(0,amount-effective));
  trace.push({systemId:'shuttle_hull',armour:damage.pulse?effective:armour,currentArmour:armour,effectiveArmour:effective,armourMode:damage.ignorePermanentArmour||damage.matter||damage.shock?'ignore':damage.plasma?'half':'normal',...(damage.shock?{shock:true}:{}),damageIn:amount,marked:next-marked,destroyed:next===cap});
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
 if(craft.terrainLanded)throw RangeError('Landed craft cannot pivot');
 if(!isCombatFlyer(craft)||craft.podAttachment||craft.movement?.remaining!==0||craft.movement.combatPivot)throw new RangeError('Combat Flyer combat pivot unavailable');
 // Adapt existing shuttle movement state to the individual Flyer rule helper.
 const x={...craft,kind:'combat-flyer',movement:{...craft.movement,turn,complete:true,history:craft.movement.history??[]}};
 const n=moveCombatFlyer(x,{type:'combat-pivot',steps},{turn,phase:'combat-pivot',allMovementComplete:true});
 return {...n,kind:'shuttle'};
}

export const activeCombatFlyers=s=>(s.shuttles??[]).filter(x=>isCombatFlyer(x)&&!x.podAttachment&&x.status==='deployed'&&x.escapedTurn!==s.turn&&x.damage<shuttleBoxes(x));
