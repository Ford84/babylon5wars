import test from 'node:test';
import assert from 'node:assert/strict';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {scsDamageMarkers} from '../shared/scs-markers.mjs';
import {reviewedShipMechanic} from '../shared/ship-mechanic-registry.mjs';
import {damageSystemCandidates} from '../shared/vorchan-damage.mjs';
import {shipWeapon} from '../shared/weapon-catalog.mjs';
const hulls=HULL_PROFILES.filter(h=>h.faction==='Centauri Republic');
test('Centauri review inventory includes all existing 69 configurations',()=>{
 assert.ok(hulls.length>=69,'Existing configuration lost from registry');
 assert.equal(new Set(hulls.map(h=>h.id)).size,hulls.length);
});
for(const h of hulls)test('Centauri record and damage overlay: '+h.id,async()=>{
 const catalogue=getBuiltinShip(h.id);
 assert.equal(catalogue?.selectable,true);
 assert.equal(catalogue.automaticCombatReady,true);
 const result=validateShipRecord(catalogue);
 assert.deepEqual(result.issues,[],h.id);
 const tracks=Object.fromEntries(h.scs.systems.map(s=>[s.id,{marked:s.boxes}]));
 const markers=scsDamageMarkers({libraryId:h.id,tracks});
 assert.equal(markers.length,h.scs.systems.reduce((n,s)=>n+s.boxes,0));
 assert.equal(new Set(markers.map(m=>m.rect.join(','))).size,markers.length);
 for(const system of h.scs.systems){
  const actual=markers.filter(m=>m.systemId===system.id);
  assert.deepEqual(actual.map(m=>m.rect),system.damageBoxes.map(b=>b.rect));
  for(const b of actual)assert.ok(b.rect[0]>=0&&b.rect[1]>=0&&b.rect[2]<=612&&b.rect[3]<=792,system.id+' outside SCS');
 }
 for(const [section,chart] of Object.entries(h.hitCharts)){
  for(const [,,token] of chart){
   if(token==='primary')continue;
   const ids=damageSystemCandidates(token,section,h.id);
   assert.ok(ids.length,section+' / '+token+' has no damage candidates');
   for(const id of ids)assert.ok(h.scs.systems.some(s=>s.id===id),section+' / '+token+' references '+id);
  }
 }
 for(const mount of h.weaponMounts)assert.ok(shipWeapon(mount.weaponId,1).firingOptions.length,mount.weaponId);
 for(const rule of h.sourceMechanics??[])if(rule.kind==='mechanic')assert.ok(reviewedShipMechanic(rule.id),rule.id);
 if(h.importContractVersion===2)assert.deepEqual(await verifyActivation(h),[],h.id);
});
// Independently re-read from original centauri_official.zip: published points
// (including historical refit inset), original PDF SHA-256, not runtime metadata.
const sourceFamilies=[
 ['centauri-astur-v2-2e-wcr','fbf929010f8238753664185325a8496db7556d2a65165b0934537bdcbcdff9bc',[['',430],['-1985',440],['-2005',455]]],
 ['centauri-falenna-v2-2e-wcr','5ec56bc39bf31b6bba72420df11f284e6a51fdc4977c70892c8a33309d06cc3c',[['',410],['-1975',425]]],
 ['centauri-garut-v3-2e-s8','1c8a21f8b49e9ae6f0a640f8f7a961d03a2ef49ff1b1e18e7b319641a113bbd8',[['',750],['-2006',800]]],
 ['centauri-balciron-v3-2e-wcr','95acc24e67c7265f3c96c5fbf0854247524eee0b4fca45e7431cea39671505cd',[['',400],['-1985',425],['-2005',450]]],
 ['centauri-balsavor-v1-2e-v6','02fa03aa47b380a0a354584f700076db38fa296976920f76f9083cb9be548c47',[['',430],['-2005',435]]],
 ['centauri-varilon-v1-2e-v6','d4b5e578ada43ddfc7209173e56b71907313af9d022e63f922c68fff40a96f62',[['',345],['-2005',350]]],
 ['centauri-navask-v2-2e-wcr','1887f70fb6dd433c25c431f800f0f1724a475687473798c29293c3e2e622e0bf',[['',380],['-2002',400]]],
 ['centauri-kendari-v3-2e-wcr','6ba980b4470bb747b6fc2e05cb3680c43fb3cba4f30e6757061005ed19009451',[['',500],['-1966',540]]],
 ['centauri-ventrus-v1-2e-v6','225d4095e6d072b93d440f23698418667789d463e2516f503fec6c49a76237b0',[['',520],['-2007',560]]],
 ['centauri-accelerator-primus-v1-2e-s5','15079c67e48b6a5d1bc9521f5a3cf81061f2b203de81dd1d2d0ba45a7c6d434f',[['',725],['-2206',725]]],
 ['centauri-plasma-kutai-v1-2e-s5','7435768d98bbcf81e27d5e10e0f91d260f361469eb2d905adaac4794f7b06d97',[['',500],['-2206',500]]],
 ['centauri-altaron-v2-2e-v4','5c709cfd693d2166f0638ff4adc5f6d1172339ecb7a48636809cd9ab585dd7cb',[['',540]]],
 ['centauri-primus-maximus-v2-2e-v4','e45aa5558f03e22d02acc54e8c860ef296d912d91e5fa23d13b695c936246fac',[['',1000]]],
 ['centauri-emperors-transport-v2-2e-sf','6fff24f696937111eae377deec3625b0e7ca5aad5b2e2f0a00717b5f4c07ed73',[['',550]]],
 ['centauri-phalanx-v2-2e-sf','1702cecd85ecbab5c8c6bca68f0bbdc67baaf97b72d56651c16acf035d6dbf32',[['',250]]]
];
for(const [base,hash,variants] of sourceFamilies)for(const [suffix,points] of variants)test('Centauri printed source and combat points: '+base+suffix,()=>{
 const h=getBuiltinShip(base+suffix);assert.ok(h);
 assert.equal(h.source.sha256,hash);
 assert.equal(h.combatPoints,points);
});
