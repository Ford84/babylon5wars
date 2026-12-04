// Kitchen Sink 11.4.23 and 9.6.1. The racial armed-shuttle card is
// missing from the supplied collection. This explicitly provisional
// review profile retains the carrier's exact existing ordinary shuttle hull.
import {crewQuality,crewArmedShuttles} from './crew-rules.mjs';
export const ELITE_SHUTTLE_ID='centauri-elite-armed-shuttle-test';
export const isEliteArmedShuttle=x=>x?.craftType===ELITE_SHUTTLE_ID&&x?.eliteArmedShuttle===true;
const weapon=Object.freeze({id:'light-particle-gun',name:'Light Particle Gun (Provisional)',class:'Particle',damage:'1d6+2',rangePenaltyPerHex:-2,rechargeTurns:1,gunIds:[1]});
export function upgradeEliteShuttles(ship,hull,shuttles){
 if(!/centauri/i.test(hull?.faction??'')||crewQuality(hull)==='standard')return [];
 const ordinary=shuttles.filter(x=>x.carrierId===ship.id&&x.kind==='shuttle'&&!x.craftType&&x.status==='aboard');
 const remaining=Math.max(0,crewArmedShuttles(ordinary.length+shuttles.filter(x=>x.carrierId===ship.id&&isEliteArmedShuttle(x)).length,crewQuality(hull))-shuttles.filter(x=>x.carrierId===ship.id&&isEliteArmedShuttle(x)).length);
 return ordinary.slice(0,remaining).map(x=>({...x,craftType:ELITE_SHUTTLE_ID,eliteArmedShuttle:true,label:ship.label+' · Elite Armed Shuttle '+x.slot+' (Provisional)',stats:{...x.stats,id:ELITE_SHUTTLE_ID,name:'Elite Armed Shuttle (Provisional)',kind:'combat-flyer',combatClass:'shuttle',cost:0,offensiveBonus:2,rammingFactor:x.stats.boxes+x.stats.armour,weapon:structuredClone(weapon),provisional:true},weaponHistory:{}}));
}
