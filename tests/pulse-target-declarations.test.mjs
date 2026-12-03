import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validatePulseTargetSelection,resolveSmallCraftPulseTargeting,incomingShipAspects,resolveSmallCraftPulseAssignments} from '../shared/small-craft-pulse.mjs';
import {STAGED_WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {validateFireDeclaration} from '../shared/fire-orders.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
import {newFighterFlight,SENTRI_FLIGHT_DATA} from '../shared/centauri-combat-data.mjs';
const hull=JSON.parse(readFileSync(new URL('../ship-imports/white-star/ship.json',import.meta.url)));
const weapon=STAGED_WEAPON_CATALOG['molecular-pulsar'],mount=hull.weaponMounts.find(x=>x.weaponId===weapon.id);
const source={id:'ws',owner_id:'a',q:0,r:0,facing:1};
const craft=(id,extra={})=>({id,owner_id:'b',kind:'shuttle',status:'deployed',q:3,r:0,facing:4,damage:0,stats:{boxes:16},...extra});
const flyer=craft('flyer',{craftType:'minbari-combat-flyer'}),flight=craft('flight',{...newFighterFlight(SENTRI_FLIGHT_DATA.id),id:'flight',kind:'fighter-flight'}),unused=craft('unused');
const shot={shipId:'ws',mountId:mount.id,gun:1,role:'offensive',mode:'Pulse',targetId:'flyer',targetIds:['flyer','flight'],order:1};
const args={source,shot,weapon,mount,units:[source,flyer,flight,unused],turn:2};
const select=(overrides={})=>validatePulseTargetSelection({...args,...overrides});
test('original v3 pulsar permits a selected subset of an enemy small craft hex',()=>{
 const r=select();assert.deepEqual(r.targetIds,['flyer','flight']);assert.equal(r.defenderId,'b');assert.equal(r.hexKey,'3,0');assert.equal(r.targets.length,2);
 assert.deepEqual(select({shot:{...shot,targetId:'flight',targetIds:['flight']}}).targetIds,['flight']);
});
test('invalid anchors, duplicate, empty or unselected identities are rejected',()=>{
 for(const targetIds of [[],['flight','flyer'],['flyer','flyer'],['flyer','absent'],['flyer','ws']])assert.throws(()=>select({shot:{...shot,targetIds}}));
 assert.throws(()=>select({shot:{...shot,role:'defensive'}}));assert.throws(()=>select({shot:{...shot,mode:'Standard'}}));
});
test('different hexes, ownership, capital ships and unavailable craft rejected',()=>{
 for(const changed of [{q:4},{owner_id:'a'},{owner_id:'c'},{kind:'ship'},{status:'aboard'},{status:'destroyed'},{escapedTurn:2},{withdrawn:true},{damage:16}]){
  assert.throws(()=>select({units:[source,flyer,{...unused,...changed}],shot:{...shot,targetIds:['flyer','unused']}}));
 }
});
test('verified original arc and line of sight are mandatory for every selected craft',()=>{
 assert.throws(()=>select({source:{...source,facing:4}}),/arc/i);
 assert.throws(()=>select({blockingHexes:[{q:1,r:0}]}),/line of sight/i);
});
const preview=(targetNumber,direction='forward')=>({readyForHitRoll:true,hitOnD20AtOrBelow:targetNumber,chosenDirection:direction,blockers:[]});
test('lowest complete target number is used even when anchor is easier to hit',()=>{
 const sel=select(),r=resolveSmallCraftPulseTargeting(sel,x=>preview(x.id==='flight'?5:8));
 assert.equal(r.ready,true);assert.equal(r.stack.targetNumber,5);assert.equal(r.stack.limitingTargetId,'flight');assert.equal(r.preview.hitOnD20AtOrBelow,5);
 assert.deepEqual(r.stack.eligibleIds,['flyer','flight']);assert.equal(r.stack.candidates.length,2);
 assert.equal(resolveSmallCraftPulseAssignments(r.stack,2,['flyer','flight'],'b').length,2);
 assert.throws(()=>resolveSmallCraftPulseAssignments(r.stack,1,['unused'],'b'));
});
test('ties deterministic and no candidate can bypass a pending aspect or EW decision',()=>{
 const sel=select();
 const tie=resolveSmallCraftPulseTargeting(sel,()=>preview(7));assert.equal(tie.stack.limitingTargetId,'flight');
 const r=resolveSmallCraftPulseTargeting(sel,x=>x.id==='flight'?{readyForHitRoll:false,blockers:['Defender must choose incoming boundary direction']}:preview(8));
 assert.equal(r.ready,false);assert.equal(r.stack,null);assert.match(r.blockers[0],/flight.*boundary/);
});
test('incoming aspect enumeration covers every selected unit, not excluded craft',()=>{
 const a={...source,q:0,r:0},b=craft('flyer',{q:1,r:1,facing:1}),c=craft('flight',{q:1,r:1,facing:1}),d=craft('unused',{q:1,r:1,facing:1});
 const declarations=[{playerId:'a',fire:{shots:[shot]}}];
 const r=incomingShipAspects(declarations,[a,b,c,d],'b');assert.equal(r.size,2);assert.ok(r.has('ws:flyer'));assert.ok(r.has('ws:flight'));assert.ok(!r.has('ws:unused'));
 assert.equal(incomingShipAspects(declarations,[a,b,c,d],'a').size,0);
});
test('ordinary weapons cannot smuggle a multi-target field into declaration',()=>{
 const a={...source,public_state:{libraryId:LIB.id}},b={...unused,kind:'ship',public_state:{libraryId:LIB.id}};
 assert.throws(()=>validateFireDeclaration({playerId:'a',ships:[a,b],turn:2,fire:{shots:[{shipId:'ws',mountId:'twin_nose_port',gun:1,role:'offensive',targetId:'unused',targetIds:['unused'],order:1}]}}),/Only offensive Pulse/);
});
