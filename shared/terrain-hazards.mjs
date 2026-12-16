// Scenario-configurable environmental hazard rules.
// Source: Babylon 5 Wars 2E Rules Compendium, terrain rules (PDF pp. 200–202)
// and First One resistance (PDF p. 233).
import {isGlobalBlackHole} from './black-hole-battlefield.mjs';
import {atmosphereThickness,gravitySourceStrength,asteroidDamageSpeed,dustDamage,meteorEffectRoll,darkMatterPing,resistsEnvironment} from './first-one-environment.mjs';
import {isPlanetModel,moonModel,isBlackHole,PLANET_EDGES,hasAsteroidPlacement,asteroidFootprint,sameFootprint,hasContinentalDistance} from './terrain-models.mjs';
const fail=m=>{throw new RangeError(m);};
const int=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const HAZARD_TYPES=Object.freeze(['planet','moon','debris','atmosphere','gravity','asteroid','dust','nebula','meteor-swarm','electromagnetic-storm','dark-matter-cloud']);
export const TERRAIN_HAZARD_TYPES=HAZARD_TYPES;
const hex=h=>h&&int(h.q,-10000,10000)&&int(h.r,-10000,10000);
const resistant=resistsEnvironment;
export function validateTerrainHazards(input=[]){
 if(!Array.isArray(input)||input.length>128)fail('Invalid terrain hazard list');
 const ids=new Set();
 return input.map(h=>{
  if(!h||typeof h!=='object'||Array.isArray(h)||typeof h.id!=='string'||!h.id||h.id.length>80||ids.has(h.id)||!HAZARD_TYPES.includes(h.type))fail('Invalid terrain hazard');ids.add(h.id);
  if(h.planetDistance!==undefined&&!hasContinentalDistance(h))fail('Invalid continental planet distance');
  if(!Array.isArray(h.hexes)||(!h.hexes.length&&!hasContinentalDistance(h))||h.hexes.length>(isGlobalBlackHole(h)?10240:10000)||h.hexes.some(x=>!hex(x)))fail('Terrain hazard requires valid hexes');
  if(h.type==='moon'&&!moonModel(h.modelId)||h.type==='planet'&&!isPlanetModel(h.modelId)&&!isBlackHole(h))fail('Invalid planetary model');
  if(h.type==='planet'&&(!PLANET_EDGES.includes(h.boardEdge)||!int(h.curvature,0,2)))fail('Invalid planetary edge');
  if(h.type==='asteroid'&&hasAsteroidPlacement(h)&&!sameFootprint(h.hexes,asteroidFootprint(h)))fail('Individual asteroid hexes must match its footprint');
  if(h.type==='debris'&&!int(h.strength,1,20))fail('Invalid debris strength');
  if(h.type==='atmosphere'&&!int(h.thickness,1,20))fail('Invalid atmospheric thickness');
  if(h.bodyId!==undefined&&(!['atmosphere','gravity'].includes(h.type)||typeof h.bodyId!=='string'||!h.bodyId||h.bodyId.length>80))fail('Invalid planetary hazard linkage');
  if(h.type==='gravity'&&(!int(h.strength,1,20)||!(h.bodyId!==undefined||hex(h.source)||int(h.edge,0,5))))fail('Invalid gravity source');
  if(h.type==='gravity'&&h.physicalSource!==undefined&&typeof h.physicalSource!=='boolean')fail('Invalid gravity source setting');
  if(h.type==='meteor-swarm'&&h.classModifier!==undefined&&!int(h.classModifier,-10,10))fail('Invalid meteor-swarm modifier');
  if(h.type==='electromagnetic-storm'&&h.turns!==undefined&&(!Array.isArray(h.turns)||h.turns.some(t=>!int(t,1))))fail('Invalid storm schedule');
  return structuredClone(h);
 });
}
export function hexInHazard(hazard,position){return hazard.hexes.some(h=>h.q===position?.q&&h.r===position?.r);}
// Return one exposure per entered hex, preserving movement order and hazard
// declaration order. A unit already inside a zone is not re-triggered until it
// leaves and enters another covered hex.
export function terrainEntries(hazards,path){
 if(!Array.isArray(hazards)||!Array.isArray(path))fail('Invalid terrain movement path');
 const entries=[];
 for(let step=0;step<path.length;step++)for(const hazard of hazards)if(hexInHazard(hazard,path[step]))entries.push({hazardId:hazard.id,hazardType:hazard.type,step:step+1,q:path[step].q,r:path[step].r});
 return entries;
}
export function environmentalResistance(profile){return resistant(profile);}
export function resolveGravityPull({strength,profile}){
 if(!int(strength,1,20))fail('Invalid gravity strength');
 return {strength:gravitySourceStrength(strength,profile)};
}
export function resolveAtmospherePass({thickness,speed,profile,atmosphericCapable=true}){
 if(!int(thickness,1,20)||!int(speed)||typeof atmosphericCapable!=='boolean')fail('Invalid atmosphere pass');
 const effectiveThickness=atmosphereThickness(thickness,profile);
 return {effectiveThickness,speedAfter:Math.max(0,speed-effectiveThickness),damage:atmosphericCapable?0:speed*effectiveThickness,armourApplies:false};
}
export function resolveAsteroidImpact({speed,roll,profile}){
 if(!int(speed)||!int(roll,1,10))fail('Invalid asteroid impact');
 const effectiveSpeed=asteroidDamageSpeed(speed,profile);
 return {effectiveSpeed,damage:effectiveSpeed*roll,armourApplies:true,mode:'raking'};
}
export function resolveDustPass({speed,profile,smallCraft=false}){
 if(!int(speed))fail('Invalid dust pass');
 const raw=smallCraft?Math.max(0,speed-10)/3:speed/2;
 const damage=dustDamage(raw,profile);
 return {rawDamage:Math.floor(raw),damage,armourApplies:true,direction:'motion'};
}
export function resolveNebulaEffects(profile,{thrusterPenalty=1,jinkingPenalty=1,fireControlBonus=0,fireControlPenalty=0,weaponDamageDice=[],pulseHits=0,missileRange=0,defensiveIntercept=0,emWeapon=false,firstOneWeapon=false}={}){
 if(!int(thrusterPenalty)||!int(jinkingPenalty)||!int(fireControlBonus)||!int(fireControlPenalty)||!Array.isArray(weaponDamageDice)||weaponDamageDice.some(x=>!int(x,0))||!int(pulseHits)||!int(missileRange)||!int(defensiveIntercept))fail('Invalid nebula effect');
 const f1=resistant(profile), halves=n=>Math.trunc(n/2);
 return {thrusterPenalty:f1?0:thrusterPenalty,jinkingPenalty:f1?0:jinkingPenalty,fireControlBonus:halves(fireControlBonus),fireControlPenalty:fireControlPenalty*2,weaponDamageDice:weaponDamageDice.map(n=>Math.max(0,n-1)),pulseDamageLoss:pulseHits,missileRange:Math.floor(missileRange/2),defensiveIntercept:Math.max(0,defensiveIntercept-1),electromagneticWeaponFunctions:emWeapon?!!firstOneWeapon:true,ewAvailable:false};
}
const METEOR_HITS=Object.freeze({fighter:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1],shuttle:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1],medium:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,2],heavy_combat:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,2,2],capital:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,2,2,2],enormous:[0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,3]});
export function resolveMeteorSwarm({roll,size,speed,profile,otherModifiers=0,damageRoll=1,expertHelmsman=false,expertPilotSkill=0}){
 if(!int(roll,1,20)||!Object.hasOwn(METEOR_HITS,size)||!int(speed)||!Number.isSafeInteger(otherModifiers)||!int(damageRoll,1,10)||typeof expertHelmsman!=='boolean'||!int(expertPilotSkill))fail('Invalid meteor-swarm roll');
 const adjustedRoll=meteorEffectRoll(roll,profile,{otherModifiers:otherModifiers+(speed<=4?-1:speed>12?1:0)-Number(expertHelmsman)-Number(expertPilotSkill>=1)}),index=Math.max(1,Math.min(20,adjustedRoll))-1;
 const hits=METEOR_HITS[size][index];
 return {adjustedRoll,hits,damagePerHit:speed+damageRoll,damageRoll,armourApplies:true,mode:'standard'};
}
export function resolveDarkMatterPing(profile,{sensorRating,rangePerSensor=5,jammerLikeBenefit=false}={}){
 if(!int(sensorRating)||!Number.isFinite(rangePerSensor)||rangePerSensor<0)fail('Invalid dark-matter ping');
 return darkMatterPing(profile,{sensorRating,baseRangePerSensor:rangePerSensor,jammerLikeBenefit});
}
