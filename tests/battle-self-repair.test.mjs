import test from 'node:test';
import assert from 'node:assert/strict';
import {snapshotRepairTurn,repairActors,repairOptionsForOwner,commitRepairOrders} from '../shared/battle-self-repair.mjs';
const hull={id:'synthetic-repair',scs:{systems:[{id:'repair',kind:'self-repair',section:'primary',boxes:6,repairRate:3},{id:'weapon',kind:'weapon',section:'forward',boxes:5},{id:'primary_structure',kind:'structure',section:'primary',boxes:20}]}};
const plain={id:'ordinary',scs:{systems:hull.scs.systems.slice(1)}};
const deps={profile:id=>id===hull.id?hull:plain,live:ship=>!ship.withdrawn&&!ship.private_state.trial.condition.damage.shipDestroyed,project:t=>structuredClone(t)};
function ship(id,owner,libraryId=hull.id){return {id,owner_id:owner,label:id,private_state:{trial:{libraryId,condition:{damage:{tracks:{repair:{marked:0},weapon:{marked:0},primary_structure:{marked:0}},destroyedSections:[],shipDestroyed:false},effects:{}}}}};}
const condition=x=>x.private_state.trial.condition;
const request=(shipId,boxes)=>({shipId,allocations:boxes?[{repairSystemId:'repair',systemId:'weapon',boxes}]:[]});
function fixture(){return {status:'active',phase:'power',turn:1,journal:[],ships:[ship('a','p1'),ship('b','p1'),ship('c','p2'),ship('d','p2',plain.id)]};}
test('turn snapshot excludes new damage even after save/reload and a repeated snapshot',()=>{
 let s=fixture();snapshotRepairTurn(s,deps);condition(s.ships[0]).damage.tracks.weapon.marked=2;
 s.phase='adjust';snapshotRepairTurn(s,deps);assert.deepEqual(repairActors(s,deps),[]);
 s.turn=2;s.phase='power';s=JSON.parse(JSON.stringify(s));snapshotRepairTurn(s,deps);
 condition(s.ships[0]).damage.tracks.weapon.marked=4;s.phase='adjust';
 assert.deepEqual(repairActors(s,deps),['p1']);assert.equal(repairOptionsForOwner(s,'p1',deps)[0].systems[0].targets[0].boxes,2);
 assert.throws(()=>commitRepairOrders(s,'p1',request('a',3),deps));commitRepairOrders(s,'p1',request('a',2),deps);
 assert.equal(condition(s.ships[0]).damage.tracks.weapon.marked,2);assert.equal(condition(s.ships[0]).selfRepair.spent.repair,2);
 s.turn++;snapshotRepairTurn(s,deps);assert.equal(condition(s.ships[0]).selfRepair.spent.repair,2);
});
test('all eligible ships including same owner must decide; choices private and decline optional',()=>{
 const s=fixture();for(const ship of s.ships)condition(ship).damage.tracks.weapon.marked=2;snapshotRepairTurn(s,deps);s.phase='adjust';
 assert.deepEqual(repairActors(s,deps),['p1','p2']);assert.deepEqual(repairOptionsForOwner(s,'p1',deps).map(x=>x.shipId),['a','b']);
 assert.deepEqual(repairOptionsForOwner(s,'p2',deps).map(x=>x.shipId),['c']);
 const before=structuredClone(s);assert.throws(()=>commitRepairOrders(s,'p2',request('a',1),deps));assert.deepEqual(s,before);
 commitRepairOrders(s,'p1',request('a',0),deps);assert.deepEqual(repairActors(s,deps),['p1','p2']);
 assert.throws(()=>commitRepairOrders(s,'p1',request('a',1),deps));
 commitRepairOrders(s,'p1',request('b',1),deps);assert.deepEqual(repairActors(s,deps),['p2']);
 commitRepairOrders(s,'p2',request('c',0),deps);assert.deepEqual(repairActors(s,deps),[]);assert.equal(s.journal.length,3);assert.equal(s.journal[0].declined,true);
});
test('no late snapshots, no action outside adjust, no wrecks or withdrawn ships',()=>{
 const s=fixture();for(const ship of s.ships)condition(ship).damage.tracks.weapon.marked=2;
 s.turn=3;s.phase='adjust';assert.deepEqual(repairActors(s,deps),[]);
 s.phase='power';snapshotRepairTurn(s,deps);assert.throws(()=>commitRepairOrders(s,'p1',request('a',1),deps));
 s.phase='adjust';s.ships[0].withdrawn=true;condition(s.ships[1]).damage.shipDestroyed=true;
 assert.deepEqual(repairActors(s,deps),['p2']);assert.throws(()=>commitRepairOrders(s,'p1',request('a',1),deps));
});
test('damage to repair system immediately removes exhausted capacity without altering prior spending',()=>{
 const s=fixture();condition(s.ships[0]).damage.tracks.weapon.marked=2;snapshotRepairTurn(s,deps);s.phase='adjust';
 const c=condition(s.ships[0]);c.selfRepair.spent.repair=10;c.damage.tracks.repair.marked=5;
 assert.deepEqual(repairActors(s,deps),[]);assert.equal(c.selfRepair.spent.repair,10);
});
