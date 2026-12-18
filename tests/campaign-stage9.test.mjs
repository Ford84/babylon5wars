import test from 'node:test';
import assert from 'node:assert/strict';
import {newSetup,testProgressionCampaignDefinition,testCampaignDefinition,reduceSetup,validateDefinition} from '../shared/campaign-setup.mjs';
import {reduceMovement} from '../shared/campaign-movement.mjs';
import {reduceAftermath} from '../shared/campaign-aftermath.mjs';
import {settleCampaignPulse,reduceProgression} from '../shared/campaign-progression.mjs';
import {validateCampaign,campaignView,copy,canonical,encodedState} from '../shared/campaign-state.mjs';
import {applyCampaignCommand,loadCampaign} from '../worker/campaign-persistence.mjs';
const L=(systemId,hexId)=>({kind:'system',systemId,hexId});
const rules={lookup:id=>({id,class:'heavy_combat',faction:'Centauri',selectable:true,automaticCombatReady:true,dataRevision:1}),points:()=>200,validate:p=>p.map(copy),validateCombined(){},detectionRank:()=>1,movementCapability:()=>({mobile:true,jump:true,elint:true,shadowRange:1,commerce:true}),logisticsProfile:()=>({shipClass:'heavy_combat',freeThrust:10,systems:[],serviceOperational:true}),destroyed:x=>!!x.private_state.trial.condition.damage.shipDestroyed,settleCraft:()=>[]};
function fixture({hold=1,limit=10,elimination=false,legacy=false}={}){
 const scenario=legacy?testCampaignDefinition():testProgressionCampaignDefinition();scenario.maxPulses=limit;if(!legacy)scenario.progression={holdPulses:hold,elimination};
 const s=newSetup({campaignId:'progression',ownerId:'p1',opponentId:'p2',seed:42,scenario,creationFingerprint:'a'.repeat(64)});
 for(const [actor,systemId,hexId] of [['p1','west','h-0-2'],['p2','east','h-4-2']]){
  if(actor==='p2')reduceSetup(s,{type:'accept'},actor,rules);
  reduceSetup(s,{type:'deploy',ships:[{catalogId:'hull',systemId,hexId}]},actor,rules);
 }
 reduceSetup(s,{type:'start'},'p1',rules);return validateCampaign(s);
}
const fleet=(s,a)=>s.taskForces.find(f=>f.ownerId===a);
const ownOrders=(s,a,over={})=>s.taskForces.filter(f=>f.ownerId===a).map(f=>({taskForceId:f.id,mission:'combat',path:[],...over}));
function pulse(s,a={},b={},reverse=false){
 const p=s.pulse+1;
 for(const [actor,o] of (reverse?[['p2',b],['p1',a]]:[['p1',a],['p2',b]])){
  reduceMovement(s,{type:'orders',pulse:p,orders:ownOrders(s,actor,o)},actor,rules);
  reduceMovement(s,{type:'lock-orders',pulse:p},actor,rules);
 }
}
function objective(s,slot,systemId,hexId){Object.assign(s.definition.objectives.find(o=>o.slot===slot),{systemId,hexId});}
function decline(s,e){for(const a of ['p1','p2'])reduceMovement(s,{type:'encounter-decision',encounterId:e.id,choice:'decline'},a,rules);}
test('setup to objective victory: two consecutive settled pulses, save/reload, immutable final result',()=>{
 let s=fixture({hold:2});objective(s,'alpha','west','h-1-2');
 pulse(s,{path:['h-1-2']});assert.equal(s.status,'active');assert.equal(s.progression.objectives[0].streak,1);
 const before=canonical(s);settleCampaignPulse(s,rules);assert.equal(canonical(s),before);
 s=validateCampaign(JSON.parse(encodedState(s)));pulse(s);
 assert.deepEqual(s.result,{reason:'objective',winner:'p1',pulse:2});assert.equal(s.status,'completed');
 assert.equal(s.economy.settledPulse,2);assert.equal(s.logistics.settledPulse,2);assert.equal(s.resources[0].ep,1200);
 assert.equal(campaignView(s,'p2').result.outcome,'defeat');assert.equal(campaignView(s,'p1').result.summary.survivingUnits,1);
 assert.equal(campaignView(s,'p2').progression.objectives.length,1);assert.equal(campaignView(s,'p2').progression.objectives[0].slot,'beta');
 assert.throws(()=>reduceMovement(s,{type:'orders',pulse:3,orders:ownOrders(s,'p1')},'p1',rules),RangeError);
});
test('leaving a held objective resets its consecutive pulse streak',()=>{
 const s=fixture({hold:2});objective(s,'alpha','west','h-1-2');
 pulse(s,{path:['h-1-2']});pulse(s,{path:['h-2-2']});assert.equal(s.progression.objectives[0].streak,0);
 pulse(s,{path:['h-1-2']});assert.equal(s.status,'active');pulse(s);assert.equal(s.result.winner,'p1');
});
test('simultaneous objectives are a draw independent of lock order',()=>{
 const a=fixture(),b=copy(a);for(const s of [a,b]){objective(s,'alpha','west','h-1-2');objective(s,'beta','east','h-3-2');}
 pulse(a,{path:['h-1-2']},{path:['h-3-2']});pulse(b,{path:['h-1-2']},{path:['h-3-2']},true);
 assert.deepEqual(a.result,{reason:'simultaneous-objectives',winner:null,pulse:1});assert.deepEqual(a,b);
});
test('final pulse waits for declined encounters; contested objective never grants control',()=>{
 const s=fixture({limit:1});objective(s,'alpha','west','h-1-2');fleet(s,'p2').location=L('west','h-2-2');
 pulse(s,{path:['h-1-2']},{path:['h-1-2']});assert.equal(s.status,'awaiting-battle');assert.equal(s.result,undefined);assert.equal(s.economy.settledPulse,0);
 const e=s.movement.encounters[0];reduceMovement(s,{type:'encounter-decision',encounterId:e.id,choice:'decline'},'p1',rules);assert.equal(s.status,'awaiting-battle');
 reduceMovement(s,{type:'encounter-decision',encounterId:e.id,choice:'decline'},'p2',rules);
 assert.deepEqual(s.result,{reason:'pulse-limit',winner:null,pulse:1});assert.equal(s.economy.settledPulse,1);assert.equal(s.logistics.settledPulse,1);
});
function linkedBattle(s,e,winner){
 const us=s.units.filter(u=>e.taskForceIds.includes(u.taskForceId));
 const unitMap=us.map(u=>({campaignUnitId:u.id,battleUnitId:'battle-'+u.id,ownerId:u.ownerId,taskForceId:u.taskForceId}));
 const link={id:e.id,encounterId:e.id,gameId:'game-'+e.id,pulse:s.pulse,taskForceIds:copy(e.taskForceIds),unitMap,status:'active'};
 e.status='battle-active';e.decisions[0].choice='fight';e.battleId=link.gameId;s.battleLinks.push(link);
 return {gameId:link.gameId,battleRevision:7,winner,unitMap:copy(unitMap),state:{status:'finished',turn:5,winner,ships:us.map(u=>({id:'battle-'+u.id,owner_id:u.ownerId,withdrawn:u.ownerId!==winner,private_state:{trial:{libraryId:u.catalogId,shipDataRevision:1,condition:{damage:{tracks:{hull:{marked:1}}},effects:{},lastCriticalTurn:5},ammunitionReserve:1}}})),fighterFlights:[],shuttles:[]}};
}
test('battle winner controls final objective despite defeated fleet awaiting retreat; other encounters must settle first',()=>{
 const s=fixture({limit:1});objective(s,'alpha','west','h-1-2');fleet(s,'p2').location=L('west','h-2-2');
 for(const a of ['p1','p2']){
  const f={id:'extra-'+a,ownerId:a,location:L('east','h-1-2'),mission:'combat'};s.taskForces.push(f);
  s.units.push({...copy(s.units.find(u=>u.ownerId===a)),id:'unit-'+a,taskForceId:f.id});
 }
 // Keep the extra fleets stationary, not the movement of the first fleets.
 const p=1;
 for(const a of ['p1','p2']){
  const orders=ownOrders(s,a).map(o=>o.taskForceId===fleet(s,a).id?{...o,path:['h-1-2']}:o);
  reduceMovement(s,{type:'orders',pulse:p,orders},a,rules);reduceMovement(s,{type:'lock-orders',pulse:p},a,rules);
 }
 const main=s.movement.encounters.find(e=>e.location.systemId==='west'),other=s.movement.encounters.find(e=>e.location.systemId==='east');
 const h=linkedBattle(s,main,'p1');reduceAftermath(s,h,'p1',rules);
 assert.equal(s.status,'awaiting-battle');assert.equal(s.result,undefined);assert.equal(s.economy.settledPulse,0);
 decline(s,other);
 assert.deepEqual(s.result,{reason:'objective',winner:'p1',pulse:1});
 assert.equal(campaignView(s,'p1').result.summary.battlesWon,1);assert.equal(campaignView(s,'p2').result.summary.battles,1);
 const before=canonical(s);reduceAftermath(s,h,'p2',rules);assert.equal(canonical(s),before);
});
test('legacy limit completes rather than deadlocks; already-stuck legacy state can finalise without an extra pulse',()=>{
 const s=fixture({legacy:true,limit:1});pulse(s);assert.equal(s.result.reason,'pulse-limit');
 const t=fixture({legacy:true,limit:1});t.pulse=1;reduceProgression(t,{type:'finalise'},'p1',rules);validateCampaign(t);assert.equal(t.result.pulse,1);
 assert.throws(()=>reduceProgression(fixture(),{type:'finalise'},'p1',rules),RangeError);
});
test('optional elimination respects queued ships; empty side can lock orders without a fleet',()=>{
 const s=fixture({elimination:true});s.units=s.units.filter(u=>u.ownerId==='p1');s.taskForces=s.taskForces.filter(f=>f.ownerId==='p1');pulse(s);assert.equal(s.result.reason,'elimination');assert.equal(s.result.winner,'p1');
 const t=fixture({elimination:true});t.units=[];t.taskForces=[];pulse(t);assert.equal(t.result.reason,'mutual-elimination');
 const u=fixture({elimination:true});u.units=u.units.filter(x=>x.ownerId==='p1');u.taskForces=u.taskForces.filter(x=>x.ownerId==='p1');
 // Use a legal production queue, not a fake survival flag.
 const {economy}=u.definition;economy.construction[0].pulses=2;
 u.queues.push({id:'build-beta-one',kind:'construction',ownerId:'p2',facilityId:'east-yard',purchase:{catalogId:'hull'},catalogId:'hull',dataRevision:1,shipClass:'heavy_combat',combatPoints:200,cost:200,duration:2,epCost:200,cpCost:0,paidEP:200,paidCP:0,progress:0,startedPulse:0,status:'building'});
 u.resources.find(b=>b.id==='p2').ep-=200;pulse(u);assert.equal(u.status,'active');
});
test('invalid scenario and forged result rejected; completion summary contains own aggregates only',()=>{
 const d=testProgressionCampaignDefinition();d.progression.holdPulses=0;assert.throws(()=>validateDefinition(d),RangeError);
 const s=fixture({limit:1});pulse(s);const v=campaignView(s,'p1');assert.equal(v.result.summary.resources.id,'p1');assert.equal(v.result.summary.resources.ep,1100);
 const bad=copy(s);bad.result.winner='p2';assert.throws(()=>validateCampaign(bad),RangeError);
 const other=copy(s);other.result.pulse=2;assert.throws(()=>validateCampaign(other),RangeError);
});
test('durable final lock receipt replays after completion; new commands cannot reopen or advance',async()=>{
 let s=fixture({limit:1});const storage={row:{revision:s.revision,state_json:encodedState(s)},writes:0};
 const db={prepare(sql){return {bind(...a){return {async first(){return a[0]===s.id?copy(storage.row):null;},async run(){const [revision,state,id,expected]=a;if(id!==s.id||expected!==storage.row.revision)return {meta:{changes:0}};storage.row={revision,state_json:state};storage.writes++;return {meta:{changes:1}};}}}}}};
 const send=(actor,rev,commandId,command)=>applyCampaignCommand(db,{campaignId:s.id,actorId:actor,expectedRevision:rev,commandId,command},(x,c,a)=>reduceMovement(x,c,a,rules));
 await send('p1',0,'o1',{type:'orders',pulse:1,orders:ownOrders(s,'p1')});
 await send('p2',1,'o2',{type:'orders',pulse:1,orders:ownOrders(s,'p2')});
 await send('p1',2,'l1',{type:'lock-orders',pulse:1});const command={type:'lock-orders',pulse:1};
 const result=await send('p2',3,'l2',command);assert.equal(result.view.status,'completed');assert.equal(result.view.result.reason,'pulse-limit');
 const retry=await send('p2',3,'l2',command);assert.equal(retry.duplicate,true);assert.equal(storage.writes,4);
 await assert.rejects(send('p1',4,'new',{type:'orders',pulse:2,orders:ownOrders(s,'p1')}),{code:'campaign-completed'});
 assert.equal((await loadCampaign(db,s.id,'p2')).result.outcome,'draw');await assert.rejects(loadCampaign(db,s.id,'outsider'),{code:'not-found'});
});
