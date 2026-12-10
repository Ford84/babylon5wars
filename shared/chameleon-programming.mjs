// Pre-battle programming is an owner-only order, separate from the host's
// fleet purchase. This restricted contract does not enable CSS hulls.
import {cssConventionalDefencesSupported} from './chameleon-defences.mjs';
import {chameleonEquipmentIssues,chameleonDisguiseAllowed} from './chameleon-sensors.mjs';
const fail=m=>{throw new RangeError(m);};
const trial=row=>typeof row.private_state_json==='string'?JSON.parse(row.private_state_json).trial:row.private_state?.trial;
export function cssStagedRow(row,lookup){
 const t=trial(row);return !!t&&(lookup(t.libraryId)?.chameleonSensors!==undefined||Object.hasOwn(t,'chameleonDisguiseHullId')||Object.hasOwn(t,'chameleonDefenderPreferences')||Object.hasOwn(t,'chameleon'));
}
// Advanced false defences and unverified damage profiles are not supported by
// the restricted coordinator. This is an implementation limit, not a new rule.
export function cssProgrammingOptions(real,catalogue){
 if(!real?.chameleonSensors||chameleonEquipmentIssues(real).length)return [];
 return catalogue.filter(h=>h.selectable&&h.automaticCombatReady&&chameleonDisguiseAllowed(real,h)&&!h.id.startsWith('custom-test:')&&cssConventionalDefencesSupported(h)).map(h=>({id:h.id,name:h.name,faction:h.faction,class:h.class})).sort((a,b)=>a.name.localeCompare(b.name));
}
export function cssOwnerProgramming(rows,ownerId,lookup,catalogue){
 return rows.filter(r=>r.owner_id===ownerId&&cssStagedRow(r,lookup)).map(r=>{
  const t=trial(r),real=lookup(t.libraryId);
  if(!real?.chameleonSensors||chameleonEquipmentIssues(real).length)fail('Invalid Chameleon installation');
  return {shipId:r.id,name:r.label,libraryId:real.id,programmed:Object.hasOwn(t,'chameleonDisguiseHullId'),disguiseHullId:t.chameleonDisguiseHullId??null,preferences:[...(t.chameleonDefenderPreferences??[])],options:cssProgrammingOptions(real,catalogue),systems:real.scs.systems.filter(s=>s.verified).map(s=>({id:s.id,label:s.label??s.id}))};
 });
}
export function programCSSStagedShip({game,row,actorId,command,lookup,catalogue}){
 if(game.status!=='setup'||game.turn!==1)fail('Disguise programming is locked after battle start');
 if(!row||row.owner_id!==actorId||row.game_id!==game.id)fail('Choose one of your own eligible ships');
 if(!command||Object.keys(command).some(k=>!['shipId','expectedRevision','disguiseHullId','preferences'].includes(k))||command.shipId!==row.id||command.expectedRevision!==game.revision)fail('Invalid or stale Chameleon programming order');
 const t=trial(row),real=lookup(t?.libraryId);
 if(!real?.chameleonSensors||chameleonEquipmentIssues(real).length||t.chameleon||t.condition)fail('Choose an unplayed Chameleon-equipped ship');
 const id=command.disguiseHullId;
 if(id!==null&&(typeof id!=='string'||!cssProgrammingOptions(real,catalogue).some(h=>h.id===id)))fail('Choose an eligible reviewed apparent hull or no disguise');
 const prefs=command.preferences??[];
 const allowed=new Set([...real.scs.systems.filter(s=>s.verified).map(s=>s.id),'forward','aft','port','starboard','primary']);
 if(!Array.isArray(prefs)||prefs.length>allowed.size||new Set(prefs).size!==prefs.length||prefs.some(x=>typeof x!=='string'||!allowed.has(x)))fail('Invalid private defender preferences');
 return {trial:{...structuredClone(t),chameleonDisguiseHullId:id,chameleonDefenderPreferences:[...prefs]}};
}
// No roster, points, original label, purchases or hidden selections are
// disclosed for opposing units in the restricted pre-battle room. Even a
// host receives neutral counters until the actual battle begins.
export function cssStagingShips(rows,viewerId){
 return rows.map(r=>{
  const base={id:r.id,owner_id:r.owner_id,q:r.q,r:r.r,facing:r.facing,speed:r.speed??0};
  if(r.owner_id!==viewerId)return {...base,label:'Unidentified Vessel',public_state:{}};
  const t=trial(r),p=JSON.parse(r.public_state_json??'{}');
  return {...base,label:r.label,public_state:{...p,libraryId:t.libraryId},private_state:{trial:structuredClone(t)}};
 });
}
