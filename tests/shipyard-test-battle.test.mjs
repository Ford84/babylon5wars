import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync,readFileSync} from 'node:fs';
import worker from '../worker/index.mjs';
import {sha} from '../worker/auth.mjs';
import {withBattleHulls} from '../worker/battle-hull-scope.mjs';
import {designerBases,newDraft,materialiseDraft,weaponTemplates} from '../shared/ship-designer.mjs';
import {buildShipyardSnapshot} from '../shared/shipyard-snapshot.mjs';
import {compileTestHull} from '../shared/shipyard-test-hull.mjs';
import {hullProfile,hullSystems} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {scsDamageMarkers} from '../shared/scs-markers.mjs';
import {assignHit,setDraftArc,buildCombatDraft} from '../shared/scs-combat-draft.mjs';
import {damageSystemCandidates} from '../shared/vorchan-damage.mjs';
import {effectiveCondition} from '../shared/ship-condition.mjs';
import {initialWeaponHistory} from '../shared/weapon-resolution.mjs';
import {fixedSystemPower} from '../shared/advanced-ship-state.mjs';
import {fighterPurchase} from '../shared/fleet-setup.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {reactorContainmentChance} from '../shared/reactor-survival.mjs';
import {enhancementInitiative,enhancementMovementHull} from '../shared/ship-enhancement-rules.mjs';
import {simulateBalanceDuel} from '../shared/shipyard-balance.mjs';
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
async function fixture(t){
 const sqlite=new DatabaseSync(':memory:');t.after(()=>sqlite.close());
 for(const file of readdirSync(new URL('../migrations/',import.meta.url)).filter(f=>f.endsWith('.sql')).sort())sqlite.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));
 const env={DB:{prepare(sql){const q=sqlite.prepare(sql);let args=[];const run=()=>({meta:{changes:Number(q.run(...args).changes)}});return {bind(...values){args=values;return this},async first(){return q.get(...args)??null},async all(){return {results:q.all(...args)}},async run(){return run()},runSync:run}},async batch(stmts){sqlite.exec('BEGIN');try{const result=stmts.map(s=>s.runSync());sqlite.exec('COMMIT');return result}catch(e){sqlite.exec('ROLLBACK');throw e}}},ASSETS:{fetch:()=>new Response('asset')}};
 for(const user of ['owner','other']){sqlite.prepare('INSERT INTO users(id,display_name,password_hash) VALUES(?,?,?)').run(user,user,'fixture');sqlite.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,datetime('now','+1 day'))").run(await sha(user),user);}
 async function call(path,method='GET',body,who='owner'){const res=await worker.fetch(new Request('https://test.local/api'+path,{method,headers:{authorization:'Bearer '+who,'content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}),env);return {status:res.status,body:await res.json()}}
 return {call,sqlite};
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
