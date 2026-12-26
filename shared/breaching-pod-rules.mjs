import {vorlonHangarSlow} from './vorlon-power.mjs';
import {hasIndependentBays,hangarBayCriticals,hangarBayStates} from './hangar-bays.mjs';
import {hullProfile} from './hull-registry.mjs';
import {minesweeperSourceProfile} from './minefield-scenario.mjs';
import {crewQuality} from './crew-rules.mjs';
import {hangarOperationTurns,fullHangarTurns,HANGAR_OPERATION_BASE_TURNS} from './hangar-duration.mjs';
// B5W 2E, Breaching Pods; Kitchen Sink 9.7.1–9.7.5.
import {CENTAURI_BREACHING_POD,LEGACY_CENTAURI_POD,breachingPodProfileById,breachingPodProfileForFaction,armedPodProfileForFaction,NARN_ARMED_BREACHING_POD,RAIDER_MAKO_POD,DRAZI_SHALLANA_POD} from './breaching-pod-catalog.mjs';
import {extraMarineLimit,inherentMarines,MARINE_COST,podLimit} from './boarding-rules.mjs';
export {CENTAURI_BREACHING_POD};
// Retained API for old snapshots and fixtures; not used for new purchases.
export const TEST_POD=LEGACY_CENTAURI_POD;
export const isBreachingPod=x=>!!breachingPodProfileById(x?.craftType);
const isTfs=h=>['Tirrith Free State','tirrith-free-state'].includes(h?.faction)||['civilian-freedom-station','civilian-freedom-station-2258'].includes(h?.id);
export const podProfile=h=>!h?.hangar?.lifeboats?(isTfs(h)?RAIDER_MAKO_POD:breachingPodProfileForFaction(h?.faction)):null;
export const armedPodProfile=h=>isTfs(h)?DRAZI_SHALLANA_POD:armedPodProfileForFaction(h?.faction);
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const int=n=>Number.isInteger(n)&&n>=0;
export const podPurchaseLimit=podLimit;
export const extraMarinePurchaseLimit=h=>h&&Number.isFinite(h.combatPoints)?extraMarineLimit(h):0;
export function boardingPurchase(h,selection={},fighterCount=0,flyerCount=0){
 const {shuttles=0,fighters=0,assault=0,dedicated=0,extraMarines=0,armedCount=0}=selection??{};
 check([shuttles,fighters,assault,dedicated,extraMarines,armedCount,fighterCount,flyerCount].every(int),'Invalid boarding purchase');
 const count=shuttles+fighters+assault+dedicated,profile=podProfile(h),capacity=podPurchaseLimit(h);
 check(count<=capacity&&(!count||profile),'No pod option or pod limit exceeded');
 const armedProfile=profile&&armedPodProfile(h);
 check(armedCount<=count&&(!armedCount||armedProfile),'Invalid armed pod quantity or faction');
 check(dedicated<=(h?.hangar?.breachingPods??0),'Dedicated breaching pod slots exceeded');
 check(extraMarines<=extraMarinePurchaseLimit(h),'Extra Marine purchase limit exceeded');
 // Fixed specialist craft are not ordinary shuttle replacement slots.
 // Until an explicit specialist conversion is accepted, only the printed
 // ordinary complement can be exchanged for pods.
 const ordinarySlots=minesweeperSourceProfile(h)?.ordinary??h?.hangar?.shuttles??h?.shuttles??0;
 check(shuttles<=ordinarySlots,'Ordinary shuttle slots exceeded');
 check(!fighters||fighters+fighterCount<=(h?.hangar?.fighters??0)&&!h?.fixedFighterComplement,'Fighter slots exceeded or fixed complement');
 check(!assault||assault+flyerCount<=(h?.hangar?.assaultShuttles??0),'Assault shuttle slots exceeded');
 return {shuttles,fighters,assault,...(dedicated?{dedicated}:{}),count,extraMarines,...(armedCount?{armedCount}:{}),fighterCount,flyerCount,points:count*(profile?.cost??0)+armedCount*((armedProfile?.cost??0)-(profile?.cost??0))+10*shuttles+MARINE_COST*extraMarines,marineTotal:inherentMarines(h)+2*count+extraMarines,reserve:inherentMarines(h)+count+extraMarines,profile,armedProfile,capacity};
}
export function createBreachingPods(ship,purchase){
 let armedRemaining=purchase.armedCount??0;
 return ['shuttles','fighters','assault','dedicated'].flatMap(slot=>Array.from({length:purchase[slot]??0},(_,i)=>{
  const profile=armedRemaining>0?(armedRemaining--,purchase.armedProfile??NARN_ARMED_BREACHING_POD):purchase.profile;
  return {id:ship.id+'-pod-'+slot+'-'+(i+1),kind:'shuttle',craftType:profile.id,owner_id:ship.owner_id,carrierId:ship.id,originalCarrierId:ship.id,label:ship.label+' · '+(profile.variantOf?'Armed Breaching Pod':'Breaching Pod')+' '+slot+' '+(i+1),podSlot:slot,podSlotNumber:i+1+(slot==='assault'?purchase.flyerCount:slot==='fighters'?purchase.fighterCount:0),stats:structuredClone(profile),...(profile.weapon?{weaponHistory:{}}:{}),marineLoaded:true,status:'aboard',damage:0,q:ship.q,r:ship.r,facing:ship.facing,motionFacing:ship.facing,speed:0};
 }));
}
export function podSection(h,side,relative=null){if(['medium','light_combat','lcv','osat'].includes(h.class))return 'primary';if(['heavy_combat','hcv'].includes(h.class))return relative!==null?([0,1,5].includes(relative)?'forward':'aft'):['forward','aft'].includes(side)?side:null;return side;}
export const podSectionLimit=h=>['light_combat','lcv','osat'].includes(h.class)?1:2;
export function podFireBlock(shooter,target,{collateralSupported=false}={}){if(!isBreachingPod(target)||!target.podAttachment)return null;const a=target.podAttachment;if(shooter.id===a.targetId)return 'Attached pod cannot be fired on by its host';if(shooter.owner_id===a.targetOwnerId&&!collateralSupported)return 'Friendly fire on attached pod requires dual-target damage resolution (not enabled)';return null;}
export function podReloadDuration(ship){const t=ship.private_state.trial,h=hullProfile(t.libraryId);return hangarOperationTurns(HANGAR_OPERATION_BASE_TURNS.marineReload,crewQuality(h),vorlonHangarSlow(h,t,t.condition?.effects?.hangarSlow??0));}
export function podReloadOptions(s,ship){const t=ship.private_state.trial,h=hullProfile(t.libraryId),duration=podReloadDuration(ship),bays=hasIndependentBays(h)?hangarBayStates(h,t):null;return (s.shuttles??[]).filter(p=>isBreachingPod(p)&&p.originalCarrierId===ship.id&&p.carrierId===ship.id&&p.status==='aboard'&&!p.marineLoaded&&(!bays||bays.some(b=>b.systemId===p.hangarBayId&&b.available))&&fullHangarTurns(p,s.turn)>=(bays?hangarOperationTurns(HANGAR_OPERATION_BASE_TURNS.marineReload,crewQuality(h),vorlonHangarSlow(h,t,hangarBayCriticals(h,t.condition.effects,p.hangarBayId).slow)):duration)&&p.reloadTurn!==s.turn&&(t.marineReserve??0)>0).map(p=>p.id);}
export function validatePodReload(s,ship,ids,launch,loss,available){check(Array.isArray(ids)&&new Set(ids).size===ids.length&&(!ids.length||available)&&ids.length<=(ship.private_state.trial.marineReserve??0)&&ids.every(id=>podReloadOptions(s,ship).includes(id)&&!launch.includes(id)&&!loss.includes(id)),'Invalid pod reload: requires full turn aboard and available Marines');}
export function applyPodReload(s,ship,ids){for(const id of ids){const p=s.shuttles.find(x=>x.id===id);p.marineLoaded=true;p.marineCasualties=0;p.reloadTurn=s.turn;ship.private_state.trial.marineReserve--;s.journal.push({turn:s.turn,phase:s.phase,type:'pod_reloaded',shipId:ship.id,podId:id});}}
