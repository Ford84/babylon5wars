import test from 'node:test';
import assert from 'node:assert/strict';
import {specialScenarioOptions,telepathRelocation,finishTelepathRelocation,shadowTargetProfile,mergeTelepathEffects,beginPsiMovement,restorePsiMovement,cloudExposure,cloudEffects,cloudModeAllowed,cloudShutdown,cloudResetHistories,autonomousFlightPlan,psiEffectsAt,cloudStateAt,specialCondition} from '../shared/shadow-special-scenarios.mjs';
const eq=(a,b)=>assert.deepEqual(a,b),throws=f=>assert.throws(f);
test("scenario default off",()=>{eq(specialScenarioOptions(),{telepathy:false,autonomousFighters:false,energyCloud:false});throws(()=>specialScenarioOptions({telepathy:'yes'}));throws(()=>specialScenarioOptions({unknown:true}));});
test("relocation same and different sections",()=>{const s={unitKind:'ship',kind:'ordinary',location:'a',status:'ready',nextAttemptTurn:1,lastAttemptTurn:0},from={id:'a',section:'primary'},to={id:'b',section:'primary',intact:true};const a=telepathRelocation(s,{turn:3,from,to});eq(a.relocation.availableTurn,4);eq(finishTelepathRelocation(a,3).status,'relocating');eq(finishTelepathRelocation(a,4).location,'b');const b=telepathRelocation(s,{turn:3,from,to:{...to,section:'port'}});eq(b.relocation.availableTurn,5);eq(finishTelepathRelocation(b,5,{locationIntact:false}).status,'disabled');throws(()=>telepathRelocation({...s,unitKind:'fighter'},{turn:3,from,to}));});
test("primordial immunity and compatible pilot resistance",()=>{eq(shadowTargetProfile({integratedPilot:true,primordial:true,telepathyCompatible:true}).nativeShadowCPU,true);eq(shadowTargetProfile({integratedPilot:true,telepathyCompatible:true,pilotPsi:7}).pilotPsi,7);throws(()=>shadowTargetProfile({pilotPsi:16}));});
test("overlapping locks strongest plus union",()=>{const e=mergeTelepathEffects([{speedLoss:7,freeThrustLoss:7,haltRotation:true},{speedLoss:5,freeThrustLoss:5,weaponsBlocked:true,diffuserBleedBlocked:true,fighterInitiativePenalty:1}]);eq([e.speedLoss,e.freeThrustLoss,e.haltRotation,e.weaponsBlocked,e.diffuserBleedBlocked,e.fighterInitiativePenalty],[7,7,true,true,true,1]);});
test("signed temporary speed restoration once",()=>{const l=beginPsiMovement(-5,{speedLoss:7},2);eq(l.speed,0);eq(restorePsiMovement(0,l,2).speed,-5);throws(()=>restorePsiMovement(0,{...l,restored:true},2));});
test("cloud escalation departure return",()=>{let e=cloudExposure(null,{turn:1,inside:true});const stats={freeThrust:15,sensors:15,weaponCount:10};let a=cloudEffects(e,stats);eq([a.freeThrust,a.sensors,a.disabledWeaponCount,a.engineCostMultiplier],[7,8,3,2]);e=cloudExposure(e,{turn:2,inside:true});a=cloudEffects(e,stats);eq([a.sensors,a.disabledWeaponCount],[4,5]);e=cloudExposure(e,{turn:3,inside:true});eq(cloudEffects(e,stats).allWeaponsBlocked,true);eq(cloudEffects(e,stats).sensors,0);e=cloudExposure(e,{turn:4,inside:false});eq(cloudEffects(e,stats).freeThrust,15);eq(cloudExposure(e,{turn:5,inside:true}).consecutive,1);});
test("First Ones exempt from engine multiplier only",()=>{const e=cloudEffects({inside:true,consecutive:1},{freeThrust:15,sensors:15,weaponCount:4,firstOne:true});eq([e.engineCostMultiplier,e.freeThrust,e.sensors,e.disabledWeaponCount,e.drainJumpDrive],[1,7,8,1,true]);});
test("special mode restriction and sole-mode exception",()=>{let e={inside:true,consecutive:1};eq(cloudModeAllowed({modes:['Standard','Piercing']},'Piercing',e),false);eq(cloudModeAllowed({modes:['Piercing']},'Piercing',e),true);eq(cloudModeAllowed({modes:['Standard','Piercing']},'Standard',e),true);eq(cloudModeAllowed({modes:['Piercing']},'Piercing',{inside:true,consecutive:3}),false);});
test("mount shutdown and fresh arming",()=>{const mounts=Array.from({length:4},(_,i)=>({id:'m'+i,powerRequired:4})),e={turn:2,inside:true,consecutive:2};const a=cloudShutdown({exposure:e,mounts,selected:['m0','m1'],previousDisabled:['m2']});eq([a.lostPower,a.rearming],[8,['m2']]);const history=Object.fromEntries(mounts.map(m=>[m.id,{1:{lastFiredTurn:0,lastActivatedTurn:0}}]));const h=cloudResetHistories(history,a);eq(h.m0[1],{lastFiredTurn:2,lastActivatedTurn:3});eq(h.m2[1],{lastFiredTurn:1,lastActivatedTurn:2});eq(history.m0[1].lastFiredTurn,0);throws(()=>cloudShutdown({exposure:e,mounts,selected:['m0','m0']}));});
test("same turn cloud sampling fixed",()=>{const e=cloudExposure(null,{turn:1,inside:true});eq(cloudExposure(e,{turn:1,inside:true}),e);throws(()=>cloudExposure(e,{turn:1,inside:false}));});
test("autonomous flights paid and unlinked",()=>{const args={scenarioAuthorised:true,ownerId:'p',flightId:'f',count:6,q:2,r:3,facing:1,speed:4};const f=autonomousFlightPlan(args);eq([f.combatPoints,f.carrierId,f.structureLinks,f.launchedTurn,f.shadowAutonomous],[900,null,0,0,true]);throws(()=>autonomousFlightPlan({...args,count:7}));throws(()=>autonomousFlightPlan({...args,scenarioAuthorised:false}));});

test('existing condition unchanged without scenario state or with stale turn',()=>{
 const base={freeThrust:15,sensorStrength:15,other:true};
 eq(specialCondition({},1,base,false),base);
 eq(specialCondition({condition:{damage:{shadowTelepathy:{turn:1,freeThrustLoss:8}}}},2,base,false),base);
});
test('canonical condition combines cloud and psi without mutating base stats',()=>{
 const base={freeThrust:15,sensorStrength:15};
 const t={condition:{damage:{shadowTelepathy:{turn:2,freeThrustLoss:3,weaponsBlocked:true}}},shadowCloud:{exposure:{turn:2,inside:true,consecutive:2},disabled:['w1']}};
 const e=specialCondition(t,2,base,true);
 eq([e.freeThrust,e.sensorStrength,e.shadowCloud.engineCostMultiplier,e.shadowTelepathy.weaponsBlocked],[4,4,1,true]);
 eq(base,{freeThrust:15,sensorStrength:15});
 eq(cloudStateAt(t,3),null);eq(psiEffectsAt(t.condition.damage,3),null);
});
