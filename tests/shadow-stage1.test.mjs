import test from 'node:test';
import assert from 'node:assert/strict';
import {shadowStage1Issues,shadowPrimaryToken,shadowPiercingClass,beginShadowPilotTurn,finishShadowPilotTurn,shadowPilotEffects,shadowPilotDestroyed,recordShadowTendrilLoss,assignBioDirections,bioDirectionGroups,bioFreeThrust,shadowRepairForbidden} from '../shared/shadow-stage1.mjs';
import {createThrusterLedger,allocateThrusterThrust} from '../shared/thruster-ledger.mjs';
import {beginSelfRepairTurn,selfRepairOptions,applySelfRepair} from '../shared/self-repair.mjs';
const hull={class:'capital',shadow:{primaryOnly:true,bioDrive:true,integratedPilot:true,repairRestrictions:true},engineEfficiency:null,hitCharts:{primary:[[1,18,'structure'],[19,20,'primary']]},hitLocationOverrides:{primary:{structure:['hull']}},scs:{systems:[{id:'hull',kind:'structure',section:'primary',boxes:40},{id:'pilot',kind:'pilot',section:'primary',boxes:4},{id:'drive-a',kind:'thruster',section:'primary',boxes:5,iconValue:3},{id:'drive-b',kind:'thruster',section:'primary',boxes:5,iconValue:3},{id:'repair',kind:'self-repair',section:'primary',boxes:4,repairRate:3},{id:'tendril',kind:'tendril',section:'primary',boxes:1}]},selectable:false,automaticCombatReady:false};
const condition=()=>({damage:{tracks:Object.fromEntries(hull.scs.systems.map(s=>[s.id,{marked:0}]))},effects:{}});
test('explicit disabled capability, chart, no engine and enhancement rules',()=>{
 assert.deepEqual(shadowStage1Issues(hull),[]);
 assert.ok(shadowStage1Issues({...hull,selectable:true}).length);
 assert.ok(shadowStage1Issues({...hull,crewQuality:'elite'}).length);
 assert.ok(shadowStage1Issues({...hull,officers:['a','b']}).length);
 assert.ok(shadowStage1Issues({...hull,engineEfficiency:{power:1,thrust:1}}).length);
 assert.deepEqual(shadowStage1Issues({faction:'Shadows'}),[]);
 assert.equal(shadowPiercingClass(hull),'medium');assert.equal(shadowPiercingClass({class:'capital'}),'capital');
});
test('primary reroll needs two rolls, only second 19–20 hits pilot',()=>{
 const chart=hull.hitCharts.primary;
 assert.equal(shadowPrimaryToken(chart,12).token,'structure');
 assert.equal(shadowPrimaryToken(chart,19).choiceType,'primaryRoll');
 assert.equal(shadowPrimaryToken(chart,20,18).token,'structure');
 assert.equal(shadowPrimaryToken(chart,20,19).token,'pilot');
 assert.throws(()=>shadowPrimaryToken(chart,20,0));
});
test('Bio-Drive direction locked on use, new direction next turn, ordinary overthrust ceiling',()=>{
 const ratings={'drive-a':3,'drive-b':3};
 const first=assignBioDirections({ratings,requested:{'drive-a':'port'},allocation:{'drive-a':4}});
 assert.deepEqual(bioDirectionGroups(first).port,['drive-a']);
 assert.throws(()=>assignBioDirections({ratings,prior:first,requested:{'drive-a':'aft'},allocation:{'drive-a':1}}));
 assert.throws(()=>assignBioDirections({ratings,requested:{},allocation:{'drive-b':1}}));
 assert.throws(()=>assignBioDirections({ratings:{'drive-a':0},requested:{'drive-a':'aft'},allocation:{'drive-a':1}}));
 assert.deepEqual(assignBioDirections({ratings,requested:{'drive-a':'aft'},allocation:{'drive-a':1}}),{'drive-a':'aft'});
 const ledger=createThrusterLedger(ratings);
 assert.equal(allocateThrusterThrust(ledger,{'drive-a':4},{availableThrust:6}).overthrustChecks[0].excess,1);
 assert.throws(()=>allocateThrusterThrust(ledger,{'drive-a':7},{availableThrust:10}));
 assert.equal(bioFreeThrust(ratings,2),4);
});
test('pain next turn only, wounds permanent, tendril loss separate, serializable',()=>{
 let c=beginShadowPilotTurn(hull,condition(),1);c.damage.tracks.hull.marked=19;c.damage.tracks.pilot.marked=1;
 c=recordShadowTendrilLoss(hull,c,1,10);
 assert.equal(shadowPilotEffects(hull,c,1).penalty,1);
 c=finishShadowPilotTurn(hull,c,1);c=JSON.parse(JSON.stringify(c));
 assert.deepEqual(shadowPilotEffects(hull,c,2),{pain:3,wounds:1,penalty:4,destroyed:false});
 assert.equal(shadowPilotEffects(hull,c,3).penalty,1);
 assert.deepEqual(finishShadowPilotTurn(hull,c,1),c);
 c.damage.tracks.pilot.marked=4;assert.equal(shadowPilotDestroyed(hull,c.damage),true);
 assert.throws(()=>finishShadowPilotTurn(hull,condition(),1));
});
test('real shared repair engine excludes structure, pilot and tendrils',()=>{
 let c=condition();for(const id of ['hull','pilot','tendril','drive-a'])c.damage.tracks[id].marked=1;
 c=beginSelfRepairTurn(hull,c,2);
 assert.deepEqual(selfRepairOptions(hull,c,2)[0].targets,[{systemId:'drive-a',boxes:1}]);
 assert.throws(()=>applySelfRepair(hull,c,2,[{repairSystemId:'repair',systemId:'pilot',boxes:1}]));
 assert.equal(applySelfRepair(hull,c,2,[{repairSystemId:'repair',systemId:'drive-a',boxes:1}]).damage.tracks['drive-a'].marked,0);
 assert.equal(shadowRepairForbidden({},hull.scs.systems[0]),false);
});

// Shadow source is not a real registered hull yet; full guided/tier replay tests
// must use the later independently source-reviewed record, not a guessed SCS.
