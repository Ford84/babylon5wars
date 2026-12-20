import test from 'node:test';
import assert from 'node:assert/strict';
import {copy,validateCampaign,campaignView,canonical} from '../shared/campaign-state.mjs';
import {newSetup,testCampaignDefinition,reduceSetup} from '../shared/campaign-setup.mjs';
import {detectionRank,detectionRanges,observeFleet,refreshContacts} from '../shared/campaign-intelligence.mjs';
import {reduceMovement} from '../shared/campaign-movement.mjs';

const rules={detectionRank:u=>Number(u.catalogId.slice(-1)),movementCapability:u=>({mobile:true,jump:true,elint:false,shadowRange:Number(u.catalogId.slice(-1)),commerce:true})};
const L=(hexId,systemId='west')=>({kind:'system',systemId,hexId});
function fixture({rank=2,target='h-2-2',visibility='secret'}={}){
 const s=newSetup({campaignId:'intel-fixture',ownerId:'p1',opponentId:'p2',seed:42,scenario:{...testCampaignDefinition(),visibility},creationFingerprint:'b'.repeat(64)});
 s.status='active';s.setup.consent.forEach(c=>{c.accepted=true;c.ready=true;});
 s.taskForces=[{id:'friendly-fleet',ownerId:'p1',location:L('h-0-2')},{id:'private-enemy-fleet',ownerId:'p2',location:L(target)}];
 s.units=[{id:'friendly-unit',ownerId:'p1',taskForceId:'friendly-fleet',catalogId:'sensor-'+rank,kind:'ship',condition:{initial:true}},{id:'private-enemy-unit',ownerId:'p2',taskForceId:'private-enemy-fleet',catalogId:'enemy-2',kind:'ship',condition:{initial:true}}];return s;
}
const view=s=>campaignView(s,'p1');
const a=s=>s.taskForces[0],b=s=>s.taskForces[1];
const obs=s=>observeFleet(s,a(s),b(s),rules);
function pulse(s,first,second,reverse=false){for(const [actor,f,o] of [['p1',a(s),first],['p2',b(s),second]])reduceMovement(s,{type:'orders',pulse:s.pulse+1,orders:[{taskForceId:f.id,mission:'combat',...o}]},actor,rules);for(const actor of reverse?['p2','p1']:['p1','p2'])reduceMovement(s,{type:'lock-orders',pulse:s.pulse+1},actor,rules);validateCampaign(s);}
test('Table 16: exact threshold bands and convoy downgrade',()=>{
 for(const [p,n] of [[{kind:'fighter',ew:99,advanced:true},0],[{ew:0},1],[{ew:11},1],[{ew:12},2],[{ew:13},2],[{base:true,ew:11},2],[{base:true,ew:12},3],[{elint:true,ew:9},2],[{elint:true,ew:10},4],[{elint:true,ew:14},4],[{elint:true,ew:15},5],[{advanced:true,ew:1},5]])assert.equal(detectionRank(p),n);
 for(let n=0;n<=5;n++){assert.deepEqual(detectionRanges(n),{ships:n,fighters:n===5?1:0});assert.deepEqual(detectionRanges(n,'convoy'),{ships:Math.max(0,n-1),fighters:0});assert.deepEqual(detectionRanges(n,'silent-running'),{ships:0,fighters:0});}
});
test('ship and fighter boundaries, sensor sharing and concealment',()=>{
 const s=fixture({rank:5,target:'h-1-2'});s.units.push({id:'hidden-fighter',ownerId:'p2',taskForceId:b(s).id,catalogId:'fighter-0',kind:'fighter',condition:{initial:true}});
 assert.deepEqual(obs(s).types,['ship','fighter']);b(s).location=L('h-2-2');assert.deepEqual(obs(s).types,['ship']);
 a(s).mission='convoy';b(s).location=L('h-1-2');assert.deepEqual(obs(s).types,['ship']);
 for(const mission of ['ambush','silent-running']){b(s).mission=mission;assert.equal(obs(s),null);b(s).location=L('h-0-2');assert.deepEqual(obs(s).types,['ship','fighter']);b(s).location=L('h-1-2');}
 b(s).mission='combat';a(s).mission='silent-running';assert.equal(obs(s),null);
 a(s).mission='ambush';assert.deepEqual(obs(s).types,['ship','fighter']);
 b(s).location=L('h-1-2','east');assert.equal(obs(s),null);b(s).location={kind:'transit',routeId:'link',destinationId:'east',destinationHexId:'h-1-2',remaining:1};assert.equal(obs(s),null);
 const f=fixture();f.units[0].kind='fighter';assert.equal(obs(f),null);b(f).location=L('h-0-2');assert.deepEqual(obs(f).types,['ship']);
 const g=fixture({rank:1});g.taskForces.push({id:'scout',ownerId:'p1',location:L('h-4-2')});g.units.push({id:'scout-unit',ownerId:'p1',taskForceId:'scout',catalogId:'sensor-5',kind:'ship',condition:{initial:true}});refreshContacts(g,rules);assert.equal(view(g).contacts.length,1);
});
test('private contact acquisition, loss, reacquisition and saved projection',()=>{
 const s=fixture();refreshContacts(s,rules);const first=view(s).contacts[0];assert.equal(first.confirmed,true);assert.equal(first.firstSeen,0);assert.equal(first.lastSeen,0);
 assert.deepEqual(Object.keys(first).sort(),['confirmed','firstSeen','id','lastSeen','location','types'].sort());
 const serial=JSON.stringify(view(s));for(const privateValue of ['private-enemy-fleet','private-enemy-unit','enemy-2','taskForceId":"private','visibleFleets','rngState','receipts'])assert.equal(serial.includes(privateValue),false);
 s.pulse=1;b(s).location=L('h-4-2');refreshContacts(s,rules);let stale=view(s).contacts[0];assert.equal(stale.id,first.id);assert.equal(stale.confirmed,false);assert.equal(stale.lastSeen,0);assert.deepEqual(stale.location,first.location);
 s.pulse=2;b(s).location=L('h-1-2');refreshContacts(s,rules);const again=view(s).contacts[0];assert.equal(again.id,first.id);assert.equal(again.confirmed,true);assert.equal(again.lastSeen,2);assert.deepEqual(view(copy(s)),view(s));
 assert.throws(()=>campaignView(s,'outsider'),RangeError);const bad=copy(s);bad.contacts[0].taskForceId=bad.taskForces.find(f=>f.ownerId===bad.contacts[0].ownerId).id;assert.throws(()=>validateCampaign(bad),RangeError);
});
test('open map reveals counters and ordinary composition, not ambush contents or orders',()=>{
 const s=fixture({visibility:'open'});refreshContacts(s,rules);assert.deepEqual(view(s).visibleFleets[0].composition,[{catalogId:'enemy-2',kind:'ship'}]);b(s).mission='ambush';refreshContacts(s,rules);assert.equal(view(s).visibleFleets[0].composition,undefined);assert.equal(view(s).visibleFleets[0].location.hexId,'h-2-2');assert.equal(view(s).contacts[0].confirmed,false);
 reduceMovement(s,{type:'orders',pulse:1,orders:[{taskForceId:b(s).id,mission:'combat',path:['h-3-2']}]},'p2',rules);assert.equal(view(s).orders.length,0);assert.equal(view(s).visibleFleets[0].location.hexId,'h-2-2');
});
test('secret pursuit updates observed target and never follows undetected live coordinates',()=>{
 const s=fixture({rank:3,target:'h-0-3'});refreshContacts(s,rules);const ref=view(s).contacts[0].id;
 assert.throws(()=>reduceMovement(s,{type:'orders',pulse:1,orders:[{taskForceId:a(s).id,mission:'intercept',targetId:b(s).id}]},'p1',rules),RangeError);
 pulse(s,{mission:'intercept',targetId:ref},{path:['h-1-3']});assert.equal(a(s).location.hexId,'h-1-2');assert.equal(view(s).contacts[0].location.hexId,'h-1-3');
 const hidden=fixture({rank:3,target:'h-0-3'});refreshContacts(hidden,rules);const contact=view(hidden).contacts[0].id;
 pulse(hidden,{mission:'intercept',targetId:contact},{mission:'silent-running',path:['h-1-3']});assert.equal(a(hidden).location.hexId,'h-0-3');assert.equal(view(hidden).contacts[0].confirmed,false);assert.equal(view(hidden).contacts[0].location.hexId,'h-0-3');
});
test('final lock refreshes contacts, retains deterministic observation and private pending orders',()=>{
 const s=fixture({rank:1,target:'h-2-2'});refreshContacts(s,rules);assert.equal(view(s).contacts.length,0);const t=copy(s);
 reduceMovement(s,{type:'orders',pulse:1,orders:[{taskForceId:b(s).id,mission:'combat',path:['h-1-2']}]},'p2',rules);reduceMovement(s,{type:'lock-orders',pulse:1},'p2',rules);assert.equal(view(s).contacts.length,0);assert.equal(view(s).orders.length,0);
 reduceMovement(s,{type:'orders',pulse:1,orders:[{taskForceId:a(s).id,mission:'combat'}]},'p1',rules);reduceMovement(s,{type:'lock-orders',pulse:1},'p1',rules);
 pulse(t,{}, {path:['h-1-2']});assert.equal(canonical(s),canonical(t));assert.equal(view(s).contacts[0].confirmed,true);assert.equal(view(s).contacts[0].lastSeen,1);
});
test('campaign start generates contacts only after mutual consent and deployment',()=>{
 const s=fixture();s.status='setup';const r={...rules,validateCombined(){}};reduceSetup(s,{type:'start'},'p1',r);assert.equal(s.status,'active');assert.equal(view(s).contacts[0].confirmed,true);
});
