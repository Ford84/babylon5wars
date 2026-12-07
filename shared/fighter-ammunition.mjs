// Kitchen Sink 6.10, 8.11.6.4, 10.1.5.2; Razarik v2 official SCS.
// Physical ammunition is separate from energy weapon readiness and generated ship torpedoes.
import Y_FIGHTER_MISSILE from './weapons/y-fighter-missile.mjs';
import {default as BASIC_MISSILE} from './weapons/basic-fighter-missile.mjs';
import {default as LIGHT_TORPEDO} from './weapons/light-ballistic-torpedo.mjs';
import {hangarOperationTurns,fullHangarTurns} from './hangar-duration.mjs';
import {fighterAmmoRemainingThisTurn} from './fighter-ammo-cadence.mjs';
export {default as LIGHT_BALLISTIC_TORPEDO} from './weapons/light-ballistic-torpedo.mjs';
export {default as LIGHT_ION_TORPEDO} from './weapons/light-ion-torpedo.mjs';
export {BASIC_FIGHTER_MISSILE,basicFighterMissileInstallation} from './weapons/basic-fighter-missile.mjs';
export const DUMMY_MISSILE_ID='dummy-fighter-missile';
export const DUMMY_MISSILE_POINTS=1;
export const dummyMissiles=f=>f.ammunition?.[DUMMY_MISSILE_ID]??0;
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
 return flight.fighters.filter(x=>!x.destroyed&&!x.droppedOut&&x.lastAmmoReloadTurn!==turn).flatMap(x=>{const n=x.ammunition?.[profile.id]??0;const occupied=n+dummyMissiles(x);return occupied<profile.capacity?[{slot:x.slot,max:Math.min(profile.capacity-occupied,profile.reloadRate,stock),turns}]:[];});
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
const legacyStockId=trial=>trial.libraryId?.startsWith('earth-')?'basic-fighter-missile':'light-ballistic-torpedo';
export function carrierAmmunitionStocks(trial){return {...(trial.ammunitionReserve!==undefined?{[legacyStockId(trial)]:trial.ammunitionReserve}:{}),...(trial.yMissileReserve!==undefined?{'y-fighter-missile':trial.yMissileReserve}:{}),...trial.ammunitionReserves};}
export const carrierAmmunitionStock=(trial,id)=>carrierAmmunitionStocks(trial)[id]??0;
export function setCarrierAmmunitionStock(trial,id,stock){if(!integer(stock))throw new RangeError('Invalid ammunition stock');if(id==='y-fighter-missile'&&trial.yMissileReserve!==undefined&&!Object.hasOwn(trial.ammunitionReserves??{},id))trial.yMissileReserve=stock;else if(id===legacyStockId(trial)&&trial.ammunitionReserve!==undefined&&!Object.hasOwn(trial.ammunitionReserves??{},id))trial.ammunitionReserve=stock;else trial.ammunitionReserves={...trial.ammunitionReserves,[id]:stock};}

// Compendium p58 (PDF p59): one loaded missile lost per damaging volley
// that penetrates armour for at least two points. Empty hardpoints never count.
export function fighterMissileLoss(fighter,profile,structureDamage){
 if(!profile?.losesOnDamage||structureDamage<2)return {fighter,lost:0};
 // The owner may sacrifice a decoy first; this engine automatically protects live rounds.
 const id=dummyMissiles(fighter)>0?DUMMY_MISSILE_ID:profile.id;
 if(!(fighter.ammunition?.[id]>0))return {fighter,lost:0};
 return {fighter:{...fighter,ammunition:{...fighter.ammunition,[id]:fighter.ammunition[id]-1}},lost:1};
}

// Keep legacy numeric reserves and a separate typed FY pool. Never reload
// a different missile type from another stock.
export function carrierFighterAmmunition(ship){
 return ship?.faction==='Earth Alliance'?BASIC_MISSILE:['Centauri','Centauri Republic'].includes(ship?.faction)?LIGHT_TORPEDO:null;
}
export const compatibleFighterAmmunition=(ship,p)=>!!p&&(carrierFighterAmmunition(ship)?.id===p.id||ship?.faction==='Earth Alliance'&&p.id===Y_FIGHTER_MISSILE.id);
export const fighterReserveKey=p=>p?.id===Y_FIGHTER_MISSILE.id?'yMissileReserve':'ammunitionReserve';
export function equipPurchasedFighterAmmunition({ship,flights,loadedPerFighter,reserve=0,dummyPerFighter=0,yLoadedPerFighter,yReserve=0,lookup}){
 const stock=carrierFighterAmmunition(ship);
 check(integer(reserve,0,10000)&&(!reserve||stock),'Unsupported carrier ammunition reserve');
 check(loadedPerFighter===undefined||integer(loadedPerFighter,0,stock?.id===BASIC_MISSILE.id?8:4),'Invalid fighter ammunition quantity');
 check(integer(dummyPerFighter,0,8)&&(!dummyPerFighter||stock?.id===BASIC_MISSILE.id),'Invalid dummy missile purchase');
 check(integer(yReserve,0,10000)&&(!yReserve||ship?.faction==='Earth Alliance'),'Invalid Y-missile reserve');
 check(yLoadedPerFighter===undefined||ship?.faction==='Earth Alliance'&&integer(yLoadedPerFighter,0,4),'Invalid Y-missile load');
 const next=structuredClone(flights);let points=reserve*(stock?.points??0)+yReserve*Y_FIGHTER_MISSILE.points,dummyEligible=false;
 for(const f of next){
  const p=lookup(f.flightType).ammunitionWeapon;if(!p)continue;
  check(compatibleFighterAmmunition(ship,p),'Incompatible fighter ammunition stock');
  check(!dummyPerFighter||p.losesOnDamage===true,'Dummy missiles require external missile hardpoints');
 if(p.losesOnDamage)dummyEligible=true;
 const loaded=(p.id===Y_FIGHTER_MISSILE.id?yLoadedPerFighter:loadedPerFighter)??p.capacity-dummyPerFighter;
 check(integer(loaded,0,p.capacity)&&loaded+dummyPerFighter<=p.capacity,'Fighter hardpoint capacity exceeded');
  const cost=purchaseFighterAmmunition(p,f.fighters.map(()=>loaded));
  points+=cost.points+dummyPerFighter*f.fighters.length*DUMMY_MISSILE_POINTS;
  for(const x of f.fighters)x.ammunition={...x.ammunition,[p.id]:loaded,...(dummyPerFighter?{[DUMMY_MISSILE_ID]:dummyPerFighter}:{})};
 }
 check(!dummyPerFighter||dummyEligible,'No missile-equipped fighters purchased');
 return {flights:next,points,...(reserve?{ammunitionReserve:reserve}:{}),...(yReserve?{yMissileReserve:yReserve}:{})};
}
