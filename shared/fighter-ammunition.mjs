// Kitchen Sink 6.10, 8.11.6.4, 10.1.5.2; Razarik v2 official SCS.
// Physical ammunition is separate from energy weapon readiness and generated ship torpedoes.
import {default as BASIC_MISSILE} from './weapons/basic-fighter-missile.mjs';
import {default as LIGHT_TORPEDO} from './weapons/light-ballistic-torpedo.mjs';
import {hangarOperationTurns,fullHangarTurns} from './hangar-duration.mjs';
export {default as LIGHT_BALLISTIC_TORPEDO} from './weapons/light-ballistic-torpedo.mjs';
export {default as LIGHT_ION_TORPEDO} from './weapons/light-ion-torpedo.mjs';
export {BASIC_FIGHTER_MISSILE,basicFighterMissileInstallation} from './weapons/basic-fighter-missile.mjs';
const integer=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
export function purchaseFighterAmmunition(profile,loads,reserve=0){
 check(Array.isArray(loads)&&loads.every(n=>integer(n,0,profile.capacity))&&integer(reserve),'Invalid ammunition purchase');
 return {loads:[...loads],reserve,points:(loads.reduce((a,b)=>a+b,0)+reserve)*profile.points};
}
export function spendFighterAmmunition(fighter,profile,count,turn){
 const n=fighter.ammunition?.[profile.id]??0,used=fighter.ammoLaunchTurn===turn?(fighter.ammoLaunched?.[profile.id]??0):0;
 check(!fighter.destroyed&&!fighter.droppedOut&&integer(count,1,profile.launchRate)&&integer(turn,1)&&integer(n,0,profile.capacity)&&count<=n&&used+count<=profile.launchRate,'Invalid ammunition launch');
 return {...fighter,ammunition:{...fighter.ammunition,[profile.id]:n-count},ammoLaunchTurn:turn,ammoLaunched:{...(fighter.ammoLaunchTurn===turn?fighter.ammoLaunched:{}),[profile.id]:used+count}};
}
export function ammunitionReloadOptions(flight,profile,stock,turn,quality='standard',slow=0){
 const turns=hangarOperationTurns(1,quality,slow);
 if(flight.status!=='aboard'||!integer(stock,1)||fullHangarTurns(flight,turn)<turns)return [];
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

// Compendium p58 (PDF p59): one loaded missile lost per damaging volley
// that penetrates armour for at least two points. Empty hardpoints never count.
export function fighterMissileLoss(fighter,profile,structureDamage){
 if(!profile?.losesOnDamage||structureDamage<2||!(fighter.ammunition?.[profile.id]>0))return {fighter,lost:0};
 return {fighter:{...fighter,ammunition:{...fighter.ammunition,[profile.id]:fighter.ammunition[profile.id]-1}},lost:1};
}

// One reserve type per carrier faction in the current ruleset. Preserve legacy
// numeric reserve saves; an Earth carrier's stock can never reload torpedoes.
export function carrierFighterAmmunition(ship){
 return ship?.faction==='Earth Alliance'?BASIC_MISSILE:['Centauri','Centauri Republic'].includes(ship?.faction)?LIGHT_TORPEDO:null;
}
export function equipPurchasedFighterAmmunition({ship,flights,loadedPerFighter,reserve=0,lookup}){
 const stock=carrierFighterAmmunition(ship);
 check(integer(reserve,0,10000)&&(!reserve||stock),'Unsupported carrier ammunition reserve');
 check(loadedPerFighter===undefined||integer(loadedPerFighter,0,stock?.id===BASIC_MISSILE.id?8:4),'Invalid fighter ammunition quantity');
 const next=structuredClone(flights);let points=reserve*(stock?.points??0);
 for(const f of next){
  const p=lookup(f.flightType).ammunitionWeapon;if(!p)continue;
  check(stock?.id===p.id,'Incompatible fighter ammunition stock');
  const loaded=loadedPerFighter??p.capacity;
  const cost=purchaseFighterAmmunition(p,f.fighters.map(()=>loaded));
  points+=cost.points;
  for(const x of f.fighters)x.ammunition={...x.ammunition,[p.id]:loaded};
 }
 return {flights:next,points,...(reserve?{ammunitionReserve:reserve}:{})};
}
