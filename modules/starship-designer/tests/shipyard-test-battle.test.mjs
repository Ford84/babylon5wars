import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync,readFileSync} from 'node:fs';
import worker from '../../../worker/index.mjs';
import {sha} from '../../../worker/auth.mjs';
import {withBattleHulls} from '../../../worker/battle-hull-scope.mjs';
import {designerBases,newDraft,materialiseDraft,weaponTemplates,quoteDraft} from '../design/ship-designer.mjs';
import {buildShipyardSnapshot} from '../catalogue/shipyard-snapshot.mjs';
import {compileTestHull} from '../catalogue/shipyard-test-hull.mjs';
import {hullProfile,hullSystems} from '../../../shared/hull-registry.mjs';
import {newCondition,resolveShipCritical} from '../../../shared/ship-condition.mjs';
import {scsDamageMarkers} from '../../../shared/scs-markers.mjs';
import {assignHit,setDraftArc,buildCombatDraft} from '../scs/scs-combat-draft.mjs';
import {damageSystemCandidates} from '../../../shared/vorchan-damage.mjs';
import {effectiveCondition} from '../../../shared/ship-condition.mjs';
import {initialWeaponHistory} from '../../../shared/weapon-resolution.mjs';
import {fixedSystemPower,prepareShipPower,calculateReactorBudget,generalSystemPower,dedicatedWeaponSupply,passivePowerChoices} from '../../../shared/advanced-ship-state.mjs';
import {advancedEngineRatio,effectiveEngineHull} from '../../../shared/advanced-engine-module.mjs';
import {defensiveInterceptRating} from '../../../shared/defensive-targeting-rules.mjs';
import {jumpAvailability,openJumpPoint} from '../../../shared/jump-operations.mjs';
import {newVorchanTrialState} from '../../../shared/vorchan-trial-library.mjs';
import {fighterPurchase} from '../../../shared/fleet-setup.mjs';
import {getBuiltinShip} from '../../../shared/ship-catalog.mjs';
import {reactorContainmentChance} from '../../../shared/reactor-survival.mjs';
import {enhancementInitiative,enhancementMovementHull} from '../../../shared/ship-enhancement-rules.mjs';
import {simulateBalanceDuel} from '../simulation/shipyard-balance.mjs';
import {churioStudy,CHURIO_STUDIES} from '../design/churio-design-studies.mjs';
const review={confirmed:true,combatPoints:900,reviewNote:'Reviewed geometry and conventional armour refit for experimental test.'};
function candidate(){
 const errors=[];
 for(const b of designerBases()){
  try{
   const d=newDraft(b.id),{design}=materialiseDraft(d),s=design.scs.systems.find(s=>s.kind==='weapon');
   d.name='Experimental Armour Refit';d.operations.push({type:'edit-system',id:s.id,field:'armour',value:s.armour+1});
   const snapshot=buildShipyardSnapshot(d),h=compileTestHull(snapshot,{...review,designId:'fixture',revision:1});
   return {d,h,s,snapshot};
  }catch(e){errors.push(b.id+': '+e.message)}
 }
 throw Error('No eligible source-topology refit: '+errors.join('; '));
}
async function fixture(t,{legacy=false}={}){
 const sqlite=new DatabaseSync(':memory:');t.after(()=>sqlite.close());
 for(const file of readdirSync(new URL('../../../migrations/',import.meta.url)).filter(f=>f.endsWith('.sql')&&(!legacy||!['0099_shipyard_revisions.sql','0100_shipyard_test_approvals.sql'].includes(f))).sort())sqlite.exec(readFileSync(new URL('../../../migrations/'+file,import.meta.url),'utf8'));
 const env={DB:{prepare(sql){const q=sqlite.prepare(sql);let args=[];const run=()=>({meta:{changes:Number(q.run(...args).changes)}});return {bind(...values){args=values;return this},async first(){return q.get(...args)??null},async all(){return {results:q.all(...args)}},async run(){return run()},runSync:run}},async batch(stmts){sqlite.exec('BEGIN');try{const result=stmts.map(s=>s.runSync());sqlite.exec('COMMIT');return result}catch(e){sqlite.exec('ROLLBACK');throw e}}},ASSETS:{fetch:()=>new Response('asset')}};
 for(const user of ['owner','other']){sqlite.prepare('INSERT INTO users(id,display_name,password_hash) VALUES(?,?,?)').run(user,user,'fixture');sqlite.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,datetime('now','+1 day'))").run(await sha(user),user);}
 async function call(path,method='GET',body,who='owner'){const res=await worker.fetch(new Request('https://test.local/api'+path,{method,headers:{authorization:'Bearer '+who,'content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}),env);return {status:res.status,body:await res.json()}}
 return {call,sqlite,env};
}
test('reviewed source-topology refit compiles, damage tracks and scopes are independent',async()=>{
 const {h,s,snapshot}=candidate();assert.equal(h.scs.systems.find(x=>x.id===s.id).armour,s.armour+1);
 assert.equal(h.experimentalTest.official,false);assert.equal(hullProfile(h.id),null);
 await Promise.all([withBattleHulls([h],async()=>{await Promise.resolve();assert.equal(hullProfile(h.id),h);const c=newCondition(h.id);assert.ok(c.damage.tracks[s.id]);c.damage.tracks[s.id].marked=1;assert.equal(scsDamageMarkers(c.damage,h.id).length,1);}),withBattleHulls([],async()=>{await Promise.resolve();assert.equal(hullProfile(h.id),null);assert.equal(hullSystems(h.id).length,0);})]);
 assert.equal(hullProfile(h.id),null);
 assert.throws(()=>compileTestHull(snapshot,{...review,confirmed:false,designId:'fixture',revision:1}),/review/);
 const changed=structuredClone(snapshot);changed.draft.enhancements=[{rule:'expert_technician'}];assert.throws(()=>compileTestHull(changed,{...review,designId:'fixture',revision:1}),/no approved runtime conversion/);
});
test('owner approval, pinned solo battle start and power command; later revisions cannot alter battle',async t=>{
 const {call,sqlite}=await fixture(t),{d}=candidate(),save=await call('/shipyard','POST',{draft:d});assert.equal(save.status,201,JSON.stringify(save.body));
 const p='/shipyard/'+save.body.record.id+'/revisions/1';
 assert.equal((await call(p+'/solo-test','POST',{confirmed:true})).status,409);assert.equal((await call(p+'/balance-input')).status,409);
 assert.equal((await call(p+'/approval','POST',review,'other')).status,404);
 const a=await call(p+'/approval','POST',review);assert.equal(a.status,201,JSON.stringify(a.body));
 assert.equal((await call(p+'/approval','POST',review)).status,409);const input=await call(p+'/balance-input');assert.equal(input.status,200);assert.equal(input.body.hull.combatPoints,900);assert.equal((await call(p+'/balance-input','GET',undefined,'other')).status,404);
 assert.equal((await call(p+'/solo-test','POST',{confirmed:true},'other')).status,404);
 const launched=await call(p+'/solo-test','POST',{confirmed:true});assert.equal(launched.status,201,JSON.stringify(launched.body));const g='/games/'+launched.body.gameId;
 let detail=(await call(g)).body;assert.equal(detail.game.shipyard_test,1);assert.equal(detail.ships.length,2);const h=detail.customHulls[0];assert.equal(h.combatPoints,900);assert.equal(h.dataRevision,1);
 assert.equal((await call('/ships/catalog/'+encodeURIComponent(h.id))).status,404);
 assert.equal((await call(g,'GET',undefined,'other')).status,403);
 assert.equal((await call(g+'/fleet-setup','POST',{})).status,409);
 const revised=await call('/shipyard/'+save.body.record.id+'/revisions','POST',{draft:{...d,name:'Second revision'},expectedRevision:1});assert.equal(revised.status,201);
 const started=await call(g+'/start','POST',{expectedRevision:detail.game.revision});assert.equal(started.status,200,JSON.stringify(started.body));
 detail=(await call(g)).body;assert.equal(detail.game.status,'active');assert.deepEqual(detail.customHulls[0],h);const player=detail.ships.find(s=>s.owner_id==='owner');assert.equal(player.public_state.libraryId,h.id);assert.equal(player.public_state.combatPoints,900);
 const power=await call(g+'/battle-command','POST',{expectedRevision:detail.game.revision,command:{type:'power'}});assert.equal(power.status,200,JSON.stringify(power.body));
 const next=(await call(g)).body;assert.deepEqual(next.customHulls[0],h);assert.ok(next.ships.find(s=>s.owner_id==='owner').public_state.damage.tracks);
 assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM shipyard_battle_hulls').get().n,1);
});

const primusId='centauri-primus-v3-2e-sf';
function expanded(){
 const d=newDraft(primusId);d.name='Expanded Experimental Primus';
 const t=weaponTemplates().find(t=>t.weaponId==='twin-array'&&getBuiltinShip(t.hullId)?.automaticCombatReady);
 assert.ok(t);
 d.operations=[{type:'remove-system',id:'twin_5'},{type:'replace-mount',id:'twin_6',templateId:t.id,section:'forward'},{type:'add-mount',templateId:t.id,section:'forward'},{type:'add-mount',templateId:t.id,section:'forward'},{type:'edit-system',id:'engine',field:'iconValue',value:11},{type:'edit-system',id:'aft_port_thrust',field:'iconValue',value:4},{type:'edit-system',id:'sensors',field:'iconValue',value:11},{type:'edit-hull',field:'enginePower',value:3},{type:'edit-hull',field:'engineThrust',value:2}];
 for(const id of ['twin_6','draft_mount_2','draft_mount_3'])d.combat=setDraftArc(d.combat,id,300,120);
 d.combat=assignHit(d.combat,'forward',4,7,{ids:['twin_6','twin_7','twin_8','draft_mount_2','draft_mount_3']});
 d.enhancements=[{rule:'elite_crew'},{rule:'expert_navigator'},{rule:'improved_reactor'}];
 return d;
}
test('expanded conventional refit compiles new mounts, custom charts, crew and reconciled normal load',()=>{
 const d=expanded(),s=buildShipyardSnapshot(d),h=compileTestHull(s,{...review,designId:'expanded',revision:1}),base=getBuiltinShip(primusId);
 assert.equal(h.weaponMounts.length,base.weaponMounts.length+1);assert.ok(!h.weaponMounts.some(m=>m.id==='twin_5'));
 assert.equal(h.scs.systems.find(s=>s.id==='engine').iconValue,11);assert.equal(h.sensorStrength,11);assert.deepEqual(h.engineEfficiency,{power:3,thrust:2});
 const delta=Object.values(fixedSystemPower(h)).reduce((a,b)=>a+b,0)-Object.values(fixedSystemPower(base)).reduce((a,b)=>a+b,0);
 assert.equal(h.extraPower,base.extraPower-delta+3);assert.equal(h.crewQuality,'elite');assert.ok(h.improvedReactor);
 assert.equal(reactorContainmentChance(h,7),14);assert.equal(reactorContainmentChance(base,7),7);
 assert.equal(enhancementInitiative(h,{}),h.initiativeBonus+1);assert.ok(enhancementMovementHull(h,{}).accelerationCost<h.accelerationCost);
 withBattleHulls([h],()=>{
  const row=h.hitCharts.forward.find(x=>x[0]===4);assert.deepEqual(damageSystemCandidates(row[2],'forward',h.id),['twin_6','twin_7','twin_8','draft_mount_2','draft_mount_3']);
  const condition=newCondition(h.id);assert.ok(condition.damage.tracks.draft_mount_2);assert.ok(!condition.damage.tracks.twin_5);
  const history=initialWeaponHistory(1,h.id);assert.ok(history.draft_mount_2);
  const result=simulateBalanceDuel(h,base,{seed:42,pairs:1,turns:1,range:3},0);assert.ok(result.custom.shots>0);
 });
});
test('missing arc/coverage and double-counted reactor upgrades remain blocked',()=>{
 const d=expanded();d.combat.arcs=d.combat.arcs.filter(a=>a.id!=='draft_mount_3');
 assert.throws(()=>compileTestHull(buildShipyardSnapshot(d),{...review,designId:'bad',revision:1}),/blockers/);
 const p=expanded();p.operations.push({type:'edit-hull',field:'extraPower',value:8});
 assert.throws(()=>compileTestHull(buildShipyardSnapshot(p),{...review,designId:'bad',revision:1}),/double-counting/);
});
test('expanded approved revision launches with purchased flight and correct total cost',async t=>{
 const {call}=await fixture(t),d=expanded();
 d.fighters=[{id:'centauri-sentri-v3-2e-sf',count:6}];
 const saved=await call('/shipyard','POST',{draft:d});assert.equal(saved.status,201,JSON.stringify(saved.body));
 const p='/shipyard/'+saved.body.record.id+'/revisions/1';
 const a=await call(p+'/approval','POST',review);assert.equal(a.status,201,JSON.stringify(a.body));
 assert.equal(a.body.details.fighterFlights[d.fighters[0].id],1);assert.ok(a.body.details.fighterCost>0);
 const created=await call(p+'/solo-test','POST',{confirmed:true});assert.equal(created.status,201,JSON.stringify(created.body));
 const g='/games/'+created.body.gameId,detail=(await call(g)).body,h=detail.customHulls[0];
 const player=detail.ships.find(s=>s.owner_id==='owner');assert.equal(player.public_state.combatPoints,900+fighterPurchase(h,h.experimentalTest.fighterFlights).points);
 const started=await call(g+'/start','POST',{expectedRevision:detail.game.revision});assert.equal(started.status,200,JSON.stringify(started.body));
 const next=(await call(g)).body;assert.equal(next.game.status,'active');assert.equal(next.ships.find(s=>s.owner_id==='owner').public_state.combatPoints,a.body.details.duelTotalCP);
 assert.deepEqual(next.customHulls[0],h);
});

function specialistMograth(){
 const d=newDraft('centauri-mograth-v2-2e-sf');d.name='Confederation Mograth Specialist Study';
 const donor=weaponTemplates().find(t=>t.weaponId==='guardian-array'&&getBuiltinShip(t.hullId)?.automaticCombatReady);
 assert.ok(donor);
 d.operations=[{type:'add-mount',templateId:donor.id,section:'primary'},{type:'add-mount',templateId:donor.id,section:'primary'},{type:'add-system',templateId:primusId+'|jump_aft_centre',section:'aft',jumpDelay:20},{type:'edit-system',id:'jump_aft_centre',field:'armour',value:4},{type:'edit-system',id:'jump_aft_centre',field:'boxes',value:10},{type:'edit-hull',field:'shuttles',value:1}];
 for(const id of ['draft_mount_0','draft_mount_1'])d.combat=setDraftArc(d.combat,id,0,360);
 d.combat=assignHit(d.combat,'primary',8,9,{ids:['guardian','draft_mount_0','draft_mount_1']});
 d.combat=assignHit(d.combat,'aft',9,10,{ids:['jump_aft_centre']});
 d.enhancements=[{rule:'elite_crew'},{rule:'advanced_engine_module'},...['guardian','draft_mount_0','draft_mount_1'].map(target=>({rule:'advanced_defensive_targeting',target}))];
 return d;
}
test('specialist Mograth study compiles jump hardware, three independently improved Guardian Arrays and fragile engine module',()=>{
 const d=specialistMograth(),h=compileTestHull(buildShipyardSnapshot(d),{...review,designId:'specialist',revision:1}),base=getBuiltinShip(d.baseId);
 assert.equal(h.jumpDelay,20);assert.equal(h.scs.systems.find(s=>s.id==='jump_aft_centre').boxes,10);assert.equal(fixedSystemPower(h).jump_aft_centre,3);
 assert.deepEqual(h.engineEfficiency,{power:3,thrust:2});assert.deepEqual(h.advancedEngineModule.original,base.engineEfficiency);
 assert.deepEqual(advancedEngineRatio({power:3,thrust:2}),{power:1,thrust:1});
 assert.deepEqual(advancedEngineRatio({power:4,thrust:3}),{power:1,thrust:1});
 const guardian=h.weapons.find(w=>w.id==='guardian-array');
 for(const id of ['guardian','draft_mount_0','draft_mount_1'])assert.equal(defensiveInterceptRating(h,id,guardian.intercept),guardian.intercept-1);
 assert.equal(defensiveInterceptRating(h,'guardian',guardian.intercept,{energyWeb:true}),guardian.intercept);
 withBattleHulls([h],()=>{
  const t={...newVorchanTrialState('ship','p1',4,10,0),libraryId:h.id,shipDataRevision:h.dataRevision,condition:newCondition(h.id),jump:{readyTurn:1}};
  const ship={id:'ship',owner_id:'p1',label:h.name,q:4,r:10,facing:0,private_state:{trial:t}},state={turn:1,mapPreset:'standard-rect',phase:'operations',ships:[ship],jumpPoints:[],journal:[]};
  assert.equal(jumpAvailability(state,ship).ready,true);openJumpPoint(state,ship,{q:4,r:10,facing:0},()=>1);assert.equal(state.jumpPoints.length,1);
  const row=h.hitCharts.aft.find(r=>r[0]===9);assert.deepEqual(damageSystemCandidates(row[2],'aft',h.id),['jump_aft_centre']);
  const chk={systemId:'engine',kind:'damage',excess:0};t.condition.damage.tracks.engine.marked=1;
  const noCritical=resolveShipCritical(t,1,chk,1).trial;assert.equal(noCritical.advancedEngineModuleDestroyed,undefined);
  const critical=resolveShipCritical(t,1,chk,16);assert.equal(critical.trial.advancedEngineModuleDestroyed,true);assert.ok(critical.result.effects.some(x=>x.includes('Cannot Be Repaired')));
  assert.deepEqual(effectiveEngineHull(h,critical.trial).engineEfficiency,base.engineEfficiency);
  // Authoritative power allocation after critical, with enough experimental surplus for comparison.
  const powerHull={...h,extraPower:20};
  const before=prepareShipPower({hull:powerHull,trial:{},turn:2,purchasedThrust:2}).budget;
  const after=prepareShipPower({hull:powerHull,trial:critical.trial,turn:2,purchasedThrust:2}).budget;
  assert.equal(before.thrustPower,3);assert.equal(after.thrustPower,4);
 });
});
test('thirteen Sentri use two full flights and one partial flight, costed once and pinned in solo battle',async t=>{
 const {call}=await fixture(t),d=newDraft(primusId);d.name='Varla Prido Fighter Complement Study';
 d.operations=[{type:'edit-system',id:'hangar',field:'boxes',value:15},{type:'edit-hull',field:'fighters',value:13}];
 d.fighters=[{id:'centauri-sentri-v3-2e-sf',count:13}];
 const save=await call('/shipyard','POST',{draft:d});assert.equal(save.status,201,JSON.stringify(save.body));
 const p='/shipyard/'+save.body.record.id+'/revisions/1',a=await call(p+'/approval','POST',review);assert.equal(a.status,201,JSON.stringify(a.body));
 assert.equal(a.body.details.fighterCost,546);assert.equal(a.body.details.duelTotalCP,1446);
 const launched=await call(p+'/solo-test','POST',{confirmed:true});assert.equal(launched.status,201,JSON.stringify(launched.body));
 const g='/games/'+launched.body.gameId,detail=(await call(g)).body,h=detail.customHulls[0],f=fighterPurchase(h,{});
 assert.equal(f.count,13);assert.deepEqual(f.flights.map(x=>x.fighters.length),[6,6,1]);assert.equal(f.points,546);
 assert.equal((await call(g+'/start','POST',{expectedRevision:detail.game.revision})).status,200);
 const next=(await call(g)).body;assert.equal(next.ships.find(s=>s.owner_id==='owner').public_state.combatPoints,1446);assert.deepEqual(next.customHulls[0],h);
});
test('specialist upgrade guardrails reject duplicate ratio and unsupported jump donors',()=>{
 const d=specialistMograth();d.operations.push({type:'edit-hull',field:'enginePower',value:3});
 assert.throws(()=>compileTestHull(buildShipyardSnapshot(d),{...review,designId:'bad',revision:1}),/direct engine ratio/);
 const p=specialistMograth();p.year=2200;
 assert.throws(()=>compileTestHull(buildShipyardSnapshot(p),{...review,designId:'bad',revision:1}),/postdates|unavailable|blockers/);
});


test('both Churio refits compile recorded weapons, assigned supply, arcs and complement',()=>{
 for(const {id} of CHURIO_STUDIES){
  const {draft,modelId,dedicatedWeaponPower}=churioStudy(id),snapshot=buildShipyardSnapshot(draft,modelId),h=compileTestHull(snapshot,{...review,designId:id,revision:1}),p=h.experimentalTest.power;
  assert.ok(h.name.includes('Experimental Refit'));assert.equal(h.customRefit,undefined);assert.equal(p.explicitSurplus,null);
  assert.equal(p.dedicatedWeaponPower,dedicatedWeaponPower);assert.equal(dedicatedWeaponSupply(h).total,dedicatedWeaponPower);
  assert.equal(p.generalLoadDelta,p.loadDelta-dedicatedWeaponPower);
  assert.equal(h.extraPower,p.referenceSurplus-p.generalLoadDelta);
  assert.equal(quoteDraft(draft).totalCP,null);
  const ids=Object.keys(h.dedicatedWeaponPowerByMount),general=generalSystemPower(h);
  assert.ok(ids.every(id=>general[id]===0&&fixedSystemPower(h)[id]===h.dedicatedWeaponPowerByMount[id]));
  const normal=calculateReactorBudget({hull:h,allowShutdown:true}),off=calculateReactorBudget({hull:h,deactivated:ids,allowShutdown:true}),dead=calculateReactorBudget({hull:h,destroyedSystems:ids,allowShutdown:true});
  assert.equal(off.freedPower,0);assert.deepEqual(off,normal);assert.deepEqual(dead,normal);
  assert.throws(()=>calculateReactorBudget({hull:h,deactivated:ids,purchasedThrust:100,allowShutdown:true}),/Insufficient reactor power/);
  if(id.includes('primus')){
   assert.equal(dedicatedWeaponPower,8);assert.deepEqual(Object.values(h.dedicatedWeaponPowerByMount).sort(),[2,2,4]);assert.equal(h.weaponMounts.length,15);assert.equal(h.fixedFighterComplement.count,13);assert.equal(h.initiativeBonus,2);assert.equal(h.extraPower,0);assert.equal(normal.availablePower,2);
   assert.equal(h.weaponMounts.filter(m=>m.weaponId==='twin-array'&&m.arc.start===240&&m.arc.coverageDegrees===240).length,6);assert.ok(h.weaponMounts.some(m=>m.weaponId==='heavy-array'&&m.arc.start===90&&m.arc.coverageDegrees===180));
   assert.throws(()=>calculateReactorBudget({hull:h,deactivated:ids,ewPower:3}),/Insufficient reactor power/);
   assert.throws(()=>calculateReactorBudget({hull:h,deactivated:ids,sustainedPower:3}),/Insufficient reactor power/);
  }else{
   assert.equal(dedicatedWeaponPower,4);assert.equal(h.weaponMounts.length,8);assert.equal(h.jumpDelay,20);assert.equal(h.advancedDefensiveTargetingMounts.length,3);assert.deepEqual(h.engineEfficiency,{power:3,thrust:2});
   assert.equal(h.turnDelayDivisor,3);assert.deepEqual(h.turnDelay,[1,1,1,2,2,2,3,3,3,4,4,4]);
   assert.equal(h.extraPower,-3);assert.equal(normal.shortage,1);assert.equal(normal.reactorShutdown,true);
   const choice=passivePowerChoices(h,{},1);assert.equal(choice.shutdown,false);assert.ok(choice.deactivated.every(id=>!ids.includes(id)));
  }
 }
});
test('partial dedicated load recovers only general portion; invalid and stale assignments rejected',()=>{
 const d=newDraft(primusId),s=materialiseDraft(d).design.scs.systems.find(s=>s.kind==='weapon'&&fixedSystemPower(materialiseDraft(d).design)[s.id]>=2);
 d.operations=[{type:'edit-system',id:s.id,field:'dedicatedPower',value:1}];const {design}=materialiseDraft(d),raw=fixedSystemPower(design)[s.id];
 assert.equal(generalSystemPower(design)[s.id],raw-1);
 const h={...design,extraPower:1},a=calculateReactorBudget({hull:h,deactivated:[s.id]});
 assert.equal(a.freedPower,raw-1);assert.equal(a.availablePower,raw);
 assert.equal(calculateReactorBudget({hull:h,destroyedSystems:[s.id]}).availablePower,1);
 assert.throws(()=>dedicatedWeaponSupply({...h,dedicatedWeaponPower:2}),/total/);
 assert.throws(()=>dedicatedWeaponSupply({...h,dedicatedWeaponPowerByMount:{sensors:1}}),/assigned to a weapon/);
 assert.throws(()=>materialiseDraft({...d,operations:[{...d.operations[0],value:raw+1}]}),/exceed/);
 assert.throws(()=>materialiseDraft({...d,operations:[{...d.operations[0],id:'sensors'}]}),/only to weapon/);
 assert.equal(materialiseDraft({...d,operations:[...d.operations,{type:'remove-system',id:s.id}]}).design.dedicatedWeaponPower,0);
});
test('full Churio refits enter pinned private battle and use dedicated-power command accounting',async t=>{
 const {call}=await fixture(t);
 for(const {id} of CHURIO_STUDIES){
  const {draft,modelId}=churioStudy(id),saved=await call('/shipyard','POST',{draft,modelId});assert.equal(saved.status,201,JSON.stringify(saved.body));
  const p='/shipyard/'+saved.body.record.id+'/revisions/1',approval=await call(p+'/approval','POST',review);assert.equal(approval.status,201,JSON.stringify(approval.body));
  const created=await call(p+'/solo-test','POST',{confirmed:true});assert.equal(created.status,201,JSON.stringify(created.body));
  const g='/games/'+created.body.gameId,detail=(await call(g)).body,h=detail.customHulls[0];
  assert.equal((await call(g+'/start','POST',{expectedRevision:detail.game.revision})).status,200);
  const active=(await call(g)).body,player=active.ships.find(s=>s.owner_id==='owner'),ids=Object.keys(h.dedicatedWeaponPowerByMount);
  const trial=player.private_state.trial;
  const choice=passivePowerChoices(h,trial,1);
  const deactivated=[...new Set([...choice.deactivated,...ids])];
  const cmd=await call(g+'/battle-command','POST',{expectedRevision:active.game.revision,command:{type:'power',deactivated}});assert.equal(cmd.status,200,JSON.stringify(cmd.body));
  const after=(await call(g)).body,own=after.ships.find(s=>s.owner_id==='owner').private_state.trial;
  const b=calculateReactorBudget({hull:h,deactivated});
  assert.equal(own.powerAllocation.availablePower,b.availablePower);
  assert.equal(own.powerAllocation.reactorShutdown,false);assert.deepEqual(after.customHulls[0],h);
  assert.equal(own.fighterComplement.reduce((n,f)=>n+f.fighters.length,0),id.includes('primus')?13:0);
 }
});

test('unique Emperor transport is available as a published research reference but cannot compile an experimental copy',()=>{
 const d=newDraft('centauri-emperors-transport-v2-2e-sf');
 assert.throws(()=>compileTestHull(buildShipyardSnapshot(d),{...review,designId:'unique-emperor',revision:1}),/conventional reference refit/);
});

test('master switch protects every shipyard route and preserves existing pinned battles and normal lobby',async t=>{
 const {call,sqlite,env}=await fixture(t),{d}=candidate();
 const saved=await call('/shipyard','POST',{draft:d});assert.equal(saved.status,201);
 const p='/shipyard/'+saved.body.record.id+'/revisions/1';
 assert.equal((await call(p+'/approval','POST',review)).status,201);
 const launched=await call(p+'/solo-test','POST',{confirmed:true});assert.equal(launched.status,201);
 const g='/games/'+launched.body.gameId,detail=(await call(g)).body;
 assert.equal((await call(g+'/start','POST',{expectedRevision:detail.game.revision})).status,200);
 const active=(await call(g)).body;
 const counts=()=>['shipyard_revisions','shipyard_test_approvals','shipyard_battle_hulls'].map(name=>sqlite.prepare('SELECT COUNT(*) n FROM '+name).get().n);
 const before=counts();
 env.STARSHIP_DESIGNER_ENABLED='false';
 assert.deepEqual((await call('/features')).body.starshipDesigner,{enabled:false,experimentalBattles:false,balanceLaboratory:false});
 for(const [path,method,payload] of [['/shipyard','GET'],['/shipyard/models','GET'],['/shipyard','POST',{draft:d}],[p,'GET'],[p+'/approval','GET'],[p+'/approval','POST',review],[p+'/solo-test','POST',{confirmed:true}],[p+'/balance-input','GET']]){
  assert.equal((await call(path,method,payload)).status,403,path);
 }
 assert.deepEqual(counts(),before);
 assert.equal((await call('/me')).status,200);
 assert.equal((await call('/ships/catalog')).status,200);
 assert.equal((await call('/games')).status,200);
 const stillActive=(await call(g)).body;assert.deepEqual(stillActive.customHulls,active.customHulls);
 assert.equal((await call(g+'/battle-command','POST',{expectedRevision:stillActive.game.revision,command:{type:'power'}})).status,200);
 const ordinary=await call('/games','POST',{title:'Ordinary Game',mode:'solo-test'});assert.equal(ordinary.status,201);
 assert.equal((await call('/games/'+ordinary.body.id)).status,200);
 assert.equal((await call('/games/'+ordinary.body.id,'DELETE')).status,200);
 env.STARSHIP_DESIGNER_ENABLED='true';
 assert.equal((await call(p)).status,200);assert.deepEqual(counts(),before);
 env.STARSHIP_DESIGNER_ENABLED='false';
 assert.equal((await call(g,'DELETE')).status,200);assert.deepEqual(counts(),[before[0],before[1],0]);
});
test('child switches disable only their own server operations and keep catalogue and prior approvals readable',async t=>{
 const {call,env}=await fixture(t),{d}=candidate(),saved=await call('/shipyard','POST',{draft:d});
 assert.equal(saved.status,201);const p='/shipyard/'+saved.body.record.id+'/revisions/1';
 assert.equal((await call(p+'/approval','POST',review)).status,201);
 env.STARSHIP_EXPERIMENTAL_BATTLES_ENABLED='false';
 assert.equal((await call('/shipyard')).status,200);assert.equal((await call(p+'/approval')).status,200);
 assert.equal((await call(p+'/approval','POST',review)).status,403);
 assert.equal((await call(p+'/solo-test','POST',{confirmed:true})).status,403);
 assert.equal((await call(p+'/balance-input')).status,200);
 env.STARSHIP_BALANCE_LAB_ENABLED='false';
 assert.equal((await call(p+'/balance-input')).status,403);
 env.STARSHIP_EXPERIMENTAL_BATTLES_ENABLED='true';
 assert.equal((await call(p+'/solo-test','POST',{confirmed:true})).status,201);
 assert.equal((await call(p+'/balance-input')).status,403);
});

test('disabled module requires no designer tables for ordinary legacy lobby and deletion',async t=>{
 const {call,sqlite,env}=await fixture(t,{legacy:true});env.STARSHIP_DESIGNER_ENABLED='false';
 assert.equal(sqlite.prepare("SELECT COUNT(*) n FROM sqlite_master WHERE name LIKE 'shipyard_%'").get().n,0);
 assert.equal((await call('/shipyard')).status,403);
 assert.equal((await call('/me')).status,200);assert.equal((await call('/games')).status,200);
 const g=await call('/games','POST',{title:'Legacy ordinary game',mode:'solo-test'});assert.equal(g.status,201);
 assert.equal((await call('/games/'+g.body.id)).status,200);
 assert.equal((await call('/games/'+g.body.id,'DELETE')).status,200);
});
