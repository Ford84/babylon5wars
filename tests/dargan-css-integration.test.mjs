import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setClientBattleHulls,hullProfile} from '../shared/hull-registry.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {cssOwnerProgramming,cssStagingShips,programCSSStagedShip} from '../shared/chameleon-programming.mjs';
import {buildCSSPrivatePreview} from '../shared/chameleon-privacy.mjs';
import {applyHangar,hangarOptions} from '../shared/carrier-operations.mjs';
import {shipWeapon} from '../shared/weapon-catalog.mjs';
import {newVorchanTrialState,VORCHAN_LIBRARY_RECORD as fake} from '../shared/vorchan-trial-library.mjs';
import {createBattle,requiredActors,battleView} from '../shared/automated-battle.mjs';
import {cssResearchInteractive,cssResearchView,executeCSSResearchCommand} from '../shared/chameleon-interactive-research.mjs';
import {refreshBattleChameleons} from '../shared/battle-chameleon.mjs';
import {effectiveCondition} from '../shared/ship-condition.mjs';
import {chameleonEquipmentIssues} from '../shared/chameleon-sensors.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {observerSheet,observerSheetKey,observerShipSummary} from '../shared/observer-ship.mjs';
import {hullAssets,hullModel} from '../shared/ship-assets.mjs';
import {scsDamageMarkers} from '../shared/scs-markers.mjs';
const source=JSON.parse(readFileSync(new URL('../docs/import-drafts/centauri-core/bundles/centauri-dargan-v2-2e-sf/ship.json',import.meta.url)));
// Isolated test registry only; the original draft is not selectable in production.
const id='custom-test:dargan-source-integration';
const real={...source,id,weapons:source.weapons.map(w=>shipWeapon(w.id,w.mounts))};
const members=[{user_id:'p1',role:'host'},{user_id:'p2',role:'player'}];
const trial=u=>u.private_state.trial;
function fresh(t,options={}){
 setClientBattleHulls([real]);t.after(()=>setClientBattleHulls());
 const {fighters=false,fleet=false,...battleOptions}=options;
 const mk=(uid,owner,h,q,r,facing)=>({id:uid,game_id:'g',owner_id:owner,label:h.name,q,r,facing,private_state:{trial:{...newVorchanTrialState(uid,owner,q,r,facing),libraryId:h.id,shipDataRevision:h.dataRevision,fighterFlights:h.id===id&&fighters?{'centauri-rutarian-v2-2e-sf':2}:{}}}});
 const rows=[mk('a','p1',fake,3,14,0),mk('b','p2',real,9,8,3),...(fleet?[mk('c','p1',fake,2,14,0),mk('d','p2',fake,10,8,3)]:[])];
 const game={id:'g',status:'setup',turn:1,revision:0},catalogue=[getBuiltinShip(fake.id)],command={shipId:'b',expectedRevision:0,disguiseHullId:fake.id,preferences:['sensors']};
 assert.equal(cssOwnerProgramming(rows,'p1',hullProfile,catalogue).length,0);
 assert.throws(()=>programCSSStagedShip({game,row:rows[1],actorId:'p1',command,lookup:hullProfile,catalogue}));
 rows[1].private_state=programCSSStagedShip({game,row:rows[1],actorId:'p2',command,lookup:hullProfile,catalogue});
 assert.ok(!JSON.stringify(cssStagingShips(rows,'p1')).includes(id));
 const s=createBattle(rows,members,'standard',{combatFlow:'automatic',...battleOptions});
 return {...s,cssInteractiveResearch:fleet?2:1};
}
const act=(s,p,c,die=()=>5)=>executeCSSResearchCommand(s,p,c,die);
const marked=d=>Object.values(d.tracks).reduce((n,t)=>n+t.marked,0);
test('actual Dargan source installation creates a private disguise through ordinary battle initialisation',t=>{
 assert.deepEqual(chameleonEquipmentIssues(real),[]);
 assert.equal(real.chameleonSensors.sensorSystemId,'sensors');assert.equal(real.scs.systems.find(x=>x.id==='sensors').boxes,20);
 assert.equal(validateShipRecord(real).valid,true);
 const s=fresh(t);assert.equal(cssResearchInteractive(s),true);
 const owner=cssResearchView(s,'p2'),enemy=cssResearchView(s,'p1');
 assert.equal(owner.ships[1].public_state.libraryId,id);assert.equal(enemy.ships[1].public_state.libraryId,fake.id);
 assert.deepEqual(Object.keys(trial(s.ships[1]).chameleon.apparentDamage.tracks).sort(),hullProfile(fake.id).scs.systems.map(x=>x.id).sort());
 assert.deepEqual(Object.keys(trial(s.ships[1]).condition.damage.tracks).sort(),real.scs.systems.map(x=>x.id).sort());
 assert.equal(enemy.ships[1].private_state,undefined);assert.ok(!JSON.stringify(enemy).includes(id));assert.ok(!JSON.stringify(enemy).includes(source.name));
 assert.throws(()=>battleView(s,'p1'),/Chameleon/);
});
test('actual Dargan survives a complete CSS automatic turn with separately recorded damage',t=>{
 let s=fresh(t);for(const p of ['p1','p2'])s=act(s,p,{type:'power'});
 s=act(s,'p1',{type:'initiative'},()=>19);s=act(s,'p2',{type:'initiative'},()=>1);
 for(const p of ['p1','p2'])s=act(s,p,{type:'ew',offensive:p==='p1'?{b:8}:{}});
 for(const p of s.moveOrder)s=act(s,p,{type:'movement-done'});
 assert.equal(s.phase,'fire_commit');
 s=act(s,'p1',{type:'fire',fire:{shots:[{shipId:'a',targetId:'b',mountId:'twin_nose_port',gun:1,role:'offensive',mode:'Standard',order:1}]}});
 const values=[1,12,1,9];let i=0;const roll=sides=>Math.min(sides,values[i++]??1);
 s=act(s,'p2',{type:'fire',fire:{shots:[]}},roll);
 for(let n=0;s.phase==='fire_resolution'&&n<12;n++){
  const actor=requiredActors(s)[0],v=cssResearchView(s,actor);
  if(v.privatePhase)s=act(s,actor,{type:'private-phase-complete',taskId:v.privatePhase.id,value:v.privatePhase.choices[0]},roll);
  else if(v.damageChoice)s=act(s,actor,{type:'damage-choice',attackId:v.damageChoice.attackId,value:v.damageChoice.choices[0]},roll);
  else s=act(s,actor,{type:'defence',assignments:[],directions:Object.fromEntries(v.researchDefence.directions.map(d=>[d.id,d.choices[0]]))},roll);
 }
 assert.equal(s.turn,2);assert.equal(s.phase,'power');
 const actual=trial(s.ships[1]);assert.equal(actual.chameleon.revealed,false);assert.ok(actual.chameleon.combatJournal.length>0);
 assert.ok(marked(actual.condition.damage)>0);assert.ok(marked(actual.chameleon.apparentDamage)>0);
 const enemy=cssResearchView(s,'p1');assert.ok(!JSON.stringify(enemy).includes(id));assert.ok(!JSON.stringify(enemy).includes(source.name));
});
test('actual Dargan sensor deactivation and damage reveal; range detection is irreversible',t=>{
 let s=fresh(t);s=act(s,'p2',{type:'power',deactivated:['sensors']});
 assert.equal(trial(s.ships[1]).chameleon.revealed,true);
 assert.equal(cssResearchView(s,'p1').ships[1].public_state.libraryId,id);
 s=fresh(t);trial(s.ships[1]).condition.damage.tracks.sensors.marked=20;refreshBattleChameleons(s,effectiveCondition);
 assert.equal(trial(s.ships[1]).chameleon.reveal.reason,'sensor-destroyed');
 s=fresh(t);refreshBattleChameleons(s,effectiveCondition,{id:'a',q:8,r:8});
 assert.equal(trial(s.ships[1]).chameleon.reveal.reason,'proximity');
 refreshBattleChameleons(s,effectiveCondition);assert.equal(trial(s.ships[1]).chameleon.revealed,true);
});

test('actual Dargan Rutarian carrier launches and recovers using private craft projection',t=>{
 const s=fresh(t,{operations:true,fighters:true}),carrier=s.ships[1];
 const view=p=>buildCSSPrivatePreview(s,p,{lookup:hullProfile,condition:effectiveCondition,requiredActors});
 assert.equal(s.fighterFlights.filter(x=>x.carrierId==='b').length,2);
 assert.equal(s.shuttles.filter(x=>x.carrierId==='b').length,2);
 assert.equal(view('p1').fighterFlights.length,0);
 assert.equal(view('p1').shuttles.some(x=>x.carrierId==='b'),false);
 s.phase='hangar';
 assert.equal(view('p2').hangars.b.rate,6);assert.equal(view('p2').hangars.b.fighterAboard.length,2);
 assert.equal(view('p1').hangars.b,undefined);
 const o=hangarOptions(s,carrier),flight=o.fighterAboard[0].id;
 applyHangar(s,carrier,{launchFighters:[flight]});
 const enemy=view('p1');assert.equal(enemy.fighterFlights.length,1);
 assert.equal(enemy.fighterFlights[0].flightType,'centauri-rutarian-v2-2e-sf');assert.equal(enemy.fighterFlights[0].fighters.length,6);
 assert.equal(enemy.fighterFlights[0].carrierId,undefined);
 assert.ok(!JSON.stringify(enemy).includes(id));assert.ok(!JSON.stringify(enemy).includes(source.name));
 // Shuttle labels in the normal engine include the real Dargan name. The
 // observer projection must not return that label or the unlaunched craft.
 s.turn=2;const shuttle=o.aboard[0];applyHangar(s,carrier,{launch:[shuttle]});
 const opponent=view('p1');assert.equal(opponent.shuttles.find(x=>x.id===shuttle).label,'Shuttle');
 assert.ok(!JSON.stringify(opponent).includes(source.name));
 assert.equal(opponent.shuttles.filter(x=>x.owner_id==='p2').length,1);
 s.turn=3;const recover=hangarOptions(s,carrier).fighterSupport.recover;
 assert.equal(recover.length,6);applyHangar(s,carrier,{recoverFighters:recover.map(x=>x.id)});
 assert.equal(view('p1').fighterFlights.length,0);
 assert.equal(cssResearchInteractive(s),false,'Private projection is not a release of the full operations coordinator');
});

test('observer identity drives summary, tactical model, SCS and damage; revelation switches the same ship',t=>{
 const s=fresh(t),actual=trial(s.ships[1]),apparentHull=hullProfile(fake.id);
 const realSystem=real.scs.systems.find(x=>x.kind==='sensor'),fakeSystem=apparentHull.scs.systems.find(x=>x.kind==='sensor');
 actual.condition.damage.tracks[realSystem.id].marked=2;
 actual.chameleon.apparentDamage.tracks[fakeSystem.id].marked=1;
 const enemy=cssResearchView(s,'p1').ships[1],own=cssResearchView(s,'p2').ships[1];
 const summary=observerShipSummary(enemy),sheet=observerSheet(enemy,'p1',true);
 assert.equal(summary.libraryId,fake.id);assert.equal(summary.label,apparentHull.name);
 assert.deepEqual(summary.defence,apparentHull.defence);
 assert.equal(observerSheetKey(sheet),'b:'+fake.id);
 assert.deepEqual(hullAssets(sheet.public_state.libraryId),hullAssets(fake.id));
 assert.deepEqual(hullModel(sheet.public_state.libraryId),hullModel(fake.id));
 assert.equal(scsDamageMarkers(sheet.public_state.damage,sheet.public_state.libraryId).length,1);
 assert.equal(observerSheet(own,'p2',true).public_state.libraryId,fake.id);
 assert.deepEqual(observerSheet(own,'p2',true).public_state.damage,sheet.public_state.damage);
 assert.equal(scsDamageMarkers(observerSheet(own,'p2').public_state.damage,id).length,2);
 assert.equal(enemy.private_state,undefined);
 refreshBattleChameleons(s,effectiveCondition,{id:'a',q:8,r:8});
 const revealed=cssResearchView(s,'p1').ships[1],revealedOwn=cssResearchView(s,'p2').ships[1];
 assert.equal(revealed.id,enemy.id);assert.equal(observerShipSummary(revealed).libraryId,id);
 assert.equal(observerSheetKey(revealed),'b:'+id);
 assert.equal(scsDamageMarkers(revealed.public_state.damage,id).length,2);
 assert.equal(revealedOwn.private_state.apparentShip,undefined);
});

import {privateMultiplayerView} from '../shared/private-multiplayer-view.mjs';
test('four-ship operations coordinator owns every ship and safely projects Rutarian launch/recovery',t=>{
 let s=fresh(t,{operations:true,fighters:true,fleet:true});
 assert.equal(cssResearchInteractive(s),true);
 assert.equal(s.ships.length,4);
 assert.throws(()=>act(s,'p1',{type:'power',shipId:'b'}));
 s=act(s,'p1',{type:'power',shipId:'a'});assert.equal(s.phase,'power');assert.equal(s.locks.p1,undefined);
 s=act(s,'p2',{type:'power',shipId:'b'});
 s=act(s,'p1',{type:'power',shipId:'c'});
 s=act(s,'p2',{type:'power',shipId:'d'});assert.equal(s.phase,'initiative');
 assert.equal(privateMultiplayerView(s,'p1').ships.length,4);
 assert.equal(privateMultiplayerView(s,'p1').fighterFlights.length,0);
 assert.equal(privateMultiplayerView(s,'p2').fighterFlights.length,2);
 assert.ok(!JSON.stringify(privateMultiplayerView(s,'p1')).includes(id));
 // A prepared hangar phase isolates the actual carrier command and projection.
 // Whole multi-turn acceptance remains a distinct test.
 s.phase='hangar';s.locks={};s.unitPhaseLocks={};s.unitPhaseStamp=s.turn+':hangar';
 const options=privateMultiplayerView(s,'p2').hangars.b;
 assert.equal(options.rate,6);assert.equal(options.fighterAboard.length,2);
 assert.ok(options.fighterSupport);assert.equal(privateMultiplayerView(s,'p1').hangars.b,undefined);
 const flight=options.fighterAboard[0].id;
 assert.throws(()=>act(s,'p1',{type:'hangar',shipId:'b',launchFighters:[flight]}));
 s=act(s,'p2',{type:'hangar',shipId:'b',launchFighters:[flight]});
 const enemy=privateMultiplayerView(s,'p1'),own=privateMultiplayerView(s,'p2');
 assert.equal(enemy.fighterFlights.length,1);assert.equal(enemy.fighterFlights[0].fighters.length,6);
 assert.equal(enemy.fighterFlights[0].carrierId,undefined);assert.equal(enemy.fighterFlights[0].weaponHistory,undefined);
 assert.equal(own.fighterFlights.filter(f=>f.status==='deployed').length,1);
 // A Vorchan cannot launch Rutarian fighters. Once the validated launch
 // is observed the apparent identity must be replaced, but aboard craft
 // and weapon history must still remain private.
 assert.equal(trial(s.ships.find(u=>u.id==='b')).chameleon.reveal.reason,'incompatible-action');
 assert.equal(enemy.ships.find(u=>u.id==='b').public_state.libraryId,id);
});
