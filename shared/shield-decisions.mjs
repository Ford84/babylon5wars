import {hullProfile} from './hull-registry.mjs';
import {segmentedAttackId} from './shadow-slicer.mjs';
import {shipFireQueue,collateralKey} from './pod-collateral.mjs';
// One choice per declared incoming attack, owned by its actual defender.
// No client-supplied arc, shield strength, or owner is trusted.
import {shieldSelectionForAttack} from './advanced-defences.mjs';
export function shieldAttackEntries({units,declarations=[],fighterOrders=[],flyerOrders=[],turn}){
 const get=id=>units.find(x=>x.id===id);
 const shots=shipFireQueue(declarations,units).map(x=>({id:x.collateralFor?collateralKey(x):segmentedAttackId(x),source:get(x.shipId),target:get(x.targetId),weapon:(()=>{const source=get(x.shipId),h=hullProfile(source?.public_state?.libraryId??source?.private_state?.trial?.libraryId);const m=h?.weaponMounts?.find(m=>m.id===x.mountId);return h?.weapons?.find(w=>w.id===m?.weaponId);})()}));
 const fighters=fighterOrders.filter(x=>x.role!=='defensive'&&!x.weaponId?.startsWith('snap-')).map(x=>({id:JSON.stringify(['fighter-flight',x.attackerId,turn,x.weaponId??'primary']),source:get(x.attackerId),target:get(x.targetId)}));
 const flyers=flyerOrders.map(x=>({id:JSON.stringify(['combat-flyer',x.attackerId,turn,x.gun]),source:get(x.attackerId),target:get(x.targetId)}));
 return [...shots,...fighters,...flyers].filter(x=>x.source&&x.target);
}
export function shieldDecisions({attacks,playerId,turn,lookup}){
 return attacks.filter(a=>a.target.owner_id===playerId).flatMap(a=>{
  const sel=shieldSelectionForAttack({attacker:a.source,target:a.target,turn,weapon:a.weapon,...(lookup?{hull:lookup(a.target)}:{})});
  return sel.requiresChoice?[{attackId:a.id,sourceId:a.source.id,targetId:a.target.id,choices:sel.choices}]:[];
 });
}
export function validateShieldDecisions(options,choices={}){
 if(!choices||typeof choices!=='object'||Array.isArray(choices)||Object.keys(choices).some(id=>!options.some(o=>o.attackId===id))||options.some(o=>!o.choices.some(c=>c.id===choices[o.attackId])))throw new RangeError('Select each eligible overlapping shield before rolling');
 return Object.fromEntries(options.map(o=>[o.attackId,choices[o.attackId]]));
}
export function automaticShieldDecisions(options){
 return Object.fromEntries(options.map(o=>[o.attackId,[...o.choices].sort((a,b)=>b.strength-a.strength||Number(a.absorptionDisabled)-Number(b.absorptionDisabled)||a.id.localeCompare(b.id))[0].id]));
}
export function battleShieldDecisions(s,units,playerId){
 return shieldDecisions({attacks:shieldAttackEntries({units,declarations:s.declarations,fighterOrders:Object.values(s.fighterOrders??{}).flat(),flyerOrders:Object.values(s.flyerOrders??{}).flat(),turn:s.turn}),playerId,turn:s.turn});
}
