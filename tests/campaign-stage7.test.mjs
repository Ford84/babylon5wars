import test from 'node:test';
import assert from 'node:assert/strict';
import {newSetup,testLogisticsCampaignDefinition} from '../shared/campaign-setup.mjs';
import {enduranceEffects,reduceLogistics,settleLogisticsPulse} from '../shared/campaign-logistics.mjs';
import {reduceMovement} from '../shared/campaign-movement.mjs';
import {reduceEconomy} from '../shared/campaign-economy.mjs';
import {copy,canonical,validateCampaign,campaignView} from '../shared/campaign-state.mjs';
const L=(hexId,systemId='west')=>({kind:'system',systemId,hexId});
const systems=[{id:'primary',kind:'structure',section:'primary',boxes:30},{id:'forward',kind:'structure',section:'forward',boxes:32},{id:'gun',kind:'weapon',section:'forward',boxes:5},{id:'gun2',kind:'weapon',section:'forward',boxes:5},{id:'engine',kind:'engine',section:'primary',boxes:10}];
const rules={lookup:id=>({id,class:'heavy_combat',faction:'Centauri',selectable:true,automaticCombatReady:true,dataRevision:1}),points:()=>500,validate:p=>p.map(copy),detectionRank:u=>Math.max(0,2-(u.endurancePenalty??0)),movementCapability:u=>({mobile:!u.enduranceImmobile,jump:true,elint:true,shadowRange:1,commerce:true}),logisticsProfile:u=>({shipClass:u.catalogId,freeThrust:4,systems,repairSupported:true,serviceOperational:true}),repairCriticals(u,ids){for(const x of u.condition.condition.repairCriticals)if(ids.includes(x.id)){x.completedTurn=5;u.condition.condition.effects.engineLoss--;}}};
function condition(catalogId,marks={},hits=[]){return {version:1,initial:false,catalogId,dataRevision:1,sourceTurn:5,condition:{damage:{tracks:Object.fromEntries(systems.map(x=>[x.id,{marked:marks[x.id]??0}])),destroyedSections:marks.forward===32?['forward']:[],shipDestroyed:false},effects:{engineLoss:hits.length},repairCriticals:hits},inventory:{ammunitionReserve:2},advanced:{},jump:null,fighterFlights:[],shuttles:[]};}
function fixture(klass='heavy_combat'){
 const scenario=testLogisticsCampaignDefinition();scenario.maxPulses=100;scenario.economy.income.forEach(x=>x.ep=0);
 const s=newSetup({campaignId:'logistics',ownerId:'p1',opponentId:'p2',seed:42,scenario,creationFingerprint:'a'.repeat(64)});
 s.status='active';s.setup.consent.forEach(c=>{c.accepted=true;c.ready=true;});
 s.taskForces=[{id:'a',ownerId:'p1',mission:'combat',location:L('h-0-2')},{id:'b',ownerId:'p2',mission:'combat',location:L('h-4-2','east')}];
 s.units=s.taskForces.map((f,i)=>({id:'u'+i,ownerId:f.ownerId,taskForceId:f.id,catalogId:i?'capital':klass,kind:'ship',condition:{initial:true},purchase:{catalogId:i?'capital':klass},dataRevision:1,combatPoints:500}));
 return validateCampaign(s);
}
const cmd=(s,c,a='p1')=>{reduceLogistics(s,c,a,rules);validateCampaign(s);};
const repair=(s,options)=>cmd(s,{type:'repair',queueId:'one',unitId:'u0',...options});
const balance=s=>s.resources.find(x=>x.id==='p1');
function pulse(s,a={},b={}){
 for(const [actor,o] of [['p1',a],['p2',b]]){
  const orders=s.taskForces.filter(f=>f.ownerId===actor).map(f=>({taskForceId:f.id,mission:'combat',path:[],...(f.id==='a'||f.id==='b'?o:{})}));
  reduceMovement(s,{type:'orders',pulse:s.pulse+1,orders},actor,rules);reduceMovement(s,{type:'lock-orders',pulse:s.pulse+1},actor,rules);
 }
}
test('Table 18 boundary and penalty schedules',()=>{
 assert.equal(enduranceEffects('fighter',1).destroyed,false);assert.equal(enduranceEffects('fighter',2).destroyed,true);
 assert.equal(enduranceEffects('light_combat',7).immobile,false);assert.equal(enduranceEffects('light_combat',8).immobile,true);assert.equal(enduranceEffects('light_combat',9).destroyed,false);assert.equal(enduranceEffects('light_combat',10).destroyed,true);
 assert.equal(enduranceEffects('medium_combat',25).penalty,0);assert.equal(enduranceEffects('medium_combat',26).penalty,1);
 assert.equal(enduranceEffects('heavy_combat',41).penalty,0);assert.equal(enduranceEffects('heavy_combat',42).penalty,1);assert.equal(enduranceEffects('capital',62).penalty,1);
});
test('self repair: five boxes per pulse rounded up and one pulse per recorded critical',()=>{
 const s=fixture();s.units[0].condition=condition('heavy_combat',{engine:6},[{id:'critical-1',systemId:'engine'}]);
 repair(s,{mode:'self',systemId:'engine'});assert.equal(s.queues[0].duration,3);
 pulse(s);pulse(s);assert.equal(s.units[0].condition.condition.damage.tracks.engine.marked,6);
 pulse(s);assert.equal(s.units[0].condition.condition.damage.tracks.engine.marked,0);assert.equal(s.units[0].condition.condition.effects.engineLoss,0);
 assert.equal(s.units[0].condition.inventory.ammunitionReserve,2);assert.equal(s.queues[0].status,'completed');assert.equal(balance(s).ep,1000);
 const before=canonical(s);settleLogisticsPulse(s,rules);assert.equal(canonical(s),before);
});
test('self repair rejects structure and destroyed systems; no queue duplication',()=>{
 const s=fixture();s.units[0].condition=condition('heavy_combat',{forward:4,gun:5,engine:1});
 assert.throws(()=>repair(s,{mode:'self',systemId:'forward'}),RangeError);assert.throws(()=>repair(s,{mode:'self',systemId:'gun'}),RangeError);
 repair(s,{mode:'self',systemId:'engine'});assert.throws(()=>cmd(s,{type:'repair',queueId:'two',unitId:'u0',mode:'self',systemId:'engine'}),RangeError);
});
test('facility repairs require primary first, Table 17 costs, three/four pulse timing and shared CP/EP',()=>{
 const s=fixture();s.units[0].condition=condition('heavy_combat',{primary:10,forward:10,gun:5,gun2:5});
 assert.throws(()=>repair(s,{mode:'facility',section:'forward',facilityId:'west-yard'}),RangeError);
 repair(s,{mode:'facility',section:'primary',facilityId:'west-yard',cp:10});
 assert.equal(s.queues[0].cost,50);assert.deepEqual([balance(s).ep,balance(s).cp],[960,290]);
 for(let i=0;i<4;i++)pulse(s);assert.equal(s.units[0].condition.condition.damage.tracks.primary.marked,0);
 cmd(s,{type:'repair',queueId:'two',unitId:'u0',mode:'facility',section:'forward',facilityId:'west-yard'});
 assert.equal(s.queues[1].cost,60);assert.equal(s.queues[1].duration,3);
 for(let i=0;i<3;i++)pulse(s);
 assert.equal(s.units[0].condition.condition.damage.tracks.gun.marked,0);assert.equal(s.units[0].condition.condition.damage.tracks.forward.marked,0);
 assert.equal(balance(s).ep,900);
});
test('destroyed section requires shipyard and replacement percentage; yard capacity is enforced',()=>{
 const s=fixture();s.units[0].condition=condition('heavy_combat',{forward:32,gun:5,gun2:5});
 s.definition.facilities[0].productionCapacity=0;assert.throws(()=>repair(s,{mode:'facility',section:'forward',facilityId:'west-yard'}),RangeError);
 s.definition.facilities[0].productionCapacity=1;s.definition.economy.construction[0].pulses=20;
 s.definition.facilities[0].repairCapacity=1;repair(s,{mode:'facility',section:'forward',facilityId:'west-yard'});assert.equal(s.queues[0].duration,5);assert.equal(s.queues[0].cost,125);
 const other=copy(s.units[0]);other.id='u2';s.units.push(other);
 assert.throws(()=>cmd(s,{type:'repair',queueId:'two',unitId:'u2',mode:'facility',section:'forward',facilityId:'west-yard'}),RangeError);
 for(let i=0;i<5;i++)pulse(s);assert.deepEqual(s.units[0].condition.condition.damage.destroyedSections,[]);
});
test('supply requires full stationary pulse; moving away or arriving is not resupply',()=>{
 const s=fixture('light_combat');s.units[0].enduranceAge=5;s.units[0].endurancePenalty=0;s.units[0].enduranceImmobile=false;
 pulse(s,{path:['h-1-2']});assert.equal(s.units[0].enduranceAge,6);
 pulse(s,{path:['h-0-2']});assert.equal(s.units[0].enduranceAge,7);
 pulse(s);assert.equal(s.units[0].enduranceAge,0);
});
test('fatigue and derelict/self-destruct policies; no enemy private loss details',()=>{
 const s=fixture('heavy_combat');s.taskForces[0].location=L('h-2-2');s.units[0].enduranceAge=47;s.units[0].endurancePenalty=3;s.units[0].enduranceImmobile=false;
 pulse(s);assert.equal(s.units.some(u=>u.id==='u0'),false);assert.equal(s.logistics.losses[0].disposition,'derelict');assert.equal(campaignView(s,'p2').logistics.losses.length,0);
 const t=fixture('heavy_combat');t.taskForces[0].location=L('h-2-2');t.units[0].enduranceAge=47;t.units[0].endurancePenalty=3;t.units[0].enduranceImmobile=false;
 cmd(t,{type:'derelict-policy',unitId:'u0',choice:'self-destruct'});pulse(t);assert.equal(t.logistics.losses[0].disposition,'destroyed');
});
test('LCV stops at 8 pulses and is destroyed at 10; endurance can be disabled',()=>{
 const s=fixture('light_combat');s.taskForces[0].location=L('h-2-2');s.units[0].enduranceAge=7;s.units[0].endurancePenalty=0;s.units[0].enduranceImmobile=false;
 pulse(s);assert.equal(s.units[0].enduranceImmobile,true);
 assert.throws(()=>reduceMovement(s,{type:'orders',pulse:2,orders:[{taskForceId:'a',mission:'combat',path:['h-3-2']}]},'p1',rules),RangeError);
 pulse(s);pulse(s);assert.equal(s.logistics.losses[0].disposition,'destroyed');
 const t=fixture('light_combat');t.definition.endurance=false;t.taskForces[0].location=L('h-2-2');for(let i=0;i<11;i++)pulse(t);assert.equal(t.units.length,2);
});
test('facility repair pauses away from provider and cannot be paid twice; economy shares resource balance',()=>{
 const s=fixture();s.units[0].condition=condition('heavy_combat',{forward:10});
 repair(s,{mode:'facility',section:'forward',facilityId:'west-yard'});
 pulse(s,{path:['h-1-2']});assert.equal(s.queues[0].progress,0);pulse(s,{path:['h-0-2']});assert.equal(s.queues[0].progress,0);
 pulse(s);assert.equal(s.queues[0].progress,1);
 reduceEconomy(s,{type:'build',queueId:'ship',facilityId:'west-yard',purchase:{catalogId:'heavy_combat'}},'p1',rules);
 assert.equal(balance(s).ep,470);assert.equal(s.queues.length,2);validateCampaign(s);
});

test('enemy discovers and claims derelict, tows to base, then releases after seeded 2d6 without duplicating hull',()=>{
 const s=fixture('heavy_combat');s.taskForces[0].location=L('h-2-2');s.taskForces[1].location=L('h-2-2');
 s.definition.facilities[1].systemId='west';s.definition.facilities[1].hexId='h-3-2';
 s.units[0].enduranceAge=47;s.units[0].endurancePenalty=3;s.units[0].enduranceImmobile=false;
 pulse(s);const x=s.logistics.losses[0];assert.equal(x.recoveryStatus,'unclaimed');assert.equal(s.units.length,1);
 assert.deepEqual(campaignView(s,'p2').logistics.discoveredDerelicts,[{id:x.id,location:L('h-2-2')}]);
 assert.throws(()=>cmd(s,{type:'claim-derelict',lossId:x.id,taskForceId:'b'},'p1'),RangeError);
 cmd(s,{type:'claim-derelict',lossId:x.id,taskForceId:'b'},'p2');assert.equal(x.recoveryStatus,'towing');
 assert.throws(()=>reduceMovement(s,{type:'orders',pulse:2,orders:[{taskForceId:'b',mission:'convoy',path:['h-3-2']}]},'p2',rules),RangeError);
 pulse(s,{}, {path:['h-3-2']});assert.deepEqual(x.location,L('h-3-2'));
 cmd(s,{type:'dock-derelict',lossId:x.id,facilityId:'east-yard'},'p2');
 assert.ok(x.duration>=2&&x.duration<=12);assert.equal(s.rolls.length,2);
 assert.throws(()=>cmd(s,{type:'release-derelict',lossId:x.id},'p2'),RangeError);
 for(let i=0;i<x.duration;i++)pulse(s);
 assert.equal(x.recoveryStatus,'ready');
 cmd(s,{type:'release-derelict',lossId:x.id},'p2');assert.equal(s.units.length,2);assert.equal(s.units.find(u=>u.id==='u0').ownerId,'p2');assert.equal(s.units.find(u=>u.id==='u0').enduranceAge,0);
 assert.throws(()=>cmd(s,{type:'release-derelict',lossId:x.id},'p2'),RangeError);assert.equal(x.recoveryStatus,'released');
});
test('designated repair and supply ship must remain co-located for a full pulse',()=>{
 const s=fixture();s.definition.facilities[0].supply=false;s.taskForces[0].location=L('h-1-2');
 s.definition.logistics.serviceHulls=[{catalogId:'capital',repairCapacity:1,supply:true}];
 s.taskForces.push({id:'repairer',ownerId:'p1',mission:'combat',location:L('h-1-2')});
 const u=copy(s.units[1]);u.id='service';u.ownerId='p1';u.taskForceId='repairer';s.units.push(u);
 s.units[0].condition=condition('heavy_combat',{forward:10});s.units[0].enduranceAge=12;s.units[0].endurancePenalty=0;s.units[0].enduranceImmobile=false;
 repair(s,{mode:'facility',section:'forward',serviceUnitId:'service'});pulse(s);assert.equal(s.units[0].enduranceAge,0);assert.equal(s.queues[0].progress,1);
 pulse(s,{path:['h-2-2']});assert.equal(s.units[0].enduranceAge,1);assert.equal(s.queues[0].progress,1);
});
