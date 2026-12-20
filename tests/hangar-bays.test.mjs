import {boardingPurchase,createBreachingPods} from '../shared/breaching-pod-rules.mjs';
import {combatFlyerCapacity,combatFlyerPurchase,carrierFlyers} from '../shared/flyer-shuttle.mjs';
import {fighterPurchase,validateFleetHangarAllocation} from '../shared/fleet-setup.mjs';
import {initialiseCarrierBayAssignments,carrierBayOccupants,carrierBayOptions,validateCarrierBayOrders} from '../shared/carrier-bay-operations.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {validateHangarBays,hangarBayStates,hangarBayCriticals,allocateHangarGroups,describeHangarBays,planHangarTransaction,bayAcceptsFighter,bayFits} from '../shared/hangar-bays.mjs';
const bay=(systemId,section,fighters,shuttles,assaultShuttles,breachingPods,launchRate,fighterRestriction)=>({systemId,section,fighters,shuttles,assaultShuttles,breachingPods,capacity:fighters+shuttles+assaultShuttles+breachingPods,launchRate,...(fighterRestriction?{fighterRestriction}:{})});
const hull=(bays)=>({hangar:{bays,...Object.fromEntries(['fighters','shuttles','assaultShuttles','breachingPods'].map(k=>[k,bays.reduce((n,b)=>n+b[k],0)]))},hangarRate:bays.reduce((n,b)=>n+b.launchRate,0),scs:{systems:bays.map(b=>({id:b.systemId,kind:'hangar',section:b.section,boxes:b.capacity,iconValue:b.launchRate}))}});
const amar=hull([bay('hangar','primary',0,1,0,0,1),bay('hangar_forward_port','forward',6,0,0,0,6,'6 Medium Fighters'),bay('hangar_forward_starboard','forward',6,0,0,0,6,'6 Medium Fighters')]);
const carrier=(main)=>hull([bay('hangar','primary',12,2,0,0,6,main),bay('hangar_port','port',12,0,0,0,6,'12 Med. Fighters'),bay('hangar_starboard','starboard',12,0,0,0,6,'12 Med. Fighters')]);
const balvarin=carrier('12 Medium Fighters'),balvarix=carrier('12 Fighters (Rutarian-Capable)'),decurion=hull([bay('hangar','primary',0,2,0,2,1),bay('hangar_port','port',0,0,12,0,6),bay('hangar_starboard','starboard',0,0,12,0,6)]);
const trial=(h)=>({condition:{damage:{tracks:Object.fromEntries(h.hangar.bays.map(b=>[b.systemId,{marked:0}]))},effects:{}}});
const fighter=(id,bayId,flightType='centauri-sentri-v3-2e-sf')=>({id,bayId,kind:'fighter',flightType,fighterClass:'medium fighter'});
const flight=(id,n=6,type)=>({id,craft:Array.from({length:n},(_,i)=>fighter(id+':'+i,undefined,type))});
test('all four source bay configurations validate independently',()=>{for(const h of [amar,balvarin,balvarix,decurion])assert.deepEqual(validateHangarBays(h),[]);const broken=structuredClone(amar);broken.hangar.bays[0].capacity++;assert.ok(validateHangarBays(broken).length);});
test('damage and critical effects stay in the physical bay',()=>{const t=trial(amar);t.condition.damage.tracks.hangar_forward_port.marked=2;t.condition.effects.hangarBays={hangar_forward_port:{slow:1,collapse:1}};const b=hangarBayStates(amar,t);assert.deepEqual(b.map(x=>[x.capacity,x.rate,x.pilotTurns]),[[1,1,2],[4,3,4],[6,6,2]]);t.condition.effects.hangarBays.hangar_forward_port.collapse=3;assert.deepEqual(hangarBayStates(amar,t).map(x=>x.capacity),[1,0,6]);});
test('individual power loss and whole-carrier block',()=>{const t=trial(balvarin);t.powerAllocation={deactivated:['hangar_port']};assert.deepEqual(hangarBayStates(balvarin,t).map(x=>x.rate),[6,0,6]);assert.ok(hangarBayStates(balvarin,t,{blocked:true}).every(x=>!x.available));});
test('legacy scalar criticals remain compatible',()=>{const legacy={hangar:{fighters:6,shuttles:2},hangarRate:6,scs:{systems:[{kind:'hangar',id:'hangar',boxes:8,section:'primary'}]}};const t={condition:{damage:{tracks:{hangar:{marked:1}}},effects:{hangarSlow:2,hangarCollapse:1}}};assert.deepEqual(hangarBayCriticals(legacy,t.condition.effects,'hangar'),{slow:2,collapse:1});assert.equal(hangarBayStates(legacy,t)[0].rate,3);});
test('whole and partial flights assigned without moving existing occupants',()=>{const b=hangarBayStates(amar,trial(amar));const groups=[{...flight('a'),bayId:'hangar_forward_starboard'},flight('b',4),{id:'s',craft:[{id:'s',kind:'shuttle'}]}];const a=allocateHangarGroups(amar,b,groups);assert.equal(a.a,'hangar_forward_starboard');assert.equal(a.b,'hangar_forward_port');assert.ok(a.s);assert.throws(()=>allocateHangarGroups(amar,b,[...groups,flight('c')]),/cannot be allocated/);});
test('Balvarix named capacity and fighter size restrictions',()=>{const r={id:'centauri-rutarian-v2-2e-sf',class:'medium fighter'};assert.ok(bayAcceptsFighter(balvarix,balvarix.hangar.bays[0],r));assert.equal(bayAcceptsFighter(balvarix,balvarix.hangar.bays[1],r),false);assert.ok(!bayAcceptsFighter(balvarin,balvarin.hangar.bays[1],{id:'heavy',class:'heavy fighter'}));const b=hangarBayStates(balvarix,trial(balvarix));assert.throws(()=>allocateHangarGroups(balvarix,b,['a','b','c'].map(id=>flight(id,6,r.id))),/cannot be allocated/);});
test('Decurion pod and assault complement fits separate dedicated bays',()=>{const b=hangarBayStates(decurion,trial(decurion));const groups=[...Array.from({length:24},(_,i)=>({id:'a'+i,craft:[{id:'a'+i,kind:'assaultShuttle'}]})),...Array.from({length:2},(_,i)=>({id:'p'+i,craft:[{id:'p'+i,kind:'pod'}]})),...Array.from({length:2},(_,i)=>({id:'s'+i,craft:[{id:'s'+i,kind:'shuttle'}]}))];const a=allocateHangarGroups(decurion,b,groups);assert.equal(Object.values(a).filter(x=>x==='hangar').length,4);assert.equal(Object.values(a).filter(x=>x==='hangar_port').length,12);assert.equal(Object.values(a).filter(x=>x==='hangar_starboard').length,12);assert.throws(()=>allocateHangarGroups(decurion,b,[...groups,flight('f')]),/cannot be allocated/);});
test('losses must be selected in damaged bay; intact neighbour unaffected',()=>{const t=trial(amar);t.condition.damage.tracks.hangar_forward_port.marked=2;const b=hangarBayStates(amar,t),p='hangar_forward_port',s='hangar_forward_starboard',craft=[...Array.from({length:6},(_,i)=>fighter('p'+i,p)),...Array.from({length:6},(_,i)=>fighter('s'+i,s))];assert.deepEqual(describeHangarBays(b,craft).map(x=>x.lossRequired),[0,2,0]);assert.throws(()=>planHangarTransaction(amar,b,craft,{loss:['s0','s1']}),/losses in/);const result=planHangarTransaction(amar,b,craft,{loss:['p0','p1'],launch:['s0','s1']});assert.equal(result[1].remaining.length,4);assert.equal(result[2].remaining.length,4);});
test('rates cannot be pooled; mixed launch and recovery charge one per fighter',()=>{const t=trial(balvarin),b=hangarBayStates(balvarin,t),p='hangar_port',craft=Array.from({length:12},(_,i)=>fighter('p'+i,p));assert.throws(()=>planHangarTransaction(balvarin,b,craft,{launch:craft.slice(0,7).map(x=>x.id)}),/rate exceeded/);const plan=planHangarTransaction(balvarin,b,craft,{launch:['p0','p1','p2'],recover:[fighter('r0',p),fighter('r1',p),fighter('r2',p)]});assert.equal(plan[1].used,6);assert.equal(plan[1].remaining.length,12);assert.throws(()=>planHangarTransaction(balvarin,b,craft,{recover:[fighter('r0',p)]}),/intact spaces/);});
test('ordinary shuttles may occupy fighter spaces but fighters cannot use shuttle spaces',()=>{const [main,side]=hangarBayStates(amar,trial(amar));assert.equal(bayFits(amar,main,[fighter('f','hangar')]),false);assert.ok(bayFits(amar,side,[{id:'s',kind:'shuttle'}]));});
test('forced shutdown blocks only the affected independent hangar',()=>{const bays=hangarBayStates(amar,trial(amar),{inactiveSystems:['hangar_forward_port']});assert.equal(bays[1].available,false);assert.equal(bays[1].capacity,6);assert.equal(bays[2].available,true);assert.ok(bays[1].reasons.includes('Hangar Unpowered'));});
test('carrier-wide restrictions do not prevent compulsory loss allocation',()=>{const t=trial(amar);t.condition.damage.tracks.hangar_forward_port.marked=6;const b=hangarBayStates(amar,t,{blocked:true}),c=[fighter('x','hangar_forward_port')];assert.deepEqual(planHangarTransaction(amar,b,c,{loss:['x']})[1].lost,['x']);});

test('battle-shaped flights keep assigned bays, and server recovery validates destination',()=>{
 const ship={id:'carrier'},f={id:'f',carrierId:'carrier',status:'aboard',flightType:'centauri-sentri-v3-2e-sf',label:'Sentri',fighters:Array.from({length:6},(_,i)=>({slot:i+1,damage:0}))};
 const other={...structuredClone(f),id:'g',status:'deployed',carrierId:'other'};
 const s={shuttles:[{id:'s',carrierId:'carrier',status:'aboard',label:'Shuttle'}],fighterFlights:[f,other]};
 initialiseCarrierBayAssignments(s,ship,amar);assert.ok(f.hangarBayId.startsWith('hangar_forward_'));
 const previous=f.hangarBayId;initialiseCarrierBayAssignments(s,ship,amar);assert.equal(f.hangarBayId,previous);
 const bays=hangarBayStates(amar,trial(amar)),slots=carrierBayOccupants(s,ship).filter(x=>x.kind==='fighter');
 const o={recover:[],tractorRecover:[],fighterSupport:{recover:[{id:'g:1',flightId:'g',slot:1}]},fighterSlots:slots,fighterAboard:[{id:'f',count:6}]};
 Object.assign(o,carrierBayOptions(s,ship,amar,bays,o));
 const orders={loss:[],launch:[],launchFighters:[],recover:[],tractorRecover:[],recoverFighters:['g:1']};
 assert.throws(()=>validateCarrierBayOrders(amar,o,{...orders,recoveryBays:{'g:1':'hangar'}}),/compatible available bay/);
 const empty=bays.find(b=>b.systemId.startsWith('hangar_forward_')&&b.systemId!==previous).systemId;
 assert.equal(validateCarrierBayOrders(amar,o,{...orders,recoveryBays:{'g:1':empty}}).destinations['g:1'],empty);
});

test('Decurion dedicated pod purchases retain ordinary shuttles and support all 24 Larisi',()=>{
 const h={...decurion,faction:'Centauri Republic',class:'capital',combatPoints:700,assaultShuttleComplement:{id:'larisi',capacity:24,combatPointsEach:30,damageBoxesEach:9}};
 const b=boardingPurchase(h,{dedicated:2},0,24);assert.equal(b.count,2);assert.equal(b.shuttles,0);assert.equal(b.points,80);assert.throws(()=>boardingPurchase(h,{dedicated:3},0,24));
 const ship={id:'decurion',owner_id:'p1',label:'Decurion',q:1,r:1,facing:1,speed:0};
 assert.equal(combatFlyerCapacity(h),24);assert.equal(carrierFlyers(ship,h,24).length,24);assert.equal(createBreachingPods(ship,b).filter(p=>p.podSlot==='dedicated').length,2);
 assert.equal(Object.keys(validateFleetHangarAllocation(h,{flights:[]},combatFlyerPurchase(h,24),b)).length,28);
});
test('fleet purchase validation rejects overfilling Balvarix Rutarian-capable bay despite spare aggregate capacity',()=>{
 const h={...balvarix,faction:'Centauri Republic',class:'capital',combatPoints:650},r='centauri-rutarian-v2-2e-sf',b=boardingPurchase(h,{},0,0),c={count:0};
 assert.doesNotThrow(()=>validateFleetHangarAllocation(h,fighterPurchase(h,{[r]:2}),c,b));
 assert.throws(()=>validateFleetHangarAllocation(h,fighterPurchase(h,{[r]:3}),c,b),/cannot be allocated/);
});
