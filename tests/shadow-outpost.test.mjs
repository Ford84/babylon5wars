import test from 'node:test';
import assert from 'node:assert/strict';
import {OUTPOST,outpostDeployment,outpostPivot,outpostStructureCells,outpostBayOptions,validateOutpostLaunches} from '../shared/shadow-outpost.mjs';
const h={source:OUTPOST.source,shadow:{regenerationOutpost:true}},state={speed:0,facing:5},bays=Array.from({length:4},(_,i)=>({id:'h'+i})),eq=(a,b)=>assert.deepEqual(a,b),throws=f=>assert.throws(f);
test("scenario-only and no free valuation",()=>{eq(outpostDeployment(h,{scenarioAuthorised:true,valuation:5000}).combatPoints,5000);throws(()=>outpostDeployment(h,{scenarioAuthorised:true,valuation:0}));throws(()=>outpostDeployment(h,{scenarioAuthorised:true,valuation:5000,speed:1}));throws(()=>outpostDeployment(h,{scenarioAuthorised:true,valuation:5000,environment:"hyperspace"}));});
test("five thrust pivot remains stationary",()=>{const n=outpostPivot({state,turn:1,direction:1,freeThrust:20,allocation:{a:5},ratings:{a:5}});eq([n.facing,n.speed,n.thrustSpent],[0,0,5]);throws(()=>outpostPivot({state:n,turn:1,direction:1,freeThrust:20,allocation:{a:5},ratings:{a:5}}));});
test("reject damaged or insufficient thrust",()=>{throws(()=>outpostPivot({state,turn:1,direction:-1,freeThrust:4,allocation:{a:5},ratings:{a:5}}));throws(()=>outpostPivot({state,turn:1,direction:-1,freeThrust:20,allocation:{a:5},ratings:{a:4}}));});
test("seven weighted structure boxes",()=>{eq(outpostStructureCells(h,{kind:"structure",damageBoxes:Array.from({length:7},(_,i)=>({id:String(i),value:10}))}).length,7);throws(()=>outpostStructureCells(h,{kind:"structure",damageBoxes:[]}));});
test("four separate six fighter bays",()=>{const o=outpostBayOptions({bays,damaged:["h0"],deactivated:["h1"],availablePurchases:24,freeStructure:30});eq(o.map(x=>x.maximum),[0,0,6,6]);});
test("shared purchase and structure cap",()=>{const o=outpostBayOptions({bays,availablePurchases:8,freeStructure:10});const a={hangarId:"h0",count:6,range:10,inArc:true},b={hangarId:"h1",count:2,range:1,inArc:true};eq(validateOutpostLaunches({options:o,orders:[a,b],availablePurchases:8,freeStructure:10}),8);throws(()=>validateOutpostLaunches({options:o,orders:[a,{...b,count:3}],availablePurchases:8,freeStructure:10}));throws(()=>validateOutpostLaunches({options:o,orders:[a,a],availablePurchases:20,freeStructure:20}));throws(()=>validateOutpostLaunches({options:o,orders:[{...a,range:11}],availablePurchases:20,freeStructure:20}));});

import {buildOutpostSourceLayout} from '../shared/shadow-outpost-source.mjs';
import {outpostIssues} from '../shared/shadow-outpost.mjs';
import {systemDamageCapacity,weightedDamageMarkers,isStarbase} from '../shared/starbase-rules.mjs';
import {initialBombLedger,launchBomb,loseBombFighter,syncBombStructure,bombAvailability} from '../shared/shadow-fighter-bombs.mjs';
import {newSpecialistDamage} from '../shared/specialist-combat-state.mjs';
test('original vector layout includes all 425 physical cells and 488 damage points, including 140 structure',()=>{
 const h=buildOutpostSourceLayout(),systems=h.scs.systems,structure=systems.find(s=>s.kind==='structure');
 assert.equal(h.combatPoints,null);assert.equal(h.selectable,false);assert.deepEqual(outpostIssues(h),[]);
 assert.equal(systems.length,23);assert.equal(systems.reduce((n,s)=>n+s.boxes,0),425);
 assert.equal(new Set(systems.flatMap(s=>s.damageBoxes.map(b=>JSON.stringify(b.rect)))).size,425);
 assert.equal(systems.reduce((n,s)=>n+systemDamageCapacity(h,s),0),488);
 assert.equal(structure.boxes,77);assert.equal(systemDamageCapacity(h,structure),140);assert.equal(isStarbase(h),false);
 for(const n of [0,1,9,10,69,70,71,77,139,140])assert.equal(weightedDamageMarkers(h,structure,n).reduce((a,b)=>a+b.markedDamagePoints,0),n);
 assert.equal(h.weaponMounts.length,4);assert.deepEqual(h.weaponMounts.map(m=>[m.arc.start,m.arc.end]),[[270,90],[180,0],[0,180],[90,270]]);
 const d=newSpecialistDamage(h).specialist.diffusers;assert.equal(d.systems.length,4);assert.equal(d.segments.length,28);assert.equal(d.segments.reduce((n,s)=>n+s.capacity,0),720);
 assert.equal(d.systems.reduce((n,s)=>n+s.dischargeRate,0),80);
});
test('Outpost Fighter Bombs reserve individual points and do not destroy a ten-point cell when one fighter dies',()=>{
 const h=buildOutpostSourceLayout(),s=h.scs.systems[0],l=initialBombLedger({carrierId:'outpost',structureId:s.id,structureBoxes:systemDamageCapacity(h,s),marked:100,purchased:24,printedCapacity:24});
 const launched=launchBomb(l,{turn:1,count:24,range:4,inArc:true});assert.equal(bombAvailability(launched.ledger,1).freeCells.length,16);
 const loss=loseBombFighter(launched.ledger,launched.links[0].id);assert.equal(loss.marked,101);assert.equal(loss.carrierDestroyed,false);
 const sync=syncBombStructure(loss.ledger,105);assert.equal(sync.severed.length,4);assert.equal(sync.ledger.destroyedCells.length,105);
});

import {fighterBombCarrierProfile,fighterBombPurchaseCount} from '../shared/shadow-fighter-bomb-carrier.mjs';
test('Outpost carrier profile shares 140 individual points across four source-verified launch bays',()=>{
 const h=buildOutpostSourceLayout(),p=fighterBombCarrierProfile(h);
 assert.equal(p.structurePoints,140);assert.equal(p.hangars.length,4);assert.ok(p.multiBay);
 assert.equal(fighterBombPurchaseCount(h,24).points,3600);assert.throws(()=>fighterBombPurchaseCount(h,25));
});
