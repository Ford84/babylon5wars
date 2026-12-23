// Pure per-mount state machine. Rules Compendium: Sustained Mode.
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg)};
export function sustainedConfig({power,armingTurns,maxTurns=2,damageMode='raking'}){
 check(Number.isInteger(power)&&power>=0&&Number.isInteger(armingTurns)&&armingTurns>0&&Number.isInteger(maxTurns)&&maxTurns>=2,'Invalid sustained profile');
 check(['raking','standard','piercing'].includes(damageMode),'Unsupported sustained damage mode');
 return {power,armingTurns,maxTurns,damageMode};
}
// Both power allocation and attack resolution must use the same card profile.
export function sustainedCardConfig(card){
 const piercing=card.sustainedPiercing===true;
 check(!piercing||card.modes.includes('Piercing'),'Sustained piercing requires a piercing weapon');
 return sustainedConfig({power:card.powerRequired,armingTurns:card.armingTurns,maxTurns:card.sustainedTurns,
  damageMode:piercing?'piercing':card.modes.includes('Raking')?'raking':'standard'});
}
export const initialSustainedState=()=>({turn:0,armed:0,active:null,cooldownTurn:null,power:0,online:false,completed:false});
export function sustainedPowerDemand(config,state,turn,wantsDouble){return state.cooldownTurn===turn?0:config.power*(wantsDouble||state.active?2:1)}
export function beginSustainedTurn(config,state,{turn,power,online=true}){
 check(turn===state.turn+1,'Turns must be consecutive');
 check(Number.isInteger(power)&&power>=0,'Invalid allocated power');
 check(!state.active||state.completed,'Previous sustained shot unresolved');
 if(state.cooldownTurn===turn){check(!online&&power===0,'Mandatory full-turn deactivation');return {...initialSustainedState(),turn,completed:true};}
 const doubled=online&&power>=2*config.power;
 return {...state,turn,power,online,completed:false,armed:doubled?Math.min(config.armingTurns,state.armed+1):0};
}
export function sustainedShot(config,state,{targetId,inArc,lineOfSight,movementQualified}){
 check(!state.completed&&state.turn>0,'Turn already resolved or not begun');
 check(state.cooldownTurn!==state.turn,'Cooling down');
 check(typeof targetId==='string'&&targetId.length>0,'Target required');
 if(state.active)check(targetId===state.active.targetId,'Cannot switch sustained target');
 const eligible=state.online&&state.armed>=config.armingTurns&&inArc===true&&lineOfSight===true&&(!state.active||movementQualified===true);
 if(!eligible)return {allowed:false,continuation:!!state.active,reason:'Power, arming, arc, LOS or movement condition failed'};
 return {allowed:true,automaticHit:!!state.active?.hasHit,damageMode:config.damageMode,shotNumber:(state.active?.shots??0)+1,targetId,requiresLockOn:!state.active?.hasHit};
}
export function resolveSustainedShot(config,state,conditions,hit,{misfired=false}={}){
 const shot=sustainedShot(config,state,conditions);check(shot.allowed,'Illegal sustained shot');
 check(typeof hit==='boolean'&&typeof misfired==='boolean'&&(!misfired||!hit)&&(!shot.automaticHit||hit||misfired),'Invalid hit outcome');
 const active={targetId:shot.targetId,shots:shot.shotNumber,hasHit:!!state.active?.hasHit||hit,usedDefences:[...(state.active?.usedDefences??[])]};
 return {...state,active,completed:true,cooldownTurn:active.shots===config.maxTurns?state.turn+1:null};
}
// Record only defences actually applied, keyed by target system or shield identity.
export function recordSustainedDefences(state,keys){check(state.active&&state.completed,'No resolved sustained attack');check(Array.isArray(keys)&&keys.every(k=>typeof k==='string'&&k.length),'Invalid defence keys');return {...state,active:{...state.active,usedDefences:[...new Set([...state.active.usedDefences,...keys])]}};}
export const sustainedDefenceAvailable=(state,key)=>!state.active?.usedDefences.includes(key);
// A failed continuation can count as cooldown only if offline for the entire turn.
export function endSustainedWithoutShot(state,{offlineEntireTurn=false}={}){
 check(!state.completed,'Turn already resolved');
 if(!state.active)return {...state,completed:true};
 check(!offlineEntireTurn||(!state.online&&state.power===0),'Cooldown requires no power for entire turn');
 return {...state,active:null,armed:0,completed:true,cooldownTurn:offlineEntireTurn?null:state.turn+1};
}
// Normal firing consumes the accumulated double arming; caller validates normal readiness.
export function resetSustainedAfterNormalShot(state){check(!state.active&&!state.completed,'Cannot fire normally during sustained attack');return {...state,armed:0,completed:true};}
