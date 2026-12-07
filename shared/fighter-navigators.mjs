// Thunderbolt v3 FCS, Kitchen Sink §6.4.1 p58 and Compendium PDF p55.
// An entire active flight must have navigators; mixed crews retain ordinary rules.
export function navigatorBonus(flight,data){
 const active=(flight.fighters??[]).filter(x=>!x.destroyed&&!x.droppedOut&&x.damage<data.structureBoxes);
 return !flight.flightCriticals?.specialLost&&data.navigatorOption&&active.length&&active.every(x=>x.navigator===true)?data.navigatorOption.initiativeBonus:0;
}
export function purchaseFighterNavigators(flights,enabled,lookup){
 if(enabled!==undefined&&typeof enabled!=='boolean')throw new RangeError('Invalid navigator selection');
 if(!enabled)return 0;
 const eligible=flights.filter(f=>lookup(f.flightType).navigatorOption);
 if(!eligible.length)throw new RangeError('No eligible navigator-equipped fighters purchased');
 let points=0;for(const f of eligible){const p=lookup(f.flightType).navigatorOption;for(const x of f.fighters){x.navigator=true;points+=p.points;}}
 return points;
}
export function tailGunnerGuidanceAvailable(flight,data){return data.id==='earth-badger-v2-2e-sf'&&!flight.flightCriticals?.specialLost&&(flight.fighters??[]).some(x=>!x.destroyed&&!x.droppedOut&&x.damage<data.structureBoxes);}
export function navigatorGuidanceAvailable(flight,data){return navigatorBonus(flight,data)>0||tailGunnerGuidanceAvailable(flight,data);}
export function tailGunnerBusy(flight,data,turn){return tailGunnerGuidanceAvailable(flight,data)&&flight.navigatorGuidanceTurn===turn&&!!flight.navigatorGuidanceTarget;}
export function navigatorGuidesTarget(flight,data,targetId,turn){
 return navigatorGuidanceAvailable(flight,data)&&flight.navigatorGuidanceTurn===turn&&flight.navigatorGuidanceTarget===targetId;
}
