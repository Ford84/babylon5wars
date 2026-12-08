// B5W Rules Compendium PDF pp232–235. Server-owned staging helpers; no hull activation.
const assert=(ok,msg)=>{if(!ok)throw new RangeError(msg)};
const int=n=>Number.isSafeInteger(n)&&n>=0;
const clone=x=>JSON.parse(JSON.stringify(x));
export const isCapacitorHull=h=>h?.powerModel==='capacitor';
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
  c.intact=system.boxes-track.marked;c.charge=Math.min(c.charge,c.intact);
 }
 return n;
}

function rechargeVorlon(state,autonomous=false){
 assert(!state.recharged,'Already recharged this turn');
 const n=clone(state);
 for(const c of Object.values(n.capacitors)){
  let rate=Math.max(0,c.rechargeRate-c.penalty);
  if(autonomous)rate=Math.floor(rate*.8);
  if(n.shutdown)rate*=2;c.charge=Math.min(c.intact,c.charge+rate);
 }
 n.recharged=true;return n;
}

export function beginVorlonPower(state,turn,shutdown=false,autonomous=false){
 assert(int(turn)&&turn===state.turn+1&&typeof shutdown==='boolean','Invalid or duplicate power turn');
 const n={...clone(state),turn,shutdown,recharged:false,payments:{}};
 return shutdown?rechargeVorlon(n,autonomous):n;
}

export function beforeVorlonMovement(state,turn,autonomous=false){
 assert(state.turn===turn&&turn>0,'Power turn mismatch');
 if(state.shutdown){assert(state.recharged,'Shutdown recharge missing');return state}
 return rechargeVorlon(state,autonomous);
}

export function debitVorlon(state,{turn,eventId,purpose,cost,payment}){
 assert(state.turn===turn&&turn>0&&typeof eventId==='string'&&eventId.length>0&&!Object.hasOwn(state.payments,eventId),'Invalid or duplicate power event');
 assert(['weapon','thrust','ew','jump','system'].includes(purpose)&&int(cost),'Invalid payment purpose or cost');
 assert(!state.shutdown||purpose!=='weapon','Weapons offline this turn');
 assert(payment&&typeof payment==='object'&&!Array.isArray(payment)&&Object.keys(payment).every(id=>Object.hasOwn(state.capacitors,id)),'Invalid routing');
 const n=clone(state);let paid=0;
 for(const [id,c] of Object.entries(n.capacitors)){const amount=payment[id]??0;assert(int(amount)&&amount<=c.charge,'Insufficient charge');paid+=amount;c.charge-=amount}
 assert(paid===cost,'Incorrect payment');n.payments={...n.payments,[eventId]:{purpose,cost}};return n;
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

export function advancedArmourPolicy({advanced=false,firstOneWeapon=false,category,permanent,adaptive=0,ordinaryPermanent=permanent,ignoresArmour=false,erodesArmour=false}){
 assert([permanent,adaptive,ordinaryPermanent].every(int),'Invalid armour values');
 if(!advanced||firstOneWeapon)return {effective:ordinaryPermanent+adaptive,allowEM:true,allowErosion:erodesArmour,allowAttachment:true};
 let p=ordinaryPermanent;if(category==='plasma'||erodesArmour)p=permanent;
 if(category==='matter')p=Math.max(0,permanent-2);
 if(category==='electromagnetic'&&ignoresArmour)p=Math.floor(permanent/2);
 return {effective:p+adaptive+(category==='ballistic'?2:0),allowEM:false,allowErosion:false,allowAttachment:false};
}

export function advancedSensorPolicy({advanced=false,defenceFirstOne=false}){
 const bypass=advanced&&!defenceFirstOne;return {bypassMasking:bypass,bypassDefensiveElint:bypass,immuneElintDisruption:bypass,bypassShieldHitModifier:bypass,bypassPassiveDefenceModifier:bypass,ignoreDefensiveEW:false,ignoreShieldAbsorption:false,ignoreDefensiveFire:false};
}
