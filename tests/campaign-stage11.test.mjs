import test from 'node:test';
import assert from 'node:assert/strict';
import {newSetup,testProgressionCampaignDefinition,reduceSetup} from '../shared/campaign-setup.mjs';
import {reduceMovement} from '../shared/campaign-movement.mjs';
import {reduceEconomy} from '../shared/campaign-economy.mjs';
import {reduceLogistics,enduranceEffects} from '../shared/campaign-logistics.mjs';
import {prepareCampaignBattle,finishedBattleHandoff} from '../shared/campaign-battle.mjs';
import {reduceAftermath} from '../shared/campaign-aftermath.mjs';
import {gameViewRoute} from '../worker/game-view-routes.mjs';
import {applyCampaignCommand,loadCampaign} from '../worker/campaign-persistence.mjs';
import {validateCampaign,encodedState,campaignView,copy,campaignRoll} from '../shared/campaign-state.mjs';
const systems=[{id:'engine',kind:'engine',section:'primary',boxes:10},{id:'primary',kind:'structure',section:'primary',boxes:30}];
const hulls={alpha:{id:'alpha',name:'Fixture alpha',class:'heavy_combat',faction:'A',selectable:true,automaticCombatReady:true,dataRevision:1},beta:{id:'beta',name:'Fixture beta',class:'medium',faction:'B',selectable:true,automaticCombatReady:true,dataRevision:1}};
const rules={lookup:id=>hulls[id],points:()=>200,validate:p=>p.map(copy),validateCombined(){},detectionRank:()=>1,movementCapability:()=>({mobile:true,jump:true,elint:true,shadowRange:1,commerce:false}),logisticsProfile:u=>({shipClass:hulls[u.catalogId].class,freeThrust:8,systems,serviceOperational:true}),destroyed:x=>!!x.private_state.trial.condition.damage.shipDestroyed,settleCraft:()=>[]};
let nextId=0;
const engine={lookup:rules.lookup,newId:()=> 'tactical-'+(++nextId),die:(sides,s)=>campaignRoll(s,sides),validateRows(){},makeRow:({unit,position,battleUnitId})=>({id:battleUnitId,owner_id:unit.ownerId,...position,unit}),create(rows){return {status:'active',phase:'power',turn:1,journal:[],fighterFlights:[],shuttles:[],ships:rows.map(r=>({id:r.id,owner_id:r.owner_id,...Object.fromEntries(['q','r','facing','speed'].map(k=>[k,r[k]])),private_state:{trial:{libraryId:r.unit.catalogId,shipDataRevision:1,condition:{damage:{tracks:{engine:{marked:0},primary:{marked:0}}},effects:{}},ammunitionReserve:2}}}))};},applyReadiness(){}};
test('integrated campaign lifecycle across private two-faction setup, hyperspace, combat handoff, repair, supply, construction, replay and victory',async()=>{
 const scenario=testProgressionCampaignDefinition();scenario.maxPulses=8;scenario.routes[0].pulses=1;scenario.progression.holdPulses=2;scenario.sides[0].faction='A';scenario.sides[1].faction='B';
 scenario.facilities.push({id:'forward-base',slot:'alpha',systemId:'east',hexId:'h-3-2',repairCapacity:1,productionCapacity:0,supply:true});
 scenario.objectives[0]={slot:'alpha',kind:'hold-hex',systemId:'east',hexId:'h-3-1'};scenario.objectives[1]={slot:'beta',kind:'hold-hex',systemId:'west',hexId:'h-4-4'};
 scenario.economy.construction[0].pulses=2;
 let s=newSetup({campaignId:'integrated',ownerId:'p1',opponentId:'p2',seed:42,scenario,creationFingerprint:'a'.repeat(64)});
 const storage={row:{revision:0,state_json:encodedState(s)},writes:0};
 const db={prepare(sql){return {bind(...a){return {async first(){return a[0]==='integrated'?copy(storage.row):null;},async run(){const [revision,state,id,expected]=a;if(id!=='integrated'||expected!==storage.row.revision)return {meta:{changes:0}};storage.row={revision,state_json:state};storage.writes++;return {meta:{changes:1}};}}}}}};
 const reducers={setup:reduceSetup,movement:reduceMovement,economy:reduceEconomy,logistics:reduceLogistics};let seq=0;
 const reload=()=>s=validateCampaign(JSON.parse(storage.row.state_json));
 const send=async(actor,area,command,commandId='cmd-'+(++seq),expectedRevision=storage.row.revision)=>{const r=await applyCampaignCommand(db,{campaignId:'integrated',actorId:actor,expectedRevision,commandId,command},(x,c,a)=>reducers[area](x,c,a,rules));reload();return r;};
 const read=actor=>loadCampaign(db,'integrated',actor);
 await send('p1','setup',{type:'deploy',ships:[{catalogId:'alpha',systemId:'west',hexId:'h-0-2'}]});
 assert.equal((await read('p2')).systems,undefined);await send('p2','setup',{type:'accept'});
 await send('p2','setup',{type:'deploy',ships:[{catalogId:'beta',systemId:'east',hexId:'h-4-2'}]});
 await send('p1','setup',{type:'start'});assert.equal(s.status,'active');
 const a=s.taskForces.find(f=>f.ownerId==='p1').id,b=s.taskForces.find(f=>f.ownerId==='p2').id;
 const build={type:'build',queueId:'reinforcement',facilityId:'west-yard',purchase:{catalogId:'alpha'},cp:20};
 const revision=s.revision;await send('p1','economy',build,'build-once',revision);
 const balance=copy(s.resources[0]);assert.equal((await send('p1','economy',build,'build-once',revision)).duplicate,true);assert.deepEqual(s.resources[0],balance);
 await assert.rejects(send('p2','movement',{type:'orders',pulse:1,orders:[]},'stale',revision),{code:'stale-revision'});
 const orders=(actor,over)=>s.taskForces.filter(f=>f.ownerId===actor).map(f=>({taskForceId:f.id,mission:'combat',path:[],...(over[f.id]??{})}));
 async function pulse(overA={},overB={}){
  const pulse=s.pulse+1;
  await send('p1','movement',{type:'orders',pulse,orders:orders('p1',overA)});
  const hidden=await read('p2');assert.equal(hidden.orders.length,0);assert.ok(hidden.units.every(u=>u.ownerId==='p2'));
  await send('p1','movement',{type:'lock-orders',pulse});
  await send('p2','movement',{type:'orders',pulse,orders:orders('p2',overB)});
  await send('p2','movement',{type:'lock-orders',pulse});
 }
 await pulse({[a]:{jump:{routeId:'link',destinationHexId:'h-3-2'}}});assert.equal(s.taskForces.find(f=>f.id===a).location.systemId,'east');assert.equal(s.units.find(u=>u.ownerId==='p1').enduranceAge,1);
 const observation=(await read('p1')).contacts.find(c=>c.confirmed);assert.ok(observation);assert.equal(observation.taskForceId,undefined);
 await pulse({}, {[b]:{path:['h-3-2']}});assert.equal(s.status,'awaiting-battle');assert.equal(s.economy.settledPulse,1);
 const e=s.movement.encounters[0];await send('p1','movement',{type:'encounter-decision',encounterId:e.id,choice:'fight'});
 // Test boundary: simulated tactical port, not a claim of real tactical combat.
 const {battle,link}=prepareCampaignBattle(s,e.id,'p1','fixture-battle',engine);
 s.revision++;storage.row={revision:s.revision,state_json:encodedState(s)};reload();
 const u=battle.ships.find(x=>x.owner_id==='p1');u.private_state.trial.condition.damage.tracks.engine.marked=1;u.private_state.trial.ammunitionReserve=1;
 battle.ships.find(x=>x.owner_id==='p2').withdrawn=true;battle.status='finished';battle.winner='p1';battle.turn=2;
 const handoff=finishedBattleHandoff(link,{revision:7,state_json:JSON.stringify(battle)},{id:link.gameId,revision:7,status:'finished'});
 reduceAftermath(s,handoff,'p1',rules);s.revision++;storage.row={revision:s.revision,state_json:encodedState(s)};reload();
 assert.equal(s.status,'active');assert.equal(s.economy.settledPulse,2);assert.equal(s.queues[0].status,'ready');
 const damaged=s.units.find(u=>u.ownerId==='p1');assert.equal(damaged.condition.condition.damage.tracks.engine.marked,1);assert.equal(damaged.condition.inventory.ammunitionReserve,1);
 await send('p1','logistics',{type:'repair',queueId:'engine',unitId:damaged.id,mode:'self',systemId:'engine'});
 await send('p1','economy',{type:'deploy-reinforcement',queueId:s.queues[0].id});
 await pulse({}, {[b]:{path:['h-4-2']}});const repaired=s.units.find(u=>u.id===damaged.id);
 assert.equal(repaired.condition.condition.damage.tracks.engine.marked,0);assert.equal(repaired.enduranceAge,0);assert.equal(repaired.condition.inventory.ammunitionReserve,1);
 await pulse({[a]:{path:['h-3-1']}});assert.equal(s.progression.objectives[0].streak,1);
 await pulse();assert.deepEqual(s.result,{reason:'objective',winner:'p1',pulse:5});assert.equal((await read('p1')).result.summary.repairs,1);assert.equal((await read('p1')).result.summary.reinforcements,1);assert.equal((await read('p2')).result.summary.resources.id,'p2');
 await assert.rejects(send('p1','movement',{type:'orders',pulse:6,orders:[]}),{code:'campaign-completed'});await assert.rejects(read('outsider'),{code:'not-found'});
});
test('catalogue class aliases use published MCV/LCV/HCV fatigue schedules',()=>{
 assert.equal(enduranceEffects('medium',26).penalty,1);assert.equal(enduranceEffects('light-combat-vessel',8).immobile,true);assert.equal(enduranceEffects('heavy',42).penalty,1);
});

test('legacy export fallback cannot return a campaign opponent private snapshot',async()=>{
 let reads=0;
 const db={prepare(){reads++;return {bind(){return {async all(){return {results:[]};}};}};}};
 const context={req:{method:'GET'},db,gameId:'campaign-battle-fixture',game:{host_id:'p1'},members:[],user:{id:'p1'},route:'export'};
 const denied=await gameViewRoute(context);assert.equal(denied.status,403);assert.equal(reads,0);
 const legacy=await gameViewRoute({...context,gameId:'ordinary-skirmish'});assert.equal(legacy.status,200);assert.equal(reads,3);
});
