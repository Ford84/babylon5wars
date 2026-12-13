import {isBlackHole} from './terrain-models.mjs';
import {solidTerrainAt,resolveSurfaceEntry,crashSurvival,resolveDebrisImpact} from './terrain-physical.mjs';
import {terrainUnitProfile} from './terrain-unit-profile.mjs';
import {fighterOperationalStats} from './fighter-support.mjs';
import {shuttleEffectiveThrust} from './breaching-pod-catalog.mjs';
import {eligibleFighterSlots,fighterFlightData} from './centauri-combat-data.mjs';
import {shuttleBoxes} from './flyer-shuttle.mjs';
import {environmentalResistance} from './terrain-hazards.mjs';
import {applyTerrainShipDamage,applyTerrainSmallCraftDamage} from './terrain-hazard-damage.mjs';
import {SHUTTLE} from './small-craft-state.mjs';
const record=(s,type,details)=>s.journal.push({type,turn:s.turn,phase:s.phase,...details});
const small=u=>['fighter-flight','shuttle'].includes(u.kind);
const profile=terrainUnitProfile;
export function crashTerrainUnit(s,u,speed,die,objectId,{singularity=false}={}){
 const percentile=singularity?null:(die(10)-1)*10+die(10),survival=singularity?0:crashSurvival(speed,percentile);
 if(u.kind==='fighter-flight'){const d=fighterFlightData(u.flightType);for(const f of u.fighters){f.destroyed=true;f.damage=d.structureBoxes;f.lastDamagedTurn=s.turn;}u.status='destroyed';}
 else if(u.kind==='shuttle'){u.status='destroyed';u.damage=shuttleBoxes(u);}
 else u.private_state.trial.condition.damage.shipDestroyed=true;
 if(u.movement)u.movement.remaining=0;const m=u.private_state?.trial?.movement?.state;if(m)m.remaining=0;
 record(s,'terrain_surface_crash',{shipId:u.id,objectId,speed,percentile,crewSurvivalPercent:survival,...(singularity?{singularity:true}:{})});return {crashed:true,landed:false,survival};
}
export function resolveTerrainSurface(s,u,die,{forced=false}={}){
 if(u.terrainLanded)return null;const body=solidTerrainAt(s.scenario,u);if(!body)return null;
 if(isBlackHole(body)||body.kind==='black-hole')return crashTerrainUnit(s,u,Math.abs(u.speed??0),die,body.id,{singularity:true});
 const p=profile(u),nebula=s.scenario?.terrainType==='nebula'&&!environmentalResistance(p),capacity=u.kind==='fighter-flight'?fighterOperationalStats(u).freeThrust:u.kind==='shuttle'?shuttleEffectiveThrust(u,SHUTTLE.thrust):0;
 const atmosphericCapable=p?.atmosphericCapable!==false&&p?.specialRules?.atmosphericCapable!==false,atmosphere=(s.scenario?.terrainHazards??[]).some(h=>h.type==='atmosphere'&&(h.bodyId===body.id||h.hexes.some(x=>x.q===u.q&&x.r===u.r)));
 const speed=Math.abs(u.speed??0),result=resolveSurfaceEntry({speed,unspentThrust:Math.max(0,capacity-(nebula?1:0)-(u.movement?.spent??0)),smallCraft:small(u),atmosphere,atmosphericCapable,forced});
 if(result.crashed)return crashTerrainUnit(s,u,speed,die,body.id);
 u.terrainLanded={objectId:body.id,turn:s.turn};u.speed=0;u.jinking=0;u.movement.remaining=0;u.movement.spent+=result.thrustSpent;if(u.kind==='fighter-flight')u.thrustUsed=u.movement.spent;
 record(s,'terrain_surface_landed',{shipId:u.id,objectId:body.id,thrustSpent:result.thrustSpent,q:u.q,r:u.r});return result;
}
export function applyDebrisEntry(s,unit,hazard,incoming,die){
 const p=profile(unit),isSmall=small(unit),speed=Math.abs(unit.speed??0),defence=p?.defence?.[incoming]??p?.defence?.[['forward','aft'].includes(incoming)?'forward':'port']??0;
 const slots=unit.kind==='fighter-flight'?eligibleFighterSlots(unit):[null],results=[];
 for(const slot of slots){
  const roll=die(20),damageRoll=die(isSmall?6:10),impact=resolveDebrisImpact({strength:hazard.strength,defence,speed,roll,damageRoll,smallCraft:isSmall,agile:!isSmall&&p?.agile===true});
  const applied=impact.hit?(isSmall?applyTerrainSmallCraftDamage({unit,damage:impact.damage,direction:incoming,die,turn:s.turn,slot}):applyTerrainShipDamage({ship:unit,damage:impact.damage,incoming,die})):{trace:[]};
  results.push({slot,roll,damageRoll,...impact,trace:applied.trace});if(unit.private_state?.trial?.condition?.damage?.shipDestroyed)break;
 }record(s,'terrain_debris_impact',{shipId:unit.id,hazardId:hazard.id,q:unit.q,r:unit.r,incoming,results});return results;
}

export function surfaceLaunchOptions(s,ownerId){
 return [...(s.fighterFlights??[]),...(s.shuttles??[])].filter(u=>u.owner_id===ownerId&&u.terrainLanded&&u.status==='deployed'&&(u.kind!=='fighter-flight'||eligibleFighterSlots(u).length>0)).map(u=>({id:u.id,label:u.label??u.id,q:u.q,r:u.r}));
}
export function launchSurfaceCraft(s,ownerId,ids=[]){
 if(!Array.isArray(ids)||new Set(ids).size!==ids.length)throw RangeError('Invalid surface launch selection');
 const allowed=new Set(surfaceLaunchOptions(s,ownerId).map(x=>x.id));
 if(ids.some(id=>!allowed.has(id)))throw RangeError('Choose your own landed craft');
 for(const u of [...(s.fighterFlights??[]),...(s.shuttles??[])].filter(u=>ids.includes(u.id))){
  delete u.terrainLanded;u.speed=0;u.jinking=0;u.motionFacing=u.facing;record(s,'terrain_surface_launch',{shipId:u.id,q:u.q,r:u.r});
 }
}
