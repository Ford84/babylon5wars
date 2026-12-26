import {outpostScenarioId,outpostScenarioFromRows} from '../shared/shadow-outpost.mjs';
// Offline research only. Uses exactly the production opponent command policy
// via executeResearchStep; no live accounts, database, or deployment involved.
import {performance} from 'node:perf_hooks';
import {pathToFileURL} from 'node:url';
import {createBattle,executeResearchStep,requiredActors} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {captureChurioAmmunition} from '../shared/churio-battle-damage.mjs';
import {CHURIO_ROSTER} from '../shared/fleet-presets.mjs';
import {hangarOptions} from '../shared/carrier-operations.mjs';
import {effectiveCondition} from '../shared/ship-condition.mjs';
import {hexDistance} from '../shared/phases.mjs';
import {preferredEngagementRange} from '../shared/battle-ai-speed.mjs';
import {MAP_PRESETS,boardContains} from '../shared/battle-setup.mjs';

const V='centauri-vorchan-v3-2e-sf',P='centauri-primus-v3-2e-sf',L='vorlon-light-cruiser-v2-2e-sf';
const SHADOW_FIGHTER='shadow-medium-fighter-v2-2e-sf';
const SHADOW=id=>'shadow-'+id+'-v2-2e-sf';
const owners=['red','blue'];
const players=owners.map(user_id=>({user_id,role:'player'}));
const row=(id,owner_id,q,r,facing,speed=0,libraryId=V,extra={})=>{
 const h=hullProfile(libraryId);
 if(!h)throw new RangeError('Unknown simulation hull '+libraryId);
 return {id,owner_id,label:h.name,q,r,facing,speed,private_state:{trial:{...newVorchanTrialState(id,owner_id,q,r,facing),libraryId,shipDataRevision:h.dataRevision,...extra}}};
};
function pair({redQ=5,blueQ=14,r=15,redFacing=1,blueFacing=4,redSpeed=0,blueSpeed=0,redHull=V,blueHull=V,redExtra={},blueExtra={}}={}){
 return [row('r1','red',redQ,r,redFacing,redSpeed,redHull,redExtra),row('b1','blue',blueQ,r,blueFacing,blueSpeed,blueHull,blueExtra)];
}
function fleet(count){return owners.flatMap((id,side)=>Array.from({length:count},(_,i)=>row(id[0]+(i+1),id,side?28:10,8+2*i,side?4:1,0)));}
const FREEDOM='civilian-freedom-station-2258',MISSILE='earth-hyperion-missile-cruiser-v2-2e-sf';
const station=(extra={})=>row('r1','red',15,15,1,0,FREEDOM,extra);
const attacker=(id,q,r,facing,hull=V,extra={})=>row(id,'blue',q,r,facing,0,hull,extra);
const sentris={fighterFlights:{'centauri-sentri-v3-2e-sf':1}};
export const SCENARIOS=Object.freeze({
 'tfs-blockade-runner':{rows:()=>pair({redQ:7,blueQ:10,redHull:'tfs-blockade-runner-v1-2e-rpp',blueHull:'tfs-blockade-runner-v1-2e-rpp'}),operations:true,turns:3},
 'tfs-blockade-runner-damaged':{rows:()=>pair({redQ:7,blueQ:10,redHull:'tfs-blockade-runner-v1-2e-rpp'}),operations:true,damage:'engine',turns:3},
 // Explicit synthetic full-complement fixture; not a campaign inventory record.
 'freedom-churio-equipped':{rows:()=>[station({fighterFlights:{'narn-gorith-v2-2e-sf':4,'raider-delta-v-v2-2e-rpp':4}}),...CHURIO_ROSTER.map(({catalogId,vesselName},i)=>({...attacker('b'+(i+1),25,9+2*i,4,catalogId),label:vesselName}))],operations:true,map:'outer',turns:5},
 'freedom-churio':{rows:()=>[station(),...CHURIO_ROSTER.map(({catalogId,vesselName},i)=>({...attacker('b'+(i+1),25,9+2*i,4,catalogId),label:vesselName}))],operations:true,map:'outer',turns:5},
 'freedom-single':{rows:()=>[station(),attacker('b1',22,15,4,P)],operations:true,map:'outer',turns:3},
 'freedom-crossfire':{rows:()=>[station(),attacker('b1',22,15,4),attacker('b2',8,15,1),attacker('b3',15,22,0)],operations:true,map:'outer',turns:3},
 'freedom-missile':{rows:()=>[station(),attacker('b1',19,15,4,MISSILE),attacker('b2',11,15,1,'earth-hyperion-v3-2e-sf')],operations:true,map:'outer',turns:3},
 'freedom-fighter':{rows:()=>[station(),attacker('b1',37,15,4,P,sentris)],operations:true,map:'outer',turns:3},
 'freedom-combined':{rows:()=>[station(),attacker('b1',22,15,4,P,sentris),attacker('b2',8,15,1,MISSILE)],operations:true,map:'outer',turns:5},
 'freedom-damaged':{rows:()=>[station(),attacker('b1',22,15,4,P),attacker('b2',8,15,1,MISSILE)],operations:true,map:'outer',damage:'station',turns:5},
 'stationary':{rows:()=>pair({redQ:7,blueQ:10}),operations:false,turns:12},
 'head-on':{rows:()=>pair(),operations:true,turns:16},
 'pursuit':{rows:()=>pair({redQ:5,blueQ:12,blueFacing:1,blueSpeed:3}),operations:true,turns:16},
 'rear-facing':{rows:()=>pair({redFacing:4,blueFacing:1}),operations:true,turns:12},
 'fast-approach':{rows:()=>pair({redSpeed:6,blueSpeed:2}),operations:true,turns:12},
 'broadside':{rows:()=>pair({redHull:P,redFacing:2}),operations:true,turns:12},
 'damaged-engine':{rows:()=>pair({redSpeed:3}),operations:true,damage:'engine',turns:10},
 'mixed-fleet':{rows:()=>[...pair({redHull:P}),row('r2','red',5,18,1),row('b2','blue',14,18,4,0,P)],operations:true,turns:12},
 'carrier':{rows:()=>pair({redQ:5,blueQ:30,redHull:P,redExtra:{fighterFlights:{'centauri-sentri-v3-2e-sf':1}}}),operations:true,map:'outer',turns:8},
 'vorlon':{rows:()=>pair({redHull:L}),operations:true,turns:8},
 'shadow-cruiser':{rows:()=>pair({redQ:7,blueQ:11,redHull:SHADOW('cruiser'),redExtra:{fighterFlights:{[SHADOW_FIGHTER]:6}}}),operations:true,turns:3},
 'shadow-outpost':{rows:()=>pair({redQ:7,blueQ:11,redHull:outpostScenarioId(5000),blueHull:P,redExtra:{fighterFlights:{[SHADOW_FIGHTER]:24}}}),operations:true,turns:3},
 'shadow-carrier':{rows:()=>pair({redQ:7,blueQ:11,redHull:SHADOW('carrier'),blueHull:P,redExtra:{fighterFlights:{[SHADOW_FIGHTER]:24}}}),operations:true,turns:3},
 'shadow-dreadnought':{rows:()=>pair({redQ:7,blueQ:11,redHull:SHADOW('dreadnought'),blueHull:L,redExtra:{fighterFlights:{[SHADOW_FIGHTER]:12}}}),operations:true,turns:3},
 'shadow-battle-cruiser':{rows:()=>pair({redQ:7,blueQ:11,redHull:'shadow-battle-cruiser-v1-2e-wa',blueHull:P,redExtra:{fighterFlights:{[SHADOW_FIGHTER]:24}}}),operations:true,turns:3},
 'shadow-primordial-patrol':{rows:()=>pair({redQ:7,blueQ:11,redHull:'shadow-patrol-cruiser-v1-2e-wa-primordial'}),operations:true,turns:3},
 'shadow-primordial-cruiser':{rows:()=>pair({redQ:7,blueQ:11,redHull:SHADOW('cruiser')+'-primordial',redExtra:{fighterFlights:{[SHADOW_FIGHTER]:6}}}),operations:true,turns:3},
 'shadow-primordial-carrier':{rows:()=>pair({redQ:7,blueQ:11,redHull:SHADOW('carrier')+'-primordial',blueHull:P,redExtra:{fighterFlights:{[SHADOW_FIGHTER]:24}}}),operations:true,turns:3},
 'shadow-primordial-dreadnought':{rows:()=>pair({redQ:7,blueQ:11,redHull:SHADOW('dreadnought')+'-primordial',blueHull:L,redExtra:{fighterFlights:{[SHADOW_FIGHTER]:12}}}),operations:true,turns:3},
 'shadow-mixed-fleet':{rows:()=>[...pair({redQ:6,blueQ:12,redHull:SHADOW('cruiser'),blueHull:L,redExtra:{fighterFlights:{[SHADOW_FIGHTER]:3}}}),row('r2','red',6,18,1,0,SHADOW('carrier'),{fighterFlights:{[SHADOW_FIGHTER]:7}}),row('r3','red',6,21,1,0,SHADOW('dreadnought'),{fighterFlights:{[SHADOW_FIGHTER]:2}}),row('r4','red',6,12,1,0,SHADOW('destroyer')),row('r5','red',6,9,1,0,SHADOW('scout')),row('b2','blue',12,18,4,0,P),row('b3','blue',12,21,4,0,'centauri-octurion-v2-2e-sf')],operations:true,turns:3},
 'shadow-destroyer-screen':{rows:()=>[...pair({redQ:7,blueQ:11,redHull:'shadow-strike-destroyer-v4-2e-v4',blueHull:SHADOW('destroyer')}),row('r2','red',7,18,1,0,'shadow-patrol-cruiser-v1-2e-wa')],operations:true,turns:3},
 'ballistic-missile':{rows:()=>pair({redQ:7,blueQ:11,redHull:'earth-hyperion-missile-cruiser-v2-2e-sf'}),operations:true,turns:3},
 'ballistic-mine':{rows:()=>pair({redQ:7,blueQ:11,redHull:'narn-dagkar-v2-2e-sf'}),operations:true,turns:3},
 'ballistic-first-one':{rows:()=>pair({redQ:7,blueQ:11,redHull:'earth-hyperion-missile-cruiser-v2-2e-sf',blueHull:L}),operations:true,scenario:{firstOneRules:{automaticBallisticInterception:true}},turns:3},
 'ballistic-confederation':{rows:()=>pair({redQ:7,blueQ:11,redHull:'confederation-constellation-v1-2e-st'}),operations:true,turns:3},
 'large-fleet':{rows:()=>fleet(17),operations:true,map:'outer',turns:2}
});
export function seededDie(seed){
 let n=seed>>>0;return sides=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return 1+Math.floor(n/4294967296*sides);};
}
const trial=s=>s.private_state.trial;
const live=(s,t)=>!s.withdrawn&&!effectiveCondition(trial(s),t).shipDestroyed;
const marked=s=>Object.values(trial(s).condition.damage.tracks).reduce((n,x)=>n+(x.marked??0),0);
function metrics(){return {actions:0,shots:0,hits:0,rawDamage:0,damageMarked:0,withdrawn:0,destroyed:0,overshoots:0,fighterLaunches:0,shadowBombLaunches:0,shadowBombRecoveries:0,shadowBombLosses:0,shadowFighterAttacks:0,turnsWithoutFire:0,ballisticDispositions:0};}
function nearest(ship,ships,turn){return ships.filter(x=>x.owner_id!==ship.owner_id&&live(x,turn)).sort((a,b)=>hexDistance(ship,a)-hexDistance(ship,b)||a.id.localeCompare(b.id))[0];}
function percentile(values,p){if(!values.length)return 0;const a=[...values].sort((a,b)=>a-b);return a[Math.min(a.length-1,Math.ceil(a.length*p)-1)];}
export function simulateBattle(name,{seed=1,turnLimit,actionLimit=20000,modes={red:'basic',blue:'basic'},reloadEveryAction=false}={}){
 const scenario=SCENARIOS[name];if(!scenario)throw new RangeError('Unknown scenario '+name);
 const maxTurns=turnLimit??scenario.turns;
 if(!Number.isInteger(maxTurns)||maxTurns<1||!Number.isInteger(actionLimit)||actionLimit<1||owners.some(id=>!['basic','passive'].includes(modes[id])))throw new RangeError('Invalid simulation limits or modes');
 const die=seededDie(seed),started=performance.now(),timings=[],sides=Object.fromEntries(owners.map(id=>[id,metrics()]));
 const rows=scenario.rows(),shadowOutpost=outpostScenarioFromRows(rows);
 let s=createBattle(rows,players,scenario.map??'standard',{operations:scenario.operations,combatFlow:'automatic',initialDie:die,scenario:{vorlonStartingChargePolicy:'full',...scenario.scenario,...(shadowOutpost?{shadowOutpost}:{})}});
 if(scenario.damage==='engine'){
  const ship=s.ships.find(x=>x.id==='r1'),h=hullProfile(trial(ship).libraryId),engine=h.scs.systems.find(x=>x.kind==='engine');
  trial(ship).condition.damage.tracks[engine.id].marked=Math.ceil(engine.boxes/2);
 }
 if(scenario.damage==='station'){
  const ship=s.ships.find(x=>x.id==='r1'),t=trial(ship),h=hullProfile(t.libraryId);
  for(const m of h.weaponMounts.filter(m=>m.section==='forward').slice(0,3)){
   const track=t.condition.damage.tracks[m.id],system=h.scs.systems.find(x=>x.id===m.id);
   if(track&&system)track.marked=system.boxes;
  }
  for(const m of h.weaponMounts.filter(m=>m.weaponId==='medium-blast-cannon')){
   const ammo=t.weaponReadiness?.[m.id]?.[1]?.ammo;if(ammo)ammo.basic=Math.min(ammo.basic,3);
  }
 }
 const siegeInventory=name.startsWith('freedom-churio')?s.ships.map(ship=>({id:ship.id,label:ship.label,libraryId:trial(ship).libraryId,fighters:(s.fighterFlights??[]).filter(f=>f.carrierId===ship.id&&f.status==='aboard').reduce((n,f)=>n+f.fighters.length,0),shuttles:(s.shuttles??[]).filter(c=>c.carrierId===ship.id&&c.status==='aboard').length,ammunition:captureChurioAmmunition(trial(ship),hullProfile(trial(ship).libraryId))})):null;
 const stationStart=s.ships.find(x=>trial(x).libraryId===FREEDOM);
 const stationPosition=stationStart?{q:stationStart.q,r:stationStart.r}:null;
 let stationTranslated=false;const stationTrace=[],siegeLaunches=[],siegeHangars=[];
 const initial=Object.fromEntries(s.ships.map(x=>[x.id,marked(x)]));
 const ownerById=new Map(s.ships.map(x=>[x.id,x.owner_id]));
 const fireTurns={red:new Set(),blue:new Set()},approaches=new Map(),overshootKeys=new Set();
 const phaseCounts={},reasons={};let actions=0,stop='turn-limit',error=null;
 while(s.status==='active'&&s.turn<=maxTurns&&actions<actionLimit){
  const actor=requiredActors(s)[0];
  if(!actor){stop='no-required-actor';error={turn:s.turn,phase:s.phase,message:'Active battle has no required actor'};break;}
  const before=s,turn=s.turn,phase=s.phase,t0=performance.now();
  const beforePositions=new Map(s.ships.map(x=>[x.id,{q:x.q,r:x.r,speed:x.speed}]));
  const targetPositions=new Map(s.ships.filter(x=>live(x,s.turn)).map(x=>[x.id,nearest(x,s.ships,s.turn)]));
  if(siegeInventory&&phase==='hangar'&&actor==='red'){
   const base=s.ships.find(x=>x.id===stationStart?.id);
   if(base&&live(base,turn)){
    const o=hangarOptions(s,base);
    siegeHangars.push({turn,rate:o.rate,available:o.available,reasons:o.reasons,lossRequired:o.lossRequired,bays:o.bays??null,aboard:o.fighterAboard,tracks:Object.fromEntries(Object.entries(trial(base).condition.damage.tracks).filter(([id])=>id.startsWith('hangar_')).map(([id,t])=>[id,t.marked]))});
   }
  }
  try{
   // Never set a persistent passive player. The offline step uses the same
   // validated AI path as a solo opponent, selecting the required actor.
   s=executeResearchStep({...s,journal:[],opponentBehaviour:modes[actor]},actor,null,die);
  }catch(e){stop='command-error';error={turn,phase,actor,message:String(e.message??e),stack:e.stack?.split('\n').slice(0,8).join('\n')};break;}
  timings.push(performance.now()-t0);actions++;sides[actor].actions++;
  phaseCounts[phase]=(phaseCounts[phase]??0)+1;
  for(const event of s.journal??[]){
   if(stationStart&&(event.type==='research_fire_plan'&&event.shipId===stationStart.id||event.type==='ballistic_salvo_disposition'&&event.targetId===stationStart.id||event.type==='ballistic_damage_resolved'||event.type==='weapons_fired'))stationTrace.push(event);
   if(event.type==='ballistic_salvo_disposition'){const owner=ownerById.get(event.sourceId);if(owner)sides[owner].ballisticDispositions++;}
   if(event.type==='ai_decision')reasons[event.reason]=(reasons[event.reason]??0)+1;
   if(event.type==='shadow_fighter_bomb_launched'){const owner=ownerById.get(event.shipId);if(owner){sides[owner].fighterLaunches+=event.count;sides[owner].shadowBombLaunches+=event.count;}}
   if(event.type==='shadow_fighter_reabsorbed'||event.type==='shadow_fighter_lost'){const owner=ownerById.get(event.shipId);if(owner)sides[owner][event.type==='shadow_fighter_reabsorbed'?'shadowBombRecoveries':'shadowBombLosses']++;}
   if(event.type==='fighter_ship_attacks')for(const a of event.attacks??[]){const f=s.fighterFlights?.find(f=>f.id===a.attackerId);if(f?.flightType===SHADOW_FIGHTER)sides[f.owner_id].shadowFighterAttacks++;}
   if(event.type==='fighter_flight_launched'){if(siegeInventory)siegeLaunches.push({turn:event.turn,shipId:event.shipId,count:event.count});const owner=ownerById.get(event.shipId);if(owner)sides[owner].fighterLaunches+=event.count;}
   if(event.type==='weapons_fired')for(const a of event.attacks??[]){
    const owner=ownerById.get(a.shipId);if(!owner)continue;
    sides[owner].shots++;fireTurns[owner].add(event.turn);
    if(a.hit)sides[owner].hits++;
    sides[owner].rawDamage+=Number.isFinite(a.damage)?a.damage:0;
   }
   if(event.type==='ship_moved'){
    const ship=s.ships.find(x=>x.id===event.shipId),old=beforePositions.get(event.shipId),target=targetPositions.get(event.shipId);
    if(!ship||!old||!target)continue;
    const key=turn+':'+ship.id+':'+target.id,d0=hexDistance(old,target),d1=hexDistance(ship,target);
    const prev=approaches.get(key)??{min:d0,closed:false};
    const preferred=preferredEngagementRange(ship,turn);
    // Conservative observable proxy: after entering desired range while
    // closing, a later movement primitive increases range by >=2 hexes.
    prev.closed||=d1<d0;prev.min=Math.min(prev.min,d0,d1);approaches.set(key,prev);
    if(prev.closed&&prev.min<=preferred&&d1>=prev.min+2&&!overshootKeys.has(key)){overshootKeys.add(key);sides[ship.owner_id].overshoots++;}
   }
  }
  if(stationPosition){const base=s.ships.find(x=>x.id===stationStart.id);stationTranslated||=!!base&&(base.q!==stationPosition.q||base.r!==stationPosition.r);}
  if(reloadEveryAction)s=JSON.parse(JSON.stringify(s));
  // Catch an unexpected no-op without including transient journal metadata.
  const strip=x=>{const {journal,opponentBehaviour,...rest}=x;return rest;};
  if(JSON.stringify(strip(before))===JSON.stringify(strip(s))){stop='no-progress';error={turn,phase,actor,message:'Command did not change battle state'};break;}
 }
 if(!error){if(s.status==='finished')stop='finished';else if(actions>=actionLimit)stop='action-limit';}
 const completedTurns=s.status==='finished'?s.turn:Math.max(0,s.turn-1);
 for(const x of s.ships){const m=sides[x.owner_id];m.damageMarked+=Math.max(0,marked(x)-initial[x.id]);m.withdrawn+=Number(!!x.withdrawn);m.destroyed+=Number(effectiveCondition(trial(x),s.turn).shipDestroyed);}
 for(const id of owners)sides[id].turnsWithoutFire=Math.max(0,completedTurns-[...fireTurns[id]].filter(t=>t<=completedTurns).length);
 return {scenario:name,seed,modes,stop,error,winner:s.winner??null,completedTurns,turn:s.turn,phase:s.phase,actions,sides,phaseCounts,reasons,
  ...(stationPosition?{stationTranslated,stationTrace}:{}),...(siegeInventory?{siegeInventory,siegeLaunches,siegeHangars}:{}),
  shadowFlights:(s.fighterFlights??[]).filter(f=>f.flightType===SHADOW_FIGHTER).map(f=>({id:f.id,carrierId:f.carrierId,owner:f.owner_id,count:f.fighters.length,status:f.status,launchedTurn:f.launchedTurn})),
  offBoardLive:s.ships.filter(x=>live(x,s.turn)&&!boardContains(MAP_PRESETS[s.mapPreset],x)).map(x=>x.id),
  timing:{elapsedMs:Math.round(performance.now()-started),p50Ms:Math.round(percentile(timings,.5)),p95Ms:Math.round(percentile(timings,.95)),maxMs:Math.round(Math.max(0,...timings))}};
}
export function runSimulationMatrix({names=Object.keys(SCENARIOS),seeds=[1,42,87],turnLimit,actionLimit,modes={red:'basic',blue:'basic'}}={}){
 return names.flatMap(name=>seeds.map(seed=>simulateBattle(name,{seed,turnLimit,actionLimit,modes})));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const args=process.argv.slice(2),names=args.filter(x=>!x.startsWith('--'));
 const get=k=>args.find(x=>x.startsWith('--'+k+'='))?.split('=')[1];
 const options={names:names.length?names:Object.keys(SCENARIOS),seeds:(get('seeds')??'1,42,87').split(',').map(Number),...(get('turns')?{turnLimit:Number(get('turns'))}:{}),...(get('actions')?{actionLimit:Number(get('actions'))}:{}),modes:{red:'basic',blue:get('opponent')??'basic'}};
 const results=runSimulationMatrix(options);
 console.log(JSON.stringify({revision:process.env.GITHUB_SHA??null,results},null,2));
 if(results.some(r=>r.error||r.stop==='action-limit'||r.offBoardLive.length))process.exitCode=1;
}
