// Shared Chameleon Sensor Suite rules. Kitchen Sink §§10.6–10.6.2 pp.195–196.
// Server integration is intentionally gated until all combat tiers and private views are wired.
const SHIP_CLASSES=Object.freeze(["capital","heavy_combat","medium","light_combat"]);
function requireCSS(ok,message){if(!ok)throw new RangeError(message);}
function clone(value){return value===undefined?undefined:JSON.parse(JSON.stringify(value));}
function shipClass(profile){return SHIP_CLASSES.includes(profile?.class);}
export function chameleonEquipmentIssues(hull){
 const c=hull?.chameleonSensors;
 if(c===undefined)return [];
 if(!c||typeof c!=="object"||Array.isArray(c)||typeof c.sensorSystemId!=="string"||!c.sensorSystemId)return ["Chameleon Sensors require an explicit source-reviewed sensor system ID"];
 const sensor=hull.scs?.systems?.find(s=>s.id===c.sensorSystemId);
 return [...(!shipClass(hull)?["Unsupported Chameleon Sensors carrier class"]:[]),...(hull.elint!==true?["Chameleon Sensors require ELINT capability"]:[]),...(!sensor||!["sensor","control"].includes(sensor.kind)||sensor.verified!==true?["Chameleon Sensors must identify a verified sensor/control system"]:[])];
}

export function chameleonDisguiseAllowed(real,apparent){
 return !!(real?.id&&apparent?.id&&real.id!==apparent.id&&shipClass(real)&&shipClass(apparent));
}

export function initialiseChameleon(real,apparent=null,apparentDamage=null){
 requireCSS(real?.chameleonSensors!==undefined&&!chameleonEquipmentIssues(real).length,"Unverified Chameleon Sensors");
 requireCSS(apparent===null||chameleonDisguiseAllowed(real,apparent),"Ineligible Chameleon disguise");
 requireCSS(apparent===null||apparentDamage&&typeof apparentDamage==="object"&&!Array.isArray(apparentDamage),"Missing independent apparent damage state");
 return {version:1,sensorSystemId:real.chameleonSensors.sensorSystemId,disguiseHullId:apparent?.id??null,apparentDamage:apparent?clone(apparentDamage):null,revealed:apparent===null,reveal:null,hiddenDamage:[]};
}

export function chameleonOnline(state,{destroyedSystems=[],deactivated=[],reactorShutdown=false,shipDestroyed=false}={}){
 return !!state&&!shipDestroyed&&!reactorShutdown&&!destroyedSystems.includes(state.sensorSystemId)&&!deactivated.includes(state.sensorSystemId);
}

export function chameleonDisguised(state){return !!state?.disguiseHullId&&!state.revealed;}

export function chameleonObservers(unit,observers){
 const distance=(a,b)=>(Math.abs(a.q-b.q)+Math.abs(a.r-b.r)+Math.abs(a.q+a.r-b.q-b.r))/2;
 requireCSS(Number.isInteger(unit?.q)&&Number.isInteger(unit?.r),"Missing CSS position");
 return observers.filter(o=>o.active===true&&o.ownerId!==unit.ownerId&&["ship","fighter","shuttle"].includes(o.kind)&&Number.isInteger(o.q)&&Number.isInteger(o.r)&&distance(unit,o)<=(o.kind==="ship"?5:2)).map(o=>o.id);
}

export function revealChameleon(state,reason,turn){
 requireCSS(["proximity","advanced-sensors","incompatible-action","sensor-disabled","sensor-destroyed","ship-destroyed"].includes(reason)&&Number.isInteger(turn)&&turn>0,"Invalid Chameleon reveal");
 if(!chameleonDisguised(state))return state;
 return {...state,revealed:true,reveal:{reason,turn}};
}

export function reconcileChameleon(state,condition,turn){
 if(!chameleonDisguised(state)||chameleonOnline(state,condition))return state;
 return revealChameleon(state,condition.shipDestroyed?"ship-destroyed":condition.destroyedSystems?.includes(state.sensorSystemId)?"sensor-destroyed":"sensor-disabled",turn);
}

export function classifyChameleonHit({roll,apparentThreshold,actualThreshold}){
 requireCSS(Number.isInteger(roll)&&roll>=1&&roll<=20&&Number.isFinite(apparentThreshold)&&Number.isFinite(actualThreshold),"Invalid Chameleon attack comparison");
 const apparentHit=roll<=apparentThreshold,actualHit=roll<=actualThreshold;
 return {apparentHit,actualHit,hiddenOnly:actualHit&&!apparentHit,apparentOnly:apparentHit&&!actualHit};
}

export function commitApparentDamage(state,damage){
 requireCSS(chameleonDisguised(state)&&damage&&typeof damage==="object"&&!Array.isArray(damage),"No active apparent damage record");
 return {...state,apparentDamage:clone(damage)};
}

export function queueChameleonHiddenDamage(state,{attackId,turn,dice,context={}}){
 requireCSS(chameleonDisguised(state)&&typeof attackId==="string"&&attackId&&Number.isInteger(turn)&&turn>0&&!state.hiddenDamage.some(x=>x.attackId===attackId),"Invalid or duplicate hidden attack");
 requireCSS(Array.isArray(dice)&&dice.length>0&&dice.every(d=>d&&typeof d.key==="string"&&d.key&&Number.isInteger(d.sides)&&d.sides>=2&&Number.isInteger(d.count)&&d.count>=1)&&new Set(dice.map(d=>d.key)).size===dice.length,"Invalid hidden damage dice");
 return {...state,hiddenDamage:[...state.hiddenDamage,{attackId,turn,context:clone(context),dice:dice.map(d=>({...d,rolls:[]}))}]};
}

export function observeChameleonDie(state,{turn,sides,value}){
 requireCSS(Number.isInteger(turn)&&Number.isInteger(sides)&&sides>=2&&Number.isInteger(value)&&value>=1&&value<=sides,"Invalid observed die");
 // The next compatible public die is reused, not rerolled. FIFO within one attack.
 const index=state.hiddenDamage.findIndex(a=>a.turn===turn&&a.dice.some(d=>d.rolls.length<d.count));
 if(index<0)return state;
 const item=state.hiddenDamage[index],slot=item.dice.findIndex(d=>d.rolls.length<d.count);
 if(item.dice[slot].sides!==sides)return state;
 const dice=item.dice.map((d,i)=>i===slot?{...d,rolls:[...d.rolls,value]}:d);
 return {...state,hiddenDamage:state.hiddenDamage.map((a,i)=>i===index?{...a,dice}:a)};
}

export function takeChameleonHiddenDamage(state,attackId){
 const item=state.hiddenDamage.find(x=>x.attackId===attackId);
 requireCSS(item&&item.dice.every(d=>d.rolls.length===d.count),"Hidden attack dice are incomplete");
 return {state:{...state,hiddenDamage:state.hiddenDamage.filter(x=>x.attackId!==attackId)},attack:clone(item)};
}

// The false announcement is an owner order, never a modification of real power.
export function setChameleonSignature(state,apparent,status){
 requireCSS(chameleonDisguised(state)&&apparent?.id===state.disguiseHullId,"No active disguise for weapon signature");
 const ids=(apparent.weaponMounts??[]).map(m=>m.id);
 requireCSS(status&&typeof status==="object"&&!Array.isArray(status)&&Object.keys(status).length===ids.length&&ids.every(id=>Object.hasOwn(status,id)&&typeof status[id]==="boolean"),"Invalid apparent weapon signature");
 return {...state,apparentWeaponStatus:Object.fromEntries(ids.map(id=>[id,status[id]]))};
}
export function apparentSignature(state,apparent){
 return Object.fromEntries((apparent?.weaponMounts??[]).map(m=>[m.id,state.apparentWeaponStatus?.[m.id]??true]));
}
export function chameleonPublicIdentity(state,{real,apparent,realDamage,condition={},realWeaponStatus=null,apparentWeaponStatus=null}){
 const disguised=chameleonDisguised(state),online=chameleonOnline(state,condition),hull=disguised?apparent:real;
 requireCSS(!disguised||online,"Reconcile disabled Chameleon Sensors before projection");
 requireCSS(hull?.id&&(!disguised||hull.id===state.disguiseHullId),"Missing apparent hull");
 // Explicit public allowlist; never merge this into an unredacted ship object.
 const signature=online?(disguised&&apparentWeaponStatus?Object.fromEntries(Object.entries(apparentWeaponStatus).filter(([id,v])=>hull.weaponMounts?.some(m=>m.id===id)&&typeof v==="boolean")):null):realWeaponStatus;
 return {libraryId:hull.id,label:hull.name,hullClass:hull.class,damage:clone(disguised?state.apparentDamage:realDamage),weaponStatus:clone(signature)};
}
