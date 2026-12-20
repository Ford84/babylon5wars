import {surpriseRestricted,inactiveCruiseWeapons} from './campaign-readiness.mjs';
import {purchaseAdvancedRecharge,advancedRechargeChoices} from './advanced-jump-recharge.mjs';
import {isRepairLocked} from './repair-restoration.mjs';
import {reviewedPlanetKillerProfile} from './planet-killer-source-layout.mjs';
import {petalsOpen,petalRecharge} from './vorlon-ship-petals.mjs';
// B5W Rules Compendium PDF pp234–235. Server-owned Vorlon staging helpers; no hull activation.
// Legacy exports retained for existing consumers; new universal callers use their own modules.
export {advancedArmourPolicy,attachmentBlocked,advancedTrackArmour,advancedEMImmune} from './advanced-armour.mjs';
export {advancedSensorPolicy,sensorBypassesTechnology} from './advanced-sensors.mjs';
import {hasFirstOneCapability,isFirstOneTechnology} from './first-one-technology.mjs';
const assert=(ok,msg)=>{if(!ok)throw new RangeError(msg)};
const int=n=>Number.isSafeInteger(n)&&n>=0;
const clone=x=>JSON.parse(JSON.stringify(x));
export const isCapacitorHull=h=>h?.powerModel==='capacitor';
// Compendium pp232,234–235: these repair multipliers are Vorlon-specific.
export const hasVorlonRepairModifiers=h=>isCapacitorHull(h)&&['Vorlon Empire','Vorlon'].includes(h?.faction);
// This is an explicit reviewed runtime profile, not general Vorlon activation.
// More capacitors, special craft, weapon types or hull revisions need new review.
export function reviewedBattleDestroyerProfile(h){
 const systems=h?.scs?.systems??[],caps=systems.filter(s=>s.kind==='capacitor'),mounts=h?.weaponMounts??[];
 return h?.id==='vorlon-battle-destroyer-v2-2e-sf'&&h.dataRevision===1&&h.source?.sha256==='0a44eb6fe2249e6859a95f5ea98365865b533281ac74332d966fd9d8c00fcf92'&&h.faction==='Vorlon Empire'&&h.class==='heavy_combat'&&isCapacitorHull(h)&&h.vorlonWeaponProfile==='battleDestroyer'&&h.firstOneTechnology===true&&h.advancedArmour===true&&h.advancedSensors===true&&caps.length===1&&caps[0].id==='power_capacitor'&&caps[0].boxes===24&&caps[0].rechargeRate===12&&systems.length===25&&mounts.length===3&&mounts.filter(m=>m.weaponId==='lightning-cannon').length===2&&mounts.filter(m=>m.weaponId==='discharge-gun').length===1&&h.hangar?.fighters===0&&h.hangar?.shuttles===2&&!h.hangar.breachingPods&&!h.hangar.assaultShuttles&&!h.hangar.flyers&&!h.hangar.cargoFlyers;
}
// Separate source fingerprint and physical loadout gate for the Light Cruiser.
// This prevents the Battle Destroyer proof from being reused to activate a
// different hull merely because both share the capacitor engine.
export function reviewedLightCruiserProfile(h){
 const systems=h?.scs?.systems??[],caps=systems.filter(s=>s.kind==='capacitor'),mounts=h?.weaponMounts??[];
 return h?.id==='vorlon-light-cruiser-v2-2e-sf'&&h.dataRevision===1&&h.source?.sha256==='733c29f73501f32275cb2af5b0b68352cdcae000bf949b45be9de48559d7d596'&&h.faction==='Vorlon Empire'&&h.class==='capital'&&isCapacitorHull(h)&&h.vorlonWeaponProfile==='lightCruiser'&&h.firstOneTechnology===true&&h.advancedArmour===true&&h.advancedSensors===true&&caps.length===1&&caps[0].id==='power-capacitor'&&caps[0].boxes===24&&caps[0].rechargeRate===10&&mounts.length===4&&mounts.every(m=>m.weaponId==='lightning-cannon')&&new Set(mounts.map(m=>m.mountNumber)).size===4&&systems.filter(s=>s.kind==='weapon').length===4&&systems.filter(s=>s.kind==='shield').length===4&&h.hangar?.fighters===0&&h.hangar?.shuttles===2;
}
// New imports describe supported card families, not hull IDs. Historical aliases
// retain their original source fingerprints and save/receipt compatibility.
export function modernVorlonArmament(h){
 const a=h?.vorlonModernArmament;
 if(!a||typeof a!=='object'||Array.isArray(a)||h.vorlonWeaponProfile!==undefined)return null;
 if(Object.keys(a).some(k=>!['lightningProngs','lightningInterceptable','discharge'].includes(k)))return null;
 if(!int(a.lightningProngs)||a.lightningProngs>4||typeof a.discharge!=='boolean'||(!a.lightningProngs&&!a.discharge))return null;
 if(a.lightningProngs?typeof a.lightningInterceptable!=='boolean':a.lightningInterceptable!==undefined)return null;
 return a;
}
// Carrier support is explicit: one printed bay, ordinary shuttles and the reviewed Heavy Fighter.
export function reviewedVorlonFighterCarrier(h){
 const b=h?.hangar??{};if(!Array.isArray(h?.scs?.systems)||!Array.isArray(h?.sourceMechanics))return false;
 const bays=h.scs.systems.filter(s=>s?.kind==='hangar');
 return isCapacitorHull(h)&&h.faction==='Vorlon Empire'&&['heavy_combat','capital'].includes(h.class)&&int(b.fighters)&&b.fighters>0&&b.fighters%6===0&&int(b.shuttles)&&!b.bays?.length&&bays.length===1&&bays[0].id==='hangar'&&bays[0].boxes===b.fighters+b.shuttles&&int(h.hangarRate)&&h.hangarRate>0&&h.hangarRate<=bays[0].boxes&&bays[0].iconValue===h.hangarRate&&Array.isArray(b.allowedFighterIds)&&b.allowedFighterIds.length===1&&b.allowedFighterIds[0]==='vorlon-heavy-fighter-v2-2e-sf'&&h.sourceMechanics.some(r=>r?.id==='vorlon-fighter-carrier');
}
export function reviewedModernVorlonProfile(h){
 const a=modernVorlonArmament(h);
 if(!a||!isCapacitorHull(h)||h.faction!=='Vorlon Empire'||!['medium','heavy_combat','capital'].includes(h.class))return false;
 if(!isFirstOneTechnology(h)||!hasFirstOneCapability(h,'advancedArmour')||!hasFirstOneCapability(h,'advancedSensors'))return false;
 if(!/^[a-f0-9]{64}$/i.test(h.source?.sha256??'')||/^0+$/.test(h.source.sha256))return false;
 if(capacitorHullIssues(h,{allowActive:true}).length)return false;
 const systems=h.scs?.systems??[],mounts=h.weaponMounts??[],weapons=h.weapons??[],hangar=h.hangar??{};
 if(![systems,mounts,weapons,h.sourceMechanics].every(Array.isArray)||systems.some(s=>!s||typeof s!=='object')||mounts.some(m=>!m||typeof m!=='object')||weapons.some(w=>!w||typeof w!=='object')||h.sourceMechanics.some(r=>!r||typeof r.id!=='string'))return false;
 if(systems.filter(s=>s.kind==='capacitor').length!==1)return false;
 // Multiple networks, stationary bases and other specialist
 // equipment remain outside the reviewed modern carrier boundary.
 if(systems.some(s=>!['capacitor','weapon','shield','self-repair','engine','command','sensor','thruster','structure','jump-engine','hangar'].includes(s.kind)))return false;
 if(!int(hangar.fighters)||!int(hangar.shuttles)||hangar.breachingPods||hangar.assaultShuttles||hangar.flyers||hangar.cargoFlyers||hangar.yachts||h.fighterComplement?.length)return false;
 if(hangar.fighters>0&&!reviewedVorlonFighterCarrier(h))return false;
 const rules=new Set((h.sourceMechanics??[]).map(r=>r.id));
 if(!['vorlon-capacitor-power','vorlon-modern-armament','first-one-advanced-armour','vorlon-limited-autonomy'].every(k=>rules.has(k)))return false;
 if(a.lightningProngs&&!rules.has('vorlon-lightning-attachment'))return false;
 if(mounts.some(m=>!['lightning-cannon','discharge-gun'].includes(m.weaponId))||weapons.some(w=>!['lightning-cannon','discharge-gun'].includes(w.id)))return false;
 const lc=mounts.filter(m=>m.weaponId==='lightning-cannon'),dg=mounts.filter(m=>m.weaponId==='discharge-gun');
 if(lc.length<a.lightningProngs||(!a.lightningProngs&&lc.length)||!!dg.length!==a.discharge)return false;
 if(lc.some(m=>!Array.isArray(m.attachedSections)||m.attachedSections.length!==2))return false;
 if(weapons.length!==Number(lc.length>0)+Number(dg.length>0))return false;
 if(weapons.some(w=>w.mounts!==mounts.filter(m=>m.weaponId===w.id).length))return false;
 if(new Set(mounts.map(m=>m.id)).size!==mounts.length||mounts.some(m=>!m.arc?.verified||!systems.some(s=>s.id===m.id&&s.kind==='weapon')))return false;
 return true;
}
export function reviewedHeavyDestroyerProfile(h){
 const caps=h?.scs?.systems?.filter(s=>s.kind==='capacitor')??[],mounts=h?.weaponMounts??[],rules=new Set(h?.sourceMechanics?.map(r=>r.id)??[]);
 return h?.id==='vorlon-heavy-destroyer-v1-2e-wa'&&h.dataRevision===1&&h.source?.sha256==='02ae2ab76254f6d2c6c5009731296869c80a6061a2add94d56563b795c691136'&&h.faction==='Vorlon Empire'&&h.class==='heavy_combat'&&h.vorlonWeaponProfile==='heavyDestroyer'&&isCapacitorHull(h)&&isFirstOneTechnology(h)&&hasFirstOneCapability(h,'advancedArmour')&&hasFirstOneCapability(h,'advancedSensors')&&caps.length===1&&caps[0].boxes===26&&caps[0].rechargeRate===13&&mounts.length===3&&mounts.filter(m=>m.weaponId==='lightning-cannon'&&m.attachedSections?.length===2).length===2&&mounts.filter(m=>m.weaponId==='discharge-cannon').length===1&&mounts.every(m=>m.arc?.verified)&&h.hangar?.fighters===0&&h.hangar.shuttles===2&&['vorlon-capacitor-power','vorlon-lightning-attachment','first-one-advanced-armour','vorlon-limited-autonomy','vorlon-archaic-armament'].every(r=>rules.has(r))&&!capacitorHullIssues(h,{allowActive:true}).length;
}
export function reviewedStrikeCruiserProfile(h){
 const systems=h?.scs?.systems??[],caps=systems.filter(s=>s.kind==='capacitor'),mounts=h?.weaponMounts??[],rules=new Set(h?.sourceMechanics?.map(r=>r.id)??[]);
 return h?.id==='vorlon-strike-cruiser-v1-2e-wa'&&h.dataRevision===1&&h.source?.sha256==='b2433715038d00a55dda70080959552897dd41f7c37e9b8287144b0c83f74b10'&&h.faction==='Vorlon Empire'&&h.class==='capital'&&h.vorlonWeaponProfile==='strikeCruiser'&&isCapacitorHull(h)&&isFirstOneTechnology(h)&&hasFirstOneCapability(h,'advancedArmour')&&hasFirstOneCapability(h,'advancedSensors')&&systems.length===26&&caps.length===1&&caps[0].id==='power_capacitor'&&caps[0].boxes===40&&caps[0].rechargeRate===10&&mounts.length===5&&mounts.filter(m=>m.weaponId==='lightning-gun'&&m.attachedSections?.length===2).length===4&&mounts.filter(m=>m.weaponId==='discharge-pulsar').length===1&&mounts.every(m=>m.arc?.verified)&&h.hangar?.fighters===0&&h.hangar.shuttles===0&&['vorlon-capacitor-power','vorlon-lightning-attachment','first-one-advanced-armour','vorlon-limited-autonomy','vorlon-archaic-armament','vorlon-ship-petals'].every(k=>rules.has(k))&&!capacitorHullIssues(h,{allowActive:true}).length;
}
export const reviewedVorlonCapacitorProfile=h=>reviewedPlanetKillerProfile(h)||reviewedBattleDestroyerProfile(h)||reviewedLightCruiserProfile(h)||reviewedModernVorlonProfile(h)||reviewedHeavyDestroyerProfile(h)||reviewedStrikeCruiserProfile(h);
export function capacitorHullIssues(h,{allowActive=false}={}){
 const s=Array.isArray(h?.scs?.systems)?h.scs.systems:[],caps=s.filter(x=>x.kind==='capacitor'),issues=[],bad=(path,message)=>issues.push({path,message});
 if(!isCapacitorHull(h)){if(caps.length)bad('powerModel','Capacitor requires explicit power model');return issues}
 if(new Set(caps.map(c=>c.id)).size!==caps.length||caps.some(c=>typeof c.id!=='string'||!c.id))bad('scs.systems','Unique capacitor IDs required');
 if(!caps.length||s.some(x=>x.kind==='reactor'))bad('scs.systems','Require capacitor and no conventional reactor');
 for(const c of caps)if(!int(c.boxes)||!c.boxes||!int(c.rechargeRate)||!c.rechargeRate)bad('scs.systems.'+c.id,'Printed capacity and recharge required');
 if(h.extraPower!==0)bad('extraPower','Capacitor hull has no conventional surplus');
 if(h.serviceYear===null&&!['Ancient','Primordial'].includes(h.serviceLabel))bad('serviceLabel','Printed service label required');
 for(const m of h.weaponMounts??[])if(m.attachedSections!==undefined&&(!Array.isArray(m.attachedSections)||m.attachedSections.length!==2||new Set(m.attachedSections).size!==2||!m.attachedSections.includes(m.section)||m.attachedSections.some(x=>!h.scs?.sections?.includes(x))))bad('weaponMounts.'+m.id,'Two verified attachment sections required');
 if(!allowActive&&(h.selectable!==false||h.automaticCombatReady!==false))bad('selectable','Capacitor combat activation is not yet supported');
 return issues;
}

export function createVorlonPower(h,initialCharge){
 assert(isCapacitorHull(h)&&!capacitorHullIssues(h,{allowActive:true}).length,'Invalid capacitor hull');
 const caps=h.scs.systems.filter(s=>s.kind==='capacitor');
 assert(initialCharge&&typeof initialCharge==='object'&&!Array.isArray(initialCharge)&&Object.keys(initialCharge).length===caps.length&&caps.every(c=>Object.hasOwn(initialCharge,c.id)),'Explicit scenario starting charge for every capacitor');
 return {revision:1,turn:0,shutdown:false,recharged:false,capacitors:Object.fromEntries(caps.map(c=>{const charge=initialCharge[c.id];assert(int(charge)&&charge<=c.boxes,'Invalid starting charge');return [c.id,{capacity:c.boxes,intact:c.boxes,rechargeRate:c.rechargeRate,penalty:0,charge}]})),payments:{}};
}

export function reconcileCapacitors(h,state,condition){
 const n=clone(state);
 for(const [id,c] of Object.entries(n.capacitors)){
  const track=condition?.damage?.tracks?.[id],system=h.scs.systems.find(s=>s.id===id&&s.kind==='capacitor');
  assert(system&&track&&int(track.marked)&&track.marked<=system.boxes,'Missing or invalid capacitor damage track');
  c.intact=isRepairLocked(condition,id)?0:system.boxes-track.marked;c.charge=Math.min(c.charge,c.intact);
 }
 return n;
}

function rechargeVorlon(state,autonomous=false){
 assert(!state.recharged,'Already recharged this turn');
 const n=clone(state);
 for(const c of Object.values(n.capacitors)){
  let rate=Math.max(0,c.rechargeRate-c.penalty);
  if(autonomous)rate=Math.floor(rate*.8);
  rate=petalRecharge(rate,{open:n.petalsOpen===true,shutdown:n.shutdown});c.charge=Math.min(c.intact,c.charge+rate);
 }
 n.recharged=true;return n;
}

export function beginVorlonPower(state,turn,shutdown=false,autonomous=false,openPetals=false){
 assert(int(turn)&&turn===state.turn+1&&typeof shutdown==='boolean','Invalid or duplicate power turn');
 const n={...clone(state),turn,shutdown,recharged:false,payments:{}};
 delete n.campaignRestricted;
 if(openPetals)n.petalsOpen=true;else delete n.petalsOpen;
 return shutdown?rechargeVorlon(n,autonomous):n;
}

export function beforeVorlonMovement(state,turn,autonomous=false){
 assert(state.turn===turn&&turn>0,'Power turn mismatch');
 if(state.campaignRestricted){assert(state.recharged,'Restricted power turn not settled');return state;}
 if(state.shutdown){assert(state.recharged,'Shutdown recharge missing');return state}
 return rechargeVorlon(state,autonomous);
}

export function debitVorlon(state,{turn,eventId,purpose,cost,payment}){
 assert(state.turn===turn&&turn>0&&typeof eventId==='string'&&eventId.length>0&&!Object.hasOwn(state.payments,eventId),'Invalid or duplicate power event');
 assert(['weapon','thrust','ew','jump','system'].includes(purpose)&&int(cost),'Invalid payment purpose or cost');
 assert(!state.campaignRestricted||purpose==='thrust'&&cost===0,'Surprised capacitor cannot spend power');
 assert(!state.shutdown||purpose!=='weapon','Weapons offline this turn');
 assert(payment&&typeof payment==='object'&&!Array.isArray(payment)&&Object.keys(payment).every(id=>Object.hasOwn(state.capacitors,id)),'Invalid routing');
 const n=clone(state);let paid=0;
 for(const [id,c] of Object.entries(n.capacitors)){const amount=payment[id]??0;assert(int(amount)&&amount<=c.charge,'Insufficient charge');paid+=amount;c.charge-=amount}
 assert(paid===cost,'Incorrect payment');n.payments={...n.payments,[eventId]:{purpose,cost,routing:{...payment}}};return n;
}

export function vorlonCapacitorCritical(state,id,roll){
 assert(Object.hasOwn(state.capacitors,id)&&Number.isSafeInteger(roll),'Invalid capacitor critical');
 const n=clone(state),c=n.capacitors[id];
 if(roll>=28){c.penalty+=4;c.charge=0}else if(roll>=23){c.penalty+=2;c.charge-=Math.floor(c.charge/2)}else if(roll>=18)c.penalty++;
 return n;
}

export function repairCapacitorRecharge(state,id,penalty){
 assert(Object.hasOwn(state.capacitors,id)&&[1,2,4].includes(penalty)&&state.capacitors[id].penalty>=penalty,'Invalid repaired critical');
 const n=clone(state);n.capacitors[id].penalty-=penalty;return n;
}

export function vorlonRepairRate(rate,{shutdown=false,autonomous=false,halvings=0}={}){
 assert(int(rate)&&int(halvings),'Invalid repair rate');return Math.floor(rate*(shutdown?2:1)*(autonomous?.5:1)/2**halvings);
}

export function vorlonAutonomy({initiative,thrust,sensors,shield,hangarDuration}){
 return {initiative:initiative-2,thrust:Math.floor(thrust*.75),sensors:Math.max(0,sensors-2),shield:Math.max(0,shield-1),hangarDuration:hangarDuration*2,maxJumpTurns:1};
}



 // Source: Rules Compendium PDF pp234–235. Charge ledger is private.
export function vorlonAutonomous(hull,trial){
 if(!isCapacitorHull(hull))return false;
 const command=hull.scs.systems.filter(s=>s.kind==='command');
 return trial.vorlonAutonomous===true||trial.shadowTelepathControl?.autonomous===true||command.length>0&&command.every(s=>(trial.condition?.damage?.tracks?.[s.id]?.marked??0)>=s.boxes||isRepairLocked(trial.condition,s.id));
}
export const capacitorCharge=state=>Object.values(state.capacitors).reduce((n,c)=>n+c.charge,0);
// Stable automatic routing; initial Battle Destroyer has one capacitor.
// Multiple independent capacitor networks require source review before enabling.
export function payVorlon(state,{turn,eventId,purpose,cost}){
 assert(int(cost)&&cost<=capacitorCharge(state),'Insufficient stored capacitor power');
 let remaining=cost;const payment={};
 for(const id of Object.keys(state.capacitors).sort()){
  const amount=Math.min(remaining,state.capacitors[id].charge);payment[id]=amount;remaining-=amount;
 }
 return debitVorlon(state,{turn,eventId,purpose,cost,payment});
}
export function initialiseVorlonTrial(hull,trial,scenarioCharge){
 if(!isCapacitorHull(hull))return trial;
 assert(scenarioCharge!==undefined,'Vorlon starting charge requires scenario definition');
 return {...trial,vorlonPower:createVorlonPower(hull,scenarioCharge)};
}
export function prepareVorlonAllocation({hull,trial,turn,condition,shutdown=false,purchasedThrust=0,extraEW=0,extraJumpRecharge=0}){
 assert(isCapacitorHull(hull)&&trial.vorlonPower&&int(turn)&&turn>0&&trial.powerAllocation?.turn!==turn,'Invalid or missing Vorlon power state');
 assert(int(purchasedThrust)&&int(extraEW)&&typeof shutdown==='boolean','Invalid Vorlon power choices');
 assert(!purchasedThrust||condition.freeThrust>0&&!condition.engineShort&&!condition.commandDisabled,'Engine unavailable');
 assert(!extraEW||condition.sensorStrength>0&&!condition.commandDisabled,'Sensors unavailable');
 const autonomous=vorlonAutonomous(hull,trial);
 if(surpriseRestricted(trial,turn)){
  assert(!purchasedThrust&&!extraEW&&!extraJumpRecharge,'Surprised capacitor cannot purchase power');
  const state=beginVorlonPower(reconcileCapacitors(hull,trial.vorlonPower,trial.condition),turn,false,autonomous,petalsOpen(hull,trial.condition.damage));
  state.campaignRestricted=true;state.recharged=true;
  const deactivated=hull.scs.systems.filter(s=>['weapon','shield','shield-projector','sensor','jump-engine','hangar','tractor','self-repair'].includes(s.kind)&&!condition.destroyedSystems.includes(s.id)).map(s=>s.id);
  // Not voluntary shutdown: no doubled recharge, no spending, retain half free thrust.
  return {state,jump:trial.jump,rechargeOptions:{remaining:Math.max(0,(trial.jump?.readyTurn??1)-turn),maximum:0,cost:0},allocation:{turn,purchasedThrust:0,extraEW:0,deactivated,reactorShutdown:false,capacitorShutdown:false,campaignRestricted:true,thrustPower:0,ewPower:0,availablePower:0,unusedPower:0}};
 }
 let state=beginVorlonPower(reconcileCapacitors(hull,trial.vorlonPower,trial.condition),turn,shutdown,autonomous,petalsOpen(hull,trial.condition.damage));
 const ewPower=extraEW*hull.sensorStrength+extraEW*(extraEW+1)/2;
 // EW is committed before ordinary recharge. Thrust is reserved now and
 // settled immediately after the recharge, before movement begins.
 if(ewPower)state=payVorlon(state,{turn,eventId:'ew',purpose:'ew',cost:ewPower});
 const thrustPower=Math.ceil(purchasedThrust*hull.engineEfficiency.power/hull.engineEfficiency.thrust);
 const engine=hull.scs.systems.find(x=>x.kind==='jump-engine');
 const previewBefore=shutdown?state:beforeVorlonMovement(state,turn,autonomous);
 const rechargeArgs={jump:trial.jump,turn,cost:engine?.powerRequired,charge:capacitorCharge(state),available:capacitorCharge(previewBefore)-thrustPower,operational:!!engine&&!!hull.jumpDelay&&!condition.shadowCloud?.drainJumpDrive&&!condition.shipDestroyed&&!condition.powerOff&&!condition.destroyedSystems.includes(engine.id)&&!trial.jump?.maintaining};
 const recharge=purchaseAdvancedRecharge({...rechargeArgs,extra:extraJumpRecharge}),rechargeOptions=advancedRechargeChoices(rechargeArgs);
 if(recharge.payment)state=payVorlon(state,{turn,eventId:'jump-recharge',purpose:'jump',cost:recharge.payment});
 const preview=shutdown?state:beforeVorlonMovement(state,turn,autonomous);
 assert(int(thrustPower)&&thrustPower<=capacitorCharge(preview),'Insufficient power for reserved thrust');
 const normalInactive=shutdown?hull.scs.systems.filter(s=>['weapon','shield'].includes(s.kind)&&!condition.destroyedSystems.includes(s.id)).map(s=>s.id):(condition.shadowCloud?.disabled??[]).filter(id=>!condition.destroyedSystems.includes(id));
 const deactivated=[...new Set([...normalInactive,...inactiveCruiseWeapons(trial).filter(id=>!condition.destroyedSystems.includes(id))])];
 return {state,jump:recharge.jump,rechargeOptions,allocation:{turn,purchasedThrust,extraEW,deactivated,reactorShutdown:false,capacitorShutdown:shutdown,thrustPower,ewPower,...(recharge.payment?{jumpRechargePower:recharge.payment,extraJumpRecharge}:{}),availablePower:capacitorCharge(preview),unusedPower:capacitorCharge(preview)-thrustPower}};
}
export function settleVorlonMovement(hull,trial,turn){
 if(!isCapacitorHull(hull))return trial;
 const p=trial.powerAllocation;
 assert(p?.turn===turn&&trial.vorlonPower?.turn===turn,'Missing committed capacitor allocation');
 let state=reconcileCapacitors(hull,trial.vorlonPower,trial.condition);
 assert(!Object.hasOwn(state.payments,'movement-thrust'),'Movement power already settled');
 state=beforeVorlonMovement(state,turn,vorlonAutonomous(hull,trial));
 // A newly attacking Vorlon cannot manoeuvre; autonomy can reduce the recharge
 // below the pre-EW reservation. Release the unaffordable, now unusable reservation.
 const release=trial.shadowTelepathControl?.turn===turn&&trial.shadowTelepathControl.autonomous&&p.thrustPower>capacitorCharge(state);
 const allocation=release?{...p,purchasedThrust:0,thrustPower:0,availablePower:capacitorCharge(state),unusedPower:capacitorCharge(state)}:p;
 state=payVorlon(state,{turn,eventId:'movement-thrust',purpose:'thrust',cost:allocation.thrustPower});
 return {...trial,powerAllocation:allocation,vorlonPower:state};
}
export function vorlonRepairCondition(hull,trial,turn){
 if(!hasVorlonRepairModifiers(hull))return trial.condition;
 return {...trial.condition,vorlonRepairModifiers:{turn,shutdown:trial.vorlonPower?.turn===turn&&trial.vorlonPower.shutdown===true,autonomous:vorlonAutonomous(hull,trial)}};
}

export function attachmentSectionsDestroyed(mount,sections){
 const attached=mount.attachedSections??[mount.section];
 return attached.every(section=>sections.includes(section));
}

export function vorlonJumpCost(hull,trial,turn){
 const engine=hull?.scs?.systems?.find(s=>s.kind==='jump-engine');
 assert(isCapacitorHull(hull)&&engine&&int(engine.powerRequired)&&engine.powerRequired>0,'Verified jump engine power required');
 assert(!surpriseRestricted(trial,turn)&&trial.vorlonPower?.turn===turn&&trial.condition?.damage?.tracks?.[engine.id]?.marked<engine.boxes,'Jump engine unavailable');
 return engine.powerRequired;
}
export function payVorlonJump(hull,trial,turn){
 const cost=vorlonJumpCost(hull,trial,turn);
 return {...trial,vorlonPower:payVorlon(reconcileCapacitors(hull,trial.vorlonPower,trial.condition),{turn,eventId:'jump-point',purpose:'jump',cost})};
}
export const jumpPointRange=hull=>isCapacitorHull(hull)?12:4;
export const jumpPointMayMaintain=(hull,trial,turn,activeTurn)=>isCapacitorHull(hull)?!vorlonAutonomous(hull,trial):turn<activeTurn+3;

// Whole-turn hangar services use the existing multiplicative slow count.
// Launch/recovery throughput is a separate operation; do not silently halve it.
export function vorlonHangarSlow(hull,trial,slow=0){
 assert(int(slow),'Invalid hangar slow count');
 return slow+(vorlonAutonomous(hull,trial)?1:0);
}
// A scenario can explicitly set starting charge, or elect the full-charge
// convention for all capacitor hulls. Never accept charge from a ship order.
export function vorlonScenarioCharge(hull,scenario,shipId){
 const explicit=scenario?.vorlonStartingCharge?.[shipId];
 if(explicit!==undefined)return explicit;
 if(scenario?.vorlonStartingChargePolicy==='full')return Object.fromEntries(hull.scs.systems.filter(s=>s.kind==='capacitor').map(s=>[s.id,s.boxes]));
 return undefined;
}
export function publicVorlonScenario(scenario){
 if(!scenario)return scenario;
 const {vorlonStartingCharge,...publicScenario}=scenario;
 return publicScenario;
}
