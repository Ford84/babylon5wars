import {isShadowOutpost} from './shadow-outpost.mjs';
import {isDeceleration,speedThrustCost} from './movement-rules.mjs';
import {hasBioDrives} from './shadow-stage1.mjs';
import {impulseConfig,impulseEmergency} from './impulse-drive.mjs';
import {bioManoeuvreAllocations,representativeBioManoeuvreAllocations,BIO_DIRECTIONS} from './bio-movement-options.mjs';
import {combinedHyperspaceManoeuvreCost} from './battle-hyperspace-whirlpool.mjs';
import {isStarbase} from './starbase-rules.mjs';
import {largeAllocationSpace,representativeThrusterAllocations} from './thruster-allocation-preview.mjs';
import {isOrbitalSatellite} from './orbital-satellite.mjs';
import {isLightCombatVessel,engineSystem} from './lcv-rules.mjs';
import {crewTurnDelay} from './crew-rules.mjs';
import {movementHull} from './battle-tractors.mjs';
import {speedThrusterSection,advancedTurnPlan} from './advanced-movement.mjs';
import {thrusterGroups} from './manoeuvre-thrusters.mjs';
import {hullProfile} from './vorchar.mjs';
import {applyVorchanStage} from './vorchan-stage-server.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from './vorchan-trial-library.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {MAP_PRESETS} from './battle-setup.mjs';
import {turnCostAtSpeed,vorchanTurnDelayAtSpeed,turnChartDivisor} from './staged-movement.mjs';
export function movementOptions(ship,turn,mapPreset='standard',diagnostics=null,{navigationOnly=false,allocationLimit=Infinity,speedChangeLimit=navigationOnly?3:10,tacticalSearch=false,previewBudget=Infinity,firstLegalOnly=false,compactAllocations=false,speedOnly=false,excludeSpeed=false,manualStep=false,summaryOnly=false,selectedName=null}={}){
 const t=ship.private_state.trial,hull=movementHull(t),state=t.movement.state,e=effectiveCondition(t,turn),speed=ship.speed,reverse=speed<0;
 if(isShadowOutpost(hull)){
  if(speedOnly||navigationOnly||state.outpostPivotTurn===turn||e.powerOff||e.commandDisabled||e.shipDestroyed||e.freeThrust-(t.movement.engineThrustSpent??0)<5)return [];
  const ids=Object.keys(e.thrusterRatings).filter(id=>e.thrusterRatings[id]>0),choices=[];let attempts=0;
  function* allocate(i,left,a){if(!left){yield a;return;}if(i>=ids.length)return;const id=ids[i],cap=Math.min(left,e.thrusterRatings[id]-(t.movement.thrusterLedger?.[id]?.used??0));for(let n=cap;n>=0;n--)yield* allocate(i+1,left-n,n?{...a,[id]:n}:a);}
  for(const direction of [-1,1]){
   const name='Outpost Pivot 60° '+(direction===-1?'Port':'Starboard');if(selectedName!==null&&name!==selectedName)continue;
   const ledger=t.movement.thrusterLedger??Object.fromEntries(ids.map(id=>[id,{rating:e.thrusterRatings[id],used:0}]));
   const proposals=manualStep?representativeThrusterAllocations([ids],5,ledger,t.condition.effects.thrusters??{},{maxMultiplier:1}):allocate(0,5,{});
   const allowed=[];for(const thrusters of proposals){
    if(attempts++>=previewBudget||allowed.length>=allocationLimit)break;
    const action={type:'outpost-pivot',direction,thrusters};try{const r=applyVorchanStage({ship,privateState:ship.private_state,action,turn});allowed.push({action,cost:r.engineThrustSpent-(t.movement.engineThrustSpent??0),overthrust:[],remaining:0,position:r.nextShip,turnDelayRemaining:0,...(tacticalSearch?{preview:r,motionFacing:r.movement.motionFacing}:{})});}catch(err){if(!(err instanceof RangeError))throw err;}
    if((firstLegalOnly||summaryOnly)&&allowed.length)break;
   }
   if(allowed.length)choices.push({name,choices:allowed,...(manualStep?{compact:true,thrusterIds:ids,maxMultiplier:1}:{})});if(firstLegalOnly&&choices.length)break;
  }return choices;
 }
 if(isStarbase(hull))return [];
 if(isOrbitalSatellite(hull))return [];
 const bio=hasBioDrives(hull),impulse=impulseConfig(hull),emergency=impulseEmergency(hull,t),prior=t.movement?.turn===turn?t.movement.bioDirections??{}:{};
 const all=bio?Object.fromEntries(BIO_DIRECTIONS.map(d=>[d,Object.keys(e.thrusterRatings).filter(id=>e.thrusterRatings[id]>0&&(!prior[id]||prior[id]===d))])):thrusterGroups(t.libraryId),{forward,aft}=all;
 const side=d=>all[(reverse?-d:d)===1?'port':'starboard'];
 const templates=[];let previews=0;
 const add=(name,action,cost,groups)=>{
  if(firstLegalOnly&&templates.length||selectedName!==null&&name!==selectedName)return;
  try{cost=combinedHyperspaceManoeuvreCost(t,state,hull,action,cost);}catch(e){diagnostics?.push({name,reason:e.message});return;}
  if(tacticalSearch&&(!['advance','turn','slide','pivot-start','pivot-halt','agile-pivot','agile-roll','roll-halt','extended-start','extended-complete','extended-cancel'].includes(action.type)||previews>=previewBudget))return;
  if(cost*(emergency?2:1)>e.freeThrust+(t.powerAllocation?.purchasedThrust||0)-(compactAllocations||firstLegalOnly?(t.movement.engineThrustSpent??0):0)){diagnostics?.push({name,reason:'Manoeuvre cost exceeds total engine thrust'});return;}
  // Lazy allocation enumeration preserves the human UI's original ordering.
  // AI callers can cap work without materialising large combinatorial arrays.
  function* distribute(ids,n){if(!ids.length){if(n===0)yield {};return;}if(ids.length===1){yield {[ids[0]]:n};return;}for(let i=0;i<=n;i++)for(const rest of distribute(ids.slice(1),n-i))yield {[ids[0]]:i,...rest};}
  function* allocations(){
   if(action.type==='advance'||action.type==='extended-cancel')yield {};
   else if(isLightCombatVessel(hull))yield {[engineSystem(hull).id]:cost};
   else if(groups.length===1)yield* distribute(groups[0],cost);
   else for(const n of new Set([Math.ceil(cost/2),Math.floor(cost/2)]))for(const a of distribute(groups[0],n))for(const b of distribute(groups[1],cost-n))yield {...a,...b};
  }
  const ledger=t.movement.thrusterLedger??{},bioCompact=bio&&(manualStep||compactAllocations||firstLegalOnly)&&cost>0,compact=!bio&&!isLightCombatVessel(hull)&&groups.length>0&&cost>0&&(manualStep||(firstLegalOnly||compactAllocations)&&(speedOnly||largeAllocationSpace(groups,cost)))&&groups.flat().every(id=>Object.hasOwn(ledger,id));
  const choices=[],reasons=new Set();
  let attempted=0;
  const bioGroups=groups.map(ids=>BIO_DIRECTIONS.find(d=>all[d]===ids)??'any');
  const proposals=emergency?[{allocation:{},directions:{}}]:impulse?bioManoeuvreAllocations({cost,groups:['any'],ratings:Object.fromEntries(impulse.thrusterIds.map(id=>[id,e.thrusterRatings[id]])),ledger}):bio?(bioCompact?representativeBioManoeuvreAllocations:bioManoeuvreAllocations)({cost,groups:bioGroups,ratings:e.thrusterRatings,prior,ledger,effects:t.thrusterCriticalEffects}):null;
  for(const proposal of bio||impulse?proposals:compact?representativeThrusterAllocations(groups,cost,ledger,t.thrusterCriticalEffects):allocations()){
   const allocation=bio||impulse?proposal.allocation:proposal;
   if(attempted++>=allocationLimit||previews>=previewBudget)break;
   previews++;
   const c={...action,...(action.type!=='advance'?{thrusters:Object.fromEntries(Object.entries(allocation).filter(([,n])=>n))}:{}) ,...(bio&&Object.keys(proposal.directions).length?{bioDriveDirections:proposal.directions}:{})};
   if(manualStep&&action.oddTo&&cost%2){const main=Object.entries(allocation).filter(([id])=>bio?proposal.directions[id]===bioGroups[0]:groups[0].includes(id)).reduce((n,[,v])=>n+v,0);c.oddTo=main>cost/2?'main':'side';}
   try{const r=applyVorchanStage({ship,privateState:ship.private_state,action:c,turn,mapBounds:MAP_PRESETS[mapPreset],allowExit:true});const ledger=r.nextPrivateState.trial.movement.thrusterLedger;choices.push({action:c,cost:r.engineThrustSpent-(t.movement.engineThrustSpent||0),overthrust:Object.entries(ledger).filter(([,l])=>l.used>l.rating).map(([id,l])=>({id,excess:l.used-l.rating})),remaining:r.nextPrivateState.trial.movement.state.remaining,position:r.nextShip,turnDelayRemaining:r.movement.turnDelayRemaining,...(navigationOnly||tacticalSearch?{motionFacing:r.movement.motionFacing}: {}),...(tacticalSearch?{preview:r}: {})});}catch(err){if(diagnostics)reasons.add(err.message);}
   if((firstLegalOnly||summaryOnly)&&choices.length)break;
  }
  choices.sort((a,b)=>a.overthrust.reduce((n,x)=>n+x.excess,0)-b.overthrust.reduce((n,x)=>n+x.excess,0)||a.cost-b.cost);
  if(choices.length)templates.push({name,choices,...(compact||bioCompact?{compact:true,thrusterIds:[...new Set(groups.flat())],...(bioCompact?{bioGroups}: {}),...(manualStep&&action.oddTo?{mainThrusterIds:groups[0],nominalCost:cost}:{})}:{})});else if(diagnostics)diagnostics.push({name,reason:[...reasons].join('; ')||'No eligible thruster distribution'});
 };
 const delaySegment=Math.min(state.remaining,state.turnDelayRemaining);
 if(!speedOnly)for(const hexes of new Set([1,...(tacticalSearch||compactAllocations&&!navigationOnly&&!firstLegalOnly?[delaySegment]:[]),state.remaining]))if(hexes>0)add(hexes===1?'Advance One Hex':hexes===state.remaining?'Complete Straight Movement':'Advance Until Turn Delay Satisfied',{type:'advance',hexes},0,[]);
 if(e.commandDisabled||e.powerOff)return templates;
 if(!excludeSpeed&&!tacticalSearch&&!state.started)for(const change of Array.from({length:Math.min(10,Math.max(0,speedChangeLimit))},(_,i)=>[i+1,-i-1]).flat()){
  let ids=change>0?aft:forward;
  if(hull.graviticDrive){try{ids=all[speedThrusterSection(state,change,{graviticDrive:true})];}catch{continue;}}
  add((isDeceleration(speed,change)?'Decelerate ':'Accelerate ')+(change>0?'+':'')+change,{type:'speed',change,purchasedThrust:t.powerAllocation.purchasedThrust},speedThrustCost({speed,change,accelCost:hull.accelerationCost,decelCost:hull.decelerationCost}),[ids]);
 }
 if(speedOnly)return templates;
 for(const d of [-1,1]){
  const name=d===-1?'Port':'Starboard';
  if(!navigationOnly)add('Slide '+name,{type:'slide',direction:d},Math.ceil(Math.abs(speed)/5)*(hull.tractorTowing?2:1),[side(d)]);
  const delay=crewTurnDelay(vorchanTurnDelayAtSpeed(speed,hull.turnDelay,turnChartDivisor(hull,'turnDelay',3)),speed,hull),cost=turnCostAtSpeed(speed,hull.turnCost,turnChartDivisor(hull,'turnCost',2));
  for(const steps of (hull.agile&&!navigationOnly?[1,2,3]:[1]))for(let shorter=0;shorter<=(navigationOnly?0:tacticalSearch?Math.min(2,Math.max(0,delay-1)):Math.max(0,delay-1));shorter++)for(const retainPivot of hull.graviticDrive&&state.pivotActive&&!navigationOnly?[false,true]:[false]){
   const action={type:'turn',direction:d,shortenBy:shorter,...(hull.agile?{steps}:{}),...(retainPivot?{retainPivot:true}:{})};
   let price=cost*(hull.agile&&state.pivotActive?1:steps)+shorter;
   if(hull.agile||hull.graviticDrive){try{price=advancedTurnPlan(state,action,hull).cost;}catch{continue;}}
   const groups=[reverse?forward:aft,side(d)];
   add((state.pivotActive?'Turn Into Pivot · ':steps>1?'Snap Turn '+steps*60+'° · ':'Turn ')+name+(retainPivot?' · Retain Pivot':'' )+(shorter?' · Shorten Delay '+shorter:''),action,price,groups);
  }
  if(!bio&&!navigationOnly&&!state.extendedTurn)for(let initial=Math.ceil(cost/4);initial<cost;initial+=(tacticalSearch?cost:1))add('Begin Extended Turn '+name+' · Pay '+initial,{type:'extended-start',direction:d,initialThrust:initial},initial,[reverse?forward:aft,side(d)]);
 }
 if(state.extendedTurn){const ext=state.extendedTurn;add('Complete Extended Turn',{type:'extended-complete',shortenBy:0},ext.totalCost-ext.initialThrust,[reverse?forward:aft,side(ext.direction)]);add('Cancel Impossible Extended Turn',{type:'extended-cancel'},0,[]);}
 if(navigationOnly)return templates;
 if(hull.pivotCost!==null)for(const pair of ['forward-port','aft-starboard','forward-starboard','aft-port']){
  const [main,sideName]=pair.split('-');const direction=['forward-port','aft-starboard'].includes(pair)?1:-1;
  if(hull.agile)for(const steps of [1,2,3])add('Pivot '+steps*60+'° '+(direction===1?'Clockwise':'Anticlockwise')+' · '+pair,{type:'agile-pivot',direction,steps,thrusterPair:pair},hull.pivotCost[0]*steps,[main==='forward'?forward:aft,all[sideName]]);
  if(!hull.agile)for(const oddTo of (manualStep?['main']:['main','side']))add('Start Pivot '+(direction===1?'Clockwise':'Anticlockwise')+' · '+pair,{type:'pivot-start',direction,thrusterPair:pair,oddTo},hull.pivotCost[0],[main==='forward'?forward:aft,all[sideName]]);
  if(!hull.agile||state.involuntaryWhirlpoolPivot)for(const oddTo of (manualStep?['main']:['main','side']))add('Halt Pivot · '+pair,{type:'pivot-halt',thrusterPair:pair,oddTo},hull.pivotCost[1],[main==='forward'?forward:aft,all[sideName]]);
 }
 if(hull.rollCost!==null){
  if(hull.agile)add('Roll 180° Immediately',{type:'agile-roll'},hull.rollCost[0],[Object.keys(e.thrusterRatings)]);
  if(!hull.agile&&!tacticalSearch)add('Start Roll',{type:'roll-start'},hull.rollCost[0],[Object.keys(e.thrusterRatings)]);if(!hull.agile)add('Halt Roll',{type:'roll-halt'},hull.rollCost[1],[Object.keys(e.thrusterRatings)]);
 }
 return templates;
}

export const movementOptionGroup=option=>['advance','speed'].includes(option.choices[0]?.action.type)?'movement':'manoeuvre';

// Manual controls derive only from freshly validated options, including after each committed segment.
export function manualTurnControls(options,state){
 const turns=options.filter(o=>o.choices[0]?.action.type==='turn');
 const direction=d=>turns.find(o=>o.choices[0].action.direction===d&&(o.choices[0].action.steps??1)===1);
 const delay=state.turnDelayRemaining;
 const advance=delay>0&&delay<=state.remaining?options.find(o=>o.choices[0]?.action.type==='advance'&&o.choices[0].action.hexes===delay):undefined;
 return {turns,port:direction(-1),starboard:direction(1),advance};
}

// A combined manoeuvre and travel stops at the next delay boundary. Players
// may still deliberately select Complete Straight Movement as a separate action.
export function turnOpportunityTravelLimit(choice){
 if(!choice||['advance','slide','extended-cancel'].includes(choice.action.type))return 0;
 return choice.turnDelayRemaining>0?Math.min(choice.remaining,choice.turnDelayRemaining):choice.remaining;
}

// Completing travel is not the same as completing a ship's movement phase.
 // A human-controlled powered ship that travelled this turn gets an explicit
 // final decision, even if no turn survives the authoritative legality checks.
 // Derive it from persisted movement state rather than a transient UI flag.
export function requiresFinalMovementDecision(ship,turn){
 const t=ship.private_state.trial,state=t.movement?.state;
 if(!state||state.remaining!==0||state.moved<=0||ship.withdrawn||ship.escaped||ship.terrainLanded||t.condition.damage.shadowRescue)return false;
 const hull=movementHull(t),e=effectiveCondition(t,turn);
 return !isStarbase(hull)&&!isOrbitalSatellite(hull)&&!e.shipDestroyed&&!e.commandDisabled&&!e.powerOff;
}

// Automatic progression requires existence, not a full catalogue of distributions.
export function hasMovementOptions(ship,turn,mapPreset){return movementOptions(ship,turn,mapPreset,null,{firstLegalOnly:true}).length>0;}

// Human discovery validates one representative per immediately available
// primitive, not a tree of future routes or a list of thrust permutations.
// Expand the named action only after the player chooses it.
export function manualMovementOptions(ship,turn,mapPreset='standard',diagnostics=null,{speedOnly=false,selectedName=null}={}){
 return movementOptions(ship,turn,mapPreset,diagnostics,{compactAllocations:true,manualStep:true,speedOnly,excludeSpeed:!speedOnly,summaryOnly:selectedName===null,selectedName});
}
