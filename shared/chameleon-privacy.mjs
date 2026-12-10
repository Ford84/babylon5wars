import {defenceState} from './advanced-defences.mjs';
import {chameleonCombatTarget} from './chameleon-combat.mjs';
import {publicCSSAdaptiveArmour} from './chameleon-defences.mjs';
import {CATEGORIES} from './adaptive-armour.mjs';
import {fighterFlightData} from './fighter-catalog.mjs';
import {hangarOptions} from './carrier-operations.mjs';
import {SHUTTLE} from './small-craft-state.mjs';
import {movementHeading} from './movement-rules.mjs';
import {cssBallisticSalvoView,cssPublicBallisticSupported,cssMissileTypes} from './chameleon-ballistics.mjs';
import {breachingPodProfileById} from './breaching-pod-catalog.mjs';
import {armedShuttleProfile,armedShuttleName} from './combat-flyers.mjs';
import {cssBoardingCraftSupported} from './chameleon-boarding.mjs';
// CSS output boundary. Construct public objects explicitly; never recursively
// scrub an authoritative snapshot or reuse private result objects in API JSON.
import {projectedChameleonShip,publicWeaponActivation} from './battle-chameleon.mjs';
import {chameleonDisguised} from './chameleon-sensors.mjs';
const clone=x=>structuredClone(x);
// Explicit scalar trace fields; never serialize the raw flight or dice context.
const safeSpecial=o=>o.weaponId==='electro-pulse-gun'?{weaponId:o.weaponId,slot:o.slot,effect:o.effect===true,dropoutAtEndOfTurn:o.dropoutAtEndOfTurn===true,skipped:o.skipped===true,criticalRoll:o.criticalRoll}:o.weaponId==='burst-beam'&&['permanent-power-loss','force-deactivate','jump-recharge-reset','critical-modifier','duplicate','fighter-dropout'].includes(o.kind)?{weaponId:'burst-beam',kind:o.kind,systemId:o.systemId,powerLoss:o.powerLoss,turn:o.turn,brownout:o.brownout,readyTurn:o.readyTurn,modifier:o.modifier}:{};
const safeTrace=t=>({systemId:t.systemId,targetId:t.targetId,collateral:t.collateral,chart:t.chart,roll:t.roll,reroll:t.reroll,remaining:t.remaining,armour:t.armour,adaptiveArmour:t.adaptiveArmour,effectiveArmour:t.effectiveArmour,damageIn:t.damageIn,marked:t.marked,damageOut:t.damageOut,armourLost:t.armourLost,destroyed:t.destroyed,...(Number.isInteger(t.slot)?{slot:t.slot,rawDamage:t.rawDamage,armourApplied:t.armourApplied,structureDamage:t.structureDamage,overkill:t.overkill,wasted:t.wasted}: {})});
// The restricted preview needs own SCS data, not a copy of every runtime
// field. In particular do not pass private targeting snapshots, EW records,
// hidden-damage contexts, or dice transactions through an owner payload.
function ownerPreviewTrial(t){
 const css=t.chameleon;
 return {libraryId:t.libraryId,condition:{damage:clone(t.condition.damage),effects:clone(t.condition.effects??{})},weaponReadiness:clone(t.weaponReadiness??{}),...(t.hangarConversions?{hangarConversions:clone(t.hangarConversions)}:{}),...(css?{chameleon:{version:css.version,disguiseHullId:css.disguiseHullId,revealed:css.revealed,reveal:clone(css.reveal),defenderPreferences:clone(css.defenderPreferences??[]),apparentDamage:clone(css.apparentDamage),apparentWeaponStatus:clone(css.apparentWeaponStatus??{}),apparentDefences:clone(css.apparentDefences),apparentConditionEffects:clone(css.apparentConditionEffects),combatJournal:clone(css.combatJournal??[])}}:{})};
}
export function cssPublicAttack(a,units,lookup){
 const shown=a.cssComparison?.apparent??a;
 const source=units.find(u=>u.id===a.shipId),h=lookup(source?.private_state?.trial?.libraryId??source?.public_state?.libraryId);
 const mount=h?.weaponMounts?.find(m=>m.id===a.mountId);
 if(!a.publicId||!mount)throw new RangeError('Missing public CSS attack identity');
 return {id:a.publicId,shipId:a.shipId,targetId:a.targetId,weaponId:mount.weaponId,mode:shown.mode,order:shown.order,roll:shown.roll,targetNumber:shown.targetNumber,hit:shown.hit,...(a.collateralFor?{collateralFor:a.collateralFor}:{})};
}
export function cssPublicOutcome(o,aliases){
 const attackId=aliases[o.attackId];
 if(!attackId)throw new RangeError('Missing public CSS outcome identity');
 // The incoming outcome must already be selected from the apparent track.
 const trace=(o.trace??[]).map(safeTrace);
 return {attackId,targetId:o.targetId,damage:o.damage,...(o.flash===true?{flash:true,collateral:o.collateral===true}:{}),...safeSpecial(o),alreadyDestroyed:o.alreadyDestroyed===true,shipDestroyed:o.shipDestroyed===true,trace};
}
const safeAttack=a=>({id:a.id,shipId:a.shipId,targetId:a.targetId,weaponId:a.weaponId,mode:a.mode,order:a.order,roll:a.roll,targetNumber:a.targetNumber,hit:a.hit,...(a.collateralFor?{collateralFor:a.collateralFor}:{})});
const safeOutcome=o=>({attackId:o.attackId,targetId:o.targetId,damage:o.damage,...(o.flash===true?{flash:true,collateral:o.collateral===true}:{}),...safeSpecial(o),alreadyDestroyed:o.alreadyDestroyed,shipDestroyed:o.shipDestroyed,trace:(o.trace??[]).map(safeTrace)});
// A small audited event vocabulary. Anything not explicitly mapped is private
// until the full ordinary journal has a corresponding safe projection.
// No raw details, labels, system names, initiative bonuses or real CP totals.
// Vortices are announced; their geometry and visible originating unit are
// public. Engine damage, risk, recharge, forced closure and real name are not.
export function cssJumpPointView(p){
 return {id:p.id,kind:'jump-point',shipId:p.shipId,owner_id:p.owner_id,label:'Jump Point',q:p.q,r:p.r,facing:p.facing,openedTurn:p.openedTurn,activeTurn:p.activeTurn,status:p.status,sourceEnvironment:p.sourceEnvironment,destinationEnvironment:p.destinationEnvironment};
}
export function cssPublicEvents(events){
 return events.flatMap(e=>{
  const base={turn:e.turn,phase:e.phase,type:e.type};
  if(e.type==='css_public_fire')return [{...base,attacks:(e.attacks??[]).map(safeAttack)}];
  if(e.type==='css_public_burst_journal')return [{...base,attacks:(e.attacks??[]).map(a=>({attackId:a.attackId,entries:(a.entries??[]).filter(x=>['location','primary','aspect','section','system'].includes(x.kind)&&(typeof x.value==='string'||Number.isSafeInteger(x.value))).map(x=>({kind:x.kind,value:x.value}))}))}];
  if(e.type==='css_public_damage')return [{...base,outcomes:(e.outcomes??[]).map(safeOutcome)}];
  if(e.type==='css_grouped_fire'&&['ballistic','fighter'].includes(e.kind))return [{...base,kind:e.kind,attacks:(e.attacks??[]).map(a=>({id:a.id,shipId:a.shipId,targetId:a.targetId,roll:a.roll,hits:a.hits,targetNumber:a.targetNumber,...(a.collateralFor?{collateralFor:a.collateralFor}:{}),...(a.collateralHit===true?{collateralHit:true}:{}),...(e.kind==='ballistic'&&a.salvoId?{salvoId:a.salvoId,...((a.hits>0||a.missileType==='M'||a.collateralHit===true)&&cssMissileTypes.includes(a.missileType)?{missileType:a.missileType}:{})}:{}),trace:safeOutcome({trace:a.trace}).trace}))}];
  if(e.type==='css_apparent_adaptive_allocated')return [{...base,shipId:e.shipId,allocated:Object.fromEntries(CATEGORIES.filter(c=>Number.isSafeInteger(e.allocated?.[c])&&e.allocated[c]>0).map(c=>[c,e.allocated[c]]))}];
  if(['css_apparent_defence_criticals','css_apparent_burst_criticals'].includes(e.type))return [{...base,shipId:e.shipId,results:(e.results??[]).map(r=>({systemId:r.systemId,roll:r.roll,modifier:r.modifier,total:r.total,effects:[...r.effects]}))}];
  if(e.type==='chameleon_revealed')return [{...base,shipId:e.shipId}];
  if(e.type==='phase_advanced')return [{...base,to:e.to}];
  if(['ship_moved','fighter_moved','shuttle_moved'].includes(e.type))return [{...base,shipId:e.shipId,q:e.q,r:e.r,facing:e.facing,speed:e.speed}];
  if(['fire_committed','defence_committed'].includes(e.type))return [{...base,playerId:e.playerId}];
  if(e.type==='ship_withdrew')return [{...base,shipId:e.shipId}];
  // Launch and landing are observable. Never expose the source aboard
  // fragment, destination aboard fragment, slots, servicing or losses.
  if(e.type==='fighter_flight_launched')return [{...base,shipId:e.shipId,flightId:e.flightId,count:e.count,q:e.q,r:e.r,facing:e.facing,speed:e.speed}];
  if(e.type==='fighters_recovered')return [{...base,shipId:e.shipId,flightId:e.from??e.flightId,count:e.count}];
  if(e.type==='shuttle_launched')return [{...base,shipId:e.shipId,shuttleId:e.shuttleId,q:e.q,r:e.r,facing:e.facing,speed:e.speed}];
  if(e.type==='shuttle_recovered')return [{...base,shipId:e.shipId,shuttleId:e.shuttleId}];
  if(e.type==='ballistic_launches_revealed')return [{...base,salvos:(e.salvos??[]).filter(cssPublicBallisticSupported).map((a,i)=>cssBallisticSalvoView(a.publicCSSId?a:{...a,publicCSSId:/^salvo-\d+-\d+$/.test(a.id)?a.id:undefined},i))}];
  if(e.type==='pod_attachment')return [{...base,podId:e.podId,targetId:e.targetId,section:e.section,roll:e.roll,attached:e.attached===true}];
  if(['pod_detached','pod_destroyed_with_section'].includes(e.type))return [{...base,podId:e.podId,targetId:e.targetId}];
  if(e.type==='grapple_attachment')return [{...base,sourceId:e.sourceId,targetId:e.targetId,section:e.section,roll:e.roll,success:e.success===true}];
  if(e.type==='grapple_released')return [{...base,sourceId:e.sourceId,targetId:e.targetId}];
  if(e.type==='grapple_followed')return [{...base,sourceId:e.sourceId,targetId:e.targetId,q:e.q,r:e.r,speed:e.speed}];
  if(e.type==='tractor_attached')return [{...base,sourceId:e.sourceId,targetId:e.targetId,beamId:e.beamId,kind:e.kind,attachedTurn:e.attachedTurn}];
  if(e.type==='tractor_released')return [{...base,sourceId:e.sourceId,targetId:e.targetId}];
  if(e.type==='tractor_followed')return [{...base,sourceId:e.sourceId,targetId:e.targetId,q:e.q,r:e.r,speed:e.speed}];
  if(e.type==='tractor_craft_boarded')return [{...base,shipId:e.shipId,craftId:e.craftId,status:e.status}];
  if(e.type==='ship_captured')return [{...base,shipId:e.shipId,previousOwnerId:e.previousOwnerId,ownerId:e.ownerId,recaptured:e.recaptured,weaponLock:e.weaponLock}];
  if(e.type==='jump_point_opened'&&e.point)return [{...base,shipId:e.shipId,point:cssJumpPointView(e.point)}];
  if(e.type==='jump_point_activated')return [{...base,shipId:e.shipId,pointId:e.pointId,activeTurn:e.activeTurn}];
  if(['jump_point_closed','jump_point_maintained'].includes(e.type))return [{...base,shipId:e.shipId,pointId:e.pointId}];
  if(e.type==='unit_entered_jump_point')return [{...base,shipId:e.shipId,pointId:e.pointId,destinationEnvironment:e.destinationEnvironment}];
  if(e.type==='battle_finished')return [{...base,winner:e.winner??null}];
  return [];
 });
}
export function cssChoiceView(s,playerId){
 const p=s.pending?.[0],tier=s.cssShipTier;
 if(!p||!tier||p.privateCSS||(p.actorId??[...s.ships,...(s.fighterFlights??[]),...(s.shuttles??[])].find(u=>u.id===p.targetId)?.owner_id)!==playerId)return null;
 const a=tier.attacks.find(x=>x.id===p.attackId);
 if(!a?.publicId)throw new RangeError('Missing public damage choice identity');
 return {attackId:a.publicId,targetId:p.targetId,type:p.type,choices:clone(p.choices)};
}
export function cssChoiceCommand(s,playerId,command){
 const p=cssChoiceView(s,playerId);
 if(!p||command.attackId!==p.attackId||!p.choices.includes(command.value))throw new RangeError('Select a currently eligible defender choice');
 return {...command,attackId:s.pending[0].attackId};
}
// Ordinary craft need their own privacy boundary. The normal shuttle label
// embeds the carrier's real name, and a raw flight can include hidden ammo,
// carrier provenance and movement/orders. Publish an explicit projection.
// Aboard enemy craft are not contacts. This is not an interactive operations
// release; specialist shuttles and their private state stay outside this view.
export function cssPrivateOperationsView(s,playerId){
 const visible=x=>x.owner_id===playerId||x.status==='deployed';
 const own=x=>x.owner_id===playerId;
 const geometry=x=>({id:x.id,owner_id:x.owner_id,kind:x.kind,q:x.q,r:x.r,facing:x.facing,speed:x.speed,status:x.status});
 const selected=(x,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(x,k)).map(k=>[k,clone(x[k])]));
 const travel=x=>x.speed===0?null:movementHeading(x);
 const shuttles=(s.shuttles??[]).filter(x=>visible(x)&&x.kind==='shuttle'&&cssBoardingCraftSupported(x)).map(x=>{
  const armed=armedShuttleProfile(x),profile=armed??breachingPodProfileById(x.craftType)??SHUTTLE;
  const a=x.podAttachment;
  return {...geometry(x),label:own(x)?x.label:armed?armedShuttleName(x):profile.name??'Shuttle',damage:x.damage,stats:clone(profile),...(x.craftType?{craftType:x.craftType}:{}),
   ...(a?{podAttachment:selected(a,['targetId','targetOwnerId','section','side','attachedTurn','relativeFacing'])}:{}),
   public_state:{libraryId:profile.id,hullClass:'shuttle',travelFacing:travel(x),condition:{shipDestroyed:x.status==='destroyed',commandDisabled:false},damage:{shuttleDamage:x.damage}},
   ...(own(x)?selected(x,['carrierId','originalCarrierId','capturedBy','capturedTurn','slot','podSlot','podSlotNumber','marineLoaded','marineCasualties','movement','motionFacing','initiative','launchedTurn','escapedTurn','rolled','weaponHistory','combatPivoted','lastDamagedTurn','lastDropoutTurn','deliveryTurn','detachedTurn','reloadTurn']):{})};
 });
 const fighterFlights=(s.fighterFlights??[]).filter(visible).map(x=>({...geometry(x),label:own(x)?x.label:fighterFlightData(x.flightType).name,flightType:x.flightType,jinking:x.jinking,fighters:x.fighters.map(f=>({slot:f.slot,damage:f.damage,destroyed:f.destroyed===true,droppedOut:f.droppedOut===true,...(own(x)?selected(f,['pilot','armourLoss','derelictRecovered','lastDamagedTurn','lastDropoutTurn','shockDropoutTurn','ammunition','ammo','weaponHistory']):{})})),...(own(x)?selected(x,['carrierId','movement','motionFacing','initiative','launchedTurn','escapedTurn','weaponHistory','lastWeaponTurn','flightCriticals','thrustUsed','combatPivoted','hangarBayId','ammunition','ammo','schemaVersion']): {})}));
 const hangars=s.operations&&s.phase==='hangar'?Object.fromEntries(s.ships.filter(own).map(x=>{
  const h=hangarOptions(s,x);
  const safeCraftLabel=(id,fallback)=>{const c=(s.shuttles??[]).find(u=>u.id===id);return c&&c.owner_id!==playerId?(armedShuttleProfile(c)?armedShuttleName(c):breachingPodProfileById(c.craftType)?.name??'Shuttle'):fallback;};
  return [x.id,{available:h.available,reasons:[...h.reasons],capacity:h.capacity,rate:h.rate,aboard:[...h.aboard],recover:[...h.recover],fighterAboard:h.fighterAboard.map(f=>({id:f.id,label:f.label,count:f.count,activeSlots:[...f.activeSlots]})),fighterSlots:h.fighterSlots.map(f=>({id:f.id,flightId:f.flightId,slot:f.slot,label:f.label})),lossRequired:h.lossRequired,lossOptions:h.lossOptions.map(c=>({id:c.id,label:safeCraftLabel(c.id,c.label),...(c.boxes!==undefined?{boxes:c.boxes}:{})})),tractorRecover:(h.tractorRecover??[]).map(c=>({id:c.id,label:safeCraftLabel(c.id,c.label),willing:c.willing})),fighterSupport:clone(h.fighterSupport),rejoinFlights:clone(h.rejoinFlights??[]),podReload:clone(h.podReload),podReloadTurns:h.podReloadTurns,marineLoad:clone(h.marineLoad),...(h.bays?{bays:h.bays.map(b=>({...clone(b),occupants:(b.occupants??[]).map(c=>({...clone(c),label:safeCraftLabel(c.id,c.label)}))})),...Object.fromEntries(['recoveryBays','boxWeights','occupiedBoxes','fighterBayOptions','recoveryBayOptions'].filter(k=>Object.hasOwn(h,k)).map(k=>[k,clone(h[k])]))}:{})}];
 })):{};
 return {shuttles,fighterFlights,hangars};
}
// Explicitly limited CSS server preview. Not yet the normal interactive view:
// its shape differs and must not be used to signal the presence of CSS.
const defenceEWPhases=new Set(['ew_disruption','jump_formation','movement','collision_resolution','weapon_movement','close_combat_ew','combat_pivot','fighter_orders','fire_commit','fire_resolution','fighter_aspect','fighter_damage','critical_resolution','vortex_closure','hangar','link_unlink','adjust','marine_attack']);
function visibleDefence(s,u,own,lookup){
 const t=u.private_state.trial,disguised=!own&&chameleonDisguised(t.chameleon);
 // Do not disclose private power or EW choices while either side can submit.
 if(!own&&s.phase==='power')return {};
 // An unsupported research snapshot may be inspected read-only, but must
 // not substitute actual equipment for a missing apparent defence record.
 if(disguised&&!t.chameleon.apparentDefences)return {};
 const shown=disguised?chameleonCombatTarget(u,lookup):u;
 const d=defenceState(shown,s.turn,lookup(shown.private_state.trial.libraryId));
 if(!d)return {};
 const adaptive=disguised?publicCSSAdaptiveArmour(t.chameleon):own||defenceEWPhases.has(s.phase)||s.status==='finished'?d.adaptiveArmour:null;
 const shields=(d.shields??[]).map(x=>({id:x.id,strength:x.strength,absorptionDisabled:x.absorptionDisabled===true}));
 const jammers=Object.fromEntries(Object.entries(d.jammers??{}).map(([id,x])=>[id,{installed:x.installed===true,powered:x.powered===true,destroyed:x.destroyed===true,critical:x.critical}]));
 return {advancedDefence:{shields,jammers,...(adaptive?{adaptiveArmour:clone(adaptive)}:{})},...(adaptive?{adaptiveArmour:clone(adaptive)}:{})};
}
export function buildCSSPrivatePreview(s,playerId,{lookup,condition,requiredActors}){
 const ships=s.ships.map(u=>{
  const t=u.private_state.trial,own=u.owner_id===playerId;
  const projected=projectedChameleonShip(s,u,playerId,lookup,condition);
  if(projected)return {...projected,public_state:{...projected.public_state,...visibleDefence(s,u,own,lookup),condition:{shipDestroyed:projected.public_state.damage?.shipDestroyed===true}}};
  return {id:u.id,owner_id:u.owner_id,label:u.label,q:u.q,r:u.r,facing:u.facing,speed:u.speed,withdrawn:!!u.withdrawn,public_state:{libraryId:t.libraryId,trial:true,damage:clone(t.condition.damage),weaponStatus:publicWeaponActivation(u,lookup(t.libraryId),s.turn,condition),...visibleDefence(s,u,own,lookup),condition:{shipDestroyed:condition(t,s.turn).shipDestroyed}},...(own?{private_state:{trial:ownerPreviewTrial(t),...(chameleonDisguised(t.chameleon)?{apparentShip:projectedChameleonShip(s,u,null,lookup,condition)}:{})}}:{})};
 });
 const tier=s.cssShipTier;
 const attacks=tier?tier.attacks.map(a=>cssPublicAttack(a,tier.snapshot,lookup)):(s.attacks??[]).filter(a=>a.id?.startsWith('css-')).map(safeAttack);
 // No authoritative snapshot, raw declarations, raw event log, dice transaction,
 // private opponent conditions, hidden journals or unredacted attack IDs.
 const dice=tier?tier.publicJournal.map(d=>({attackId:tier.attacks.find(a=>a.id===d.attackId)?.publicId,playerId:d.playerId,roll:d.roll,hit:d.hit,locationRoll:d.locationRoll,primaryRoll:d.primaryRoll,damageDice:clone(d.damageDice)})):[];
 return {turn:s.turn,phase:s.phase,status:s.status,ships,...cssPrivateOperationsView(s,playerId),attacks,dice,damageChoice:cssChoiceView(s,playerId),needsAction:requiredActors(s).includes(playerId),events:cssPublicEvents(s.journal??[])};
}
