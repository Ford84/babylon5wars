import {planetaryGravityTarget} from './terrain-models.mjs';
import {resolveTerrainSurface,crashTerrainUnit,applyDebrisEntry} from './terrain-surface.mjs';
import {terrainUnitProfile} from './terrain-unit-profile.mjs';
import {electromagneticStormEffects} from './first-one-environment.mjs';
import {facingDirections} from './weapon-targeting.mjs';
import {noteDarkMatterMovement} from './dark-matter-battle.mjs';
import {advanceHex,movementHeading} from './movement-rules.mjs';
import {hullProfile} from './vorchar.mjs';
import {resolveGravityPull,environmentalResistance} from './terrain-hazards.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {activeSmallCraft} from './small-craft-state.mjs';
import {MAP_PRESETS,boardContains,boardHexes} from './battle-setup.mjs';
import {replayBurstBeamHit,applyBurstJumpReset} from './burst-beam-resolution.mjs';
import {shieldSelectionForAttack} from './advanced-defences.mjs';
import {crewJumpDelay,crewQuality} from './crew-rules.mjs';
import {graviticShieldConfig} from './gravitic-shields.mjs';

const distance=(a,b)=>{const q=a.q-b.q,r=a.r-b.r;return (Math.abs(q)+Math.abs(r)+Math.abs(q+r))/2;};
const record=(s,type,details)=>s.journal.push({turn:s.turn,phase:s.phase,type,...details});
const alive=(ship,turn)=>!ship.withdrawn&&!ship.escaped&&!effectiveCondition(ship.private_state.trial,turn).shipDestroyed;
const STORM_SIDES=['forward','aft','port','starboard'];
const emShield=(hull,id)=>{const system=hull.scs.systems.find(x=>x.id===id);return system?.kind==='shield'&&!graviticShieldConfig(hull)&&!/gravitic|energy|shading/i.test(String(system.shieldType??system.displayName??''));};
function stormAttacksForHull(hull,die){return hull.class==='heavy_combat'?die(2):hull.class==='capital'?die(3):hull.class==='enormous'?die(6):1;}
function resolveStormSystemAttacks(s,ship,field,die){
 const t=ship.private_state.trial,hull=hullProfile(t.libraryId);let damage=t.condition.damage;
 if(environmentalResistance(hull))return [];
 const chartSides=STORM_SIDES.filter(side=>(hull.hitCharts?.[side]||hull.hitCharts?.primary)&&!damage.sectionsLost?.includes(side));
 if(!chartSides.length)return [];
 const count=stormAttacksForHull(hull,die),events=[];
 for(let attackNo=1;attackNo<=count;attackNo++){
  const side=chartSides[die(chartSides.length)-1];
  const attackers=Array.from({length:6},(_,direction)=>{const p=advanceHex(ship,direction);return {id:'terrain-storm-'+ship.id+'-'+attackNo+'-'+direction,kind:'ship',owner_id:'terrain',facing:0,...p};});
  const source=attackers.find(a=>{try{return facingDirections(a,ship).direction===side;}catch{return false;}});
  if(!source){events.push({attackNo,side,skipped:true,reason:'No valid bearing for storm side'});continue;}
  const shieldGeometry={attacker:source,target:ship,turn:s.turn,hull,range:1};
  const available=shieldSelectionForAttack(shieldGeometry),possible=available.shield?[available.shield]:available.choices??[];
  const stormState=t.terrainHazardEffects?.turn===s.turn?t.terrainHazardEffects:{};
  const shieldIds=possible.filter(x=>!x.absorptionDisabled&&!stormState.stormUsedShieldIds?.includes(x.id)&&emShield(hull,x.id)).sort((a,b)=>b.strength-a.strength||a.id.localeCompare(b.id));
  let selectedShield=null;
  for(const candidate of shieldIds){const selection=shieldSelectionForAttack({...shieldGeometry,selectedId:candidate.id});if(selection.shield){selectedShield=selection.shield;break;}}
  const id='storm-'+s.turn+'-'+ship.id+'-'+field.id+'-'+attackNo;
  const result=replayBurstBeamHit({source,target:ship,state:damage,attack:{id,targetId:ship.id,breakdown:selectedShield?{shield:selectedShield}:{}},turn:s.turn,journal:[],environmental:true,automaticDie:sides=>die(sides),avoidSystemIds:t.terrainHazardEffects?.turn===s.turn?t.terrainHazardEffects.stormHitSystems??[]:[],structureNoEffect:true,absorbWithEmShield:true,deactivationTurnOffset:0});
  if(!result.complete)throw new RangeError('Automatic electromagnetic storm hit did not resolve');
  if(result.result.shielded){t.terrainHazardEffects??={turn:s.turn};t.terrainHazardEffects.stormUsedShieldIds=[...new Set([...(t.terrainHazardEffects.turn===s.turn?t.terrainHazardEffects.stormUsedShieldIds??[]:[]),result.result.systemId])];}
  if(!result.result.shielded&&!result.result.skipped&&result.result.systemId){t.terrainHazardEffects??={turn:s.turn};t.terrainHazardEffects.stormHitSystems=[...new Set([...(t.terrainHazardEffects.turn===s.turn?t.terrainHazardEffects.stormHitSystems??[]:[]),result.result.systemId])];}
  damage=result.state;t.condition.damage=damage;
  if(result.result.kind==='jump-recharge-reset')t.jump={...(t.jump??{}),readyTurn:result.result.readyTurn};
  applyBurstJumpReset(t,s.turn);
  const event={attackNo,side,...result.result};events.push(event);
  record(s,'terrain_storm_system_attack',{shipId:ship.id,hazardId:field.id,...event});
 }
 return events;
}
export function resolveGravityAtTurnEnd(s,die=()=>5){
 const fields=(s.scenario?.terrainHazards??[]).filter(h=>h.type==='gravity');
 const map=MAP_PRESETS[s.mapPreset]??MAP_PRESETS.standard;
 const units=[...s.ships.filter(x=>alive(x,s.turn)),...activeSmallCraft(s)];
 for(const unit of units)for(const field of fields)if(!unit.terrainLanded&&(unit.private_state?.trial?!unit.private_state.trial.condition.damage.shipDestroyed:unit.status==='deployed')&&field.hexes.some(p=>p.q===unit.q&&p.r===unit.r)){
  const isShip=unit.kind!=='fighter-flight'&&unit.kind!=='shuttle',profile=terrainUnitProfile(unit),effect=resolveGravityPull({strength:field.strength,profile}),from={q:unit.q,r:unit.r};let moved=0;
  const body=field.bodyId&&(s.scenario?.terrainHazards??[]).find(h=>h.id===field.bodyId&&['planet','moon'].includes(h.type));
  // Fail closed if an attached body no longer exists in a legacy snapshot.
  if(field.bodyId&&!body)continue;
  const target=body?planetaryGravityTarget(map,body):field.source?{source:field.source}:{edgeCells:[...boardHexes(map)].filter(p=>!boardContains(map,advanceHex(p,field.edge)))};
  const edgeCells=target.edgeCells??[];
  const toTarget=p=>target.source?distance(p,target.source):edgeCells.length?Math.min(...edgeCells.map(e=>distance(p,e))):Infinity;
  while(moved<effect.strength&&toTarget(unit)>0){
   const candidates=Array.from({length:6},(_,direction)=>({direction,...advanceHex(unit,direction)})).filter(p=>toTarget(p)<toTarget(unit));
   if(!candidates.length)break;
   const facing=unit.facing??unit.direction??0,heading=isShip?movementHeading({facing,motionFacing:unit.private_state.trial.movement?.state?.motionFacing??facing,speed:unit.speed}):movementHeading(unit);
   candidates.sort((a,b)=>Number(b.direction===heading)-Number(a.direction===heading)||Number(b.direction===facing)-Number(a.direction===facing)||a.direction-b.direction);
   unit.q=candidates[0].q;unit.r=candidates[0].r;moved++;
   if(isShip&&unit.private_state.trial.movement?.state)Object.assign(unit.private_state.trial.movement.state,{q:unit.q,r:unit.r});
   if(resolveTerrainSurface(s,unit,die,{forced:true}))break;
   if(!body&&field.source&&field.physicalSource===true&&unit.q===field.source.q&&unit.r===field.source.r){crashTerrainUnit(s,unit,Math.abs(unit.speed??0),die,field.id);break;}
   const relative=((candidates[0].direction-(unit.facing??0))%6+6)%6,incoming=relative===0?'forward':relative===3?'aft':relative<=2?'port':'starboard';for(const hazard of s.scenario?.terrainHazards??[])if(hazard.type==='debris'&&hazard.hexes.some(p=>p.q===unit.q&&p.r===unit.r))applyDebrisEntry(s,unit,hazard,incoming,die);
   if(unit.private_state?.trial?.condition?.damage?.shipDestroyed||unit.status==='destroyed')break;
  }
  if(moved)noteDarkMatterMovement(s,unit,from,unit);
  if(moved)record(s,'terrain_gravity_moved',{shipId:unit.id,hazardId:field.id,from,to:{q:unit.q,r:unit.r},strength:effect.strength,...(body?{bodyId:body.id,...(target.source?{source:target.source}:{boardEdge:body.boardEdge})}:field.source?{source:field.source}:{edge:field.edge}),firstOneResistance:environmentalResistance(profile)});
 }
}
export function resolveElectromagneticStorms(s,die){
 const fields=(s.scenario?.terrainHazards??[]).filter(h=>h.type==='electromagnetic-storm'&&(!h.turns||h.turns.includes(s.turn)));
 const affected=[];
 for(const ship of s.ships)if(ship.private_state?.trial?.terrainHazardEffects?.turn!==s.turn)delete ship.private_state.trial.terrainHazardEffects;
 for(const unit of [...(s.fighterFlights??[]),...(s.shuttles??[])])if(unit.terrainHazardEffects?.turn!==s.turn)delete unit.terrainHazardEffects;
 for(const ship of s.ships.filter(x=>alive(x,s.turn)))for(const field of fields)if(field.hexes.some(p=>p.q===ship.q&&p.r===ship.r)){
  const trial=ship.private_state.trial,hull=hullProfile(trial.libraryId),immune=environmentalResistance(hull),adjust=roll=>Math.max(0,electromagneticStormEffects(hull,{effectRoll:roll}).effectRoll),sensors=adjust(die(6)),initiative=adjust(die(6)+die(6)),powerRoll=immune?null:die(6),limit=hull.class==='medium'?3:hull.class==='enormous'?5:4,powerLoss=powerRoll!==null&&powerRoll<=limit?powerRoll:0;
  const previousEffects=trial.terrainHazardEffects?.turn===s.turn?trial.terrainHazardEffects:{};
  trial.terrainHazardEffects={...previousEffects,turn:s.turn,sensorLoss:(previousEffects.sensorLoss??0)+sensors,initiativeLoss:(previousEffects.initiativeLoss??0)+initiative,powerLoss:(previousEffects.powerLoss??0)+powerLoss};
  if(trial.initiative?.turn===s.turn){trial.initiative.total-=initiative;trial.initiative.environmentalLoss=(trial.initiative.environmentalLoss??0)+initiative;}
  record(s,'terrain_storm_resolved',{shipId:ship.id,hazardId:field.id,sensorLoss:sensors,initiativeLoss:initiative,...(powerRoll===null?{powerImmune:true}:{powerRoll,powerThreshold:limit,powerLoss}),powerLossApplied:powerLoss>0,firstOneResistance:immune});
  const systemAttacks=resolveStormSystemAttacks(s,ship,field,die);
  if(systemAttacks.length)record(s,'terrain_storm_attacks_resolved',{shipId:ship.id,hazardId:field.id,attacks:systemAttacks});
  affected.push(ship.id);
 }
 for(const unit of activeSmallCraft(s))for(const field of fields)if(field.hexes.some(p=>p.q===unit.q&&p.r===unit.r)){
  const profile=terrainUnitProfile(unit),adjust=roll=>Math.max(0,electromagneticStormEffects(profile,{effectRoll:roll}).effectRoll),printed=profile.offensiveBonus??0,loss=adjust(die(3)),initiative=adjust(die(6)+die(6)),current=unit.terrainHazardEffects?.turn===s.turn?unit.terrainHazardEffects:{};
  unit.terrainHazardEffects={turn:s.turn,offensiveLoss:Math.min(Math.max(0,printed-Math.ceil(printed/2)),(current.offensiveLoss??0)+loss),initiativeLoss:(current.initiativeLoss??0)+initiative};
  if(unit.initiative?.turn===s.turn){unit.initiative.total-=initiative;unit.initiative.environmentalLoss=(unit.initiative.environmentalLoss??0)+initiative;}
  record(s,'terrain_storm_resolved',{shipId:unit.id,hazardId:field.id,offensiveLoss:loss,initiativeLoss:initiative,firstOneResistance:environmentalResistance(profile)});
  affected.push(unit.id);
 }
 const initiativeAlreadyRolled=[...s.ships,...(s.fighterFlights??[]),...(s.shuttles??[])].some(x=>(x.private_state?.trial?.initiative??x.initiative)?.turn===s.turn);
 if(affected.length&&initiativeAlreadyRolled){
  const all=[...s.ships,...(s.fighterFlights??[]),...(s.shuttles??[])],byId=new Map(all.map(x=>[x.id,x]));
  const previous=s.operations?(s.unitMoveOrder??[]):(s.journal.filter(x=>x.type==='initiative_order').at(-1)?.shipIds??[]);
  const index=new Map(previous.map((id,i)=>[id,i]));
  const ordered=[...previous].sort((a,b)=>{
   const get=x=>byId.get(x)?.private_state?.trial?.initiative??byId.get(x)?.initiative??{};
   return (get(a).total??0)-(get(b).total??0)||(index.get(a)??0)-(index.get(b)??0);
  });
  if(s.operations)s.unitMoveOrder=ordered;
  s.moveOrder=ordered.map(id=>byId.get(id)?.owner_id).filter(Boolean);
  record(s,'terrain_storm_initiative_order',{unitIds:ordered,affectedShipIds:affected});
 }
 return affected;
}
