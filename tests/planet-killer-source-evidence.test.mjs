import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PLANET_KILLER_ID,PLANET_KILLER_SOURCE,PLANET_CRACKER_ID,isPlanetCrackerHull,planetCrackerReadiness} from '../shared/planet-cracker-beam.mjs';
import {createVorlonPower,beginVorlonPower,beforeVorlonMovement,reconcileCapacitors} from '../shared/vorlon-power.mjs';
const d=JSON.parse(readFileSync(new URL('../docs/import-drafts/vorlon-planet-killer-v2-2e-sf/source-evidence.json',import.meta.url),'utf8'));
const byId=id=>d.systems.find(x=>x.id===id);
// The source draft is deliberately not a runtime hull. These fixtures test
// only the already implemented rules against the actual transcribed ratings.
const profile={id:d.id,source:d.source,faction:d.faction,class:d.class,powerModel:d.powerModel,serviceYear:d.serviceYear,serviceLabel:d.serviceLabel,extraPower:d.extraPower,weaponMounts:[{id:'planet_cracker_beam',weaponId:PLANET_CRACKER_ID}],scs:{systems:d.systems.map(s=>({...s,boxes:s.damagePoints}))}};
test('Planet-Killer draft preserves printed identity and scenario-only N/A value',()=>{
 assert.equal(d.id,PLANET_KILLER_ID);assert.equal(d.source.sha256,PLANET_KILLER_SOURCE);assert.equal(d.source.printedPointValue,'N/A');assert.equal(d.combatPoints,null);assert.equal(d.scenarioOnly,true);assert.equal(d.selectable,false);assert.equal(d.automaticCombatReady,false);
 assert.equal(d.model.id,'vorlon-planet-killer');assert.equal(d.model.url,'/models/ships/vorlon-planet-killer.glb.gz');
});
test('source counts, weighted structure, unique geometry and hit charts',()=>{
 assert.equal(d.systems.length,29);assert.equal(d.systems.filter(s=>s.kind==='thruster').length,10);assert.equal(d.systems.filter(s=>s.kind==='shield').length,6);
 assert.deepEqual(d.systems.filter(s=>s.kind==='structure').map(s=>s.damagePoints),[216,240,240,216,216]);
 const cells=d.systems.flatMap(s=>s.damageBoxes);assert.equal(cells.length,1238);assert.equal(new Set(cells.map(b=>b.id)).size,cells.length);assert.equal(new Set(cells.map(b=>b.rect.join(','))).size,cells.length);assert.equal(cells.filter(b=>b.value===10).length,60);assert.equal(cells.reduce((n,b)=>n+b.value,0),1778);
 for(const s of d.systems){assert.equal(s.printedBoxes,s.damageBoxes.length);assert.equal(s.damagePoints,s.damageBoxes.reduce((n,b)=>n+b.value,0));for(const b of s.damageBoxes){assert.ok(b.rect[0]>=0&&b.rect[1]>=0&&b.rect[2]<=612&&b.rect[3]<=792);assert.ok(b.value===1||s.kind==='structure'&&b.value===10);}}
 for(const chart of Object.values(d.hitCharts))assert.deepEqual(chart.flatMap(([a,b])=>Array.from({length:b-a+1},(_,i)=>a+i)),Array.from({length:20},(_,i)=>i+1));
 assert.equal(d.shuttleTracks.length,6);assert.ok(d.shuttleTracks.every(t=>t.boxes===12&&t.damageBoxes.length===12));
});
test('actual beam and C&C box counts drive special readiness independent of capacitor',()=>{
 assert.equal(byId('planet_cracker_beam').damagePoints,110);assert.equal(byId('command').damagePoints,28);assert.equal(byId('planet_cracker_beam').printedPower,96);assert.equal(byId('planet_cracker_beam').capacitorPowerCost,0);assert.equal(isPlanetCrackerHull(profile),true);
 const damage={tracks:{planet_cracker_beam:{marked:109},command:{marked:27},power_capacitor:{marked:100}}};
 const ready=()=>planetCrackerReadiness({hull:profile,damage,turn:1});assert.equal(ready().ready,true);
 damage.tracks.planet_cracker_beam.marked=110;assert.equal(ready().reason,'beam-destroyed');damage.tracks.planet_cracker_beam.marked=0;damage.tracks.command.marked=28;assert.equal(ready().reason,'command-destroyed');
});
test('existing capacitor engine accepts the transcribed 100 capacity, 10 recharge and damage cap in isolation',()=>{
 const cap=byId('power_capacitor');assert.equal(cap.damagePoints,100);assert.equal(cap.rechargeRate,10);
 let state=createVorlonPower(profile,{power_capacitor:80});state=beforeVorlonMovement(beginVorlonPower(state,1),1);assert.equal(state.capacitors.power_capacitor.charge,90);
 state=reconcileCapacitors(profile,state,{damage:{tracks:{power_capacitor:{marked:25}}}});assert.equal(state.capacitors.power_capacitor.intact,75);assert.equal(state.capacitors.power_capacitor.charge,75);
});

import {planetKillerScenarioValuation,planetKillerWeightedLayout} from '../shared/planet-killer-source-layout.mjs';
import {isStarbase,systemDamageCapacity,damageCellCapacity,weightedDamageMarkers} from '../shared/starbase-rules.mjs';
import {beginSelfRepairTurn,selfRepairOptions,applySelfRepair} from '../shared/self-repair.mjs';
const weighted={...profile,scenarioOnly:true,selectable:false,combatPoints:0,scs:{systems:d.systems.map(s=>({...s,boxes:s.printedBoxes}))}};
test('mobile weighted tracks use existing base arithmetic without base classification',()=>{
 assert.equal(isStarbase(weighted),false);assert.equal(planetKillerWeightedLayout(weighted),true);assert.equal(planetKillerScenarioValuation(weighted),true);
 const s=weighted.scs.systems.find(x=>x.id==='forward_structure');
 assert.equal(systemDamageCapacity(weighted,s),216);
 assert.equal(damageCellCapacity(weighted,s,s.damageBoxes[0]),10);
 assert.equal(systemDamageCapacity({...weighted,id:'unreviewed'},s),108);
 assert.equal(planetKillerScenarioValuation({...weighted,selectable:true}),true);
 assert.equal(planetKillerScenarioValuation({...weighted,combatPoints:null}),false);assert.equal(planetKillerScenarioValuation({...weighted,id:'other-hull'}),false);
 for(const n of [0,1,9,10,119,120,121,215,216]){
  const m=weightedDamageMarkers(weighted,s,n);assert.equal(m.reduce((v,b)=>v+b.markedDamagePoints,0),n);assert.ok(m.every(b=>b.markedDamagePoints<=b.damageCapacity));assert.equal(new Set(m.map(b=>b.id)).size,m.length);
 }
 assert.throws(()=>weightedDamageMarkers(weighted,s,217));
});
test('self-repair accepts surviving weighted structure beyond its physical cell count',()=>{
 const damage={tracks:Object.fromEntries(weighted.scs.systems.map(s=>[s.id,{marked:s.id==='forward_structure'?150:0}])),destroyedSections:[],shipDestroyed:false};
 const condition=beginSelfRepairTurn(weighted,{damage},1);
 const repair=selfRepairOptions(weighted,condition,1).find(x=>x.systemId==='self_repair');
 assert.equal(repair.available,12);assert.equal(repair.targets.find(x=>x.systemId==='forward_structure').boxes,150);
 const repaired=applySelfRepair(weighted,condition,1,[{repairSystemId:'self_repair',systemId:'forward_structure',boxes:12}]);assert.equal(repaired.damage.tracks.forward_structure.marked,138);
});
