import test from 'node:test';
import assert from 'node:assert/strict';
import {beginStructureRepairTurn,captureStructureRepairLoss,structureRepairTargets,applyStructureRepair} from '../shared/structure-self-repair.mjs';
import {snapshotRepairTurn,repairActors,repairOptionsForOwner,commitRepairOrders} from '../shared/battle-self-repair.mjs';
import {allocateStructureRepair} from '../shared/battle-structure-repair.mjs';
import {structureRepairPlan} from '../src/structure-repair-draft.mjs';
const systems=[
 {id:'repair',kind:'structure-self-repair',verified:true,section:'primary',boxes:4,repairRate:4},
 {id:'forward_structure',kind:'structure',verified:true,section:'forward',boxes:8},
 {id:'primary_structure',kind:'structure',verified:true,section:'primary',boxes:12},
 {id:'gun',kind:'weapon',verified:true,section:'forward',boxes:5}
];
const source={id:'source',class:'capital',scs:{systems}};
const ordinary={id:'ordinary',class:'heavy_combat',scs:{systems:systems.slice(1)}};
const hcv={...source,id:'hcv',class:'heavy_combat'};
const profile=id=>[source,ordinary,hcv].find(h=>h.id===id);
const condition=(h,marks={})=>({damage:{tracks:Object.fromEntries(h.scs.systems.map(s=>[s.id,{marked:marks[s.id]??0}])),destroyedSections:[],sectionsLost:[],shipDestroyed:false},effects:{}});
const ship=(id,owner,q,h=ordinary,marks={})=>({id,owner_id:owner,label:id,q,r:0,private_state:{trial:{libraryId:h.id,condition:condition(h,marks)}}});
const t=u=>u.private_state.trial;
const deps={profile,live:u=>!u.withdrawn&&!t(u).condition.damage.shipDestroyed,project:x=>structuredClone(x),fighterData:()=>({structureBoxes:8})};
function battle(h=source){
 const s={turn:2,phase:'power',status:'active',ships:[ship('s','p1',0,h),ship('friend','p1',5,ordinary,{forward_structure:2}),ship('far','p1',6,ordinary,{forward_structure:2}),ship('enemy','p2',2,ordinary,{forward_structure:2})],fighterFlights:[{id:'f',label:'Fighter',owner_id:'p1',q:4,r:0,flightType:'fixture',status:'deployed',fighters:[{slot:1,damage:3},{slot:2,damage:8,destroyed:true},{slot:3,damage:2,droppedOut:true}]}],shuttles:[],journal:[]};
 snapshotRepairTurn(s,deps);s.phase='adjust';return s;
}
test('same-turn reattachment preserves actual device damage and old sections stay lost',()=>{
 let c=beginStructureRepairTurn(condition(ordinary,{gun:2}),3);
 const before=structuredClone(c.damage);before.tracks.forward_structure.marked=8;before.destroyedSections=['forward'];
 const after=structuredClone(before);after.tracks.gun.marked=5;after.sectionsLost=['forward'];c.damage=after;
 c.structureRepair=captureStructureRepairLoss(ordinary,c.structureRepair,before,after,3);
 const n=applyStructureRepair(ordinary,c,3,'forward_structure',1);
 assert.equal(n.damage.tracks.forward_structure.marked,7);assert.equal(n.damage.tracks.gun.marked,2);assert.deepEqual(n.damage.sectionsLost,[]);assert.deepEqual(n.damage.destroyedSections,[]);
 assert.equal(c.damage.tracks.gun.marked,5);
 const next=beginStructureRepairTurn(c,4);assert.equal(structureRepairTargets(ordinary,next,4).length,0);
 assert.throws(()=>applyStructureRepair(ordinary,next,4,'forward_structure',1));
});
test('capital loans range five and owner checks, current turn damage, fighter survival and atomic budget',()=>{
 const s=battle();t(s.ships[0]).condition.damage.tracks.primary_structure.marked=2;
 assert.deepEqual(repairActors(s,deps),['p1']);assert.deepEqual(repairOptionsForOwner(s,'p2',deps),[]);
 const o=repairOptionsForOwner(s,'p1',deps)[0],targets=o.systems[0].targets;
 assert.ok(targets.some(x=>x.targetUnitId==='s'));assert.ok(targets.some(x=>x.targetUnitId==='friend'));assert.ok(!targets.some(x=>['far','enemy'].includes(x.targetUnitId)));assert.deepEqual(targets.filter(x=>x.targetUnitId==='f').map(x=>x.slot),[1]);
 const a={repairSystemId:'repair',targetUnitId:'friend',systemId:'forward_structure',boxes:2},b={repairSystemId:'repair',targetUnitId:'f',slot:1,boxes:2};
 const before=structuredClone(s);assert.throws(()=>commitRepairOrders(s,'p2',{shipId:'s',allocations:[a]},deps));assert.throws(()=>commitRepairOrders(s,'p1',{shipId:'s',allocations:[a,{...b,boxes:3}]},deps));assert.deepEqual(s,before);
 commitRepairOrders(s,'p1',{shipId:'s',allocations:[a,b]},deps);
 assert.equal(t(s.ships[1]).condition.damage.tracks.forward_structure.marked,0);assert.equal(s.fighterFlights[0].fighters[0].damage,1);assert.equal(s.fighterFlights[0].fighters[1].destroyed,true);assert.equal(s.fighterFlights[0].fighters[2].droppedOut,true);assert.deepEqual(repairActors(s,deps),[]);
 assert.throws(()=>commitRepairOrders(s,'p1',{shipId:'s',allocations:[]},deps));
});
test('noncapital cannot loan, destroyed source/primary cannot repair, no new ledger without equipment',()=>{
 const s=battle(hcv);t(s.ships[0]).condition.damage.tracks.primary_structure.marked=1;assert.ok(repairOptionsForOwner(s,'p1',deps)[0].systems[0].targets.every(x=>x.targetUnitId==='s'));
 t(s.ships[0]).condition.damage.tracks.primary_structure.marked=12;assert.deepEqual(repairActors(s,deps),[]);
 const plain={turn:2,ships:[ship('x','p1',0)]};snapshotRepairTurn(plain,deps);assert.equal(t(plain.ships[0]).condition.structureRepair,undefined);
});
test('UI and AI allocations use the same limits and normal repair remains available after structural decline',()=>{
 const s=battle();const o=repairOptionsForOwner(s,'p1',deps)[0],plan=structureRepairPlan(o),first=plan.rows[0];
 assert.equal(structureRepairPlan(o,{[first.key]:first.boxes+1}).valid,false);
 const allocations=allocateStructureRepair(o);assert.ok(allocations.reduce((n,a)=>n+a.boxes,0)<=4);
 commitRepairOrders(s,'p1',{shipId:'s',allocations:[]},deps);assert.equal(s.journal[0].declined,true);assert.deepEqual(repairActors(s,deps),[]);
});
