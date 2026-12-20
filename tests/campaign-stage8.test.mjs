import test from 'node:test';
import assert from 'node:assert/strict';
import {newSetup,testEconomicCampaignDefinition,validateDefinition} from '../shared/campaign-setup.mjs';
import {reduceEconomy,settleEconomyPulse} from '../shared/campaign-economy.mjs';
import {reduceMovement} from '../shared/campaign-movement.mjs';
import {campaignView,validateCampaign,copy,canonical} from '../shared/campaign-state.mjs';
const loc=(hexId,systemId='west')=>({kind:'system',systemId,hexId});
const rules={lookup:id=>id==='cargo'||id==='warship'?{id,class:'heavy_combat',faction:'Centauri',selectable:true,automaticCombatReady:true,dataRevision:1}:null,points:()=>101,
 validate(ps){if(ps.some(p=>!this.lookup(p.catalogId))||ps.length>17)throw new RangeError('Illegal fleet');return ps.map(copy);},
 detectionRank:()=>1,movementCapability:u=>({mobile:true,jump:true,elint:true,shadowRange:1,commerce:u.catalogId==='cargo'})};
function fixture(payment='upfront'){
 const scenario=testEconomicCampaignDefinition();scenario.payment=payment;scenario.economy.income.forEach(x=>x.ep=0);scenario.economy.construction[0].pulses=3;
 scenario.sides.forEach(x=>{x.ep=1000;x.cp=300});
 const s=newSetup({campaignId:'economy',ownerId:'p1',opponentId:'p2',seed:42,scenario,creationFingerprint:'f'.repeat(64)});
 s.status='active';s.setup.consent.forEach(c=>{c.accepted=true;c.ready=true;});
 s.taskForces=[{id:'a',ownerId:'p1',mission:'combat',location:loc('h-0-2')},{id:'b',ownerId:'p2',mission:'combat',location:loc('h-4-2','east')}];
 s.units=s.taskForces.map((f,i)=>({id:'u'+i,ownerId:f.ownerId,taskForceId:f.id,catalogId:i?'warship':'cargo',kind:'ship',condition:{initial:true},purchase:{catalogId:i?'warship':'cargo'},dataRevision:1,combatPoints:101}));
 return validateCampaign(s);
}
const command=(s,c,actor='p1')=>{reduceEconomy(s,c,actor,rules);validateCampaign(s);};
const build=(s,queueId='one',cp=20)=>command(s,{type:'build',queueId,facilityId:'west-yard',purchase:{catalogId:'warship'},cp});
const money=s=>s.resources.find(x=>x.id==='p1');
const pulse=(s,orderA={},orderB={})=>{
 for(const [actor,over] of [['p1',orderA],['p2',orderB]]){
  const orders=s.taskForces.filter(f=>f.ownerId===actor).map(f=>({taskForceId:f.id,mission:'combat',path:[],...(f.id==='a'||f.id==='b'?over:{})}));
  reduceMovement(s,{type:'orders',pulse:s.pulse+1,orders},actor,rules);
  reduceMovement(s,{type:'lock-orders',pulse:s.pulse+1},actor,rules);
 }
};
test('upfront payment, build duration, exactly-once reinforcement and private queues',()=>{
 const s=fixture();build(s);assert.deepEqual([money(s).ep,money(s).cp],[919,280]);assert.equal(campaignView(s,'p2').queues.length,0);
 assert.throws(()=>build(s,'two'),RangeError);
 assert.throws(()=>command(s,{type:'deploy-reinforcement',queueId:'build-alpha-one'}),RangeError);
 pulse(s);pulse(s);assert.equal(s.queues[0].progress,2);assert.equal(s.units.length,2);
 pulse(s);assert.equal(s.queues[0].status,'ready');assert.equal(s.queues[0].completedPulse,3);
 command(s,{type:'deploy-reinforcement',queueId:'build-alpha-one'});assert.equal(s.units.length,3);assert.equal(s.units[2].id,'build-alpha-one-ship');
 assert.equal(s.queues[0].status,'deployed');assert.throws(()=>command(s,{type:'deploy-reinforcement',queueId:'build-alpha-one'}),RangeError);
 assert.throws(()=>build(s),RangeError);assert.equal(money(s).ep,919);
});
test('instalments allocate integer remainders exactly and pause without debt',()=>{
 const s=fixture('instalments');money(s).ep=0;money(s).cp=0;build(s);
 pulse(s);assert.equal(s.queues[0].progress,0);assert.deepEqual([money(s).ep,money(s).cp],[0,0]);
 s.definition.economy.income[0].ep=27;money(s).cp=20;
 pulse(s);assert.equal(s.queues[0].progress,1);assert.equal(s.queues[0].paidEP,27);assert.equal(s.queues[0].paidCP,6);
 pulse(s);pulse(s);assert.equal(s.queues[0].status,'ready');assert.deepEqual([s.queues[0].paidEP,s.queues[0].paidCP],[81,20]);assert.deepEqual([money(s).ep,money(s).cp],[0,0]);
 const before=canonical(s);settleEconomyPulse(s,rules);assert.equal(canonical(s),before);
});
test('construction rejects wrong yard, unavailable hull, inadequate funds, class cap and post-order changes',()=>{
 const s=fixture();assert.throws(()=>command(s,{type:'build',queueId:'x',facilityId:'east-yard',purchase:{catalogId:'warship'}}),RangeError);
 assert.throws(()=>command(s,{type:'build',queueId:'x',facilityId:'west-yard',purchase:{catalogId:'unknown'}}),RangeError);
 money(s).ep=0;assert.throws(()=>build(s),RangeError);money(s).ep=1000;
 s.definition.facilities[0].productionCapacity=3;build(s);build(s,'two');assert.throws(()=>build(s,'three'),RangeError);
 command(s,{type:'cancel-build',queueId:'build-alpha-two'});build(s,'three');
 reduceMovement(s,{type:'orders',pulse:1,orders:[{taskForceId:'a',mission:'combat',path:[]}]},'p1',rules);
 assert.throws(()=>command(s,{type:'cancel-build',queueId:'build-alpha-one'}),RangeError);
});
test('convoy follows prescribed route, earns CP once, waiting and wrong path do not earn credit',()=>{
 const s=fixture();command(s,{type:'assign-convoy',taskForceId:'a',routeId:'west-trade'});
 assert.throws(()=>reduceMovement(s,{type:'orders',pulse:1,orders:[{taskForceId:'a',mission:'convoy',path:['h-0-3']}]},'p1',rules),RangeError);
 pulse(s,{mission:'convoy',path:[]});assert.equal(money(s).cp,300);
 pulse(s,{mission:'convoy',path:['h-1-2','h-2-2']});assert.equal(money(s).cp,350);assert.equal(s.taskForces[0].convoy,undefined);
 pulse(s);assert.equal(money(s).cp,350);
});
test('convoy interrupted by encounter earns nothing until route and all encounter decisions complete',()=>{
 const s=fixture();s.taskForces[1].location=loc('h-1-2');command(s,{type:'assign-convoy',taskForceId:'a',routeId:'west-trade'});
 pulse(s,{mission:'convoy',path:['h-1-2','h-2-2']});
 assert.equal(s.status,'awaiting-battle');assert.equal(s.economy.settledPulse,0);assert.equal(money(s).cp,300);
 const e=s.movement.encounters[0];
 for(const a of ['p1','p2'])reduceMovement(s,{type:'encounter-decision',encounterId:e.id,choice:'decline'},a,rules);
 assert.equal(s.economy.settledPulse,1);assert.equal(money(s).cp,300);
 pulse(s,{mission:'convoy',path:['h-2-2']});assert.equal(money(s).cp,350);
});
test('scenario definitions reject non-adjacent convoy legs, invalid limits and unknown endpoints',()=>{
 const d=testEconomicCampaignDefinition();d.economy.convoys[0].stops[1].hexId='h-4-4';assert.throws(()=>validateDefinition(d),RangeError);
 const e=testEconomicCampaignDefinition();e.economy.construction[0].pulses=0;assert.throws(()=>validateDefinition(e),RangeError);
});
test('hostile yard pauses construction and prevents reinforcement deployment',()=>{
 const s=fixture();build(s);s.taskForces[1].location=loc('h-0-2');
 pulse(s);const e=s.movement.encounters[0];for(const a of ['p1','p2'])reduceMovement(s,{type:'encounter-decision',encounterId:e.id,choice:'decline'},a,rules);
 assert.equal(s.queues[0].progress,0);
 pulse(s,{}, {path:['h-1-2']});assert.equal(s.queues[0].progress,1);
 pulse(s);pulse(s);assert.equal(s.queues[0].status,'ready');
 s.taskForces[1].location=loc('h-0-2');assert.throws(()=>command(s,{type:'deploy-reinforcement',queueId:'build-alpha-one'}),RangeError);
});

test('commerce income can fund a subsequent legal construction purchase',()=>{
 const s=fixture();money(s).cp=0;money(s).ep=51;
 command(s,{type:'assign-convoy',taskForceId:'a',routeId:'west-trade'});
 assert.throws(()=>build(s,'cargo-funded',50),RangeError);
 pulse(s,{mission:'convoy',path:['h-1-2','h-2-2']});
 assert.equal(money(s).cp,50);build(s,'cargo-funded',50);assert.deepEqual([money(s).ep,money(s).cp],[0,0]);
 pulse(s);pulse(s);pulse(s);command(s,{type:'deploy-reinforcement',queueId:'build-alpha-cargo-funded'});
 assert.equal(s.units.length,3);
});
test('cross-system convoy advances only when hyperspace arrival matches the designated endpoint',()=>{
 const s=fixture(),r=s.definition.economy.convoys[0];r.stops=[{systemId:'west',hexId:'h-0-2'},{systemId:'east',hexId:'h-0-0'}];
 command(s,{type:'assign-convoy',taskForceId:'a',routeId:r.id});
 assert.throws(()=>reduceMovement(s,{type:'orders',pulse:1,orders:[{taskForceId:'a',mission:'convoy',path:[],jump:{routeId:'link',destinationHexId:'h-0-1'}}]},'p1',rules),RangeError);
 pulse(s,{mission:'convoy',jump:{routeId:'link',destinationHexId:'h-0-0'}});assert.equal(s.taskForces[0].location.kind,'transit');assert.equal(money(s).cp,300);
 pulse(s,{mission:'convoy'});assert.equal(money(s).cp,300);
 pulse(s,{mission:'convoy'});assert.equal(s.taskForces[0].location.systemId,'east');assert.equal(money(s).cp,350);
});
