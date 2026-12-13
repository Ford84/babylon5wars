// AoG 2E Compendium Cargo Shuttles (PDF p.121), Cargo Holds (PDF p.139);
// Retlata Transport v2 2E/SF2 p.1, Kitchen Sink §§9.6.4,10.2.
// Integer cargo units are scenario-defined, not people or tonnes.
export const CARGO_FLYER=Object.freeze({id:'minbari-cargo-flyer',name:'Cargo Flyer',thrust:10,boxes:16,armour:1,defence:Object.freeze({forward:9,aft:9,port:7,starboard:7}),initiativeBonus:10,turnFraction:1/3,weapon:null});
// Narn cargo shuttle: Arcismus 2E/SF; T'Lacran and T'Los 2E/RP2.
// Compendium Cargo Shuttles, ordinary shuttle initiative and movement.
export const NARN_CARGO_SHUTTLE=Object.freeze({id:'narn-cargo-shuttle',name:'Cargo Shuttle',thrust:4,boxes:8,armour:1,defence:Object.freeze({forward:10,aft:10,port:12,starboard:12}),initiativeBonus:9,turnFraction:1/3,weapon:null});
// Centauri Lias Supply Ship, Version 2: 2E/SF p.1; five 10-box unarmed cargo shuttles.
export const CENTAURI_CARGO_SHUTTLE=Object.freeze({id:'centauri-cargo-shuttle',name:'Cargo Shuttle',thrust:4,boxes:10,armour:0,defence:Object.freeze({forward:12,aft:12,port:14,starboard:14}),initiativeBonus:9,turnFraction:1/3,weapon:null});
// Armus/Capit 2E/S8 and Orto 2E/WCR p.1: 11 boxes, thrust 4, armour 0, defence 13/13.
// Virlisi 2E/S8 p.1: same cargo craft statistics except thrust 3.
// Ordinary shuttle initiative/movement follows the existing Centauri cargo shuttle policy.
const centauriCargo11=(id,thrust)=>Object.freeze({...CENTAURI_CARGO_SHUTTLE,id,thrust,boxes:11,defence:Object.freeze({forward:13,aft:13,port:13,starboard:13})});
export const CENTAURI_CARGO_SHUTTLE_11_THRUST4=centauriCargo11('centauri-cargo-shuttle-11-thrust4',4);
export const CENTAURI_CARGO_SHUTTLE_11_THRUST3=centauriCargo11('centauri-cargo-shuttle-11-thrust3',3);
const cargoCraftProfiles=Object.freeze([CARGO_FLYER,NARN_CARGO_SHUTTLE,CENTAURI_CARGO_SHUTTLE,CENTAURI_CARGO_SHUTTLE_11_THRUST4,CENTAURI_CARGO_SHUTTLE_11_THRUST3]);
export function cargoCraftProfile(id){return cargoCraftProfiles.find(p=>p.id===id)??null;}
const int=n=>Number.isSafeInteger(n)&&n>=0;
const check=(v,m)=>{if(!v)throw new RangeError(m);};
export const isCargoFlyer=c=>!!cargoCraftProfile(c?.craftType);
export const cargoHolds=h=>(h?.scs?.systems??[]).filter(x=>x.kind==='cargo');
export const nativeCargoCapacity=h=>h?.hangar?.cargoFlyers??0;
export const cargoBayCompatible=h=>h?.hangar?.bays?.length?h.hangar.bays.some(b=>(b.cargoFlyers??0)>0):(nativeCargoCapacity(h)>0||(!h?.hangar?.assaultShuttles&&!h?.hangar?.flyers&&!h?.hangar?.breachingPods&&!h?.hangar?.lifeboats&&!h?.hangar?.yachts&&((h?.hangar?.shuttles??0)+(h?.hangar?.fighters??0))>=2));
// A dedicated typed bay cannot silently accept a different racial cargo
// profile (8, 10 and 16-box craft are not interchangeable installations).
// A non-native ordinary bay retains the reviewed two-box recovery rule.
export function cargoRecoveryCompatible(c,h){
 if(!isCargoFlyer(c)||!cargoBayCompatible(h))return false;
 return !nativeCargoCapacity(h)||c.craftType===h.hangar?.cargoFlyerProfile;
}
export const hangarBoxCost=(c,h)=>isCargoFlyer(c)&&!nativeCargoCapacity(h)?2:1;
export function cargoCapacity(c){const profile=cargoCraftProfile(c?.craftType);check(profile&&int(c.damage)&&c.damage<=profile.boxes,'Invalid cargo craft damage');return c.status==='destroyed'?0:profile.boxes-c.damage;}
export function carrierCargoFlyers(ship,hull){
 const count=nativeCargoCapacity(hull);check(int(count),'Invalid cargo flyer complement');
 if(!count)return [];
 const profile=cargoCraftProfile(hull.hangar.cargoFlyerProfile),bays=hull.hangar.bays??[];
 const bayIds=bays.flatMap(b=>Array.from({length:b.cargoFlyers??0},()=>b.systemId));
 check(profile&&hull.hangar.cargoFlyerDamageBoxes===profile.boxes&&(bays.length?bayIds.length===count:count<=hull.scs.systems.find(x=>x.kind==='hangar')?.boxes),'Unreviewed cargo flyer installation');
 return Array.from({length:count},(_,i)=>({id:ship.id+'-cargo-flyer-'+(i+1),slot:i+1,kind:'shuttle',craftType:profile.id,owner_id:ship.owner_id,carrierId:ship.id,originalCarrierId:ship.id,...(bays.length?{hangarBayId:bayIds[i]}:{}),label:ship.label+' · '+profile.name+' '+(i+1),stats:structuredClone(profile),status:'aboard',damage:0,cargoUnits:0,cargoDamageAccounted:0,q:ship.q,r:ship.r,facing:ship.facing,motionFacing:ship.facing,speed:0}));
}
// Compendium PDF p127: a stored standard OSAT occupies 40 cargo boxes and
// cannot be activated during a scenario. Keep its packed volume separate from
// transferable bulk cargo; damaged packed volume is not a surviving unit count.
export const STORED_OSAT_BOXES=40;
export function initialiseCargoHolds(hull,damage,manifest={},storedSatellites={}){
 check(manifest&&typeof manifest==='object'&&!Array.isArray(manifest),'Invalid cargo manifest');
 const holds=cargoHolds(hull),known=new Set(holds.map(x=>x.id));
 check(Object.keys(manifest).every(id=>known.has(id)),'Unknown cargo hold in scenario');
 check(storedSatellites&&typeof storedSatellites==='object'&&!Array.isArray(storedSatellites)&&Object.keys(storedSatellites).every(id=>known.has(id)),'Invalid stored OSAT cargo manifest');
 return Object.fromEntries(holds.map(h=>{
  const marked=damage.tracks[h.id]?.marked??0,units=manifest[h.id]??0,count=storedSatellites[h.id]??0,packed=count*STORED_OSAT_BOXES;
  check(h.verified&&int(h.boxes)&&h.boxes>0&&int(h.transferRate)&&h.transferRate>0&&int(marked)&&marked<=h.boxes&&int(units)&&int(count)&&int(packed)&&units+packed<=h.boxes-marked,'Invalid printed cargo hold or manifest (stored OSAT requires 40 boxes)');
  return [h.id,{units,damageAccounted:marked,lost:0,...(count?{storedOsat:{initialCount:count,packedBoxes:packed,lostBoxes:0}}:{})}];
 }));
}
export function reconcileHold(hold,system,marked,destroyed=false){
 check(int(hold.units)&&int(hold.damageAccounted)&&int(hold.lost)&&int(marked)&&marked<=system.boxes,'Invalid cargo hold state');
 const before=Math.max(0,system.boxes-hold.damageAccounted),after=destroyed?0:system.boxes-marked;
 // Damage destroys the equivalent fraction of the cargo then aboard.
 // Whole scenario units: round a fractional loss upward, never create cargo on repair.
 const lost=destroyed?hold.units:after<before?Math.min(hold.units,Math.ceil(hold.units*(before-after)/before)):0;
 const packed=hold.storedOsat;
 if(!packed)return {...hold,units:hold.units-lost,lost:hold.lost+lost,damageAccounted:marked};
 check(int(packed.initialCount)&&int(packed.packedBoxes)&&int(packed.lostBoxes)&&packed.packedBoxes+packed.lostBoxes===packed.initialCount*STORED_OSAT_BOXES,'Invalid packed OSAT cargo state');
 const packedLost=destroyed?packed.packedBoxes:after<before?Math.min(packed.packedBoxes,Math.ceil(packed.packedBoxes*(before-after)/before)):0;
 return {...hold,units:hold.units-lost,lost:hold.lost+lost,damageAccounted:marked,storedOsat:{...packed,packedBoxes:packed.packedBoxes-packedLost,lostBoxes:packed.lostBoxes+packedLost}};
}
export function reconcileFlyer(c){
 if(!isCargoFlyer(c))return c;
 const cap=cargoCapacity(c),accounted=c.cargoDamageAccounted??0,units=c.cargoUnits??0;
 check(int(accounted)&&accounted<=cargoCraftProfile(c.craftType).boxes&&int(units)&&int(c.cargoLost??0),'Invalid flyer cargo state');
 const lost=c.status==='destroyed'?units:Math.min(units,Math.max(0,c.damage-accounted));
 return {...c,cargoUnits:Math.min(cap,units-lost),cargoLost:(c.cargoLost??0)+Math.max(lost,units-cap),cargoDamageAccounted:c.damage};
}
export function cargoLossValid(options,ids,required){
 const selected=options.filter(x=>ids.includes(x.id));
 const total=selected.reduce((n,x)=>n+(x.boxes??1),0);
 return selected.length===ids.length&&total>=required&&selected.every(x=>total-(x.boxes??1)<required);
}
export function passiveCargoLoss(options,required){const ids=[];let remaining=required;for(const x of options){if(remaining<=0)break;ids.push(x.id);remaining-=x.boxes??1;}while(ids.some(id=>options.filter(x=>ids.includes(x.id)&&x.id!==id).reduce((n,x)=>n+(x.boxes??1),0)>=required)){ids.splice(ids.findIndex(id=>options.filter(x=>ids.includes(x.id)&&x.id!==id).reduce((n,x)=>n+(x.boxes??1),0)>=required),1);}return ids;}
export function cargoTransferOptions({holds,systems,flyers,turn,available=true}){
 if(!available)return [];
 return flyers.filter(c=>isCargoFlyer(c)&&c.status==='aboard'&&c.recoveredTurn!==turn&&c.cargoTransferTurn!==turn).flatMap(c=>systems.flatMap(h=>{
  const v=holds[h.id],intact=Math.max(0,h.boxes-v.damageAccounted-(v.storedOsat?.packedBoxes??0)),used=v.transferTurn===turn?v.transferred??0:0;
  if(!intact||used>=h.transferRate)return [];
  return [...(v.units>0&&c.cargoUnits<cargoCapacity(c)?[{craftId:c.id,holdId:h.id,direction:'load'}]:[]),...(c.cargoUnits>0&&v.units<intact?[{craftId:c.id,holdId:h.id,direction:'unload'}]:[])];
 }));
}
export function planCargoTransfers({holds,systems,flyers,turn,available=true,orders=[],launch=[],loss=[]}){
 check(int(turn)&&turn>0&&Array.isArray(orders),'Invalid cargo orders');
 const h=structuredClone(holds),f=structuredClone(flyers),events=[],used=new Set();
 for(const order of orders){
  check(order&&typeof order.craftId==='string'&&typeof order.holdId==='string'&&['load','unload'].includes(order.direction)&&!used.has(order.craftId)&&!launch.includes(order.craftId)&&!loss.includes(order.craftId),'Cargo Flyer must remain aboard for one transfer per turn');
  check(cargoTransferOptions({holds:h,systems,flyers:f,turn,available}).some(x=>x.craftId===order.craftId&&x.holdId===order.holdId&&x.direction===order.direction),'Illegal cargo transfer or hold rate exceeded');
  const v=h[order.holdId],c=f.find(x=>x.id===order.craftId),delta=order.direction==='load'?1:-1;
  v.units-=delta;c.cargoUnits+=delta;v.transferred=(v.transferTurn===turn?v.transferred??0:0)+1;v.transferTurn=turn;c.cargoTransferTurn=turn;
  used.add(c.id);events.push({craftId:c.id,holdId:order.holdId,direction:order.direction,units:1,holdUnits:v.units,flyerUnits:c.cargoUnits});
 }
 return {holds:h,flyers:f,events};
}

export function cargoFlyerTrackMarkers(hull,carrierId,craft=[]){return (hull?.scs?.cargoFlyerTracks??[]).flatMap((track,i)=>{const c=craft.find(x=>isCargoFlyer(x)&&x.id===carrierId+'-cargo-flyer-'+(i+1));const marked=c?.status==='destroyed'?track.boxes:c?.public_state?.damage?.shuttleDamage??c?.damage??0;return track.damageBoxes.slice(0,Math.max(0,Math.min(track.boxes,marked))).map(b=>({...b,slot:i+1}));});}
