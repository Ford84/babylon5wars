// Capability catalogue, not an automatic weapon or hull promotion gate.
// Inline flags compose; delegated rules retain their existing authoritative engines.
const active=(id,flags)=>Object.freeze({id,status:'implemented',implementation:'inline',flags:Object.freeze(flags)});
const pending=id=>Object.freeze({id,status:'unsupported',implementation:null});
const route=(subject,domain,status='active')=>Object.freeze({subject,domain,status});
const delegated=(id,modules,tests,routes,limitations)=>Object.freeze({
 id,status:'delegated',implementation:'dedicated',modules:Object.freeze(modules),tests:Object.freeze(tests),routes:Object.freeze(routes),limitations
});
export const WEAPON_BEHAVIOURS=Object.freeze(Object.fromEntries([
 active('independent-array',{independentGuns:2,arrayBarrelCritical:true}),
 active('quad-particle-array',{independentGuns:4,arrayBarrelCritical:true}),
 active('variable-charge',{variableCharge:true}),
 active('armour-erosion',{armourErosion:true}),
 active('deferred-structure-armour-reduction',{deferredStructureArmourReduction:true}),
 active('accuracy-damage',{accuracyDamage:true}),
 active('guardian-interception',{guardianInterception:true}),
 delegated('automatic-proximity-defence',['pulsar-mine-battle.mjs','narn-mine-rules.mjs'],['narn-pulsar-battle.test.mjs'],[route('pulsar-mine','ship')],'Pulsar Mine only; automatic craft movement path, not conventional fire.'),
 delegated('forced-movement',['battle-gravity-net.mjs','gravity-net-rules.mjs'],['gravity-net-phase.test.mjs','gravity-net-rules.test.mjs'],[route('gravity-net','ship')],'Gravity Net only; other gravitic weapons require source review.'),
 delegated('tractor',['tractor-beams.mjs','battle-tractors.mjs'],['tractor-beams.test.mjs','battle-tractors.test.mjs','tractor-movement-audit.test.mjs','white-star-tractor-integration.test.mjs'],[route('tractor','equipment')],'Physical tractor equipment; chained or competing links and simultaneous ship tows are unsupported.'),
 delegated('ballistic-launch',['ballistic-profiles.mjs','ballistic-battle.mjs','fighter-ballistic.mjs'],['ballistic-battle.test.mjs','ballistic-integration.test.mjs','fighter-ballistic.test.mjs','narn-tarza-integration.test.mjs','narn-ballistics.test.mjs','minbari-batch1-remaining.test.mjs'],[route('federation-photon-torpedo','ship','staged'),route('confederation-photon-torpedo','ship'),route('confederation-em-missile','ship','staged'),route('confederation-ionic-rocket-pod','ship','staged'),route('ballistic-torpedo','ship'),route('ion-torpedo','ship'),route('energy-mine','ship'),route('class-s-missile-rack','ship'),route('light-ballistic-torpedo','fighter'),route('light-molecular-torpedo','fighter'),route('light-ion-torpedo','fighter'),route('class-so-missile-rack','ship'),route('class-r-missile-rack','ship'),route('class-l-missile-rack','ship'),route('class-lh-missile-rack','ship'),route('class-b-missile-rack','ship'),route('class-a-missile-rack','ship'),route('basic-fighter-missile','fighter'),route('y-fighter-missile','fighter')],'Only listed reviewed profiles; staged launch adapters do not grant catalogue or fleet availability.'),
 delegated('missile-ammunition',['ballistic-weapons.mjs','missile-magazine.mjs','fighter-ammunition.mjs','fighter-ammo-cadence.mjs','fighter-hangar.mjs'],['fighter-ammunition.test.mjs','narn-tarza-integration.test.mjs','narn-missile-rack.test.mjs','narn-dagkur-integration.test.mjs','narn-ballistics.test.mjs','minbari-batch1-remaining.test.mjs'],[route('class-s-missile-rack','ship'),route('light-ballistic-torpedo','fighter'),route('light-molecular-torpedo','fighter'),route('light-ion-torpedo','fighter'),route('class-so-missile-rack','ship'),route('class-r-missile-rack','ship'),route('class-l-missile-rack','ship'),route('class-lh-missile-rack','ship'),route('class-b-missile-rack','ship'),route('class-a-missile-rack','ship'),route('basic-fighter-missile','fighter'),route('y-fighter-missile','fighter')],'Fighter purchases, finite stock and launch cadence are profile-specific; Tishann has no verified reload rate. Reviewed EA rack and ammunition routes; Class-LH uses the ordinary magazine critical rule.'),
 delegated('proximity-target',['ballistic-battle.mjs','energy-mine-battle.mjs','narn-mine-rules.mjs'],['narn-energy-mine-battle.test.mjs'],[route('energy-mine','ship')],'Energy Mine hex launch and impact only; other proximity devices require individual review.'),
 delegated('exclusive-energy-fire',['fighter-weapons.mjs'],['fighter-weapons.test.mjs','rutarian-data.test.mjs'],[route('ion-bolt','fighter')],'Existing fighter weapon selection and per-turn firing lock; does not certify arbitrary hybrid ship arrays.'),
 delegated('energy-web',['interceptor-rules.mjs','advanced-defences.mjs','weapon-targeting.mjs','fighter-ship-combat.mjs','flyer-fire.mjs','ballistic-ship-impact.mjs'],['earth-alliance-phase1.test.mjs','earth-stage3-mechanics.test.mjs','energy-web-integration.test.mjs'],[route('interceptor-prototype','ship'),route('interceptor-mk-i','ship'),route('interceptor-mk-ii','ship'),route('heavy-interceptor-battery','ship')],'Earth Alliance passive nonstacking arc protection only. Independent of active interception, shot expenditure and mode while powered. Advanced sensors and phasing bypass younger fields; no Guardian or League Plasma Web permission.'),
 ...['repeat-on-hit','sustained-power-exception','combined-fire','overheat','hybrid-mode'].map(pending)
].map(b=>[b.id,b])));
// Exact subject and domain are required. A delegated entry does not confer
// generic permission to attach an unreviewed behaviour to a new weapon.
export function weaponBehaviourRoute(id,subject,domain){
 const b=Object.hasOwn(WEAPON_BEHAVIOURS,id)?WEAPON_BEHAVIOURS[id]:null;
 return b?.routes?.find(r=>r.subject===subject&&r.domain===domain)??null;
}
export function activeWeaponBehaviourRoute(id,subject,domain){
 return weaponBehaviourRoute(id,subject,domain)?.status==='active';
}
export function delegatedWeaponBehaviours(subject,domain){
 return Object.values(WEAPON_BEHAVIOURS).flatMap(b=>{
  const r=weaponBehaviourRoute(b.id,subject,domain);
  return r?[{id:b.id,status:r.status,modules:b.modules,tests:b.tests,limitations:b.limitations}]:[];
 });
}
export function composeWeaponBehaviours(ids=[]){
 if(!Array.isArray(ids)||new Set(ids).size!==ids.length)throw new RangeError('Invalid weapon behaviours');
 const flags={};
 for(const id of ids){
  if(!Object.hasOwn(WEAPON_BEHAVIOURS,id))throw new RangeError('Unknown weapon behaviour: '+id);
  const b=WEAPON_BEHAVIOURS[id];
  if(b.status==='delegated')throw new RangeError('Unsupported generic behaviour composition: '+id+'; use the reviewed dedicated profile');
  if(b.status!=='implemented')throw new RangeError('Unsupported weapon behaviour: '+id);
  Object.assign(flags,b.flags);
 }
 return flags;
}
export function hasWeaponBehaviour(record,flag){return record?.behaviour?.[flag]===true;}
