// Kitchen Sink 6.10, 8.11.6.4, 10.1.5.2; Razarik v2 official SCS.
// Physical ammunition is separate from energy weapon readiness and generated ship torpedoes.
import {hangarOperationTurns,fullHangarTurns} from './hangar-duration.mjs';
import {fighterAmmoRemainingThisTurn} from './fighter-ammo-cadence.mjs';
export {default as LIGHT_BALLISTIC_TORPEDO} from './weapons/light-ballistic-torpedo.mjs';
export {default as LIGHT_ION_TORPEDO} from './weapons/light-ion-torpedo.mjs';
const integer=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
export function purchaseFighterAmmunition(profile,loads,reserve=0){
 check(Array.isArray(loads)&&loads.every(n=>integer(n,0,profile.capacity))&&integer(reserve),'Invalid ammunition purchase');
 return {loads:[...loads],reserve,points:(loads.reduce((a,b)=>a+b,0)+reserve)*profile.points};
}
export function spendFighterAmmunition(fighter,profile,count,turn){
 const n=fighter.ammunition?.[profile.id]??0,used=fighter.ammoLaunchTurn===turn?(fighter.ammoLaunched?.[profile.id]??0):0;
 check(!fighter.destroyed&&!fighter.droppedOut&&integer(count,1,profile.launchRate)&&integer(turn,1)&&integer(n,0,profile.capacity)&&count<=n&&used+count<=profile.launchRate&&count<=fighterAmmoRemainingThisTurn(fighter,profile,turn),'Invalid ammunition launch');
 return {...fighter,ammunition:{...fighter.ammunition,[profile.id]:n-count},ammoLaunchTurn:turn,ammoLaunched:{...(fighter.ammoLaunchTurn===turn?fighter.ammoLaunched:{}),[profile.id]:used+count}};
}
export function ammunitionReloadOptions(flight,profile,stock,turn,quality='standard',slow=0){
 const turns=hangarOperationTurns(1,quality,slow);
 if(flight.status!=='aboard'||!integer(stock,1)||!integer(profile.reloadRate,1)||fullHangarTurns(flight,turn)<turns)return [];
 return flight.fighters.filter(x=>!x.destroyed&&!x.droppedOut&&x.lastAmmoReloadTurn!==turn).flatMap(x=>{const n=x.ammunition?.[profile.id]??0;return n<profile.capacity?[{slot:x.slot,max:Math.min(profile.capacity-n,profile.reloadRate,stock),turns}]:[];});
}
export function reloadFighterAmmunition(flight,profile,stock,orders,turn,quality='standard',slow=0){
 check(Array.isArray(orders)&&new Set(orders.map(o=>o.slot)).size===orders.length,'Invalid ammunition reload orders');
 const options=ammunitionReloadOptions(flight,profile,stock,turn,quality,slow),total=orders.reduce((n,o)=>{const a=options.find(x=>x.slot===o.slot);check(a&&integer(o.count,1,a.max),'Invalid ammunition reload');return n+o.count;},0);
 check(total<=stock,'Insufficient purchased ammunition');
 const next=structuredClone(flight);
 for(const o of orders){const f=next.fighters.find(x=>x.slot===o.slot);f.ammunition={...f.ammunition,[profile.id]:(f.ammunition?.[profile.id]??0)+o.count};f.lastAmmoReloadTurn=turn;}
 return {flight:next,stock:stock-total};
}

// Backwards-compatible typed magazine inventory. A saved scalar belongs only to
// the original Centauri Light Ballistic Torpedo profile, never to another type.
export function carrierAmmunitionStocks(trial){return {...(trial.ammunitionReserve!==undefined?{'light-ballistic-torpedo':trial.ammunitionReserve}:{}),...trial.ammunitionReserves};}
export const carrierAmmunitionStock=(trial,id)=>carrierAmmunitionStocks(trial)[id]??0;
export function setCarrierAmmunitionStock(trial,id,stock){if(!integer(stock))throw new RangeError('Invalid ammunition stock');if(id==='light-ballistic-torpedo'&&trial.ammunitionReserve!==undefined&&!Object.hasOwn(trial.ammunitionReserves??{},id))trial.ammunitionReserve=stock;else trial.ammunitionReserves={...trial.ammunitionReserves,[id]:stock};}
