// Rules Compendium: Gravitic Shield / Shield Projector; Kitchen Sink §§10.10–11.
// Source-reviewed SCS contract: shield-generator iconValue (or shieldCapacity),
// powerRequired; shield / shield-projector shieldFactor, arc and generatorId
// (implicit only for a single generator). No independently powered emitters.
import {isStarbase} from './starbase-rules.mjs';
import {isOrbitalSatellite} from './orbital-satellite.mjs';
const fail=m=>{throw new RangeError(m);};
const int=n=>Number.isSafeInteger(n)&&n>=0;
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
export function graviticShieldConfig(hull){
 const systems=hull?.scs?.systems??[],generators=systems.filter(s=>s.kind==='shield-generator'),emitters=systems.filter(s=>['shield','shield-projector'].includes(s.kind));
 if(!generators.length){
  if(hull?.graviticShields||hull?.shieldGenerator||emitters.some(s=>s.kind==='shield-projector'||s.generatorId))fail('Gravitic shields require a reviewed generator');
  return null;
 }
 const config={generators:{},emitters:{}};
 for(const s of generators){
  const capacity=s.shieldCapacity??s.iconValue;
  if(!s.verified||!int(capacity)||!int(s.powerRequired)||s.section!=='primary'||!int(s.boxes)||!s.boxes)fail('Unverified shield generator');
  config.generators[s.id]={id:s.id,capacity,power:s.powerRequired};
 }
 for(const s of emitters){
  const id=s.generatorId??(generators.length===1?generators[0].id:null);
  if(!Object.hasOwn(config.generators,id)||!s.verified||!int(s.shieldFactor)||s.arc?.verified!==true||s.armour!==0||s.powerRequired!=null&&s.powerRequired!==0||!int(s.boxes)||!s.boxes)fail('Unverified gravitic shield emitter');
  if(s.kind==='shield-projector'&&!isStarbase(hull)&&!isOrbitalSatellite(hull))fail('Shield projectors require a reviewed fixed platform');
  config.emitters[s.id]={id:s.id,generatorId:id,projector:s.kind==='shield-projector',factor:s.shieldFactor,arc:s.arc};
 }
 return config;
}
export function initialiseGraviticGenerators(config){
 return Object.fromEntries(Object.keys(config?.generators??{}).map(id=>[id,{powerLoss:0,capacityLoss:0}]));
}
export function graviticGeneratorCritical(state,id,total){
 const g=state?.graviticGenerators?.[id];
 if(!g||!Number.isSafeInteger(total)||total<1)fail('Invalid gravitic generator critical');
 const effects=[];
 if(total>=16&&total<=21||total>=27){g.powerLoss+=2;effects.push('Shield Generator Power Required Increased By 2');}
 if(total>=22){g.capacityLoss++;effects.push('Shield Generator Capacity Reduced By 1');}
 return effects;
}
export function graviticShieldPowerPlan(config,state,{turn,selected,dead=[],deactivated=[],shutdown=false}){
 if(!config){if(selected!==undefined)fail('No gravitic shields installed');return null;}
 if(!Number.isSafeInteger(turn)||turn<1||!state?.graviticGenerators)fail('Missing gravitic generator state');
 const inactive=new Set([...dead,...deactivated]),online=id=>!shutdown&&!inactive.has(id);
 const available=Object.values(config.emitters).filter(e=>online(e.id)&&online(e.generatorId));
 if(deactivated.some(id=>Object.hasOwn(config.emitters,id)))fail('Gravitic emitters cannot release power');
 const byGenerator={};
 for(const [id,g] of Object.entries(config.generators)){
  const critical=state.graviticGenerators[id];
  if(!critical||!int(critical.powerLoss)||!int(critical.capacityLoss))fail('Invalid generator critical history');
  byGenerator[id]={capacity:Math.max(0,g.capacity-critical.capacityLoss),power:g.power+critical.powerLoss,online:online(id),extraPower:0};
 }
 const defaults=Object.keys(config.generators).flatMap(id=>available.filter(e=>e.generatorId===id).slice(0,byGenerator[id].capacity).map(e=>e.id));
 const active=selected===undefined?defaults:selected;
 if(!Array.isArray(active)||new Set(active).size!==active.length||active.some(id=>!available.some(e=>e.id===id)))fail('Select only distinct powered gravitic emitters');
 for(const [id,g] of Object.entries(byGenerator)){
  // Printed normal generator demand is already charged by the reactor.
  // A deficiency increases that demand, and the current per-extra-emitter cost.
  g.extraPower=g.online?state.graviticGenerators[id].powerLoss+Math.max(0,active.filter(e=>config.emitters[e].generatorId===id).length-g.capacity)*g.power:0;
 }
 return {turn,active:[...active],byGenerator,totalPower:Object.values(byGenerator).reduce((n,g)=>n+g.extraPower,0)};
}
export function graviticEmitterOnline(config,state,power,id,turn,dead=[],deactivated=[]){
 const e=config?.emitters[id],g=e&&config.generators[e.generatorId],plan=state?.graviticPower;
 return !!(e&&g&&plan?.turn===turn&&power?.turn===turn&&!power.reactorShutdown&&plan.active.includes(id)&&!dead.includes(id)&&!dead.includes(g.id)&&!deactivated.includes(g.id));
}
export function commitShieldProjectors(config,state,power,{turn,orders={},source,targets,dead=[]}){
 if(!obj(orders))fail('Invalid projector orders');
 const projectors=Object.values(config?.emitters??{}).filter(e=>e.projector);
 if(!projectors.length){if(Object.keys(orders).length)fail('No shield projectors installed');return state;}
 if(state?.projectorOrders?.turn===turn)fail('Shield projectors already committed');
 const selected={};
 for(const [id,choice] of Object.entries(orders)){
  const e=projectors.find(x=>x.id===id),group=Array.isArray(choice),ids=group?choice:[choice],members=ids.map(targetId=>targets.find(x=>x.id===targetId));
  if(!e||!graviticEmitterOnline(config,state,power,id,turn,dead,power?.deactivated??[])||!ids.length||ids.length>6||new Set(ids).size!==ids.length||members.some(t=>!t||t.id===source.id||t.owner_id!==source.owner_id||t.withdrawn||t.enormous===true||t.public_state?.hullClass==='enormous'||t.public_state?.condition?.shipDestroyed||t.private_state?.trial?.condition?.damage?.shipDestroyed||t.status&&t.status!=='deployed')||group&&members.some(t=>t.kind!=='shuttle'||t.q!==members[0].q||t.r!==members[0].r))fail('Invalid shield projector assignment');
  selected[id]=group?[...ids]:choice;
 }
 return {...state,projectorOrders:{turn,targets:selected}};
}
// Current geometry is injected from the canonical hex / arc engine. Only a
// single strongest live projector applies, and no projector grants a shield.
export function strongestShieldProjection(target,sources,turn,{configFor,trialFor,live,range,arc,units=[],terrain='normal-space'}){
 let best={strength:0,absorption:0};
 if(!target||target.enormous===true||target.public_state?.hullClass==='enormous'||target.withdrawn)return best;
 for(const source of sources){
  if(source.id===target.id||source.owner_id!==target.owner_id||!live(source)||range(source,target)>5)continue;
  const c=configFor(source),t=trialFor(source),a=t?.advancedSystems,p=t?.powerAllocation;
  if(!c||a?.projectorOrders?.turn!==turn)continue;
  const dead=t.condition?.destroyedSystems??[];
  for(const [id,choice] of Object.entries(a.projectorOrders.targets)){
   const group=Array.isArray(choice),ids=group?choice:[choice],e=c.emitters[id],s=a.shields?.[id];
   if(group&&units.some(u=>ids.includes(u.id)&&u.kind==='shuttle'&&u.status==='deployed'&&u.owner_id===target.owner_id&&(u.q!==target.q||u.r!==target.r)))continue;
   if(!ids.includes(target.id)||!e?.projector||!s||!graviticEmitterOnline(c,a,p,id,turn,dead,p?.deactivated??[])||!arc(source,target,e.arc))continue;
   const strength=Math.max(0,e.factor-(s.criticalLoss??0)-(terrain==='nebula'?1:0)),absorption=s.absorptionDisabled?0:strength;
   if(strength>best.strength||strength===best.strength&&absorption>best.absorption)best={strength,absorption};
  }
 }
 return best;
}
export function enhanceShieldSnapshot(shields,projection){
 if(!projection?.strength)return shields;
 return shields.map(s=>s.strength>0?{...s,strength:s.strength+projection.strength,absorptionStrength:s.absorptionDisabled?0:s.strength+projection.absorption}:s);
}

// A committed projector's target, and even its local emitter going offline,
// are not visible to opponents until the simultaneous EW announcement.
export function concealUnannouncedProjectorOrders(unit,viewerId,ewRevealed){
 const t=unit?.private_state?.trial,a=t?.advancedSystems;
 if(ewRevealed||unit.owner_id===viewerId||!a?.projectorOrders)return unit;
 return {...unit,private_state:{...unit.private_state,trial:{...t,advancedSystems:{...a,projectorOrders:null}}}};
}
