import {hasFighterPetals} from './vorlon-fighter-petals.mjs';
import {vorlonHangarSlow} from './vorlon-power.mjs';
import {carrierBayOccupants} from './carrier-bay-operations.mjs';
import {hangarBayCriticals,bayFits,configuredCarrierHull} from './hangar-bays.mjs';
import {ammunitionReloadOptions,reloadFighterAmmunition,carrierAmmunitionStocks,carrierAmmunitionStock,setCarrierAmmunitionStock} from './fighter-ammunition.mjs';
import {hullProfile} from './hull-registry.mjs';
import {fighterRepairOccupants,recoverableDropout} from './fighter-repair.mjs';
// Kitchen Sink 10.1.2, 10.1.5.1–3. Recover only surviving craft, retain damage.
import {fighterFlightData,fighterAllowedInHangar,fighterHangarBoxCost} from './fighter-catalog.mjs';
import {fighterOperationalStats,survivingFighter} from './fighter-support.mjs';
import {hangarOperationTurns,fullHangarTurns} from './hangar-duration.mjs';
import {crewQuality} from './crew-rules.mjs';
import {movementHeading} from './movement-rules.mjs';
const active=f=>f.fighters.filter(x=>survivingFighter(x,fighterFlightData(f.flightType)));
const heading=x=>Math.abs(x.speed)===0?null:movementHeading(x);
const fail=m=>{throw new RangeError(m);};
const externalRailSlow=(hull,f)=>hull?.hangar?.bays?.some(b=>b.systemId===f.hangarBayId&&b.fighterInstallation?.startsWith('external-'))?1:0;
export function fighterHangarOptions(s,ship,hull,available,bays=null){
 const t=ship.private_state.trial,capacity=Math.max(0,(hull.hangar?.fighters??0)-(t.boarding?.fighters??0)),quality=crewQuality(hull),slow=vorlonHangarSlow(hull,t,t.condition.effects.hangarSlow??0);
 const aboard=(s.fighterFlights??[]).filter(f=>f.carrierId===ship.id&&f.status==='aboard'),pilotTurns=hangarOperationTurns(2,quality,slow),combineTurns=hangarOperationTurns(1,quality,slow),reserve=t.replacementPilots??Math.floor((hullProfile(t.libraryId)?.hangar?.fighters??hull.hangar?.fighters??0)/2);
 const availableFor=f=>!bays||bays.some(b=>b.systemId===f.hangarBayId&&b.available),slowFor=f=>(bays?vorlonHangarSlow(hull,t,hangarBayCriticals(hull,t.condition.effects,f.hangarBayId).slow):slow)+externalRailSlow(hull,f);
 const slot=(f,x)=>({id:f.id+':'+x.slot,flightId:f.id,slot:x.slot,label:f.label+' · Fighter '+x.slot,...(fighterHangarBoxCost(fighterFlightData(f.flightType))===2?{boxes:2,individual:true}:{})});
 const recover=available&&capacity?(s.fighterFlights??[]).filter(f=>f.status==='deployed'&&!f.tractorHeld&&f.owner_id===ship.owner_id&&fighterAllowedInHangar(hull,fighterFlightData(f.flightType))&&f.q===ship.q&&f.r===ship.r&&heading(f)===heading({...ship,motionFacing:t.movement?.state?.motionFacing??ship.facing})&&Math.abs(f.speed)>=Math.abs(ship.speed)&&Math.abs(f.speed)<=Math.abs(ship.speed)+fighterOperationalStats(f).freeThrust).flatMap(f=>active(f).map(x=>slot(f,x))):[];
 const pilots=available&&reserve?aboard.filter(f=>f.owner_id===ship.owner_id&&availableFor(f)&&fullHangarTurns(f,s.turn)>=hangarOperationTurns(2,quality,slowFor(f))).flatMap(f=>[...active(f).filter(x=>x.pilot==='injured'),...f.fighters.filter(x=>x.derelictRecovered&&!x.destroyed&&x.pilot==='killed')].map(x=>slot(f,x))):[];
 const eligible=available?aboard.filter(f=>availableFor(f)&&active(f).length&&fullHangarTurns(f,s.turn)>=hangarOperationTurns(1,quality,slowFor(f))):[];
 const combine=eligible.flatMap((a,i)=>eligible.slice(i+1).filter(b=>a.flightType===b.flightType&&!fighterFlightData(a.flightType).specialRules?.individualCombat&&active(a).length+active(b).length<=6).flatMap(b=>{
  if(!bays||a.hangarBayId===b.hangarBayId)return [{id:JSON.stringify([a.id,b.id]),flightIds:[a.id,b.id],label:a.label+' + '+b.label,...(bays?{bayId:a.hangarBayId}:{})}];
  // Shift the ready fighters into a single compatible operational bay; repairs stay in place.
  const ready=new Set([a,b].flatMap(f=>active(f).map(x=>f.id+':'+x.slot)));
  const craft=[a,b].flatMap(f=>active(f).map(x=>({id:f.id+':'+x.slot,kind:'fighter',flightType:f.flightType,fighterClass:fighterFlightData(f.flightType).class})));
  return bays.filter(dest=>dest.available&&bayFits(hull,dest,[...carrierBayOccupants(s,ship).filter(c=>c.bayId===dest.systemId&&!ready.has(c.id)),...craft])).map(dest=>({id:JSON.stringify([a.id,b.id,dest.systemId]),flightIds:[a.id,b.id],bayId:dest.systemId,label:a.label+' + '+b.label+' → '+dest.systemId}));
 }));
 const ammoStocks=carrierAmmunitionStocks(t),ammoStock=Object.values(ammoStocks).reduce((n,x)=>n+x,0),ammo=available?aboard.filter(availableFor).flatMap(f=>{const p=fighterFlightData(f.flightType).ammunitionWeapon;return p?ammunitionReloadOptions(f,p,carrierAmmunitionStock(t,p.id),s.turn,quality,slowFor(f)).map(x=>({...x,weaponId:p.id,weaponName:p.name,id:f.id+':'+x.slot,flightId:f.id,label:f.label+' · Fighter '+x.slot})):[];}):[];
 return {recover,pilots,combine,reserve,pilotTurns,combineTurns,capacity,ammoStock,ammoStocks,ammo};
}
export function validateFighterHangar(s,ship,o,{recoverFighters=[],replacePilots=[],recombineFlights=[],reloadAmmo=[],launchFighters=[],launchFighterSlots=null,loss=[]}){
 const h=o.fighterSupport;
 if(!Array.isArray(reloadAmmo)||new Set(reloadAmmo.map(x=>x.id)).size!==reloadAmmo.length||reloadAmmo.some(x=>!h.ammo.some(a=>a.id===x.id&&Number.isInteger(x.count)&&x.count>0&&x.count<=a.max)))fail('Invalid or insufficient ammunition reload stock');
 const ammunition=reloadAmmo.map(x=>({...h.ammo.find(a=>a.id===x.id),count:x.count}));
 for(const id of new Set(ammunition.map(x=>x.weaponId)))if(ammunition.filter(x=>x.weaponId===id).reduce((n,x)=>n+x.count,0)>(h.ammoStocks?.[id]??0))fail('Insufficient purchased ammunition of selected type');if(ammunition.some(x=>loss.includes(x.id)||launchFighters.includes(x.flightId)))fail('Reloading craft cannot launch or be lost on the same turn');
 for(const [ids,options] of [[recoverFighters,h.recover],[replacePilots,h.pilots],[recombineFlights,h.combine]])if(!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.some(id=>!options.some(x=>x.id===id)))fail('Invalid fighter hangar selection');
 const r=recoverFighters.map(id=>h.recover.find(x=>x.id===id)),p=replacePilots.map(id=>h.pilots.find(x=>x.id===id)),c=recombineFlights.map(id=>h.combine.find(x=>x.id===id)),used=c.flatMap(x=>x.flightIds);
 if(p.length>h.reserve||new Set(used).size!==used.length||p.some(x=>loss.includes(x.id)||launchFighters.includes(x.flightId))||used.some(id=>launchFighters.includes(id)||loss.some(x=>x.startsWith(id+':'))))fail('Conflicting fighter servicing orders');
 const remaining=(s.fighterFlights??[]).filter(f=>f.carrierId===ship.id&&f.status==='aboard'&&(launchFighterSlots!==null||!launchFighters.includes(f.id))).reduce((n,f)=>n+[...active(f),...fighterRepairOccupants(f)].filter(x=>!loss.includes(f.id+':'+x.slot)&&!launchFighterSlots?.includes(f.id+':'+x.slot)).length*fighterHangarBoxCost(fighterFlightData(f.flightType)),0);
 if(r.length&&remaining+r.reduce((n,x)=>n+(x.boxes??1),0)>h.capacity)fail('Fighter hangar capacity exceeded');
 return {recover:r,pilots:p,combine:c,ammunition};
}
function freshId(s,ship){let i=1,id;do{id=ship.id+'-flight-serviced-'+s.turn+'-'+i++;}while(s.fighterFlights.some(f=>f.id===id));return id;}
export function applyFighterHangar(s,ship,o,orders,log){
 const t=ship.private_state.trial;
 for(const id of new Set((orders.ammunition??[]).map(x=>x.flightId))){const f=s.fighterFlights.find(x=>x.id===id),p=fighterFlightData(f.flightType).ammunitionWeapon,items=orders.ammunition.filter(x=>x.flightId===id),r=reloadFighterAmmunition(f,p,carrierAmmunitionStock(t,p.id),items,s.turn,crewQuality(hullProfile(t.libraryId)),vorlonHangarSlow(hullProfile(t.libraryId),t,hangarBayCriticals(hullProfile(t.libraryId),t.condition.effects,f.hangarBayId).slow)+externalRailSlow(hullProfile(t.libraryId),f));Object.assign(f,r.flight);setCarrierAmmunitionStock(t,p.id,r.stock);log(s,'fighter_ammunition_reloaded',{shipId:ship.id,flightId:id,weaponId:p.id,rounds:items.reduce((n,x)=>n+x.count,0),remaining:r.stock});}
 if(orders.pilots.length)t.replacementPilots=o.fighterSupport.reserve-orders.pilots.length;
 for(const x of orders.pilots){const f=s.fighterFlights.find(f=>f.id===x.flightId);const craft=f.fighters.find(y=>y.slot===x.slot);delete craft.pilot;delete craft.shadowTelepathId;if(craft.derelictRecovered){delete craft.derelictRecovered;craft.droppedOut=false;}log(s,'fighter_pilot_replaced',{shipId:ship.id,flightId:f.id,slot:x.slot});}
 for(const x of orders.combine){const [a,b]=x.flightIds.map(id=>s.fighterFlights.find(f=>f.id===id)),fighters=[...active(a),...active(b)].map((x,i)=>({...x,slot:i+1})),ca=a.flightCriticals??{},cb=b.flightCriticals??{};
 const weaponHistory={};for(const k of new Set([...Object.keys(a.weaponHistory??{}),...Object.keys(b.weaponHistory??{})]))weaponHistory[k]=Math.max(a.weaponHistory?.[k]??0,b.weaponHistory?.[k]??0);
 const merged={...a,partialFlightRoot:undefined,id:freshId(s,ship),fighters,...(x.bayId?{hangarBayId:x.bayId}:{}),weaponHistory,lastWeaponTurn:Math.max(a.lastWeaponTurn??0,b.lastWeaponTurn??0),flightCriticals:{thrustLoss:Math.max(ca.thrustLoss??0,cb.thrustLoss??0),offensiveLoss:Math.max(ca.offensiveLoss??0,cb.offensiveLoss??0),rechargeLoss:Math.max(ca.rechargeLoss??0,cb.rechargeLoss??0),specialLost:!!(ca.specialLost||cb.specialLost)},recoveredTurn:s.turn,hangarInterruptedTurns:0};
 for(const f of [a,b]){f.fighters=f.fighters.filter(x=>!active(f).includes(x));if(!fighterRepairOccupants(f).length)f.status='disbanded';}
 s.fighterFlights.push(merged);log(s,'fighter_flights_recombined',{shipId:ship.id,flightId:merged.id,from:x.flightIds,count:fighters.length});}
 const recoveryGroups=new Map();
 for(const item of orders.recover){const key=JSON.stringify([item.flightId,item.bayId??null]);if(!recoveryGroups.has(key))recoveryGroups.set(key,[]);recoveryGroups.get(key).push(item);}
 for(const group of recoveryGroups.values()){const id=group[0].flightId,f=s.fighterFlights.find(x=>x.id===id),slots=group.map(x=>x.slot),landing=f.fighters.filter(x=>slots.includes(x.slot));
 const landed={...f,partialFlightRoot:f.partialFlightRoot??f.id,id:freshId(s,ship),fighters:landing.map(x=>({...x})),carrierId:ship.id,status:'aboard',q:ship.q,r:ship.r,speed:ship.speed,facing:ship.facing,motionFacing:t.movement?.state?.motionFacing??ship.facing,movement:null,recoveredTurn:s.turn,hangarInterruptedTurns:0,...(group[0].bayId?{hangarBayId:group[0].bayId}:{})};
 f.partialFlightRoot??=f.id;f.fighters=f.fighters.filter(x=>!slots.includes(x.slot));if(!active(f).length)f.status=f.fighters.some(x=>recoverableDropout(f,x))?'dropped-out':'disbanded';if(hasFighterPetals(fighterFlightData(landed.flightType)))landed.vorlonPetalsOpen=false;s.fighterFlights.push(landed);log(s,'fighters_recovered',{shipId:ship.id,flightId:landed.id,from:id,count:landing.length});}
}
export function interruptFighterHangar(s,ship,bayId=null){for(const f of s.fighterFlights??[])if(f.carrierId===ship.id&&f.status==='aboard'&&(!bayId||f.hangarBayId===bayId)&&(f.recoveredTurn??0)<s.turn&&f.hangarInterruptedTurn!==s.turn){f.hangarInterruptedTurns=(f.hangarInterruptedTurns??0)+1;f.hangarInterruptedTurn=s.turn;}}
