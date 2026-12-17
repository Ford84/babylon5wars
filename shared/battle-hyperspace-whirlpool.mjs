import {forcedUnit,forcedUnitAvailable,forcedStep,clearForcedApproach,offerForcedJump} from './forced-jump-entry.mjs';
import {directionalHyperspaceAction,rapidsManoeuvreCost} from './battle-hyperspace-rapids.mjs';
import {resolveHyperspaceEntry} from './hyperspace-effect-stack.mjs';
import {shuttleBoxes} from './flyer-shuttle.mjs';
import {validateHyperspaceCraftTrial} from './hyperspace-craft-admission.mjs';
import {resolveCraftWhirlpool} from './hyperspace-craft-whirlpool.mjs';
import {activeSmallCraft} from './small-craft-state.mjs';
import {officerModifiers,officerState} from './officer-rules.mjs';
// Kitchen Sink §12.5.9/Table 14 pp261–262 and §12.5.14 p265.
// Server-owned single-map acceptance slice. Traveller choices and
// tethered units remain gated; mixed hyperspace contacts use the effect stack.
import {validateWhirlpool,whirlpoolRange,whirlpoolFlowDirection,whirlpoolStep,whirlpoolSingularity,whirlpoolThrustCost,rapidsManoeuvreWithFlow,waveformClass} from './hyperspace-hazards.mjs';
import {terrainUnitProfile} from './terrain-unit-profile.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
import {advanceHex,movementHeading} from './movement-rules.mjs';
import {applyTerrainShipDamage} from './terrain-hazard-damage.mjs';
import {scopedDice} from './dice.mjs';
const trial=u=>u.private_state.trial;
const same=(a,b)=>a.q===b.q&&a.r===b.r;
const alive=(s,u)=>!u.withdrawn&&!u.escaped&&!effectiveCondition(trial(u),s.turn).shipDestroyed;
const record=(s,type,details)=>s.journal.push({turn:s.turn,phase:s.phase,type,...details});
const mod=n=>(n%6+6)%6;
const directionBetween=(a,b)=>Array.from({length:6},(_,d)=>d).find(d=>same(advanceHex(a,d),b));
const side=(facing,d)=>{const r=mod(d-facing);return r===0?'forward':r===3?'aft':r<=2?'port':'starboard';};
export function setupBattleWhirlpool(s,input){
 const w=validateWhirlpool(input),bounds=MAP_PRESETS[s.mapPreset];
 if(s.mapEnvironment!=='hyperspace'||s.passivePlayerId||s.scenario.terrainHazards?.length||s.ships.some(u=>trial(u).chameleon))throw new RangeError('Whirlpool requires a human-controlled hyperspace scenario without normal-space hazards');
 validateHyperspaceCraftTrial(s);
 if(!boardContains(bounds,w.centre)||s.ships.some(u=>same(u,w.centre)))throw new RangeError('Place the singularity on the map away from deployed ships');
 for(const u of s.ships){
  const h=terrainUnitProfile(u);waveformClass(h);
  if(!Number.isSafeInteger(h.pivotCost?.[1])||h.pivotCost[1]<=0||/travell?er/i.test(JSON.stringify(h.specialRules??{}))||/travell?er/i.test(String(h.driveType??h.jumpDriveType??'')))throw new RangeError('Unreviewed whirlpool pivot or Traveller drive');
 }
 s.scenario.hyperspaceWhirlpool=w;
 s.hyperspaceWhirlpoolState={preTurn:0,postTurn:0};
 for(const u of s.ships)trial(u).hyperspaceWhirlpool=structuredClone(w);
 for(const u of [...(s.shuttles??[]),...(s.fighterFlights??[])])u.hyperspaceWhirlpool=structuredClone(w);
}
export function activeWhirlpool(t,state){
 const w=t?.hyperspaceWhirlpool;if(!w)return null;
 const range=whirlpoolRange(state,w);if(range===0||range>50)return null;
 const flow=whirlpoolFlowDirection(state,w);
 return flow===undefined?null:{...w,range,flowDirection:flow};
}
export function whirlpoolManoeuvreCost(t,state,action,base){
 if(!base||action.type==='advance'||action.type==='extended-cancel')return base;
 const w=activeWhirlpool(t,state);if(!w)return base;
 const a=directionalHyperspaceAction(state,action);if(!a)return base;
 return whirlpoolThrustCost({base,range:w.range,withSpiral:rapidsManoeuvreWithFlow(state,a,w.flowDirection)});
}
// The source does not specify how simultaneous cost modifiers combine.
// Use the existing craft convention: whirlpool first (round), then rapids
// (round). All movement previews and authoritative commits use this order.
export function combinedHyperspaceManoeuvreCost(t,state,profile,action,base){
 return rapidsManoeuvreCost(t,state,profile,action,whirlpoolManoeuvreCost(t,state,action,base));
}
function sync(u,position){
 Object.assign(u,position);
 const m=trial(u).movement?.state;
 if(m)Object.assign(m,position);
}
function destroy(s,u){
 const t=trial(u);t.condition.damage.shipDestroyed=true;
 u.escapeResolved=true; // Table 14 forbids survivors.
 for(const f of s.fighterFlights??[])if(f.carrierId===u.id&&f.status==='aboard'){const h=terrainUnitProfile(f);for(const x of f.fighters)Object.assign(x,{damage:h.structureBoxes,destroyed:true,pilot:'killed'});f.status='destroyed';}
 for(const x of s.shuttles??[])if(x.carrierId===u.id&&x.status==='aboard'){x.status='destroyed';x.damage=shuttleBoxes(x);}
 if(t.movement?.state)t.movement.state.remaining=0;
}
export function resolveWhirlpoolEntry(s,u,from,die){
 const w=s.scenario?.hyperspaceWhirlpool;
 if(!w||!same(u,w.centre)||!alive(s,u))return null;
 const h=terrainUnitProfile(u),m=trial(u).movement?.state;
 const scoped=scopedDice(die,{actorId:u.owner_id,unitId:u.id,label:'Hyperspace Whirlpool'});
 const roll=scoped(20),bearing=directionBetween(from,w.centre)??movementHeading(m??u);
 const effect=whirlpoolSingularity({roll,size:waveformClass(h),speed:Math.abs(u.speed),profile:h,agile:h.agile===true,eliteHelmsman:officerModifiers(h,officerState(trial(u),h)).helmsman});
 const direction=side(u.facing,bearing),details={shipId:u.id,hazardId:w.id,roll,...effect,direction,from:{q:from.q,r:from.r},trace:[]};
 if(effect.outcome==='destroyed')destroy(s,u);
 else{
  if(effect.sideDamage)details.trace.push(...applyTerrainShipDamage({ship:u,damage:effect.sideDamage,incoming:direction,die:scoped}).trace);
  if(effect.primaryDamage&&alive(s,u))details.trace.push(...applyTerrainShipDamage({ship:u,damage:effect.primaryDamage,incoming:direction,die:scoped,forcedPrimary:true}).trace);
  if(!alive(s,u)){if(m)m.remaining=0;}
  else if(effect.outcome==='expelled'){u.withdrawn=true;u.whirlpoolExpelled=true;if(m)m.remaining=0;for(const x of [...(s.fighterFlights??[]),...(s.shuttles??[])])if(x.carrierId===u.id&&x.status==='aboard')x.status='escaped';}
  else if(effect.outcome==='ride-edge'){
   // The printed table specifies survival on the edge, but not an exit hex.
   // Retain the adjacent approach hex; movement already spent stays spent.
   sync(u,{q:from.q,r:from.r});
  }else if(effect.outcome==='flung'){
   const heading=scoped(6)-1,facing=scoped(6)-1,range=scoped(6)+1;
   let dest={...w.centre};for(let i=0;i<range;i++)dest=advanceHex(dest,heading);
   sync(u,{...dest,facing,speed:Math.abs(u.speed)});
   // Table does not specify spin direction. Use shortest relative rotation
   // (clockwise tie), preserving the independent thrown motion heading.
   const spin=mod(facing-heading)<=3?1:-1;
   if(m)Object.assign(m,{motionFacing:heading,pivotActive:true,pivotInProgress:true,pivotDirection:spin,pivotStartPair:spin===1?'forward-port':'forward-starboard',pivotTurn:s.turn,involuntaryWhirlpoolPivot:true,extendedTurn:null,remaining:0,started:true});
   if(!boardContains(MAP_PRESETS[s.mapPreset],u))u.withdrawn=true;
   Object.assign(details,{throwHeading:heading,throwFacing:facing,throwDistance:range,spin});
  }
 }
 if(s.operations&&!alive(s,u)){s.unitLocks??={};s.unitLocks[u.id]=true;}
 record(s,'hyperspace_whirlpool_singularity',{...details,to:{q:u.q,r:u.r},withdrawn:!!u.withdrawn,shipDestroyed:!alive(s,u)&&!u.withdrawn});
 return effect;
}
// Actual voluntary entries are checked one hex at a time. The result's
// movement ledger is authoritative; no extra remaining movement is granted.
export function resolveWhirlpoolMovement(s,u,from,die){
 if(!s.hyperspaceWhirlpoolState||same(u,from))return null;
 return u.private_state?.trial?resolveWhirlpoolEntry(s,u,from,die):resolveCraftWhirlpool(s,u,from,die);
}
export function resolveWhirlpoolDrift(s,stage,die){
 if(s.forcedJumpPending)return false;
 const state=s.hyperspaceWhirlpoolState,w=s.scenario?.hyperspaceWhirlpool;
 if(!state||!w)return true;
 const marker=stage==='before'?'preTurn':stage==='after'?'postTurn':null;
 if(!marker)throw new RangeError('Invalid whirlpool stage');
 if(state[marker]===s.turn)return true;
 const cursor=state.drift?.turn===s.turn&&state.drift.stage===stage?state.drift:(state.drift={turn:s.turn,stage,ids:[...s.ships.filter(u=>alive(s,u)),...activeSmallCraft(s)].map(u=>u.id),index:0});
 while(cursor.index<cursor.ids.length){
  const u=forcedUnit(s,cursor.ids[cursor.index++]);
  if(!forcedUnitAvailable(s,u)||whirlpoolRange(u,w)>50)continue;
  const from={q:u.q,r:u.r},to=whirlpoolStep(from,w.centre,{clockwise:w.clockwise,inward:stage==='after'}),isShip=!!u.private_state?.trial;
  if(same(from,to))continue;
  if(isShip)sync(u,to);else Object.assign(u,to);
  forcedStep(s,u,from);
  record(s,'hyperspace_whirlpool_drift',{shipId:u.id,hazardId:w.id,stage,from,to});
  if(!boardContains(MAP_PRESETS[s.mapPreset],u)){if(isShip)u.withdrawn=true;else u.status='escaped';continue;}
  const flightCount=s.fighterFlights?.length??0;
  resolveHyperspaceEntry(s,u,from,die);
  if(!same(u,to)||(s.fighterFlights?.length??0)!==flightCount){clearForcedApproach(s,u);continue;}
  if(same(to,w.centre))continue;
  if(offerForcedJump(s,u,from,{source:'whirlpool',continuation:'whirlpool-'+stage,remaining:0}))return false;
 }
 delete state.drift;state[marker]=s.turn;return true;
}
