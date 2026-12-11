import {segmentedAttackId} from './shadow-slicer.mjs';
import {shipFireQueue,collateralKey} from './pod-collateral.mjs';
// One choice per declared incoming attack, owned by its actual defender.
// No client-supplied arc, shield strength, or owner is trusted.
import {shieldSelectionForAttack,unitHull} from './advanced-defences.mjs';
export function shieldAttackEntries({units,declarations=[],fighterOrders=[],flyerOrders=[],turn}){
 const get=id=>units.find(x=>x.id===id);
 const cardFor=(source,mountId)=>{const h=source?unitHull(source):null;const mount=h?.weaponMounts?.find(m=>m.id===mountId);return h?.weapons?.find(w=>w.id===mount?.weaponId)??null;};
 const shots=shipFireQueue(declarations,units).map(x=>({id:x.collateralFor?collateralKey(x):segmentedAttackId(x),source:get(x.shipId),target:get(x.targetId),mountId:x.mountId,weapon:cardFor(get(x.shipId),x.mountId),gun:x.gun,mode:x.mode,collateralFor:x.collateralFor}));
 const fighters=fighterOrders.filter(x=>x.role!=='defensive'&&!x.weaponId?.startsWith('snap-')).map(x=>({id:JSON.stringify(['fighter-flight',x.attackerId,turn,x.weaponId??'primary']),source:get(x.attackerId),target:get(x.targetId),weaponId:x.weaponId??'primary'}));
 const flyers=flyerOrders.map(x=>({id:JSON.stringify(['combat-flyer',x.attackerId,turn,x.gun]),source:get(x.attackerId),target:get(x.targetId),gun:x.gun}));
 return [...shots,...fighters,...flyers].filter(x=>x.source&&x.target);
}
export function shieldDecisions({attacks,playerId,turn,lookup}){
 return attacks.filter(a=>a.target.owner_id===playerId).flatMap(a=>{
  const sel=shieldSelectionForAttack({attacker:a.source,target:a.target,turn,weapon:a.weapon??null,...(lookup?{hull:lookup(a.target)}:{})});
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
