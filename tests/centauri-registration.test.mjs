import test from 'node:test';
import assert from 'node:assert/strict';
import {HULL_PROFILES,hullProfile} from '../shared/hull-registry.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {hullModel,SHOWCASE_MODELS} from '../shared/ship-assets.mjs';
import {FIGHTER_CATALOG,fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
import {validateFleet,defaultFleetPosition,fighterPurchase} from '../shared/fleet-setup.mjs';
import {fighterWeaponReadiness} from '../shared/fighter-weapons.mjs';
const slugs=['altarian','altarian-magnus','darkner','darmoti','elutarian','haven','kutai','octurion','sulust','vasachi'];
test('audited batch is complete and selectable for manual acceptance',()=>{
 const hulls=slugs.map(slug=>hullProfile('centauri-'+slug+'-v2-2e-sf'));
 assert.equal(hulls.filter(Boolean).length,10);
 for(const h of hulls){
  assert.equal(getBuiltinShip(h.id),h);assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);assert.equal(h.verification.manualAcceptancePending,true);
  assert.equal(h.modelDeferred,false);
  const model=hullModel(h.id);
  assert.equal(model.format,'glb-gzip');
  const expected=h.mapToken==='darmoti'?'/models/vorchan/centauri-vorchan-textured.glb.gz':'/models/ships/centauri-'+(['altarian-magnus','elutarian'].includes(h.mapToken)?'altarian':h.mapToken)+'-textured.glb.gz';
  assert.equal(model.url,expected);
  assert.equal(SHOWCASE_MODELS.find(entry=>entry.id===h.id)?.url,model.url);
  assert.equal(validateShipRecord(h).valid,true);
 }
 assert.equal(hulls.reduce((n,h)=>n+h.weaponMounts.length,0),85);
 assert.equal(hulls.reduce((n,h)=>n+h.scs.systems.length,0),237);
 const sitara=FIGHTER_CATALOG.find(f=>f.id==='centauri-sitara-v2-2e-sf');
 assert.ok(sitara);assert.equal(sitara.selectable,true);assert.equal(sitara.weapon.guns,1);assert.equal(sitara.weapon.rechargeTurns,2);
 assert.ok(fighterOptionsForCarrier({faction:'Centauri Republic',hangar:{fighters:6}}).includes(sitara));
 assert.equal(fighterWeaponReadiness(sitara,{},1)[0].ready,true);
});

test('each new hull passes the same fleet validation used by the server; Sitara can be purchased',()=>{
 const members=[{user_id:'p1'},{user_id:'p2'}],base='centauri-vorchan-v3-2e-sf';
 for(const slug of slugs){const catalogId='centauri-'+slug+'-v2-2e-sf';const entries=[{ownerId:'p1',catalogId,fighterFlights:{},...defaultFleetPosition(0,0,'standard','free')},{ownerId:'p2',catalogId:base,fighterFlights:{},...defaultFleetPosition(1,0,'standard','free')}];assert.equal(validateFleet(entries,members,'standard','free').length,2);}
 const carrier=getBuiltinShip('centauri-altarian-v2-2e-sf'),sitara=FIGHTER_CATALOG.find(f=>f.id==='centauri-sitara-v2-2e-sf');
 assert.equal(fighterPurchase(carrier,{[sitara.id]:1}).points,270);
});
