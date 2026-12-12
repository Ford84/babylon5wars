import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {SHADOW_DESTROYER_IDS,reviewedShadowDestroyerProfile} from '../shared/shadow-destroyer-profile.mjs';
import {HULL_PROFILES,hullProfile} from '../shared/hull-registry.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {validateFleet,defaultFleetPosition,fleetTotals} from '../shared/fleet-setup.mjs';
import {hullModel,SHOWCASE_MODELS} from '../shared/ship-assets.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {validateShipSchema} from '../scripts/ship-import-schema.mjs';
import {validateDevelopmentSource} from '../scripts/ship-development.mjs';
import {gateImportedActivation} from '../shared/ship-activation.mjs';
import {newVorchanTrialState,VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
import {createBattle,executeBattle,requiredActors,battleView} from '../shared/automated-battle.mjs';
import {effectiveCondition} from '../shared/ship-condition.mjs';
import {physicalMountArc} from '../shared/weapon-targeting.mjs';
import {weaponReadiness} from '../shared/weapon-readiness.mjs';
import {slicerCharge,isLightSlicer} from '../shared/shadow-slicer.mjs';
import {variableRate} from '../shared/weapon-rate-of-fire.mjs';
import {movementOptions} from '../shared/movement-options.mjs';
import {passivePowerChoices} from '../shared/advanced-ship-state.mjs';
import {visualSizeDecision} from '../shared/visual-size-catalogue.mjs';
import {canReuseShipModel,modelYawCorrection} from '../shared/ship-assets.mjs';
import {validateVariantCounts} from '../shared/variant-deployment.mjs';
import {dimensionalHullAdmission} from '../shared/first-one-release-policy.mjs';
const sources=SHADOW_DESTROYER_IDS.map(id=>JSON.parse(readFileSync(new URL('../ship-imports-pending/'+id+'/source-import-draft.json',import.meta.url))));
const existing=HULL_PROFILES;
const rate=w=>variableRate(w)?{rateOfFireTurns:w.firingOptions[0].turns}:{};
const row=(sid,owner,h,q,r,facing,speed=0)=>({id:sid,owner_id:owner,label:h.name,q,r,facing,speed,private_state:{trial:{...newVorchanTrialState(sid,owner,q,r,facing),libraryId:h.id,shipDataRevision:h.dataRevision}}});
const die=(n,ctx={})=>n===20?(String(ctx.label).includes('Initiative')&&ctx.actorId==='p2'?20:1):Math.min(n,5);
for(const source of sources){
 test(source.name+': exact source admission, original evidence and registered assets',async()=>{
  assert.ok(reviewedShadowDestroyerProfile(source));assert.deepEqual(validateShipSchema(source).issues,[]);
  assert.doesNotThrow(()=>validateDevelopmentSource(source,existing.filter(h=>h.id!==source.id)));
  assert.deepEqual(shipCapabilityReport(source,{existing}).activation.blockers,[]);
  for(const mutate of [x=>x.source.sha256='0'.repeat(64),x=>x.decelerationCost=3,x=>x.shadowEquipment.segments[0].capacity++,x=>x.scs.systems[0].armour++,x=>x.weaponMounts[0].arc.end++]){const x=structuredClone(source);mutate(x);assert.equal(reviewedShadowDestroyerProfile(x),false);}
  assert.equal(gateImportedActivation({...source,importContractVersion:2,selectable:true,automaticCombatReady:true}).selectable,false);
  const h=hullProfile(source.id),record=IMPORTED_SHIP_SOURCES.find(h=>h.id===source.id);
  assert.ok(h?.selectable&&h.automaticCombatReady);assert.equal(record.activationEvidence.approvalMode,'source-reviewed');
  assert.ok(reviewedShadowDestroyerProfile(h));assert.equal(validateShipRecord(h).valid,true);assert.deepEqual(validateShipRecord(h).warnings,[]);assert.deepEqual(await verifyActivation(record),[]);
  assert.equal(dimensionalHullAdmission(h).allowed,false);assert.ok(h.weapons.every(w=>w.technologyOrigin==='first-one'));
  const model=hullModel(h.id);assert.equal(model.url,'/models/ships/shadow-scout-destroyer.glb.gz');assert.equal(model.mapSize,6.5625);assert.equal(model.previewSize,13.125);
  assert.equal(SHOWCASE_MODELS.filter(m=>m.id===h.id).length,1);
  assert.ok(canReuseShipModel({...source,modelUrl:'/models/ships/shadow-scout-destroyer.glb.gz',modelFormat:'glb-gzip'},existing));
 });
 test(source.name+': registered authoritative movement, EW and weapons in a full battle turn',()=>{
  const h=hullProfile(source.id);assert.ok(h?.selectable&&h.automaticCombatReady);
  {
   let s=createBattle([row('a','p1',h,5,10,1),row('b','p2',hullProfile('centauri-octurion-v2-2e-sf'),8,10,4)],[{user_id:'p1'},{user_id:'p2',role:'passive'}],'standard',{operations:true,combatFlow:'automatic',passivePlayerId:'p2'});
   let moved=false,fired=0,damageSeen=false;
   for(let i=0;i<120&&s.turn===1&&s.status==='active';i++){
    assert.deepEqual(requiredActors(s),['p1'],'Unexpected actor at '+s.phase);const a=s.ships[0],b=s.ships[1],t=a.private_state.trial,e=effectiveCondition(t,s.turn);let command;
    switch(s.phase){
    case 'power':assert.equal(e.freeThrust,12);assert.equal(e.sensorStrength,source.sensorStrength);command={type:'power',...passivePowerChoices(h,t,s.turn,e.destroyedSystems,e.reactorLoss)};break;
    case 'initiative':command={type:'initiative',unitId:'a'};break;
    case 'ballistic_launch':command={type:'ballistic-launch',shipId:'a',orders:[]};break;
    case 'ew_commit':command={type:'ew',defensive:0,offensive:{b:2},...(source.elint?{elint:{blanket:4}}:{})};break;
    case 'jump_formation':command={type:'jump',open:false};break;
    case 'vortex_closure':command={type:'vortex',maintain:false};break;
    case 'movement':{
     if(!moved){const choices=movementOptions(a,s.turn,'standard',null,{allocationLimit:32,speedChangeLimit:1});const option=choices.find(o=>o.choices[0].action.type==='speed'&&o.choices[0].action.change===1);assert.ok(option,'Missing Bio-Drive acceleration');assert.equal(option.choices[0].cost,3);assert.ok(Object.keys(option.choices[0].action.bioDriveDirections).length);const brake=choices.find(o=>o.choices[0].action.type==='speed'&&o.choices[0].action.change===-1);assert.ok(brake);assert.equal(brake.choices[0].cost,2);command={type:'move',action:option.choices[0].action};moved=true;break;}
     command=t.movement.state.remaining?{type:'move',action:{type:'advance',hexes:t.movement.state.remaining}}:{type:'movement-done'};break;
    }
    case 'fire_commit':{
     const shots=[];
     for(const m of h.weaponMounts){const w=h.weapons.find(w=>w.id===m.weaponId),mode=w.modes[0],opts={...rate(w),mode,...(isLightSlicer(w)?{rateOfFireTurns:slicerCharge(t.weaponReadiness[m.id][1],s.turn)}:{})};if(physicalMountArc({shooter:a,target:b,arc:m.arc}).allowed&&weaponReadiness({trial:t,mountId:m.id,turn:s.turn,...opts}).ready)shots.push({shipId:'a',mountId:m.id,gun:1,role:'offensive',targetId:'b',order:shots.length+1,...opts});}
     assert.ok(shots.length,'No ready source mounts');fired+=shots.length;command={type:'fire',fire:{shots}};break;
    }
    case 'fire_resolution':{if(s.resolution){const r=s.resolution;command={type:r.stage.endsWith('_roll')?'combat-roll':r.stage.endsWith('_result')?'combat-ok':'combat-choice',stage:r.stage,attackId:r.attack.id,...(r.candidates?.length?{value:r.candidates[0]}:{})};}else if(s.combatStarted){const p=s.pending[0];command={type:'damage-choice',attackId:p.attackId,value:p.choices[0]};}else command={type:'defence',assignments:[]};break;}
    case 'hangar':command={type:'hangar'};break;
    case 'link_unlink':command={type:'tractor-orders'};break;
    case 'critical_resolution':{const r=s.criticalResolution;command={type:r.stage.endsWith('_roll')?'critical-roll':'critical-ok',stage:r.stage,checkId:r.check.id};break;}
    default:assert.fail('Unexpected phase '+s.phase);
    }
    try{s=executeBattle(s,'p1',command,die);}catch(err){throw Error(s.phase+' '+JSON.stringify(command)+': '+err.message,{cause:err});}
    damageSeen ||=Object.values(s.ships[1].private_state.trial.condition.damage.tracks).some(x=>x.marked>0);
    assert.doesNotThrow(()=>battleView(s,'p1'));
   }
   assert.equal(s.turn,2);assert.equal(fired,h.weaponMounts.length);assert.ok(moved&&damageSeen);assert.equal(effectiveCondition(s.ships[0].private_state.trial,2).freeThrust,12);
  }
  assert.equal(hullProfile(source.id),h);
 });
}

test('Shared source-family model is byte-verified, and variant and size restrictions remain exact',()=>{
 const url='/models/ships/shadow-scout-destroyer.glb.gz';
 const data=readFileSync(new URL('../public'+url,import.meta.url));
 assert.equal(createHash('sha256').update(data).digest('hex'),'5bd7898555523b427232dcddfe95b063e8e818a405f6f9e5750018b6cee175e6');
 assert.equal(modelYawCorrection({url}),Math.PI);
 for(const s of sources){const v=visualSizeDecision(s);assert.equal(v.size.mapSize,6.5625);assert.equal(v.size.previewSize,13.125);assert.equal(v.source,'approved-shadow');}
 const [base,scout,strike]=sources;
 assert.equal(validateVariantCounts([{record:base,count:2},{record:scout,count:1}]),true);
 assert.throws(()=>validateVariantCounts([{record:base,count:1},{record:scout,count:1},{record:strike,count:1}]),/Uncommon/);
});

test('registered Destroyer family validates actual fleet purchases and uncommon variants',()=>{
 const [base,scout,strike]=sources.map(s=>hullProfile(s.id));
 const members=[{user_id:'p1'},{user_id:'p2'}];
 for(const v of [scout,strike]){
  const entries=[base,base,v,hullProfile('centauri-octurion-v2-2e-sf')].map((h,i)=>({ownerId:i===3?'p2':'p1',catalogId:h.id,fighterFlights:{},...defaultFleetPosition(i===3?1:0,i===3?0:i,'standard','free')}));
  assert.equal(validateFleet(entries,members,'standard','free').length,4);assert.equal(fleetTotals(entries,members)[0].points,2*base.combatPoints+v.combatPoints);
 }
 assert.equal(SHOWCASE_MODELS.some(m=>m.id==='shadow-scout-destroyer'),false);
});
