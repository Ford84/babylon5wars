// 2E Rules Compendium PDF pp240–241, Telepaths vs. Shadows;
// Kitchen Sink §10.18.11.1; Wars of the Ancients printed pp4,56.
// Pure scenario rules. The server must supply reviewed pilot/system data,
// authoritative geometry, and scenario authorisation; never trust client flags.
import {bearingDegrees,lineOfSight,physicalMountArc} from './weapon-targeting.mjs';
import {hexDistance} from './phases.mjs';
const check=(v,m)=>{if(!v)throw new RangeError(m);};
const int=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
export function telepathCost(rating,{scenarioAuthorised=false,vorlon=false}={}){
 check(scenarioAuthorised===true,'Telepaths require an explicitly authorised scenario');
 check(int(rating,1,vorlon?15:12)&&(!vorlon||rating===15),'Invalid reviewed psi rating');
 return 50*rating;
}
// WotA permits a purchased telepath in a Primordial Assault Fighter only.
// The normal Vorlon P15 is explicit in the Compendium. 50 CP/P is its
// suggested scenario price, not a universal competitive cost.
export function purchaseAssaultTelepaths(flights,slots,{era='ancient',scenarioAuthorised=false,assaultId}={}){
 check(Array.isArray(slots)&&new Set(slots).size===slots.length,'Invalid telepath fighter selection');
 if(!slots.length)return {flights,points:0};
 check(era==='primordial','Ancient Assault Fighters cannot purchase Vorlon telepaths');
 check(assaultId==='vorlon-assault-fighter-v2-2e-sf2','Reviewed Assault Fighter required');
 const points=telepathCost(15,{scenarioAuthorised,vorlon:true})*slots.length;
 const indices=flights.flatMap((f,i)=>f.flightType===assaultId&&f.fighters?.length===1?[i]:[]);
 check(slots.every(n=>int(n,1,indices.length)),'Telepath must occupy a purchased individual Assault Fighter');
 const next=structuredClone(flights);
 for(const n of slots)next[indices[n-1]].telepath={rating:15,kind:'vorlon',location:'cockpit',status:'ready',nextAttemptTurn:1};
 return {flights:next,points};
}
// Integrated pilot status and compatibility are explicitly reviewed facts,
// not inferred from faction alone. WotA: original Shadow CPUs are immune;
// servants are potentially vulnerable only if physiologically compatible.
export function effectivePsi(attacker,target){
 // WotA pp36,45: only reviewed Ancient source adapters may construct these states.
 if(attacker?.kind==='triad')return target?.integratedPilot===true?(target.primordial===true?10:20):0;
 if(attacker?.kind==='mindrider'&&target?.primordial===true){if(target.integratedPilot!==true||!int(attacker.primordialRating,1,5))return 0;const resistance=target.pilotPsi??0;check(int(resistance,0,15),'Invalid defending psi rating');return Math.max(0,attacker.primordialRating-resistance);}
 if(!int(attacker?.rating,1,15)||target?.integratedPilot!==true||target.telepathyCompatible!==true||target.nativeShadowCPU===true)return 0;
 const resistance=target.pilotPsi??0;check(int(resistance,0,15),'Invalid defending psi rating');
 return Math.max(0,attacker.rating-resistance);
}
export function telepathSight({source,target,effectiveRating,arcCentre=0,arcWidth=120,arc=null,blockingHexes=[],kind=null}){
 if(kind==='triad')return !!source&&!!target&&int(effectiveRating,1,20);
 if(!source||!target||!int(effectiveRating,1,15)||hexDistance(source,target)>2*effectiveRating)return false;
 check(int(source.facing,0,5)&&Number.isFinite(arcCentre)&&Number.isFinite(arcWidth)&&arcWidth>0&&arcWidth<=360,'Invalid telepath viewing arc');
 const b=bearingDegrees(source,target,{sameHexPrevious:source.sameHexPrevious?.[target.id]});
 const raw=b.angle-(-60+source.facing*60),rolled=!!(source.private_state?.trial?.movement?.state?.rolled??source.rolled);
 const relative=b.requiresChoice?Infinity:Math.abs((((rolled?-raw:raw)-arcCentre+540)%360)-180);
 return (arc?physicalMountArc({shooter:source,target,arc,sameHexPrevious:source.sameHexPrevious?.[target.id]}).allowed:relative<=arcWidth/2+1e-8)&&lineOfSight({shooter:source,target,blockingHexes}).clear;
}
const empty=()=>({status:'ready',nextAttemptTurn:1,lock:null,lastAttemptTurn:0,controlThroughTurn:0});
export function newTelepathState(config){
 check(int(config?.rating,1,15)&&['vorlon','ordinary'].includes(config.kind)&&config.location,'Invalid telepath configuration');
 check(config.kind!=='vorlon'||config.rating===15,'Vorlon telepaths are P15');
 return {...empty(),...structuredClone(config),status:'ready',lock:null,nextAttemptTurn:1,lastAttemptTurn:0,controlThroughTurn:0};
}
// These source-reviewed rule states remain staged until the associated faction
// and its controlling scenario actor are registered. Never accept these kinds
// from the ordinary battle setup payload.
export function newAncientTelepathState({kind,scenarioAuthorised=false,reviewedSource=false,primordialRating=0,commandDamaged=false}){
 check(scenarioAuthorised===true&&reviewedSource===true&&['mindrider','triad'].includes(kind),'Reviewed Ancient scenario source required');
 check(typeof commandDamaged==='boolean'&&int(primordialRating,0,5)&&(kind==='mindrider'||primordialRating===0),'Invalid Ancient telepath profile');
 return {...empty(),kind,rating:kind==='triad'?20:15,location:kind==='triad'?'off-board':'mindrider',primordialRating,commandDamaged};
}
export function ancientTelepathCommandDamage(state,commandDamaged){check(state?.kind==='mindrider'&&typeof commandDamaged==='boolean','Reviewed Mindrider command damage required');return {...state,commandDamaged:state.commandDamaged||commandDamaged};}
function release(state,turn,reason,{delayDamage=false,movementThroughTurn=false}={}){
 const lock=state.lock,held=lock?.heldTurns??0;
 return {...state,status:reason==='killed'?'killed':reason==='disabled'?'disabled':'exhausted',
  nextAttemptTurn:turn+2+held,lock:null,lastRelease:lock?{targetId:lock.targetId,psi:lock.psi,turn,reason,movementThroughTurn,allThroughTurn:delayDamage}:state.lastRelease??null};
}
export function telepathAttack({state,source,target,targetProfile,turn,phase,actorId,scenarioAuthorised=false,blockingHexes=[],arcCentre=0,arcWidth=120,arc=null,roll}){
 check(scenarioAuthorised===true&&phase==='telepathic_attacks','Telepathic attacks require scenario approval after EW, before movement');
 check(int(turn,1)&&actorId===source.owner_id&&source.id!==target.id&&source.owner_id!==target.owner_id,'Invalid telepath actor or target');
 check(!source.withdrawn&&!target.withdrawn&&!['destroyed','aboard','dropped-out','disbanded'].includes(source.status)&&!['destroyed','aboard','dropped-out','disbanded'].includes(target.status),'Unavailable telepath or target');
 check(['ready','locked','exhausted'].includes(state.status)&&!state.relocation&&turn>=state.nextAttemptTurn&&state.lastAttemptTurn!==turn,'Telepath unavailable or already attempted');
 const continuing=!!state.lock;
 check(!continuing||state.lock.targetId===target.id&&turn===state.lock.lastTurn+1,'Maintain the existing lock before another attack');
 const psi=effectivePsi(state,targetProfile);
 const visible=psi>0&&telepathSight({source,target,effectiveRating:psi,blockingHexes,arcCentre,arcWidth,arc,kind:state.kind});
 if(!visible&&continuing)return {state:release(state,turn,'lost-sight'),result:{hit:false,reason:'lost-sight',roll:null}};
 check(visible,'Target must be susceptible and directly visible in psi range');
 check(int(roll,1,20),'Telepathic attack needs a d20 roll');
 const threshold=Math.max(0,psi-(state.lock?.heldTurns??0));
 const n={...state,lastAttemptTurn:turn,...(state.kind==='vorlon'||state.kind==='mindrider'&&state.commandDamaged?{controlThroughTurn:turn}:{})};
 if(roll>threshold)return {state:release(n,turn,'failed'),result:{hit:false,psi,threshold,roll,continuing}};
 n.status='locked';n.lock={targetId:target.id,psi,firstTurn:state.lock?.firstTurn??turn,lastTurn:turn,heldTurns:(state.lock?.heldTurns??0)+1};
 return {state:n,result:{hit:true,psi,threshold,roll,continuing}};
}
// Sight loss releases weapon/drive restrictions immediately, but the movement
// reduction remains through that turn. Damage releases all effects next turn.
// The caller supplies an actual cockpit/system damage event, not hull damage.
export function updateTelepathLock({state,source,target,turn,blockingHexes=[],arcCentre=0,arcWidth=120,arc=null,locationDamaged=false,locationDestroyed=false}){
 check(int(turn,1)&&typeof locationDamaged==='boolean'&&typeof locationDestroyed==='boolean','Invalid telepath status update');
 if(locationDestroyed||locationDamaged)return release(state,turn,locationDestroyed?'killed':'disabled',{delayDamage:state.lock?.lastTurn===turn,movementThroughTurn:state.lock?.lastTurn===turn});
 if(!state.lock)return state;
 if(!target||target.id!==state.lock.targetId||target.withdrawn||target.status==='destroyed'||!telepathSight({source,target,effectiveRating:state.lock.psi,blockingHexes,arcCentre,arcWidth,arc,kind:state.kind}))return release(state,turn,'lost-sight',{movementThroughTurn:state.lock.lastTurn===turn});
 return state;
}
export function telepathControl(state,turn){
 const autonomous=(state?.kind==='vorlon'||state?.kind==='mindrider'&&state.commandDamaged)&&(state.controlThroughTurn===turn||state.lock?.lastTurn===turn);
 return {autonomous,straightLineOnly:autonomous};
}
export function telepathTargetEffects(state,targetId,turn){
 const l=state?.lock,r=state?.lastRelease;
 const active=l?.targetId===targetId&&l.lastTurn===turn;
 const all=active||r?.targetId===targetId&&r.turn===turn&&r.allThroughTurn;
 const movement=all||r?.targetId===targetId&&r.turn===turn&&r.movementThroughTurn;
 const psi=active?l.psi:r?.psi??0;
 return {speedLoss:movement?psi:0,freeThrustLoss:movement?psi:0,haltRotation:!!movement,
  weaponsBlocked:!!all,hangarBlocked:!!all,driveBlocked:!!all,dockingEscapeBlocked:!!all,diffuserBleedBlocked:!!all,
  weaponChargingContinues:true,fighterInitiativePenalty:all?Math.floor(psi/3):0};
}
export function telepathReducedMovement({speed,freeThrust},effects){
 check(Number.isSafeInteger(speed)&&int(freeThrust),'Invalid movement values');
 return {speed:Math.sign(speed)*Math.max(0,Math.abs(speed)-effects.speedLoss),freeThrust:Math.max(0,freeThrust-effects.freeThrustLoss),haltRotation:effects.haltRotation};
}
