// Compendium printed p92 (PDF p93): a resisting boarded pilot may fire
// into the bay, without armour; the captive's box is destroyed last.
// Resolve simultaneous resisting pilot fire separately by physical bay.
import {armedShuttleProfile,COMBAT_FLYER,ASSAULT_FLYER,LARISI,LAKRIT,TKHAR,HADES,resolveFlyerShot} from './combat-flyers.mjs';
import {YACHT} from './armed-yacht.mjs';
import {hullProfile} from './hull-registry.mjs';
import {hasIndependentBays,hangarBayDefinitions} from './hangar-bays.mjs';
import {isStarbase} from './starbase-rules.mjs';
import {applyCapturedHangarDamage} from './vorchan-damage.mjs';
import {projectTrial} from './ship-condition.mjs';
import {scopedDice} from './dice.mjs';
import {ordinaryTractorFighter,capturedFighter,destroyCapturedFighter} from './fighter-tractor-capture.mjs';
import {fighterFlightData,fighterFlightStatus} from './centauri-combat-data.mjs';
import {fighterWeaponReadiness,fighterWeaponOrderSlots,recordFighterWeaponFire,rollFighterWeaponDamage} from './fighter-weapons.mjs';
const reviewed=new Set([COMBAT_FLYER,ASSAULT_FLYER,LARISI,LAKRIT,TKHAR,HADES,YACHT]);
const trial=x=>x?.private_state?.trial;
const prisoners=s=>[...(s.shuttles??[]),...(s.fighterFlights??[]).filter(capturedFighter)];
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg)};
function liveBays(carrier){
 const t=trial(carrier),h=hullProfile(t?.libraryId),d=t?.condition?.damage;
 if(!h||!d||carrier.withdrawn||d.shipDestroyed||h.shadowEquipment||h.chameleonSensors||isStarbase(h))return [];
 const systems=h.scs.systems,physical=systems.filter(x=>x.kind==='hangar');
 if(!hasIndependentBays(h)&&physical.length!==1)return [];
 return hangarBayDefinitions(h).flatMap(def=>{
  const hangar=physical.find(x=>x.id===def.systemId),supports=systems.filter(x=>x.kind==='structure'&&x.section===hangar?.section),structure=supports[0];
  if(!hangar?.verified||supports.length!==1||!structure?.verified||!d.tracks[hangar.id]||!d.tracks[structure.id])return [];
  const intact=hangar.boxes-d.tracks[hangar.id].marked;
  return intact>0?[{hangar,structure,d,intact}]:[];
 });
}
const bay=(carrier,id)=>liveBays(carrier).find(b=>b.hangar.id===id);
export function resistingPilotAdmission(s,carrier,craft,link,bayId=null){
 if(craft.disabled||link.willing||craft.owner_id===carrier.owner_id)return {allowed:true,pilot:null};
 const p=armedShuttleProfile(craft),fighter=craft.kind==='fighter-flight';
 if(!fighter&&!p&&!craft.stats?.weapon&&!craft.weapon)return {allowed:true,pilot:null};
 const w=p?.weapon;
 if(s.cssInteractiveResearch===2||s.ships.some(x=>trial(x)?.chameleon?.disguiseHullId)||(fighter?!ordinaryTractorFighter(craft)||craft.fighters.length!==1:!reviewed.has(p)||!Array.isArray(w?.gunIds)||!/^1d[0-9]+\+[0-9]+$/.test(w.damage??'')))return {allowed:false,pilot:null};
 const candidates=liveBays(carrier).filter(b=>!bayId||b.hangar.id===bayId);
 if(!candidates.length)return {allowed:false,pilot:null};
 const b=candidates[0];
 return {allowed:true,bayIds:candidates.map(x=>x.hangar.id),pilot:{hangarId:b.hangar.id,structureId:b.structure.id,slotId:b.hangar.id+':captive:'+craft.id}};
}
function ready(s,c){
 if(c.status!=='captured'||!c.resistingPilot||c.disabled||c.capturedTurn>=s.turn)return null;
 const p=armedShuttleProfile(c),carrier=s.ships.find(x=>x.id===c.capturedBy),b=bay(carrier,c.resistingPilot.hangarId);
 if(!b||carrier.owner_id===c.owner_id||b.hangar.id!==c.resistingPilot.hangarId||b.structure.id!==c.resistingPilot.structureId)return null;
 if(capturedFighter(c)){
  if(!ordinaryTractorFighter(c)||c.fighters.length!==1||!fighterFlightStatus(c).activeCount)return null;
  const data=fighterFlightData(c.flightType),weapons=fighterWeaponReadiness(data,c,s.turn).filter(w=>w.ready);
  return weapons.length?{c,carrier,b,p:data,guns:weapons.map(w=>w.id),weapons}:null;
 }
 if(!reviewed.has(p)||c.damage>=p.boxes)return null;
 const guns=p.weapon.gunIds.filter(g=>!c.weaponHistory?.[g]||s.turn-c.weaponHistory[g]>=(p.weapon.rechargeTurns??1));
 return guns.length?{c,carrier,b,p,guns}:null;
}
export function capturedPilotOptions(s,owner=null){
 return prisoners(s).flatMap(c=>{const a=ready(s,c);return a&&(owner===null||c.owner_id===owner)?[{craftId:c.id,ownerId:c.owner_id,label:c.label??a.p.name??c.id,carrierId:a.carrier.id,carrierLabel:a.carrier.label??a.carrier.id,guns:a.guns,weapon:a.p.weapon.name,damage:a.p.weapon.damage,...(a.weapons?{gunDetails:a.weapons.map(w=>({id:w.id,name:w.name,damage:w.damage,guns:w.guns}))}:{})}]:[]});
}
export const capturedPilotOwners=s=>[...new Set(capturedPilotOptions(s).map(x=>x.ownerId))];
export function validateCapturedPilotOrders(s,owner,orders=[]){
 check(Array.isArray(orders),'Invalid captured pilot orders');
 const options=capturedPilotOptions(s,owner),seen=new Set(),reserved=new Set();
 return orders.map(o=>{
  check(o&&Object.keys(o).every(k=>['craftId','gun'].includes(k)),'Invalid captured pilot order');
  const option=options.find(x=>x.craftId===o.craftId&&x.guns.includes(o.gun)),key=JSON.stringify([o.craftId,o.gun]);
  check(option&&!seen.has(key),'Unknown, unowned or spent captive gun');seen.add(key);
  const f=(s.fighterFlights??[]).find(f=>f.id===o.craftId&&capturedFighter(f));
  if(f)for(const slot of fighterWeaponOrderSlots(fighterFlightData(f.flightType),o.gun)){const reservation=JSON.stringify([f.id,slot]);check(!reserved.has(reservation),'Conflicting captive fighter weapon orders');reserved.add(reservation);}
  return {craftId:o.craftId,gun:o.gun};
 });
}
export function resolveCapturedPilotFire(s,die){
 if(s.capturedPilotResolvedTurn===s.turn)return;
 const orders=Object.entries(s.capturedPilotOrders??{}).flatMap(([owner,rows])=>rows.map(o=>({...o,owner})));
 // Snapshot ready guns before any internal damage. Damage rolls use the
 // existing armed-shuttle formulas, zero range, no hit or location roll.
 const shots=[];
 for(const o of orders){
  const c=prisoners(s).find(x=>x.id===o.craftId),a=c&&ready(s,c);
  if(!a||c.owner_id!==o.owner||!a.guns.includes(o.gun))continue;
  if(a.weapons){const w=a.weapons.find(w=>w.id===o.gun),dice=[],port=scopedDice(die,{actorId:c.owner_id,unitId:c.id,targetId:a.carrier.id,label:'Captured Fighter · '+w.name});const damage=Array.from({length:w.guns},()=>rollFighterWeaponDamage(w,n=>{const v=port(n);dice.push(v);return v;},0)).reduce((n,x)=>n+x,0);Object.assign(c,recordFighterWeaponFire(a.p,c,s.turn,o.gun));shots.push({craftId:c.id,carrierId:a.carrier.id,hangarId:a.b.hangar.id,gun:o.gun,dice,damage});continue;}
  const w=a.p.weapon,port=scopedDice(die,{actorId:c.owner_id,unitId:c.id,targetId:a.carrier.id,label:'Captured Pilot · '+w.name});
  const dice=Array.from({length:w.linked===true?w.guns:1},()=>port(w.damageDiceSides??6));
  const hit=resolveFlyerShot({...c,status:'deployed'},{ready:true,gun:o.gun,targetId:a.carrier.id,turn:s.turn,threshold:20,range:0},1,w.linked===true?dice:dice[0]);
  c.weaponHistory=hit.craft.weaponHistory;
  shots.push({craftId:c.id,carrierId:a.carrier.id,hangarId:a.b.hangar.id,gun:o.gun,dice,damage:(hit.result.volleys??[hit.result.damage]).reduce((n,d)=>n+d,0)});
 }
 // Pool committed damage only within the same physical bay; all hits
 // ignore armour. Never discard later guns when the first destroys the bay.
 const groups=new Map();
 for(const shot of shots){const k=JSON.stringify([shot.carrierId,shot.hangarId]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(shot);}
 for(const group of groups.values()){
  const {carrierId,hangarId}=group[0],carrier=s.ships.find(x=>x.id===carrierId),b=bay(carrier,hangarId),damage=group.reduce((n,x)=>n+x.damage,0);
  if(!b){s.journal.push({turn:s.turn,phase:s.phase,type:'captured_pilot_fired',...group[0],shots:group,damage,trace:[],unallocated:damage});continue;}
  const {hangar,structure,d}=b,result=applyCapturedHangarDamage(d,hangar.id,structure.id,damage);
  trial(carrier).condition.damage=result.state;carrier.private_state.trial=projectTrial(trial(carrier),s.turn);
  const destroyed=result.state.tracks[hangar.id].marked>=hangar.boxes,fireIds=new Set(group.map(x=>x.craftId)),casualties=[];
  for(const c of prisoners(s)){
   if(c.status!=='captured'||c.capturedBy!==carrier.id||c.resistingPilot?.hangarId!==hangar.id)continue;
   if(destroyed){if(capturedFighter(c))destroyCapturedFighter(c);else{c.status='destroyed';c.damage=armedShuttleProfile(c).boxes;delete c.resistingPilot;}casualties.push(c.id);}
   else if(fireIds.has(c.id)){c.resistingPilot.protectedTurn=s.turn;c.resistingPilot.protectedMark=result.state.tracks[hangar.id].marked;}
  }
  s.journal.push({turn:s.turn,phase:s.phase,type:'captured_pilot_fired',...group[0],shots:group,damage,trace:result.trace,capturedCraftDestroyed:casualties.includes(group[0].craftId),capturedCraftDestroyedIds:casualties,unallocated:result.remaining});
 }
 s.capturedPilotResolvedTurn=s.turn;
}
// The source does not specify priority among simultaneous firing captives.
// Protect them equally; unavoidable losses use the existing casualty choice.
export function validateCapturedPilotLoss(s,carrier,o,loss){
 for(const b of liveBays(carrier)){
  const occupants=o.bays?o.bays.find(x=>x.systemId===b.hangar.id)?.occupants??[]:o.lossOptions;
  const required=o.bays?o.bays.find(x=>x.systemId===b.hangar.id)?.lossRequired??0:o.lossRequired;
  const protectedIds=new Set(prisoners(s).filter(c=>c.status==='captured'&&c.capturedBy===carrier.id&&c.resistingPilot?.hangarId===b.hangar.id&&c.resistingPilot.protectedTurn===s.turn&&c.resistingPilot.protectedMark===b.d.tracks[b.hangar.id].marked).map(c=>c.id));
  const ordinary=occupants.filter(x=>!protectedIds.has(x.id)).reduce((n,x)=>n+(x.boxes??1),0);
  const selected=occupants.filter(x=>protectedIds.has(x.id)&&loss.includes(x.id)).length;
  check(selected<=Math.max(0,required-ordinary),'Resisting pilot occupies the last hangar box destroyed by internal fire');
 }
}
