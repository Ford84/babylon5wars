import test from 'node:test';
import assert from 'node:assert/strict';
import {OUTPOST,outpostDeployment,outpostPivot,outpostStructureCells,outpostBayOptions,validateOutpostLaunches} from '../shared/shadow-outpost.mjs';
const h={source:OUTPOST.source,shadow:{regenerationOutpost:true}},state={speed:0,facing:5},bays=Array.from({length:4},(_,i)=>({id:'h'+i})),eq=(a,b)=>assert.deepEqual(a,b),throws=f=>assert.throws(f);
test("scenario-only including authorised zero valuation",()=>{eq(outpostDeployment(h,{scenarioAuthorised:true,valuation:5000}).combatPoints,5000);eq(outpostDeployment(h,{scenarioAuthorised:true,valuation:0}).combatPoints,0);throws(()=>outpostDeployment(h,{scenarioAuthorised:false,valuation:0}));throws(()=>outpostDeployment(h,{scenarioAuthorised:true,valuation:-1}));throws(()=>outpostDeployment(h,{scenarioAuthorised:true,valuation:5000,speed:1}));throws(()=>outpostDeployment(h,{scenarioAuthorised:true,valuation:5000,environment:"hyperspace"}));});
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

import {setClientBattleHulls,hullProfile} from '../shared/hull-registry.mjs';
import {newCondition,projectTrial,effectiveCondition} from '../shared/ship-condition.mjs';
import {newStagedMovement} from '../shared/staged-movement.mjs';
import {applyVorchanStage} from '../shared/vorchan-stage-server.mjs';
import {movementOptions} from '../shared/movement-options.mjs';
import {newFighterFlight} from '../shared/centauri-combat-data.mjs';
import {initialiseShadowBombCarrier,shadowBombLaunchOptions,validateShadowBombOrder,settleShadowBombOrders,reconcileShadowBombs} from '../shared/shadow-fighter-bomb-battle.mjs';
import {physicalMountArc} from '../shared/weapon-targeting.mjs';
import {hexDistance} from '../shared/phases.mjs';
import {boardContains,MAP_PRESETS} from '../shared/battle-setup.mjs';
function withFixture(fn){
 // Use the existing test-only scoped hull resolver; never publish a staged profile.
 const h=buildOutpostSourceLayout();h.id='custom-test:shadow-outpost-stage9';
 h.weapons=[{...hullProfile('shadow-cruiser-v2-2e-sf').weapons.find(w=>w.id==='molecular-slicer-beam'),mounts:4}];h.dataRevision=1;
 setClientBattleHulls([h]);
 try{const t={libraryId:h.id,shipDataRevision:1,condition:newCondition(h.id),powerAllocation:{turn:1,purchasedThrust:0,deactivated:[]},fighterComplement:Array.from({length:4},()=>newFighterFlight('shadow-medium-fighter-v2-2e-sf',6))},u={id:'outpost',owner_id:'red',q:10,r:15,facing:0,speed:0,private_state:{trial:t}};
 t.movement={turn:1,purchasedThrust:0,engineThrustSpent:0,thrusterLedger:Object.fromEntries(Object.entries(effectiveCondition(t,1).thrusterRatings).map(([id,rating])=>[id,{rating,used:0}])),state:newStagedMovement(u)};
 u.private_state.trial=projectTrial(t,1);
 return fn(h,u);
 }finally{setClientBattleHulls([]);}
}
test('production movement adapter exposes only stationary pivot and rejects repeat or non-pivot',()=>withFixture((h,u)=>{
 const options=movementOptions(u,1,'standard');assert.equal(options.length,2);assert.ok(options.every(o=>o.choices.every(c=>c.action.type==='outpost-pivot')));
 const action=options[1].choices[0].action,r=applyVorchanStage({ship:u,privateState:u.private_state,turn:1,action});
 assert.deepEqual(r.nextShip,{q:u.q,r:u.r,facing:1,speed:0});assert.equal(r.engineThrustSpent,5);
 const n={...u,...r.nextShip,private_state:r.nextPrivateState};assert.deepEqual(movementOptions(n,1,'standard'),[]);
 assert.throws(()=>applyVorchanStage({ship:n,privateState:n.private_state,turn:1,action}),/pivot/i);
 assert.throws(()=>applyVorchanStage({ship:u,privateState:u.private_state,turn:1,action:{type:'speed',change:1}}),/pivot in place/);
}));
test('production bomb declaration and settlement independently aim four bays, enforce shared points and save links',()=>withFixture((h,u)=>{
 const s={turn:1,phase:'fire_commit',operations:true,mapPreset:'standard',scenario:{},ships:[u],fighterFlights:[],journal:[]};
 initialiseShadowBombCarrier(s,u);const o=shadowBombLaunchOptions(s,u);
 assert.equal(o.maximum,24);assert.deepEqual(o.bays.map(b=>b.maximum),[6,6,6,6]);assert.equal(o.freeStructure,140);
 const orders=o.bays.map(b=>{let target;for(let q=u.q-3;q<=u.q+3&&!target;q++)for(let r=u.r-3;r<=u.r+3&&!target;r++){const p={q,r};if(boardContains(MAP_PRESETS.standard,p)&&hexDistance(u,p)>0&&physicalMountArc({shooter:u,target:p,arc:b.arc}).allowed)target=p;}assert.ok(target);return {...target,hangarId:b.hangarId,count:6};});
 assert.throws(()=>validateShadowBombOrder(s,u,[orders[0],orders[0]]));
 assert.throws(()=>validateShadowBombOrder(s,u,[{...orders[0],count:7}]));
 const committed=validateShadowBombOrder(s,u,orders);s.declarations=[{fire:{fighterBomb:committed}}];s.phase='fire_resolution';settleShadowBombOrders(s);
 assert.equal(s.fighterFlights.length,4);assert.equal(s.fighterFlights.reduce((n,f)=>n+f.fighters.length,0),24);assert.equal(s.journal.filter(e=>e.type==='shadow_fighter_bomb_launched').length,4);
 const saved=JSON.parse(JSON.stringify(s));saved.fighterFlights[0].fighters[0].destroyed=true;reconcileShadowBombs(saved);
 assert.equal(saved.ships[0].private_state.trial.condition.damage.tracks.primary_structure.marked,1);assert.equal(saved.ships[0].private_state.trial.condition.damage.shadowBombs.destroyedCells.length,1);
}));

import {readFileSync} from 'node:fs';
import {OUTPOST_ID,outpostScenarioId,outpostScenarioFromRows,outpostScenarioContext} from '../shared/shadow-outpost.mjs';
import {reviewedShadowOutpostProfile} from '../shared/shadow-outpost-source.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {validateFleet,fleetEntryPoints} from '../shared/fleet-setup.mjs';
import {prepareShipData} from '../scripts/import-ship.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {createBattle,battleView} from '../shared/automated-battle.mjs';
import {SCENARIOS,seededDie,simulateBattle} from '../scripts/ai-battle-simulation.mjs';
const scenarioId=outpostScenarioId(5000),F='shadow-medium-fighter-v2-2e-sf',players=['red','blue'].map(user_id=>({user_id,role:'player'}));
test('ordinary source importer accepts the exact unpriced Outpost and registered scenario projection',()=>{
 const raw=JSON.parse(readFileSync(new URL('../ship-imports/'+OUTPOST_ID+'/ship.json',import.meta.url),'utf8')),existing=HULL_PROFILES.filter(h=>h.id!==OUTPOST_ID);
 const prepared=prepareShipData(raw,existing);
 assert.ok(reviewedShadowOutpostProfile(prepared));assert.deepEqual(shipCapabilityReport(raw,{existing}).activation.blockers,[]);
 const h=getBuiltinShip(OUTPOST_ID),priced=hullProfile(scenarioId);
 assert.equal(h.combatPoints,null);assert.equal(h.automaticCombatReady,true);assert.ok(reviewedShadowOutpostProfile(priced));
 assert.equal(priced.combatPoints,5000);assert.equal(priced.scsImage,h.scsImage);assert.equal(priced.activationEvidence.hullId,OUTPOST_ID);
 assert.equal(getBuiltinShip(outpostScenarioId(0)).combatPoints,0);
 for(const value of [-1,1.5,10000000])assert.throws(()=>outpostScenarioId(value));
 for(const suffix of ['-1','1.5','05000','00','10000000'])assert.equal(getBuiltinShip(OUTPOST_ID+'-scenario-cp'+suffix),null);
 assert.equal(outpostScenarioContext({}),true);
 for(const context of [{privateFleets:true},{environment:'hyperspace'},{terrainType:'nebula'},{hazards:[{}]},{deploymentMode:'meeting'},{planetCracker:true}])assert.equal(outpostScenarioContext(context),false);
});
test('registered Outpost only enters an explicit stationary scenario; fighter cost is separate',()=>{
 const entries=[{ownerId:'red',catalogId:scenarioId,q:7,r:15,facing:1,speed:0,fighterFlights:{[F]:24}},{ownerId:'blue',catalogId:'centauri-primus-v3-2e-sf',q:11,r:15,facing:4,speed:0}];
 const allow={allowOutpostScenario:true};
 const free={...entries[0],catalogId:outpostScenarioId(0)};
 assert.equal(fleetEntryPoints(free),3600);assert.equal(validateFleet([free,entries[1]],players,'standard','free',allow).length,2);assert.throws(()=>validateFleet([free,entries[1]],players,'standard'));
 assert.equal(fleetEntryPoints(entries[0]),8600);assert.equal(validateFleet(entries,players,'standard','free',allow).length,2);
 assert.throws(()=>validateFleet(entries,players,'standard'));
 for(const change of [{catalogId:OUTPOST_ID},{speed:1},{fighterFlights:{[F]:25}}])assert.throws(()=>validateFleet([{...entries[0],...change},entries[1]],players,'standard','free',allow));
 const rows=SCENARIOS['shadow-outpost'].rows(),scenario={shadowOutpost:outpostScenarioFromRows(rows)};
 const zeroRows=structuredClone(rows);const zeroRow=zeroRows.find(x=>x.id==='r1');if(typeof zeroRow.private_state_json==='string'){const priv=JSON.parse(zeroRow.private_state_json);priv.trial.libraryId=outpostScenarioId(0);zeroRow.private_state_json=JSON.stringify(priv);}else zeroRow.private_state.trial.libraryId=outpostScenarioId(0);
 assert.equal(outpostScenarioFromRows(zeroRows).valuations.r1,0);
 const opts={operations:true,combatFlow:'automatic',initialDie:seededDie(42),scenario};
 assert.throws(()=>createBattle(rows,players,'standard',{...opts,scenario:{}}));
 assert.throws(()=>createBattle(rows,players,'standard',{...opts,operations:false}));
 assert.throws(()=>createBattle(rows,players,'standard',{...opts,scenario:{shadowOutpost:{authorised:true,valuations:{r1:1}}}}));
 const state=JSON.parse(JSON.stringify(createBattle(rows,players,'standard',opts))),u=state.ships.find(x=>x.id==='r1');
 assert.equal(u.public_state.combatPoints,8600);assert.equal(u.speed,0);
 assert.equal(u.private_state.trial.condition.damage.shadowBombs.purchased,24);
 assert.equal(u.private_state.trial.condition.damage.specialist.diffusers.segments.length,28);
 assert.doesNotThrow(()=>battleView(state,'red'));assert.doesNotThrow(()=>battleView(state,'blue'));
});
test('registered Outpost completes a live AI battle without command errors',()=>{
 const result=simulateBattle('shadow-outpost',{seed:42,turnLimit:2});
 assert.equal(result.error,null,JSON.stringify(result.error));assert.ok(result.completedTurns>=1||result.winner);
 assert.ok(result.sides.red.shadowBombLaunches>0);assert.ok(result.sides.red.shots>0);
});
