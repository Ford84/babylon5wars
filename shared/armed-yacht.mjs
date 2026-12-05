// Emperor's Transport, Ships of the Fleet v2 2E/SF, p1.
// Fixed individual armed shuttle, not a purchased fighter or assault shuttle.
// The card prints no separate initiative, cost, arc or ramming rating; use
// the existing armed-shuttle initiative/forward-arc convention, no ramming.
import {shuttleWeapon} from './weapons/light-particle-gun.mjs';
export const YACHT=Object.freeze({id:'centauri-armed-yacht',name:'Armed Yacht',kind:'combat-flyer',combatClass:'shuttle',thrust:6,boxes:12,armour:2,defence:Object.freeze({forward:10,aft:10,port:12,starboard:12}),offensiveBonus:2,initiativeBonus:9,turnFraction:1/3,weapon:Object.freeze(shuttleWeapon(Object.freeze([1]))),source:Object.freeze({publication:"Centauri Emperor's Transport — Ships of the Fleet",revision:'Version 2: 2E/SF',page:1,sha256:'6fff24f696937111eae377deec3625b0e7ca5aad5b2e2f0a00717b5f4c07ed73'})});
export const isYacht=x=>x?.craftType===YACHT.id;
export function yachtCapacity(hull){
 const c=hull?.yachtComplement,n=hull?.hangar?.yachts??0;
 if(!c&&!n)return 0;
 if(!c||n!==1||c.capacity!==n||c.thrust!==YACHT.thrust||c.armour!==YACHT.armour||c.damageBoxesEach!==YACHT.boxes||c.offensiveBonus!==YACHT.offensiveBonus||c.defence?.[0]!==10||c.defence?.[1]!==12||c.weapon?.id!==YACHT.weapon.id||c.weapon?.guns!==1)throw new RangeError('Invalid reviewed yacht complement');
 return n;
}
export function carrierYachts(ship,hull){
 return Array.from({length:yachtCapacity(hull)},(_,i)=>({id:ship.id+'-yacht-'+(i+1),kind:'shuttle',craftType:YACHT.id,slot:i+1,owner_id:ship.owner_id,carrierId:ship.id,originalCarrierId:ship.id,label:ship.label+' · Armed Yacht '+(i+1),stats:structuredClone(YACHT),status:'aboard',damage:0,lastDamagedTurn:0,lastDropoutTurn:0,weaponHistory:{},q:ship.q,r:ship.r,facing:ship.facing,motionFacing:ship.facing,speed:0,rolled:false}));
}
