import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {componentType} from '../shared/scs-type-definitions.mjs';
import {compactSheetExpanded,expandCompactHull,scsSystemDescriptors} from '../shared/compact-scs.mjs';
import {createBattleDamageTracks} from '../shared/battle-scs-instance.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {listBuiltinShips} from '../shared/ship-catalog.mjs';
import {initialiseBattleShip} from '../shared/battle-initialisation.mjs';
import {captureCampaignCondition,restoreCampaignCondition} from '../shared/campaign-condition.mjs';
import {IMPORTED_SHIPS} from '../shared/imported-ships.mjs';
import {weaponRecord,shipWeapon,shipWeaponForHull} from '../shared/weapon-catalog.mjs';

test('sheet descriptors reference shared types without expanding damage geometry',()=>{
 const input={id:'fixture',scs:{sections:['aft'],compactSystems:[
  {id:'engine',typeId:'engine',section:'aft',armour:4,grid:{rows:[2,1],origin:[10,20]},properties:{verified:true,iconValue:6}}
 ]}};
 const hull=expandCompactHull(input);
 input.scs.compactSystems[0].grid.rows[0]=99;
 assert.equal(compactSheetExpanded(hull.scs),false);
 const descriptors=scsSystemDescriptors(hull.scs);
 assert.equal(descriptors,scsSystemDescriptors(hull.scs));
 assert.equal(descriptors[0].boxes,3);
 assert.equal(descriptors[0].damageBoxes,undefined);
 assert.ok(Object.isFrozen(descriptors[0].rows));
 assert.equal(componentType('engine'),componentType('engine'));
 assert.ok(Object.isFrozen(componentType('engine')));
 const a=createBattleDamageTracks(hull),b=createBattleDamageTracks(hull);
 a.engine.marked=2;
 assert.equal(b.engine.marked,0);
 assert.equal(compactSheetExpanded(hull.scs),false);
 const {damageBoxes,...expanded}=hull.scs.systems[0];
 assert.deepEqual(expanded,descriptors[0]);
 assert.equal(damageBoxes.length,3);
 assert.equal(compactSheetExpanded(hull.scs),true);
 assert.equal(hull.scs.systems,hull.scs.systems);
 assert.ok(Object.isFrozen(hull.scs.systems[0].damageBoxes[0].rect));
});

test('catalogue summaries do not materialise an untouched sheet',()=>{
 const hull=hullProfile('centauri-accelerator-primus-v1-2e-s5');
 const before=compactSheetExpanded(hull.scs);
 assert.equal(before,false);
 const summary=listBuiltinShips().find(h=>h.id===hull.id);
 assert.equal(compactSheetExpanded(hull.scs),false);
 assert.equal(summary.systems.length,scsSystemDescriptors(hull.scs).length);
 assert.ok(summary.systems.every(s=>!Object.hasOwn(s,'damageBoxes')));
});

test('two deployments of one hull have independent state and retain saved damage',()=>{
 const hull=hullProfile('raider-battlewagon-v3-2e-sf');
 const make=id=>initialiseBattleShip({id,owner_id:'p',label:hull.name,q:1,r:2,facing:0,speed:0,
  private_state:{trial:{libraryId:hull.id,shipDataRevision:hull.dataRevision,fighterFlights:{}}}},
  {operations:false,mapEnvironment:'normal-space',terrainType:'clear-space',scenario:{},initialDie:()=>2});
 const first=make('one'),second=make('two');
 const a=first.private_state.trial.condition.damage.tracks,b=second.private_state.trial.condition.damage.tracks;
 const id=Object.keys(a)[0];
 assert.ok(id);
 a[id].marked=1;
 assert.equal(b[id].marked,0);
 const saved=captureCampaignCondition({status:'finished',turn:1,ships:[first],fighterFlights:[],shuttles:[]},first);
 const restored=restoreCampaignCondition({fighterFlights:[],shuttles:[]},second,
  JSON.parse(JSON.stringify(saved)),{catalogId:hull.id,dataRevision:hull.dataRevision});
 assert.equal(restored.condition.damage.tracks[id].marked,1);
 restored.condition.damage.tracks[id].marked=0;
 assert.equal(saved.condition.damage.tracks[id].marked,1);
 assert.equal(a[id].marked,1);
 assert.equal(b[id].marked,0);
});

test('invalid compact headers and duplicate battle tracks are rejected',()=>{
 const item={id:'x',typeId:'engine',section:'aft',armour:1,grid:{rows:[1],origin:[0,0]}};
 assert.throws(()=>expandCompactHull({scs:{compactSystems:[item,item]}}),/Duplicate/);
 assert.throws(()=>expandCompactHull({scs:{compactSystems:[{...item,typeId:'missing'}]}}),/Unknown/);
 const system={id:'x',verified:true,boxes:1,armour:0};
 assert.throws(()=>createBattleDamageTracks({},[system,system]),/Duplicate/);
});

test('hull card views share immutable catalogue data and retain installation counts',()=>{
 for(const hull of IMPORTED_SHIPS)for(const card of hull.weapons){
  const definition=weaponRecord(card.id);
  for(const [key,value] of Object.entries(definition))
   if(value&&typeof value==='object')assert.equal(card[key],value,hull.id+' '+card.id+' '+key);
 }
 const first=shipWeaponForHull('flak-cannon',2),second=shipWeaponForHull('flak-cannon',4);
 assert.deepEqual(first,shipWeapon('flak-cannon',2));
 assert.equal(first.firingOptions,second.firingOptions);
 assert.equal(first.mounts,2);
 assert.equal(second.mounts,4);
 assert.ok(Object.isFrozen(first.firingOptions));
});

test('all converted sheets describe the same systems and allocate the same tracks as their expanded records',async()=>{
 const manifest=JSON.parse(await readFile('docs/scs-sheet-migration/stage-5/manifest.json','utf8'));
 for(const {path} of manifest.modules){
  const scs=(await import(pathToFileURL(resolve(path)).href)).default;
  const hull={scs};
  const before=compactSheetExpanded(scs);
  const descriptors=scsSystemDescriptors(scs),tracks=createBattleDamageTracks(hull);
  assert.equal(compactSheetExpanded(scs),before,path);
  const systems=scs.systems;
  assert.deepEqual(descriptors,systems.map(({damageBoxes,...s})=>s),path);
  assert.deepEqual(tracks,Object.fromEntries(systems.filter(s=>s.verified===true&&Number.isInteger(s.boxes)&&s.boxes>=0&&Number.isInteger(s.armour)&&s.armour>=0).map(s=>[s.id,{marked:0}])),path);
 }
});
