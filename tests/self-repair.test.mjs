import test from 'node:test';
import assert from 'node:assert/strict';
import {beginSelfRepairTurn,selfRepairBudget,applySelfRepair,selfRepairOptions,selfRepairLockedSystems,criticalRepairCost,selfRepairCritical,recordDiffuserSegmentLoss} from '../shared/self-repair.mjs';
const systems=[{id:'repair',kind:'self-repair',section:'primary',boxes:6,repairRate:3},{id:'weapon',kind:'weapon',section:'forward',boxes:5},{id:'command',kind:'command',section:'primary',boxes:6},{id:'forward_structure',kind:'structure',section:'forward',boxes:10},{id:'primary_structure',kind:'structure',section:'primary',boxes:20},{id:'shuttle',kind:'shuttle',section:'primary',boxes:8}];
const hull={scs:{systems}};
const state=(values={})=>({damage:{tracks:Object.fromEntries(systems.map(s=>[s.id,{marked:values[s.id]??0}])),destroyedSections:[],shipDestroyed:false},effects:{}});
const request=(systemId,boxes)=>({repairSystemId:'repair',systemId,boxes});
test('repair rating and lifetime capacity decrease as system is damaged',()=>{const c=beginSelfRepairTurn(hull,state({repair:1}),1);assert.deepEqual(selfRepairBudget(hull,c,'repair'),{systemId:'repair',intact:5,lifetime:50,spent:0,remaining:50,perTurn:3,available:3});c.damage.tracks.repair.marked=6;assert.equal(selfRepairBudget(hull,c,'repair').available,0)});
test('only prior-turn damage and no excess allocation; input immutable',()=>{const c=beginSelfRepairTurn(hull,state({weapon:2}),2);c.damage.tracks.weapon.marked=4;assert.throws(()=>applySelfRepair(hull,c,2,[request('weapon',3)]));const n=applySelfRepair(hull,c,2,[request('weapon',2)]);assert.equal(n.damage.tracks.weapon.marked,2);assert.equal(c.damage.tracks.weapon.marked,4);assert.throws(()=>applySelfRepair(hull,n,2,[]));});
test('no self-repair, lost section, or craft repair',()=>{const c=beginSelfRepairTurn(hull,state({repair:1,weapon:5,forward_structure:10,shuttle:3}),2);c.damage.destroyedSections=['forward'];for(const id of ['repair','weapon','forward_structure','shuttle'])assert.throws(()=>applySelfRepair(hull,c,2,[request(id,1)]));});
test('destroyed device remains offline until fully restored',()=>{const c=beginSelfRepairTurn(hull,state({weapon:5}),2);const n=applySelfRepair(hull,c,2,[request('weapon',3)]);assert.deepEqual(selfRepairLockedSystems(n),['weapon']);const p=applySelfRepair(hull,beginSelfRepairTurn(hull,n,3),3,[request('weapon',2)]);assert.deepEqual(selfRepairLockedSystems(p),[]);assert.equal(p.selfRepair.spent.repair,5);});
test('lifetime limit recalculated; completed spending not undone',()=>{const c=beginSelfRepairTurn(hull,state({weapon:2,repair:5}),3);c.selfRepair.spent.repair=9;assert.throws(()=>applySelfRepair(hull,c,3,[request('weapon',2)]));const n=applySelfRepair(hull,c,3,[request('weapon',1)]);n.damage.tracks.repair.marked=6;assert.equal(selfRepairBudget(hull,n,'repair').remaining,0);assert.equal(n.selfRepair.spent.repair,10);});
test('critical thresholds and costs; halved rate',()=>{const c=beginSelfRepairTurn(hull,state({weapon:3}),2);c.effects.selfRepair={repair:{halvings:1}};assert.equal(selfRepairCritical(18),false);assert.equal(selfRepairCritical(19),true);assert.equal(selfRepairBudget(hull,c,'repair').available,1);assert.equal(criticalRepairCost(systems[2]),4);assert.equal(criticalRepairCost(systems[1]),1);});
test('combined and duplicate allocations respect limits, empty decision consumes turn',()=>{const c=beginSelfRepairTurn(hull,state({weapon:2,command:2}),2);assert.throws(()=>applySelfRepair(hull,c,2,[request('weapon',2),request('weapon',1)]));assert.throws(()=>applySelfRepair(hull,c,2,[request('weapon',2),request('command',2)]));const n=applySelfRepair(hull,c,2,[]);assert.deepEqual(selfRepairOptions(hull,n,2),[]);});

test('limited and ordinary repair combine independently, never reconstruct permanently lost diffuser segments',()=>{
 const h={scs:{systems:[...systems,{id:'limited',kind:'self-repair',section:'primary',boxes:4,repairRate:2,limitedSelfRepair:true},{id:'segment',kind:'diffuser-segment',section:'forward',boxes:2}]}};
 const s=state({weapon:3,forward_structure:3});s.damage.tracks.limited={marked:0};s.damage.tracks.segment={marked:2};s.damage=recordDiffuserSegmentLoss(s.damage,'segment');s.damage=recordDiffuserSegmentLoss(s.damage,'segment');
 const c=beginSelfRepairTurn(h,s,2);assert.deepEqual(c.damage.diffuserDestroyedSegments,['segment']);
 const opts=selfRepairOptions(h,c,2);assert.ok(opts[0].targets.some(x=>x.systemId==='forward_structure'));assert.ok(!opts[1].targets.some(x=>x.systemId==='forward_structure'));assert.ok(opts.every(o=>!o.targets.some(x=>x.systemId==='segment')));
 assert.throws(()=>applySelfRepair(h,c,2,[{repairSystemId:'limited',systemId:'forward_structure',boxes:1}]));
 assert.throws(()=>applySelfRepair(h,c,2,[request('segment',1)]));
 const n=applySelfRepair(h,c,2,[request('forward_structure',3),{repairSystemId:'limited',systemId:'weapon',boxes:2}]);assert.equal(n.damage.tracks.forward_structure.marked,0);assert.equal(n.damage.tracks.weapon.marked,1);assert.equal(n.selfRepair.spent.limited,2);
});
test('a full structure block is ineligible even before the section loss flag and critical records cannot bypass it',()=>{
 const c=beginSelfRepairTurn(hull,state({weapon:2,forward_structure:10}),2);c.repairCriticals=[{id:'crit',systemId:'weapon',turn:1,cost:1,paid:0}];
 assert.equal(selfRepairOptions(hull,c,2)[0].criticals.length,0);assert.throws(()=>applySelfRepair(hull,c,2,[request('weapon',1)]));assert.throws(()=>applySelfRepair(hull,c,2,[{repairSystemId:'repair',criticalId:'crit',points:1}]));
});
test('Vorlon multipliers do not apply to a non-Vorlon capacitor hull',()=>{
 const c=beginSelfRepairTurn(hull,state({weapon:2}),2);c.vorlonRepairModifiers={shutdown:true,autonomous:false};
 assert.equal(selfRepairBudget({...hull,powerModel:'capacitor',faction:'Shadows'},c,'repair').perTurn,3);
 assert.equal(selfRepairBudget({...hull,powerModel:'capacitor',faction:'Vorlon Empire'},c,'repair').perTurn,6);
});

test('repair system rate criticals can be repaired without restoring its physical boxes',()=>{
 const c=beginSelfRepairTurn(hull,state({repair:1}),2);c.effects.selfRepair={repair:{halvings:1}};
 c.repairCriticals=[{id:'rate',systemId:'repair',turn:1,label:'Self-Repair Rate Halved',cost:1,paid:0}];
 const [option]=selfRepairOptions(hull,c,2);assert.equal(option.available,1);assert.deepEqual(option.targets,[]);assert.equal(option.criticals[0].id,'rate');
 assert.throws(()=>applySelfRepair(hull,c,2,[request('repair',1)]));
 const n=applySelfRepair(hull,c,2,[{repairSystemId:'repair',criticalId:'rate',points:1}]);assert.equal(n.repairCriticals[0].completedTurn,2);assert.equal(n.damage.tracks.repair.marked,1);
});

test('self-repair clears ionic shutdown only after the damaged system is fully repaired',()=>{
 const initial=state({weapon:2});initial.damage.ionicShutdown={weapon:{turn:1,power:2}};
 const first=applySelfRepair(hull,beginSelfRepairTurn(hull,initial,2),2,[request('weapon',1)]);
 assert.ok(first.damage.ionicShutdown.weapon);
 const second=applySelfRepair(hull,beginSelfRepairTurn(hull,first,3),3,[request('weapon',1)]);
 assert.equal(second.damage.ionicShutdown.weapon,undefined);
 assert.ok(initial.damage.ionicShutdown.weapon);
});
