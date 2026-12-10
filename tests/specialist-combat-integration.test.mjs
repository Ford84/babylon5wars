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
