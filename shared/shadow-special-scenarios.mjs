// Compendium PDF pp240–241,243; Wars of the Ancients printed pp57–58.
const integer=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max;

const check=(ok,msg)=>{if(!ok)throw new RangeError(msg)};

export function specialScenarioOptions(config={}){
 const allowed=['telepathy','autonomousFighters','energyCloud'];
 check(config&&typeof config==='object'&&!Array.isArray(config)&&Object.keys(config).every(k=>allowed.includes(k))&&allowed.every(k=>config[k]===undefined||typeof config[k]==='boolean'),'Explicit scenario capability flags required');
 return Object.fromEntries(allowed.map(k=>[k,config[k]===true]));
}

export function telepathRelocation(state,{turn,from,to}){
 check(integer(turn,1)&&state&&['ready','exhausted'].includes(state.status)&&!state.lock&&!state.relocation&&state.lastAttemptTurn!==turn,'Telepath unavailable');
 check(from?.id===state.location&&typeof to?.id==='string'&&to.id!==from.id&&typeof from.section==='string'&&typeof to.section==='string','Reviewed locations required');
 check(state.kind!=='vorlon'&&state.unitKind==='ship'&&to.intact===true,'Only ordinary ship telepaths may relocate to intact systems');
 const turns=from.section===to.section?1:2;
 return {...state,status:'relocating',relocation:{from:from.id,to:to.id,startedTurn:turn,availableTurn:turn+turns},nextAttemptTurn:Math.max(state.nextAttemptTurn,turn+turns)};
}

export function finishTelepathRelocation(state,turn,{locationIntact=true,locationDestroyed=false}={}){
 if(!state?.relocation||turn<state.relocation.availableTurn)return state;
 const n={...state,location:state.relocation.to,status:locationDestroyed?'killed':!locationIntact?'disabled':turn<state.nextAttemptTurn?'exhausted':'ready'};delete n.relocation;return n;
}

export function shadowTargetProfile({integratedPilot=false,nativeShadowCPU=false,primordial=false,telepathyCompatible=false,pilotPsi=0}={}){
 check(integer(pilotPsi,0,15),'Invalid defending psi');
 return {integratedPilot:integratedPilot===true,telepathyCompatible:telepathyCompatible===true,pilotPsi,nativeShadowCPU:nativeShadowCPU===true||primordial===true,...(primordial===true?{primordial:true}:{})};
}

export function mergeTelepathEffects(effects){
 check(Array.isArray(effects),'Invalid telepathy effects');
 const max=k=>Math.max(0,...effects.map(e=>e[k]??0)),any=k=>effects.some(e=>e[k]===true);
 return {speedLoss:max('speedLoss'),freeThrustLoss:max('freeThrustLoss'),haltRotation:any('haltRotation'),weaponsBlocked:any('weaponsBlocked'),hangarBlocked:any('hangarBlocked'),driveBlocked:any('driveBlocked'),dockingEscapeBlocked:any('dockingEscapeBlocked'),diffuserBleedBlocked:any('diffuserBleedBlocked'),fighterInitiativePenalty:max('fighterInitiativePenalty'),weaponChargingContinues:true};
}

export function beginPsiMovement(speed,effects,turn){
 check(Number.isSafeInteger(speed)&&integer(turn,1)&&integer(effects.speedLoss),'Invalid psi movement ledger');
 const lost=Math.min(Math.abs(speed),effects.speedLoss),sign=Math.sign(speed);return {turn,originalSpeed:speed,appliedLoss:lost,originalSign:sign,speed:speed-sign*lost};
}

export function restorePsiMovement(speed,ledger,turn){
 check(Number.isSafeInteger(speed)&&ledger?.turn===turn&&integer(ledger.appliedLoss)&&[-1,0,1].includes(ledger.originalSign)&&!ledger.restored,'Invalid or restored psi ledger');
 return {speed:speed+ledger.originalSign*ledger.appliedLoss,ledger:{...ledger,restored:true}};
}

export function cloudExposure(previous,{turn,inside}){
 check(integer(turn,1)&&typeof inside==='boolean','Invalid cloud exposure');
 if(previous){check(integer(previous.turn,1,turn)&&integer(previous.consecutive),'Invalid previous exposure');if(previous.turn===turn){check(previous.inside===inside,'Sample only at turn start');return {...previous};}}
 return {turn,inside,consecutive:inside?(previous?.turn===turn-1&&previous.inside?previous.consecutive+1:1):0};
}

export function cloudEffects(exposure,{freeThrust,sensors,weaponCount,firstOne=false}){
 check(integer(freeThrust)&&integer(sensors)&&integer(weaponCount)&&integer(exposure?.consecutive)&&typeof firstOne==='boolean','Invalid Energy Damping Field input');
 const n=exposure.consecutive;check(exposure.inside===(n>0),'Inconsistent exposure');const ratio=n===0?0:n===1?.25:n===2?.5:1;
 return {freeThrust:n?Math.floor(freeThrust/2):freeThrust,sensors:n===0?sensors:n===1?Math.ceil(sensors/2):n===2?Math.round(sensors/4):0,engineCostMultiplier:n&&!firstOne?2:1,drainJumpDrive:n>0,restrictSpecialModes:n>0,disabledWeaponCount:Math.round(weaponCount*ratio),allWeaponsBlocked:n>=3};
}

export function cloudModeAllowed(weapon,mode,exposure){
 if(!exposure?.inside)return true;if(exposure.consecutive>=3)return false;
 if(!Array.isArray(weapon?.modes)||!weapon.modes.length)return mode==null||mode==='Standard';
 if(weapon.modes.length===1)return weapon.modes[0]===mode;
 return weapon.modes.includes(mode)&&['Standard','Raking','Pulse','Flash'].includes(mode);
}

export function cloudShutdown({exposure,mounts,selected,previousDisabled=[]}){
 check(Array.isArray(mounts)&&mounts.every(m=>typeof m.id==='string'&&integer(m.powerRequired))&&new Set(mounts.map(m=>m.id)).size===mounts.length&&Array.isArray(selected)&&Array.isArray(previousDisabled),'Invalid physical mount list');
 const ids=mounts.map(m=>m.id),need=cloudEffects(exposure,{freeThrust:0,sensors:0,weaponCount:ids.length}).disabledWeaponCount;
 check(new Set(selected).size===selected.length&&selected.length===need&&selected.every(id=>ids.includes(id))&&previousDisabled.every(id=>ids.includes(id)),'Choose exactly required physical mounts');
 return {turn:exposure.turn,disabled:[...selected],rearming:previousDisabled.filter(id=>!selected.includes(id)),lostPower:mounts.filter(m=>selected.includes(m.id)).reduce((n,m)=>n+m.powerRequired,0)};
}

export function cloudResetHistories(history,shutdown){
 const result=JSON.parse(JSON.stringify(history));
 for(const id of [...shutdown.disabled,...shutdown.rearming]){
  check(result[id]&&Object.keys(result[id]).length,'Missing mount arming history');
  for(const gun of Object.values(result[id])){gun.lastFiredTurn=shutdown.disabled.includes(id)?shutdown.turn:shutdown.turn-1;gun.lastActivatedTurn=shutdown.disabled.includes(id)?shutdown.turn+1:shutdown.turn;}
 }
 return result;
}

export function autonomousFlightPlan({scenarioAuthorised,ownerId,flightId,count,q,r,facing,speed,turn=1}){
 check(scenarioAuthorised===true&&typeof ownerId==='string'&&ownerId&&typeof flightId==='string'&&flightId&&integer(count,1,6)&&Number.isSafeInteger(q)&&Number.isSafeInteger(r)&&integer(facing,0,5)&&Number.isSafeInteger(speed)&&integer(turn,1),'Invalid autonomous deployment');
 return {id:flightId,owner_id:ownerId,flightType:'shadow-medium-fighter-v2-2e-sf',kind:'fighter-flight',status:'deployed',carrierId:null,shadowAutonomous:true,launchedTurn:turn-1,q,r,facing,speed,count,combatPoints:count*150,structureLinks:0};
}

export const psiEffectsAt=(damage,turn)=>damage?.shadowTelepathy?.turn===turn?damage.shadowTelepathy:null;
export const cloudStateAt=(trial,turn)=>trial?.shadowCloud?.exposure?.turn===turn?trial.shadowCloud:null;
export function specialCondition(trial,turn,base,firstOne){
 const psi=psiEffectsAt(trial?.condition?.damage,turn),cloud=cloudStateAt(trial,turn);
 if(!psi&&!cloud)return base;
 const e=cloud?cloudEffects(cloud.exposure,{freeThrust:base.freeThrust,sensors:base.sensorStrength,weaponCount:0,firstOne}):null;
 return {...base,freeThrust:Math.max(0,(e?.freeThrust??base.freeThrust)-(psi?.freeThrustLoss??0)),sensorStrength:e?.sensors??base.sensorStrength,...(psi?{shadowTelepathy:{...psi}}:{}),...(cloud?{shadowCloud:{consecutive:cloud.exposure.consecutive,engineCostMultiplier:e.engineCostMultiplier,disabled:[...cloud.disabled],drainJumpDrive:e.drainJumpDrive}}:{})};
}
