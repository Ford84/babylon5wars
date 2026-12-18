import test from 'node:test';
import assert from 'node:assert/strict';
import {copy,validateCampaign,campaignView} from '../shared/campaign-state.mjs';
import {newSetup,testCampaignDefinition} from '../shared/campaign-setup.mjs';
import {reduceMovement} from '../shared/campaign-movement.mjs';
import {insertCampaign,loadCampaign,applyCampaignCommand} from '../worker/campaign-persistence.mjs';

const rules={detectionRank:()=>2,movementCapability:u=>({mobile:u.catalogId!=='base',jump:u.catalogId==='jump'||u.catalogId==='scout',elint:u.catalogId==='scout',shadowRange:2,commerce:u.catalogId==='cargo'})};
const L=(systemId,hexId)=>({kind:'system',systemId,hexId});
function fixture({visibility='open',alpha='jump',beta='jump',seed=12345,missions=true}={}){
 const s=newSetup({campaignId:'fixture',ownerId:'p1',opponentId:'p2',seed,scenario:{...testCampaignDefinition(),visibility,missions},creationFingerprint:'a'.repeat(64)});
 s.setup.consent.forEach(c=>{c.accepted=true;c.ready=true;});s.status='active';
 s.taskForces=[{id:'a',ownerId:'p1',location:L('west','h-0-2')},{id:'b',ownerId:'p2',location:L('east','h-4-2')}];
 s.units=[{id:'a1',ownerId:'p1',taskForceId:'a',catalogId:alpha,kind:'ship',condition:{initial:true}},{id:'b1',ownerId:'p2',taskForceId:'b',catalogId:beta,kind:'ship',condition:{initial:true}}];return validateCampaign(s);
}
const order=(taskForceId,mission='combat',path=[],extra={})=>({taskForceId,mission,path,...extra});
function submit(s,actor,o){reduceMovement(s,{type:'orders',pulse:s.pulse+1,orders:[o]},actor,rules);}
function lock(s,actor){reduceMovement(s,{type:'lock-orders',pulse:s.pulse+1},actor,rules);}
function pulse(s,a=order('a'),b=order('b'),reverse=false){submit(s,'p1',a);submit(s,'p2',b);lock(s,reverse?'p2':'p1');lock(s,reverse?'p1':'p2');validateCampaign(s);}
function assertLocation(s,f,system,hex){assert.deepEqual(s.taskForces.find(x=>x.id===f).location,L(system,hex));}
test('simultaneous orders, locks, privacy and illegal movement',()=>{
 const s=fixture({visibility:'secret'}),t=copy(s);submit(s,'p1',order('a','combat',['h-1-2']));lock(s,'p1');assert.equal(s.pulse,0);assertLocation(s,'a','west','h-0-2');
 assert.equal(campaignView(s,'p2').orders.length,0);assert.throws(()=>submit(s,'p1',order('a')),RangeError);
 assert.throws(()=>submit(s,'p2',order('a')),RangeError);assert.throws(()=>submit(s,'p2',order('b','combat',['h-0-0'])),RangeError);
 submit(s,'p2',order('b','combat',['h-3-2']));lock(s,'p2');assert.equal(s.pulse,1);
 pulse(t,order('a','combat',['h-1-2']),order('b','combat',['h-3-2']),true);assert.deepEqual(s,t);
 assertLocation(s,'a','west','h-1-2');assertLocation(s,'b','east','h-3-2');
});
test('silent running, convoy and stationary/mission restrictions',()=>{
 const s=fixture();pulse(s,order('a','silent-running',['h-1-2']));pulse(s,order('a','silent-running',['h-2-2']));assertLocation(s,'a','west','h-1-2');pulse(s,order('a','silent-running',['h-2-2']));assertLocation(s,'a','west','h-2-2');
 assert.throws(()=>submit(s,'p1',order('a','silent-running',[],{jump:{routeId:'link',destinationHexId:'h-1-1'}})),RangeError);assert.throws(()=>submit(s,'p1',order('a','ambush',['h-3-2'])),RangeError);
 const c=fixture({alpha:'cargo'});pulse(c,order('a','convoy',['h-1-2','h-2-2']));assertLocation(c,'a','west','h-2-2');
 assert.throws(()=>submit(fixture(), 'p1',order('a','convoy',['h-1-2'])),RangeError);assert.throws(()=>submit(fixture({alpha:'base'}),'p1',order('a','combat',['h-1-2'])),RangeError);assert.throws(()=>submit(fixture({missions:false}),'p1',order('a','ambush')),RangeError);
});
test('hyperspace travel, persisted RNG, known system and no-engine rejection',()=>{
 const a=fixture({alpha:'scout'});const j=order('a','combat',[],{jump:{routeId:'link',destinationHexId:'h-1-1'}});
 pulse(a,j);assert.equal(a.taskForces[0].location.remaining,2);assert.throws(()=>submit(a,'p1',order('a','combat',['h-1-2'])),RangeError);
 pulse(a);assert.equal(a.taskForces[0].location.remaining,1);pulse(a);assertLocation(a,'a','east','h-1-1');assert.equal(a.rolls.length,0);
 const b=fixture();pulse(b,j);pulse(b);const saved=copy(b);pulse(b);pulse(saved);assert.deepEqual(b,saved);assert.equal(b.rolls.length,1);assert.equal(b.rolls[0].sides,10);
 const known=fixture();known.definition.facilities.push({slot:'alpha',systemId:'east',hexId:'h-0-0'});pulse(known,j);pulse(known);pulse(known);assertLocation(known,'a','east','h-1-1');assert.equal(known.rolls.length,0);
 assert.throws(()=>submit(fixture({alpha:'cargo'}),'p1',j),RangeError);assert.throws(()=>submit(fixture(),'p1',order('a','combat',[],{jump:{routeId:'link',destinationHexId:'missing'}})),RangeError);
});
test('pursuit uses resolved target, mutual movement is simultaneous; hidden targets require contacts',()=>{
 const s=fixture();s.taskForces[1].location=L('west','h-0-3');pulse(s,order('a','intercept',[],{targetId:'b'}),order('b','combat',['h-1-3']));assertLocation(s,'a','west','h-1-2');
 const m=fixture();m.taskForces[1].location=L('west','h-2-2');pulse(m,order('a','intercept',[],{targetId:'b'}),order('b','intercept',[],{targetId:'a'}));assertLocation(m,'a','west','h-1-2');assertLocation(m,'b','west','h-1-2');assert.equal(m.status,'awaiting-battle');
 const sh=fixture();sh.taskForces[1].location=L('west','h-2-2');pulse(sh,order('a','shadow',[],{targetId:'b'}));assertLocation(sh,'a','west','h-0-2');
 const sec=fixture({visibility:'secret'});sec.taskForces[1].location=L('west','h-3-2');assert.throws(()=>submit(sec,'p1',order('a','intercept',[],{targetId:'b'})),RangeError);
 sec.contacts.push({id:'contact-1',ownerId:'p1',confirmed:true,taskForceId:'b',firstSeen:0,lastSeen:0,types:['ship'],location:L('west','h-3-2')});submit(sec,'p1',order('a','intercept',[],{targetId:'contact-1'}));assert.equal(campaignView(sec,'p1').orders[0].targetId,'contact-1');
});
test('first convoy contact pauses at the occupied hex; decline or request battle',()=>{
 const s=fixture({alpha:'cargo',visibility:'secret'});s.taskForces[1].location=L('west','h-1-2');pulse(s,order('a','convoy',['h-1-2','h-2-2']));assertLocation(s,'a','west','h-1-2');assert.equal(s.status,'awaiting-battle');const e=s.movement.encounters[0];assert.deepEqual(campaignView(s,'p1').movement.encounters[0].taskForceIds,['a']);assert.throws(()=>submit(s,'p1',order('a')),RangeError);
 const fight=copy(s);reduceMovement(fight,{type:'encounter-decision',encounterId:e.id,choice:'fight'},'p1',rules);assert.equal(fight.movement.encounters[0].status,'battle-requested');assert.equal(fight.status,'awaiting-battle');
 for(const actor of ['p1','p2'])reduceMovement(s,{type:'encounter-decision',encounterId:e.id,choice:'decline'},actor,rules);assert.equal(s.status,'active');pulse(s,order('a','combat',['h-2-2']));assert.equal(s.status,'active');
});
test('revision-guarded persistent pulse: replay, concurrent lock, reload and no double movement',async()=>{
 const rows=new Map(),users=new Set(['p1','p2']);const db={prepare(sql){return {bind(...a){return {async first(){if(sql.startsWith('SELECT revision'))return rows.has(a[0])?copy(rows.get(a[0])):null;if(sql==='SELECT id FROM users WHERE id=?')return users.has(a[0])?{id:a[0]}:null;throw Error(sql)},async run(){if(sql.startsWith('INSERT INTO tactical_campaigns')){rows.set(a[0],{revision:a[1],state_json:a[2]});return {meta:{changes:1}}}if(sql.startsWith('UPDATE tactical_campaigns')){const r=rows.get(a[2]);if(!r||r.revision!==a[3])return {meta:{changes:0}};rows.set(a[2],{revision:a[0],state_json:a[1]});return {meta:{changes:1}}}throw Error(sql)}}}}}};
 const s=fixture();s.status='setup';await insertCampaign(db,s,'p1');const start={campaignId:s.id,actorId:'p1',expectedRevision:0,commandId:'start',command:{type:'test-start'}};await applyCampaignCommand(db,start,x=>{x.status='active'});
 const send=(actor,rev,key,command)=>applyCampaignCommand(db,{campaignId:s.id,actorId:actor,expectedRevision:rev,commandId:key,command},(x,c,a)=>reduceMovement(x,c,a,rules));
 await send('p1',1,'o1',{type:'orders',pulse:1,orders:[order('a','combat',['h-1-2'])]});await send('p2',2,'o2',{type:'orders',pulse:1,orders:[order('b')]});
 const first=await Promise.allSettled([send('p1',3,'l1',{type:'lock-orders',pulse:1}),send('p2',3,'l2',{type:'lock-orders',pulse:1})]);assert.equal(first.filter(x=>x.status==='fulfilled').length,1);const second=first[0].status==='fulfilled'?'p2':'p1';const key=second==='p2'?'l2':'l1';await send(second,4,key,{type:'lock-orders',pulse:1});
 const again=await send(second,4,key,{type:'lock-orders',pulse:1});assert.equal(again.duplicate,true);const saved=await loadCampaign(db,s.id,'p1');assert.equal(saved.pulse,1);assert.equal(saved.taskForces[0].location.hexId,'h-1-2');
});
