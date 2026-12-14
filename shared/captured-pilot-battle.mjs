// Compendium printed p92 (PDF p93): a resisting boarded pilot may fire
// into the bay, without armour; the captive's box is destroyed last.
// Current SCS occupancy is aggregate. Admit one resisting armed shuttle
// in an ordinary single bay, with a reserved logical last box.
import {armedShuttleProfile,COMBAT_FLYER,ASSAULT_FLYER,LARISI,LAKRIT,TKHAR,HADES,resolveFlyerShot} from './combat-flyers.mjs';
import {YACHT} from './armed-yacht.mjs';
import {hullProfile} from './hull-registry.mjs';
import {hasIndependentBays} from './hangar-bays.mjs';
import {capturedPilotDamage} from './tractor-beams.mjs';
import {applyCapturedHangarDamage} from './vorchan-damage.mjs';
import {projectTrial} from './ship-condition.mjs';
import {scopedDice} from './dice.mjs';
const reviewed=new Set([COMBAT_FLYER,ASSAULT_FLYER,LARISI,LAKRIT,TKHAR,HADES,YACHT]);
const trial=x=>x?.private_state?.trial;
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg)};
const occupied=(s,carrier)=> (s.shuttles??[]).some(c=>c.status==='captured'&&c.capturedBy===carrier.id&&c.resistingPilot);
function bay(carrier){
 const t=trial(carrier),h=hullProfile(t?.libraryId),d=t?.condition?.damage;
 if(!h||!d||carrier.withdrawn||d.shipDestroyed||h.shadowEquipment||h.chameleonSensors||hasIndependentBays(h))return null;
 const bays=h.scs.systems.filter(x=>x.kind==='hangar');
 if(bays.length!==1)return null;
 const hangar=bays[0],structure=h.scs.systems.find(x=>x.kind==='structure'&&x.section===hangar.section);
 if(!hangar.verified||!structure?.verified||!d.tracks[hangar.id]||!d.tracks[structure.id])return null;
 const intact=hangar.boxes-d.tracks[hangar.id].marked;
 return intact>0?{hangar,structure,d,intact}:null;
}
export function resistingPilotAdmission(s,carrier,craft,link){
 if(craft.disabled||link.willing||craft.owner_id===carrier.owner_id)return {allowed:true,pilot:null};
 const p=armedShuttleProfile(craft);
 if(!p&&!craft.stats?.weapon&&!craft.weapon)return {allowed:true,pilot:null};
 // No private CSS route or unsupported multi-bay/individual fighter/pod.
 const b=bay(carrier),w=p?.weapon;
 if(!reviewed.has(p)||!b||occupied(s,carrier)||s.cssInteractiveResearch===2||s.ships.some(x=>trial(x)?.chameleon?.disguiseHullId)||!Array.isArray(w?.gunIds)||!/^1d[0-9]+\+[0-9]+$/.test(w.damage??''))return {allowed:false,pilot:null};
 return {allowed:true,pilot:{hangarId:b.hangar.id,structureId:b.structure.id,slotId:b.hangar.id+':'+b.hangar.boxes}};
}
function ready(s,c){
 if(c.status!=='captured'||!c.resistingPilot||c.disabled||c.capturedTurn>=s.turn)return null;
 const p=armedShuttleProfile(c),carrier=s.ships.find(x=>x.id===c.capturedBy),b=bay(carrier);
 if(!reviewed.has(p)||!b||carrier.owner_id===c.owner_id||b.hangar.id!==c.resistingPilot.hangarId||b.structure.id!==c.resistingPilot.structureId||c.damage>=p.boxes)return null;
 const guns=p.weapon.gunIds.filter(g=>!c.weaponHistory?.[g]||s.turn-c.weaponHistory[g]>=(p.weapon.rechargeTurns??1));
 return guns.length?{c,carrier,b,p,guns}:null;
}
export function capturedPilotOptions(s,owner=null){
 return (s.shuttles??[]).flatMap(c=>{const a=ready(s,c);return a&&(owner===null||c.owner_id===owner)?[{craftId:c.id,ownerId:c.owner_id,label:c.label??a.p.name??c.id,carrierId:a.carrier.id,carrierLabel:a.carrier.label??a.carrier.id,guns:a.guns,weapon:a.p.weapon.name,damage:a.p.weapon.damage}]:[]});
}
export const capturedPilotOwners=s=>[...new Set(capturedPilotOptions(s).map(x=>x.ownerId))];
export function validateCapturedPilotOrders(s,owner,orders=[]){
 check(Array.isArray(orders),'Invalid captured pilot orders');
 const options=capturedPilotOptions(s,owner),seen=new Set();
 return orders.map(o=>{
  check(o&&Object.keys(o).every(k=>['craftId','gun'].includes(k)),'Invalid captured pilot order');
  const option=options.find(x=>x.craftId===o.craftId&&x.guns.includes(o.gun)),key=JSON.stringify([o.craftId,o.gun]);
  check(option&&!seen.has(key),'Unknown, unowned or spent captive gun');seen.add(key);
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
  const c=s.shuttles?.find(x=>x.id===o.craftId),a=c&&ready(s,c);
  if(!a||c.owner_id!==o.owner||!a.guns.includes(o.gun))continue;
  const w=a.p.weapon,port=scopedDice(die,{actorId:c.owner_id,unitId:c.id,targetId:a.carrier.id,label:'Captured Pilot · '+w.name});
  const dice=Array.from({length:w.linked===true?w.guns:1},()=>port(w.damageDiceSides??6));
  const hit=resolveFlyerShot({...c,status:'deployed'},{ready:true,gun:o.gun,targetId:a.carrier.id,turn:s.turn,threshold:20,range:0},1,w.linked===true?dice:dice[0]);
  c.weaponHistory=hit.craft.weaponHistory;
  shots.push({craftId:c.id,carrierId:a.carrier.id,gun:o.gun,dice,damage:(hit.result.volleys??[hit.result.damage]).reduce((n,d)=>n+d,0)});
 }
 for(const shot of shots){
  const c=s.shuttles.find(x=>x.id===shot.craftId),carrier=s.ships.find(x=>x.id===shot.carrierId),b=bay(carrier);
  if(!b||!c.resistingPilot||c.status!=='captured')continue;
  const {hangar,structure,d,intact}=b,slot=c.resistingPilot.slotId;
  const boxes=Array.from({length:intact-1},(_,i)=>hangar.id+':'+(i+1)).concat(slot);
  const plan=capturedPilotDamage({boarded:{boarded:true,pilotCanFire:true,slotId:slot},damage:shot.damage,hangarBoxes:boxes,structureBoxes:Math.max(0,structure.boxes-d.tracks[structure.id].marked)});
  const result=applyCapturedHangarDamage(d,hangar.id,structure.id,shot.damage);
  check(result.trace.filter(x=>x.systemId===hangar.id).reduce((n,x)=>n+x.marked,0)===plan.destroyedHangarBoxes.length,'Captured hangar allocation mismatch');
  trial(carrier).condition.damage=result.state;carrier.private_state.trial=projectTrial(trial(carrier),s.turn);
  if(plan.capturedCraftDestroyed){c.status='destroyed';c.damage=armedShuttleProfile(c).boxes;delete c.resistingPilot;}
  else {c.resistingPilot.protectedTurn=s.turn;c.resistingPilot.protectedMark=result.state.tracks[hangar.id].marked;}
  s.journal.push({turn:s.turn,phase:s.phase,type:'captured_pilot_fired',...shot,trace:result.trace,capturedCraftDestroyed:plan.capturedCraftDestroyed,unallocated:result.remaining});
 }
 s.capturedPilotResolvedTurn=s.turn;
}
// The last occupied box cannot be chosen as a casualty of this internal
// attack while other intact boxes/occupants can satisfy the required losses.
// Later external damage changes the mark total and restores normal choice.
export function validateCapturedPilotLoss(s,carrier,o,loss){
 const b=bay(carrier);
 if(!b)return;
 for(const c of s.shuttles??[]){
  if(c.status!=='captured'||c.capturedBy!==carrier.id||!c.resistingPilot||c.resistingPilot.protectedTurn!==s.turn||c.resistingPilot.protectedMark!==b.d.tracks[b.hangar.id].marked||!loss.includes(c.id))continue;
  const others=o.lossOptions.filter(x=>x.id!==c.id).reduce((n,x)=>n+(x.boxes??1),0);
  check(others<o.lossRequired,'Resisting pilot occupies the last hangar box destroyed by internal fire');
 }
}
