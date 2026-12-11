import test from 'node:test';
import assert from 'node:assert/strict';
import {setClientBattleHulls,hullProfile} from '../shared/hull-registry.mjs';
import {initialVorchanDamage,applyVorchanStandardVolley,applyFlashSystem,vorchanHitToken} from '../shared/vorchan-damage.mjs';
import {newCondition,projectTrial,effectiveCondition} from '../shared/ship-condition.mjs';
import {piercingSections} from '../shared/beam-damage.mjs';
import {baseCalledShotOptions} from '../shared/weapon-targeting.mjs';
const id='custom-test:shadow-engine-integration';
const base=hullProfile('vorlon-battle-destroyer-v2-2e-sf'),system=(id,kind,boxes,armour=0)=>({id,kind,section:'primary',boxes,armour,verified:true});
const h={...base,id,name:'Specialist engine fixture (not a source hull)',class:'capital',powerModel:undefined,scs:{...base.scs,systems:[system('primary_structure','structure',40,6),system('pilot','pilot',12,6),system('diffuser_port','energy-diffuser',20,5),system('diffuser_starboard','energy-diffuser',20,5),system('phase','phasing-drive',20,6),system('engine','engine',20,5),system('reactor','reactor',20,6),system('sensors','sensor',6,5)]},hitCharts:{primary:[[1,6,'primary_structure'],[7,9,'energy_diffuser'],[10,18,'engine'],[19,20,'shadow_reroll']]},hitLocationOverrides:{primary:{primary_structure:['primary_structure'],energy_diffuser:['diffuser_port','diffuser_starboard'],engine:['engine'],pilot:['pilot']}},shadowEquipment:{primaryOnly:true,pilotId:'pilot',phasingDriveId:'phase',diffusers:[{id:'diffuser_port',dischargeRate:15},{id:'diffuser_starboard',dischargeRate:15}],segments:[{id:'p1',systemId:'diffuser_port',side:'port',capacity:10},{id:'p2',systemId:'diffuser_port',side:'port',capacity:10},{id:'s1',systemId:'diffuser_starboard',side:'starboard',capacity:10}]}};
const withHull=fn=>{setClientBattleHulls([h]);try{fn();}finally{setClientBattleHulls([]);}};
test('primary-only Shadow hull uses actual shared hit resolver, reroll and piercing geometry, denies called shots',()=>withHull(()=>{
 const args={libraryId:id,incoming:'port',locationRoll:19};
 assert.equal(vorchanHitToken(args).choiceType,'shadowReroll');assert.equal(vorchanHitToken({...args,shadowReroll:20}).token,'pilot');
 assert.equal(vorchanHitToken({...args,locationRoll:1}).section,'primary');
 assert.deepEqual(piercingSections(id,'port'),['primary']);
 assert.deepEqual(baseCalledShotOptions({shooter:{},target:{libraryId:id},weapon:{},mode:'Standard'}),[]);
}));
test('authoritative standard volley requires defender journal and absorbs only post-armour damage',()=>withHull(()=>{
 const state=initialVorchanDamage(id),args={state,turn:1,attackerId:'enemy',incoming:'port',locationRoll:1,damage:14,weaponOrigin:'first-one'};
 const pending=applyVorchanStandardVolley(args);assert.equal(pending.choiceType,'diffuser');assert.equal(pending.netDamage,8);assert.deepEqual(pending.choices,['damage','segment:p1','segment:p2']);
 const result=applyVorchanStandardVolley({...args,diffuserJournal:['segment:p1']});assert.equal(result.state.tracks.primary_structure.marked,0);assert.equal(result.state.specialist.diffusers.segments[0].stored,8);assert.equal(result.trace[0].diffuserAbsorbed,8);assert.equal(state.specialist.diffusers.segments[0].stored,0);assert.deepEqual(result.state.criticalCandidates,[]);
 assert.throws(()=>applyVorchanStandardVolley({...args,diffuserJournal:['segment:s1']}),/Invalid recorded/);
 const hit=applyVorchanStandardVolley({...args,state:result.state,damage:20,diffuserJournal:['segment:p1']});assert.equal(hit.state.tracks.primary_structure.marked,12);assert.equal(hit.state.specialist.pilot.damageByTurn[1],12);
 const trial={libraryId:id,condition:{...newCondition(id),damage:hit.state}};const projected=projectTrial(trial,1);assert.equal(projected.condition.damage.specialist.pilot.damageByTurn[1],12);assert.equal(effectiveCondition(projected,2).fireModifier,-1);
}));
test('indeterminate aspect is defender chosen and remembered; flash overflow begins a fresh volley',()=>withHull(()=>{
 const args={state:initialVorchanDamage(id),turn:1,attackerId:'enemy',incoming:'forward',locationRoll:1,damage:14,weaponOrigin:'first-one'};
 assert.deepEqual(applyVorchanStandardVolley(args).choices,['side:port','side:starboard']);
 const one=applyVorchanStandardVolley({...args,diffuserJournal:['side:port','segment:p1']});
 const flashArgs={state:one.state,turn:1,attackerId:'enemy',incoming:'forward',systemId:'primary_structure',damage:16,weaponOrigin:'first-one'};
 assert.equal(applyFlashSystem(flashArgs).choiceType,'diffuser');
 const two=applyFlashSystem({...flashArgs,diffuserJournal:['segment:p1']});assert.equal(two.remaining,8);assert.equal(two.state.tracks.primary_structure.marked,0);assert.equal(two.trace[0].diffuserRepeat,true);
}));
test('penetrating pilot wounds persist in canonical condition; active phasing drive damage is fatal',()=>withHull(()=>{
 const state=initialVorchanDamage(id),args={state,turn:2,attackerId:'enemy',incoming:'port',locationRoll:19,shadowReroll:20,damage:8,weaponOrigin:'first-one',diffuserJournal:['damage']};
 const result=applyVorchanStandardVolley(args);assert.equal(result.state.specialist.pilot.wounds,2);
 const n=projectTrial({libraryId:id,condition:{...newCondition(id),damage:result.state}},2);assert.equal(effectiveCondition(n,3).initiativeModifier,-2);
 const d=structuredClone(n.condition.damage);d.specialist.phasing={turn:2,destroyed:false};d.tracks.phase.marked=1;const fatal=projectTrial({...n,condition:{...n.condition,damage:d}},2);assert.equal(fatal.condition.damage.shipDestroyed,true);
}));

import {beginCriticals,advanceCriticals,criticalView} from '../shared/guided-criticals.mjs';
import {repairOptionsForOwner,commitRepairOrders,repairActors} from '../shared/battle-self-repair.mjs';
test('guided diffuser critical uses actual actor and persisted tendril selection',()=>withHull(()=>{
 const condition=newCondition(id);condition.damage.tracks.diffuser_port.marked=6;condition.damage.criticalCandidates=['diffuser_port'];
 const trial=projectTrial({libraryId:id,condition},1),ship={id:'shadow',owner_id:'owner',label:'Shadow',private_state:{trial}},s={turn:1,phase:'fire_resolution',ships:[ship],journal:[]};
 assert.equal(beginCriticals(s),true);
 const cmd=(type,value)=>({type,stage:s.criticalResolution.stage,checkId:s.criticalResolution.check.id,value});
 assert.throws(()=>advanceCriticals(s,'enemy',cmd('critical-roll'),()=>20),/prompt has changed/);
 advanceCriticals(s,'owner',cmd('critical-roll'),()=>20);
 assert.equal(criticalView(s).diffuserPending.required,2);
 advanceCriticals(s,'owner',cmd('critical-ok'),()=>20);
 advanceCriticals(s,'owner',cmd('critical-choice','p1'),()=>20);
 assert.throws(()=>advanceCriticals(s,'owner',cmd('critical-choice','p1'),()=>20),/eligible attached tendril/);
 assert.equal(advanceCriticals(s,'owner',cmd('critical-choice','p2'),()=>20),true);
 const d=ship.private_state.trial.condition.damage.specialist;
 assert.equal(d.diffusers.segments.filter(t=>t.destroyed).length,2);
 assert.equal(d.diffusers.systems.find(t=>t.id==='diffuser_port').dischargeRate,12);
 assert.equal(d.pilot.damageByTurn[1],26);
}));
test('actual adjustment flow rejects opposing or excessive diffuser orders and commits once',()=>withHull(()=>{
 const condition=newCondition(id);condition.damage.specialist.diffusers.segments[0].stored=8;condition.damage.specialist.diffusers.segments[1].stored=9;
 const trial=projectTrial({libraryId:id,condition},1),ship={id:'shadow',owner_id:'owner',label:'Shadow',private_state:{trial}},s={turn:1,phase:'adjust',status:'active',ships:[ship],journal:[]};
 assert.deepEqual(repairActors(s),['owner']);assert.equal(repairOptionsForOwner(s,'enemy').length,0);
 const command={shipId:'shadow',allocations:[],diffuserDischarge:[{systemId:'diffuser_port',orders:[{segmentId:'p1',amount:8},{segmentId:'p2',amount:9}]}]};
 assert.throws(()=>commitRepairOrders(s,'enemy',command),/eligible ship/);
 assert.throws(()=>commitRepairOrders(s,'owner',command),/rating exceeded/);
 command.diffuserDischarge[0].orders[1].amount=7;
 commitRepairOrders(s,'owner',command);
 const d=ship.private_state.trial.condition.damage.specialist.diffusers;
 assert.equal(d.segments[0].stored,0);assert.equal(d.segments[1].stored,2);
 assert.deepEqual(repairActors(s),[]);
 assert.throws(()=>commitRepairOrders(s,'owner',command),/eligible ship/);
}));

import {applyFighterShipVolley,applyFighterShipGroup} from '../shared/fighter-ship-combat.mjs';
test('fighter volley and grouped fire share the canonical diffuser journal',()=>withHull(()=>{
 const state=initialVorchanDamage(id),preview={turn:1,direction:'port',weaponCategory:'particle',weaponOrigin:'first-one',firstOneWeapon:true,weapon:{guns:1},hitGeometry:{attacker:{id:'fighter'},target:{id:'shadow'}}},volley={damage:14,locationRoll:1,primaryRoll:null};
 assert.equal(applyFighterShipVolley(state,preview,volley).choiceType,'diffuser');
 const hit=applyFighterShipVolley(state,preview,volley,{diffuserJournal:['segment:p1']});assert.equal(hit.state.specialist.diffusers.segments[0].stored,8);
 const group=applyFighterShipGroup(state,preview,{volleys:[volley]},{diffuserJournals:{0:['segment:p1']}});assert.equal(group.state.specialist.diffusers.segments[0].stored,8);
}));
