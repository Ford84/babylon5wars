import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readFile,mkdtemp,mkdir,writeFile,rm,copyFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {hullProfile} from '../shared/hull-registry.mjs';
import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {createBattle} from '../shared/automated-battle.mjs';
import {prepareShip,importShip} from '../scripts/import-ship.mjs';
import {canReuseShipModel,hullModel,tacticalShuttleModel} from '../shared/ship-assets.mjs';
import {validateAssetBytes} from '../scripts/audit-assets.mjs';
import {auditCentauriGeometry} from '../scripts/prepare-centauri-stage8c.mjs';
import {initialiseImportRepo,writeFixtureReview,assertRegisteredReview,assertMissing} from './ship-import-fixtures.mjs';
import {hangarOptions,applyHangar} from '../shared/carrier-operations.mjs';
import {reconcileBattleCargo} from '../shared/battle-cargo.mjs';
import {CENTAURI_CARGO_SHUTTLE,NARN_CARGO_SHUTTLE,cargoFlyerTrackMarkers,isCargoFlyer} from '../shared/cargo-rules.mjs';
const raw=JSON.parse(readFileSync(new URL('../ship-imports-prepared/centauri-lias-v2-2e-sf/ship.json',import.meta.url),'utf8'));
const modelPath='public'+raw.modelUrl;
const players=[{user_id:'p1'},{user_id:'p2'}];
function fixture(){
 const h=hullProfile(raw.id);assert.equal(h?.selectable,true);assert.equal(h.automaticCombatReady,true);
 const enemy=hullProfile('centauri-vorchan-v3-2e-sf');
 const rows=[h,enemy].map((x,i)=>({id:i?'b':'a',label:x.name,owner_id:players[i].user_id,q:i?12:4,r:4,facing:i?4:1,speed:0,private_state:{trial:{libraryId:x.id,shipDataRevision:x.dataRevision,fighterFlights:{}}}}));
 const s=createBattle(rows,players,'standard',{operations:true,combatFlow:'guided',scenario:{id:'lias-cargo-test',label:'Cargo test',terrain:'Clear Space',cargoManifest:{a:{cargo_a:8,cargo_b:4,cargo_c:40}}},initialDie:()=>2});
 return {s,ship:s.ships[0],h,craft:s.shuttles.filter(c=>c.carrierId==='a')};
}
test('Lias source candidate reuses only its prepared model and resolves valid GLB',async()=>{
 assert.ok(canReuseShipModel(raw));validateAssetBytes(await readFile(new URL('../'+modelPath,import.meta.url)),'glb-gzip');
 const p=prepareShip(raw,[]);assert.equal(p.modelConfig.mapSize,14);assert.equal(p.modelUrl,raw.modelUrl);assert.equal(hullProfile(raw.id).selectable,true);
 assert.deepEqual(await verifyActivation(IMPORTED_SHIP_SOURCES.find(h=>h.id===raw.id)),[]);
 assert.equal(tacticalShuttleModel({craftType:CENTAURI_CARGO_SHUTTLE.id}),null,'Unarmed cargo shuttle must not display an armed Larisi');
});
test('Canonical importer transaction using Lias data, real existing GLB and synthetic source-review fixture only',async()=>{
 const tmp=await mkdtemp(resolve(tmpdir(),'lias-import-'));
 try{
  const root=await initialiseImportRepo(resolve(tmp,'repo')),bundle=resolve(tmp,'bundle');
  await mkdir(bundle);await mkdir(resolve(root,'public/models/ships'),{recursive:true});
  await copyFile(new URL('../'+modelPath,import.meta.url),resolve(root,modelPath));
  await writeFile(resolve(bundle,'lias-v2-schematic.svg'),'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 612 792"><path d="M0 0"/></svg>');
  await writeFile(resolve(bundle,'lias-live.svg'),'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 612 792"><text>TEST ONLY</text></svg>');
  await writeFixtureReview(bundle,raw);
  const options={repositoryRoot:root,existing:[],paths:[]};
  const dry=await importShip(bundle,options);assert.equal(dry.ready,true);assert.equal(dry.registered,false);assert.equal(dry.modelStatus,'reused');
  await assertMissing(resolve(root,'public/images/lias-live.svg'));
  const applied=await importShip(bundle,{...options,apply:true});assert.equal(applied.registered,true);assert.equal(applied.modelStatus,'reused');
  const record=await assertRegisteredReview(root,bundle,raw.id);assert.equal(record.modelUrl,raw.modelUrl);assert.equal(record.hangar.cargoFlyers,5);
  assert.equal(hullProfile(raw.id).selectable,true);
 }finally{await rm(tmp,{recursive:true,force:true});}
});
test('Registered Lias operations initialise manifest, dedicated craft, transfers, launch, recovery and damage',()=>{
  const {s,ship,h,craft}=fixture(),t=ship.private_state.trial;
  assert.equal(craft.length,5);assert.ok(craft.every(isCargoFlyer));assert.ok(craft.every(c=>c.stats.boxes===10&&c.stats.weapon===null));
  assert.equal(t.cargo.cargo_a.units,8);assert.equal(t.cargo.cargo_c.units,40);assert.equal(hangarOptions(s,ship).rate,1);assert.equal(hangarOptions(s,ship).capacity,5);
  assert.equal(hullModel(h.id).url,raw.modelUrl);
  const [a,b,c,d,e]=craft,orders=[a,b,c,d].map(x=>({craftId:x.id,holdId:'cargo_a',direction:'load'}));
  assert.throws(()=>applyHangar(s,ship,{cargoTransfers:[...orders,{craftId:e.id,holdId:'cargo_a',direction:'load'}]}),/rate|Illegal/);
  assert.equal(t.cargo.cargo_a.units,8);
  applyHangar(s,ship,{cargoTransfers:orders});
  assert.equal(t.cargo.cargo_a.units,4);assert.ok(craft.slice(0,4).every(x=>x.cargoUnits===1));
  assert.throws(()=>applyHangar(s,ship,{cargoTransfers:[orders[0]]}),/Illegal/);
  s.turn=2;
  assert.throws(()=>applyHangar(s,ship,{launch:[a.id,b.id]}),/rate|Rate/);
  applyHangar(s,ship,{launch:[a.id]});assert.equal(a.status,'deployed');
  const foreign={...a,id:'foreign',craftType:NARN_CARGO_SHUTTLE.id,stats:NARN_CARGO_SHUTTLE,cargoUnits:0};s.shuttles.push(foreign);
  s.turn=3;
  assert.ok(hangarOptions(s,ship).recover.includes(a.id));assert.ok(!hangarOptions(s,ship).recover.includes(foreign.id));
  applyHangar(s,ship,{recover:[a.id]});assert.equal(a.status,'aboard');assert.equal(a.cargoUnits,1);
  assert.throws(()=>applyHangar(s,ship,{cargoTransfers:[{craftId:a.id,holdId:'cargo_b',direction:'unload'}]}),/Illegal/);
  s.turn=4;applyHangar(s,ship,{cargoTransfers:[{craftId:a.id,holdId:'cargo_b',direction:'unload'}]});
  assert.equal(t.cargo.cargo_b.units,5);assert.equal(a.cargoUnits,0);
  t.condition.damage.tracks.cargo_c.marked=10;reconcileBattleCargo(s);assert.equal(t.cargo.cargo_c.units,30);
  t.condition.damage.tracks.hangar.marked=1;assert.equal(hangarOptions(s,ship).lossRequired,1);
  applyHangar(s,ship,{loss:[b.id]});assert.equal(b.status,'destroyed');assert.equal(b.cargoLost,1);assert.equal(cargoFlyerTrackMarkers(h,ship.id,[b]).length,10);
  assert.equal(t.cargo.cargo_a.units,4);
});
test('Geometry matching rejects duplicated, omitted or shifted source cells',()=>{
 const allCells=[...raw.scs.systems.flatMap(s=>s.damageBoxes.map(b=>b.rect)),...raw.scs.cargoFlyerTracks.flatMap(t=>t.damageBoxes.map(b=>b.rect))];
 assert.equal(auditCentauriGeometry(raw,{allCells,extractedCellCount:592}),592);
 const changed=structuredClone(allCells);changed[0][0]+=1;
 assert.throws(()=>auditCentauriGeometry(raw,{allCells:changed,extractedCellCount:592}),/rectangle/);
 assert.throws(()=>auditCentauriGeometry(raw,{allCells:allCells.slice(1),extractedCellCount:592}),/count/);
});
