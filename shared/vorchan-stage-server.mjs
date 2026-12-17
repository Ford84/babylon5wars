import {isShadowOutpost,outpostPivot} from './shadow-outpost.mjs';
import {activeWhirlpool,combinedHyperspaceManoeuvreCost} from './battle-hyperspace-whirlpool.mjs';
import {activeRapids} from './battle-hyperspace-rapids.mjs';
import {hasBioDrives,assignBioDirections,bioDirectionGroups} from './shadow-stage1.mjs';
import {isCapacitorHull} from './vorlon-power.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {isStarbase} from './starbase-rules.mjs';
import {isOrbitalSatellite} from './orbital-satellite.mjs';
import {isLightCombatVessel} from './lcv-rules.mjs';
import {boardContains} from './battle-setup.mjs';
import {crewTurnDelay} from './crew-rules.mjs';
import {movementHull} from './battle-tractors.mjs';
import {currentThrusterRating} from './hyperspace-currents.mjs';
import {applyAdvancedTurn,applyAgileOrientation} from './advanced-movement.mjs';
import {thrusterGroups} from './manoeuvre-thrusters.mjs';
import {hullProfile,hullThrusters} from './vorchar.mjs';
// Strict server-side staged Vorchan movement adapter. Player submits intent,
// never turn cost, turn delay, or thrust limits.
import {pivotStart,pivotHalt,rollStart,rollHalt,orientationAtMovementStart} from './orientation-stage.mjs';
import {adjustTurnDelay} from './speed-integration.mjs';
import {newStagedMovement,stagedMove,turnCostAtSpeed,vorchanTurnDelayAtSpeed,turnChartDivisor} from './staged-movement.mjs';
import {assertVorchanMovementDamageConsistent} from './vorchan-movement-damage.mjs';
import {vorchanPowerBudget} from './vorchan-power-economy.mjs';
import {effectiveThrusterRating,overthrustChecksForTurn,manoeuvreIncrementalEngineCost} from './thruster-criticals.mjs';
import {validateManoeuvreThrusters} from './manoeuvre-thrusters.mjs';
import {createThrusterLedger,allocateThrusterThrust} from './thruster-ledger.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from './vorchan-trial-library.mjs';
import {VORCHAN_THRUSTER_RATINGS} from './vorchan-scs-identification.mjs';
export {VORCHAN_THRUSTER_RATINGS};
export function applyVorchanStage({ship,privateState,action,turn,otherShips=[],mapBounds={columns:20,rows:32},allowExit=false}){
 if(!Number.isInteger(turn)||turn<1)throw new RangeError('Invalid battle turn');
 const trial=privateState?.trial;
 if(!trial||!hullProfile(trial.libraryId))throw new RangeError('Not a Vorchan trial ship');
 const hull=movementHull(trial),ratings=hullThrusters(trial.libraryId);
 if(trial.shadowTelepathControl?.turn===turn&&trial.shadowTelepathControl.straightLineOnly&&action?.type!=='advance')throw new RangeError('Vorlon telepath must maintain straight-line movement');
 const psi=trial.condition?.damage?.shadowTelepathy;if(psi?.turn===turn&&psi.haltRotation&&/pivot|roll/.test(action?.type??''))throw new RangeError('Telepathic lock halts rolls and pivots');
 if(isShadowOutpost(hull))return applyOutpostStage({ship,privateState,trial,action,turn});
 const bio=hasBioDrives(hull),requestedDirections=action?.bioDriveDirections??{};
 if(action&&Object.hasOwn(action,'bioDriveDirections')){if(!bio)throw new RangeError('Bio-Drive directions unavailable');action={...action};delete action.bioDriveDirections;}
 if(bio&&action?.type?.startsWith('extended-'))throw new RangeError('Shadow extended turn routing pending');
 if(isStarbase(hull))throw new RangeError('Base is stationary and cannot manoeuvre');
 if(isOrbitalSatellite(hull))throw new RangeError('Orbital satellite is immobile; use the combat pivot phase');
 if(!action||typeof action!=='object'||Array.isArray(action)||!['speed','advance','turn','slide','pivot-start','pivot-halt','roll-start','roll-halt','extended-start','extended-complete','extended-cancel','agile-pivot','agile-roll'].includes(action.type))throw new RangeError('Invalid staged action');
 if(Object.keys(action).some(k=>!({'agile-pivot':['type','direction','steps','thrusterPair','thrusters'],'agile-roll':['type','thrusters'],speed:['type','change','purchasedThrust','thrusters'],advance:['type','hexes'],turn:['type','direction','thrusters','shortenBy','steps','retainPivot'],slide:['type','direction','thrusters'], 'pivot-start':['type','direction','thrusterPair','oddTo','thrusters'], 'pivot-halt':['type','thrusterPair','oddTo','thrusters'], 'roll-start':['type','thrusters'], 'roll-halt':['type','thrusters'], 'extended-start':['type','direction','initialThrust','thrusters'], 'extended-complete':['type','shortenBy','thrusters'], 'extended-cancel':['type','thrusters']}[action.type].includes(k))))throw new RangeError('Client cannot supply movement costs or limits');
 if(trial.grappleAttached||hull.grappleCanManoeuvre===false&&action.type!=='advance')throw new RangeError('Grappling claws prohibit this manoeuvre');
 if(hull.pivotCost===null&&['pivot-start','pivot-halt','agile-pivot'].includes(action.type))throw new RangeError('Hull cannot pivot');
 if(hull.rollCost===null&&['roll-start','roll-halt','agile-roll'].includes(action.type))throw new RangeError('Hull cannot roll');
 const previous=trial.movement?.turn===turn-1?trial.movement.state:null;
 const base=newStagedMovement({q:ship.q,r:ship.r,facing:ship.facing,speed:ship.speed,version:0});
 const carried=previous?orientationAtMovementStart({...previous,turn:turn-1},turn):null;
 const old=trial.movement?.turn===turn?trial.movement.state:carried?{...base,...carried,remaining:Math.abs(ship.speed),moved:0,thrustSpent:0,started:false,normalSinceSlide:true,slideDirection:null,history:[],version:0}:base;
 if(old.q!==ship.q||old.r!==ship.r||(trial.movement?.turn===turn&&old.facing!==ship.facing)||old.speed!==ship.speed)throw new RangeError('Movement state out of sync');
 if(old.extendedTurn&&action.type!=='extended-complete'&&action.type!=='extended-cancel'&&action.type!=='advance')throw new RangeError('Extended turn must be completed before manoeuvring');
 if(old.extendedTurn&&action.type==='advance'&&old.extendedTurn.startedTurn!==turn)throw new RangeError('Complete extended turn before moving next turn');
 const purchased=trial.movement?.turn===turn?trial.movement.purchasedThrust:(trial.powerAllocation?.turn===turn?trial.powerAllocation.purchasedThrust:0);
 let nextPurchase=purchased,moveAction=action;
 if(action.type==='speed'){
  if(!Number.isInteger(action.purchasedThrust)||action.purchasedThrust<0)throw new RangeError('Invalid purchased thrust');
  if(action.purchasedThrust>0&&trial.powerAllocation?.turn!==turn)throw new RangeError('Additional thrust must be purchased in the pre-turn power phase');
  if(trial.powerAllocation?.turn===turn&&action.purchasedThrust!==trial.powerAllocation.purchasedThrust)throw new RangeError('Thrust purchase must match committed power allocation');
  nextPurchase=action.purchasedThrust;
  moveAction={type:'speed',change:action.change};
 }
 if(hull.tractorTowing&&action.type.startsWith('extended-'))throw new RangeError('Extended turns while towing require adjudication');
 if(action.type==='slide'){
  if(Math.abs(old.speed)<1)throw new RangeError('Stationary ship cannot slide');
  moveAction={type:'slide',direction:action.direction,cost:Math.ceil(Math.abs(old.speed)/5)*(hull.tractorTowing?2:1)};
 }
 if(action.type==='turn'||action.type==='extended-start'){
  const speed=Math.abs(old.speed);
  const delay=crewTurnDelay(vorchanTurnDelayAtSpeed(old.speed,hull.turnDelay,turnChartDivisor(hull,'turnDelay',3)),old.speed,hull);
  if(action.shortenBy!==undefined&&(!Number.isInteger(action.shortenBy)||action.shortenBy<0||action.shortenBy>Math.max(0,delay-1)))throw new RangeError('Invalid turn shortening');
  if(action.type==='turn')moveAction={type:'turn',direction:action.direction,cost:turnCostAtSpeed(old.speed,hull.turnCost,turnChartDivisor(hull,'turnCost',2))*(hull.agile&&old.pivotActive?1:action.steps||1),delay,shortenBy:action.shortenBy??0};
 }
 if(hull.agile&&['pivot-start','pivot-halt','roll-start','roll-halt'].includes(action.type)&&!(action.type==='pivot-halt'&&trial.movement?.state?.involuntaryWhirlpoolPivot))throw new RangeError('Agile ships use immediate pivot and roll manoeuvres');
 if(action.retainPivot!==undefined&&(typeof action.retainPivot!=='boolean'||action.retainPivot&&!hull.graviticDrive))throw new RangeError('Retaining pivot requires gravitic drive');
 if(!hull.agile&&(action.steps!==undefined||action.type.startsWith('agile-')))throw new RangeError('Agile manoeuvre unavailable');
 const committed=trial.powerAllocation?.turn===turn?trial.powerAllocation:null;
 if(!committed&&nextPurchase>0)throw new RangeError('Uncommitted thrust purchase prohibited');
 if(committed&&nextPurchase!==committed.purchasedThrust)throw new RangeError('Thrust purchase must match committed power allocation');
 // Capacitor ships settle purchased thrust once, before movement. Do not
 // route them through the conventional reactor budget or debit them again.
 let power;
 if(bio){
  if(nextPurchase)throw new RangeError('Bio-Drive purchased thrust unresolved');
  const c=effectiveCondition(trial,turn);power={availableThrust:c.freeThrust,engineDestroyed:c.shipDestroyed||c.commandDisabled||c.powerOff};
 }else if(isCapacitorHull(hull)){
  const paid=trial.vorlonPower?.payments?.['movement-thrust'];
  if(!committed||trial.vorlonPower?.turn!==turn||!trial.vorlonPower.recharged||paid?.purpose!=='thrust'||paid.cost!==committed.thrustPower)throw new RangeError('Missing settled capacitor movement allocation');
  const c=effectiveCondition(trial,turn),engineUnavailable=c.commandDisabled||c.shipDestroyed||c.engineShort==='off'||c.destroyedSystems.includes(hull.scs.systems.find(s=>s.kind==='engine')?.id);
  power={availableThrust:engineUnavailable?0:c.freeThrust+nextPurchase,engineDestroyed:engineUnavailable};
 }else power=vorchanPowerBudget({trial,turn,deactivated:committed?.deactivated??[],purchasedThrust:nextPurchase,extraEWPower:committed?.ewPower??0});
 const rapids=activeRapids(trial,old,hull),whirlpool=activeWhirlpool(trial,old);
 if(old.involuntaryWhirlpoolPivot&&old.pivotInProgress&&!['advance','pivot-halt'].includes(action.type))throw new RangeError('Halt the involuntary whirlpool pivot first');
 // Calculate nominal geometry first; enforce adjusted physical budget below.
 const limits={availableThrust:(rapids||whirlpool)&&action.type!=='advance'&&action.type!=='extended-cancel'?Number.MAX_SAFE_INTEGER:power.availableThrust,accelCost:hull.accelerationCost,decelCost:hull.decelerationCost};
 if(power.engineDestroyed&&action.type!=='advance'&&action.type!=='extended-cancel')throw new RangeError('Destroyed engine cannot manoeuvre');
 if(trial.condition&&committed?.reactorShutdown&&action.type!=='advance'&&action.type!=='extended-cancel')throw new RangeError('Reactor shutdown permits only inertial movement');
 let next;
 if(action.type==='extended-cancel'){
  const ext=old.extendedTurn;
  if(!ext||ext.startedTurn!==turn-1||old.moved!==0||old.thrustSpent!==0)throw new RangeError('No extended turn requiring cancellation');
  const nominalNeeded=ext.totalCost-ext.initialThrust,needed=combinedHyperspaceManoeuvreCost(trial,old,hull,{type:'extended-complete'},nominalNeeded);
  const damage=trial.thrusterCriticalEffects??{};
  const dead=new Set(trial.destroyedSystems??[]);
  const groups=thrusterGroups(trial.libraryId),mainIds=old.speed<0?groups.forward:groups.aft,sideIds=groups[(old.speed<0?-ext.direction:ext.direction)===1?'port':'starboard'];
  const rating=id=>dead.has(id)?0:Math.max(0,currentThrusterRating(effectiveThrusterRating(ratings[id],damage[id]),trial,turn)-(trial.terrainNebulaTurn===turn?1:0));
  const side=sideIds.reduce((n,id)=>n+rating(id)*2,0);
  const main=mainIds.reduce((n,id)=>n+rating(id)*2,0);
  const physicalMaximum=isLightCombatVessel(hull)?limits.availableThrust:Math.min(side,Math.ceil(needed/2)) + Math.min(main,Math.ceil(needed/2));
  if(!power.engineDestroyed&&needed<=limits.availableThrust&&physicalMaximum>=needed)throw new RangeError('Voluntary extended-turn cancellation prohibited');
  next={...old,extendedTurn:null,started:true,version:old.version+1,history:[...old.history,{type:'extended-cancel',reason:'verified physical thrust shortfall',forfeitedThrust:ext.initialThrust}]};
 }else if(action.type==='extended-start'){
  if(old.started||old.extendedTurn||old.turnDelayRemaining>0||old.rollInProgress||old.pivotInProgress||old.pivotActive||![-1,1].includes(action.direction))throw new RangeError('Extended turn prohibited');
  const cost=turnCostAtSpeed(old.speed,hull.turnCost,turnChartDivisor(hull,'turnCost',2));
  if(cost<2)throw new RangeError('Extended turn requires at least two thrust');
  if(!Number.isInteger(action.initialThrust)||action.initialThrust<Math.ceil(cost/4)||action.initialThrust>=cost)throw new RangeError('Extended turn requires at least 25% and less than full turn cost');
  if(old.thrustSpent+action.initialThrust>limits.availableThrust)throw new RangeError('Insufficient thrust');
  next={...old,extendedTurn:{direction:action.direction,totalCost:cost,initialThrust:action.initialThrust,startedTurn:turn},thrustSpent:old.thrustSpent+action.initialThrust,started:true,version:old.version+1,history:[...old.history,{type:'extended-start',direction:action.direction,spent:action.initialThrust}]};
 }else if(action.type==='extended-complete'){
  const ext=old.extendedTurn;
  if(!ext||ext.startedTurn!==turn-1||old.moved!==0||old.thrustSpent!==0)throw new RangeError('Extended turn must complete at start of following movement turn');
  const delay=crewTurnDelay(vorchanTurnDelayAtSpeed(old.speed,hull.turnDelay,turnChartDivisor(hull,'turnDelay',3)),old.speed,hull);
  const shortenBy=action.shortenBy??0;
  if(!Number.isInteger(shortenBy)||shortenBy<0||shortenBy>Math.max(0,delay-1))throw new RangeError('Invalid extended turn shortening');
  const cost=ext.totalCost-ext.initialThrust+shortenBy;
  if(cost>limits.availableThrust)throw new RangeError('Insufficient thrust to complete extended turn; use forced cancellation if physically impossible');
  next={...old,facing:(old.facing+ext.direction+6)%6,motionFacing:(old.facing+ext.direction+6)%6,turnDelayRemaining:delay-shortenBy,turnDelayOriginal:delay-shortenBy,hexesSinceTurn:0,extendedTurn:null,thrustSpent:cost,started:true,version:old.version+1,history:[...old.history,{type:'extended-complete',direction:ext.direction,spent:cost,shortenBy}]};
 }else if((hull.agile||hull.graviticDrive)&&action.type==='turn'){
  next=applyAdvancedTurn(old,action,hull,limits.availableThrust);
 }else if(['agile-pivot','agile-roll'].includes(action.type)){
  next=applyAgileOrientation(old,action,hull,turn,limits.availableThrust);
 }else if(['pivot-start','pivot-halt','roll-start','roll-halt'].includes(action.type)){
  if(old.rollInProgress&&!hull.graviticDrive&&action.type!=='roll-halt')throw new RangeError('Halt the roll before another orientation manoeuvre');
  const cost=action.type.startsWith('pivot')?hull.pivotCost[action.type==='pivot-start'?0:1]:hull.rollCost[action.type==='roll-start'?0:1];
  if(!Number.isInteger(cost)||cost<0)throw new RangeError('Manoeuvre cost not verified');
  if(old.thrustSpent+cost>limits.availableThrust)throw new RangeError('Insufficient thrust for orientation manoeuvre');
  const orient={...old,turn};
  if(action.type==='pivot-start'){
   if(cost%2===1&&!['main','side'].includes(action.oddTo))throw new RangeError('Odd thrust allocation required');
   next=pivotStart(orient,{direction:action.direction,cost,thrusterPair:action.thrusterPair,graviticDrive:!!hull.graviticDrive});
  }else if(action.type==='pivot-halt'){
   if(cost%2===1&&!['main','side'].includes(action.oddTo))throw new RangeError('Odd thrust allocation required');
   next=pivotHalt(orient,{cost,thrusterPair:action.thrusterPair});if(old.involuntaryWhirlpoolPivot)next.involuntaryWhirlpoolPivot=false;
  }else if(action.type==='roll-start')next=rollStart(orient,cost);
  else next=rollHalt(orient,cost);
  next={...next,thrustSpent:old.thrustSpent+cost,started:true,version:old.version+1,history:[...old.history,{type:action.type,cost,direction:action.direction??null,thrusterPair:action.thrusterPair??null,oddTo:action.oddTo??null}]};
 }else{
  if(!hull.graviticDrive&&old.rollInProgress&&action.type!=='speed'&&action.type!=='advance')throw new RangeError('Only speed changes and normal movement allowed during roll');
  if(!hull.graviticDrive&&old.pivotInProgress&&action.type!=='advance'&&action.type!=='slide')throw new RangeError('Only normal movement and slides allowed during pivot');
  if(!hull.graviticDrive&&old.pivotActive&&action.type==='speed')throw new RangeError('Cannot change speed while pivoted');
  next=stagedMove(old,moveAction,limits);
 }
 if((rapids||whirlpool)&&action.type!=='advance'){
  const nominal=next.thrustSpent-old.thrustSpent,adjusted=combinedHyperspaceManoeuvreCost(trial,old,hull,action,nominal),last=next.history.at(-1);
  next={...next,thrustSpent:old.thrustSpent+adjusted,history:[...next.history.slice(0,-1),{...last,...(Object.hasOwn(last,'spent')?{spent:adjusted}:{}),...(Object.hasOwn(last,'cost')?{cost:adjusted}:{}),nominalThrust:nominal,...(whirlpool&&rapids?{combinedHyperspaceThrust:adjusted}:whirlpool?{whirlpoolThrust:adjusted}:{rapidsThrust:adjusted})}]};
 }
 limits.availableThrust=power.availableThrust;
 if((rapids||whirlpool)&&next.thrustSpent>limits.availableThrust)throw new RangeError('Insufficient thrust after rapids adjustment');
 if(action.type==='turn')next={...next,turnDelayOriginal:next.turnDelayRemaining,hexesSinceTurn:0};
 if((action.type==='advance'||action.type==='slide')&&old.turnDelayRemaining>0)next={...next,turnDelayOriginal:old.turnDelayOriginal,hexesSinceTurn:(old.hexesSinceTurn??0)+(action.type==='slide'?1:action.hexes)};
 if(action.type==='speed'&&old.turnDelayRemaining>0){const speed=Math.abs(next.speed);const delay=crewTurnDelay(vorchanTurnDelayAtSpeed(next.speed,hull.turnDelay,turnChartDivisor(hull,'turnDelay',3)),next.speed,hull);next={...next,turnDelayRemaining:adjustTurnDelay({oldRequired:old.turnDelayOriginal??old.turnDelayRemaining,hexesSinceTurn:old.hexesSinceTurn??0,newRequired:delay}).remaining,turnDelayOriginal:delay};}
 const newPath=next.history.at(-1)?.path||[];
 for(const point of newPath){
  if(!allowExit&&(!boardContains(mapBounds,point)))throw new RangeError('Outside trial map bounds');
  // Ordinary ships may share a hex. Ramming is a separate declared action.
 }
 // The player chooses a physical thruster allocation; the server calculates cost and validates it.
 const manoeuvreCost=next.thrustSpent-old.thrustSpent;
 if(manoeuvreCost<0)throw new RangeError('Movement thrust cannot decrease');
 const allocation=action.thrusters??{};
 if(impulseEmergency(hull,trial)){
  if(Object.values(allocation).some(n=>n!==0))throw new RangeError('Destroyed impulse thrusters cannot be allocated');
  const charged=manoeuvreCost*2,previousSpent=trial.movement?.turn===turn?trial.movement.engineThrustSpent??old.thrustSpent:0;
  if(previousSpent+charged>limits.availableThrust)throw new RangeError('Insufficient emergency impulse thrust');
  next={...next,thrustSpent:old.thrustSpent+charged,history:next.history.map((entry,i)=>i===next.history.length-1&&manoeuvreCost?{...entry,impulseEmergency:true,...(entry.spent!==undefined?{spent:charged}:{}),...(entry.cost!==undefined?{cost:charged}:{})}:entry)};
  const movement={turn,purchasedThrust:nextPurchase,powerSpent:committed?.thrustPower??0,state:next,engineThrustSpent:previousSpent+charged,thrusterLedger:trial.movement?.turn===turn?trial.movement.thrusterLedger??{}:{},pendingOverthrustChecks:[]};
  return {nextShip:{q:next.q,r:next.r,facing:next.facing,speed:next.speed},nextPrivateState:{...privateState,trial:{...trial,movement}},movement:next,spent:next.thrustSpent,engineThrustSpent:movement.engineThrustSpent,powerSpent:movement.powerSpent};
 }
 if(Object.values(allocation).some(v=>!Number.isInteger(v)||v<0)||Object.values(allocation).reduce((a,b)=>a+b,0)!==manoeuvreCost)throw new RangeError('Thruster allocation must exactly equal manoeuvre cost');
 const bioDirections=bio?assignBioDirections({ratings:effectiveCondition(trial,turn).thrusterRatings,prior:trial.movement?.turn===turn?trial.movement.bioDirections??{}:{},requested:requestedDirections,allocation}):null;
 validateManoeuvreThrusters({action,oldState:old,cost:manoeuvreCost,allocation,libraryId:trial.libraryId,graviticDrive:hull.graviticDrive,bioGroups:bio?bioDirectionGroups(bioDirections):null});
 // A combined drive channels all generated thrust without directional ratings or overthrust.
 if(isLightCombatVessel(hull)){
  const previousEngineSpent=trial.movement?.turn===turn?(trial.movement.engineThrustSpent??old.thrustSpent):0;
  const engineThrustSpent=previousEngineSpent+manoeuvreCost;
  if(engineThrustSpent>limits.availableThrust)throw new RangeError('Insufficient drive thrust');
  const updatedTrial={...trial,movement:{turn,purchasedThrust:nextPurchase,powerSpent:committed?.thrustPower??nextPurchase*hull.engineEfficiency.power,state:next,engineThrustSpent,thrusterLedger:{},pendingOverthrustChecks:[]}};
  return {nextShip:{q:next.q,r:next.r,facing:next.facing,speed:next.speed},nextPrivateState:{...privateState,trial:updatedTrial},movement:next,spent:next.thrustSpent,engineThrustSpent,powerSpent:updatedTrial.movement.powerSpent};
 }
 const previousLedger=(trial.movement?.turn===turn?trial.movement.thrusterLedger:null);
 const criticalEffects=trial.thrusterCriticalEffects??{};
 assertVorchanMovementDamageConsistent(trial);
 const destroyed=new Set(trial.destroyedSystems??[]);
 const effectiveRatings=Object.fromEntries(Object.entries(ratings).map(([id,rating])=>[id,destroyed.has(id)?0:Math.max(0,currentThrusterRating(effectiveThrusterRating(rating,criticalEffects[id]),trial,turn)-(trial.terrainNebulaTurn===turn?1:0))]));
 const ledger=previousLedger??createThrusterLedger(effectiveRatings);
 for(const [id,entry] of Object.entries(ledger))if(entry.rating!==effectiveRatings[id])throw new RangeError('Thruster rating changed during turn; requires adjudication');
 // Existing damage and critical effects must be adjudicated before trusting undamaged ratings.
 if(manoeuvreCost&&Object.keys(trial.systemDamage||{}).length&&!trial.criticalDamageAdjudicated)throw new RangeError('System damage requires critical adjudication');
 const extraEngineCost=manoeuvreIncrementalEngineCost(allocation,ledger,criticalEffects);
 const previousEngineSpent=trial.movement?.turn===turn?(trial.movement.engineThrustSpent??old.thrustSpent):0;
 const engineThrustSpent=previousEngineSpent+extraEngineCost;
 if(engineThrustSpent>limits.availableThrust)throw new RangeError('Insufficient engine thrust after thruster efficiency/outlet losses');
 const accounted=allocateThrusterThrust(ledger,allocation,{availableThrust:Math.max(limits.availableThrust,old.thrustSpent+manoeuvreCost),alreadySpent:old.thrustSpent});
 const checks=overthrustChecksForTurn(accounted.ledger,trial.thrusterDamageBoxes??{});
 const updatedTrial={...trial,movement:{turn,purchasedThrust:nextPurchase,powerSpent:bio?0:trial.powerAllocation?.turn===turn?trial.powerAllocation.thrustPower:nextPurchase*hull.engineEfficiency.power,...(bio?{bioDirections}:{}),state:next,engineThrustSpent,thrusterLedger:accounted.ledger,pendingOverthrustChecks:checks}};
 return {nextShip:{q:next.q,r:next.r,facing:next.facing,speed:next.speed},nextPrivateState:{...privateState,trial:updatedTrial},movement:next,spent:next.thrustSpent,engineThrustSpent,powerSpent:updatedTrial.movement.powerSpent};
}

function applyOutpostStage({ship,privateState,trial,action,turn}){
 if(!action||action.type!=='outpost-pivot'||Object.keys(action).some(k=>!['type','direction','thrusters'].includes(k)))throw new RangeError('Outpost can only pivot in place');
 const e=effectiveCondition(trial,turn),old=trial.movement?.turn===turn?trial.movement.state:newStagedMovement(ship);
 if(old.q!==ship.q||old.r!==ship.r||old.facing!==ship.facing||old.speed!==ship.speed||old.remaining!==0||trial.tractorTowTargetLibraryId||trial.grappleAttached||trial.grappleMovement||trial.powerAllocation?.purchasedThrust)throw new RangeError('Outpost requires stationary movement state');
 const ledger=trial.movement?.turn===turn&&trial.movement.thrusterLedger?trial.movement.thrusterLedger:createThrusterLedger(e.thrusterRatings);
 const effective=Object.fromEntries(Object.entries(e.thrusterRatings).map(([id,n])=>[id,Math.max(0,n-(ledger[id]?.used??0))]));
 const spent=trial.movement?.turn===turn?(trial.movement.engineThrustSpent??0):0;
 const next=outpostPivot({state:old,turn,direction:action.direction,freeThrust:e.freeThrust,spent,allocation:action.thrusters,ratings:effective,operational:!e.shipDestroyed&&!e.powerOff&&!e.commandDisabled});
 const cost=manoeuvreIncrementalEngineCost(action.thrusters,ledger,trial.condition.effects.thrusters??{});
 if(spent+cost>e.freeThrust)throw new RangeError('Insufficient Bio-Drive thrust after critical losses');
 const accounted=allocateThrusterThrust(ledger,action.thrusters,{availableThrust:e.freeThrust,alreadySpent:old.thrustSpent});
 Object.assign(next,{thrustSpent:old.thrustSpent+5,started:true,pivotTurn:turn,version:old.version+1,history:[...old.history,{type:'outpost-pivot',direction:action.direction,cost,path:[]}]});
 const movement={turn,purchasedThrust:0,powerSpent:0,state:next,engineThrustSpent:spent+cost,thrusterLedger:accounted.ledger,pendingOverthrustChecks:[]};
 return {nextShip:{q:ship.q,r:ship.r,facing:next.facing,speed:0},nextPrivateState:{...privateState,trial:{...trial,movement}},movement:next,spent:next.thrustSpent,engineThrustSpent:movement.engineThrustSpent,powerSpent:0};
}
import {impulseEmergency} from './impulse-drive.mjs';
