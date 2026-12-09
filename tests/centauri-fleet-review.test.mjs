import test from 'node:test';
import assert from 'node:assert/strict';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {scsDamageMarkers} from '../shared/scs-markers.mjs';
import {isStarbase,systemDamageCapacity,damageCellCapacity} from '../shared/starbase-rules.mjs';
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
 const tracks=Object.fromEntries(h.scs.systems.map(s=>[s.id,{marked:systemDamageCapacity(h,s)}]));
 const markers=scsDamageMarkers({libraryId:h.id,tracks});
 assert.equal(markers.length,h.scs.systems.reduce((n,s)=>n+s.boxes,0));
 assert.equal(new Set(markers.map(m=>m.rect.join(','))).size,markers.length);
 for(const system of h.scs.systems){
  const actual=markers.filter(m=>m.systemId===system.id);
  if(isStarbase(h)){
   // Full logical damage fills every physical cell exactly once; megaboxes
   // are worth ten points and are deliberately marked before small cells.
   assert.deepEqual(actual.map(m=>m.rect.join(',')).sort(),system.damageBoxes.map(b=>b.rect.join(',')).sort());
   assert.equal(actual.reduce((n,m)=>n+m.markedDamagePoints,0),systemDamageCapacity(h,system));
   for(const m of actual){const source=system.damageBoxes.find(b=>b.id===m.id);assert.ok(source);assert.equal(m.damageCapacity,damageCellCapacity(h,system,source));assert.equal(m.markedDamagePoints,m.damageCapacity);}
  }else assert.deepEqual(actual.map(m=>m.rect),system.damageBoxes.map(b=>b.rect));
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
 if(h.importContractVersion===2){
  const source=IMPORTED_SHIP_SOURCES.find(s=>s.id===h.id);
  assert.ok(source,'Missing imported source record');
  assert.deepEqual(await verifyActivation(source),[],h.id);
 }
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
// The remaining official sheets, including the four separately labelled Lupa diagrams.
sourceFamilies.push(...[
["javelin-v1-2e-rp2","abcd6b3727d6d7564cd21a38705f771b9bcb4a36988d9cd2cf08a76bab06b9b7",275],
["privateer-alzara-v1-2e-rp2","1912b4d88e46b7db84d4f2542ce6358686c9210d84abbed728371c717ab2128f",440],
["privateer-lessara-v1-2e-rp2","68ac27f77611a60088d4cce211af26821394988e9cc5a1daacce90117f09a68c",490],
["privateer-mogortha-v1-2e-rp2","9dd46ee3d58f12e5d3313742847aeb939abc7c4d1e40dfe6da0828c0a2f2538c",380],
["altarian-v2-2e-sf","6d27fb59daa6e5004b0b2f2cc48bd3c95b8d7a6f44ee71b563dd5be9b6e48854",510],
["altarian-magnus-v2-2e-sf","69cf7eba1c9a4f13a33ae7f43258c92f8ca2e9e0690d6670803db797edefefdf",600],
["amar-v2-2e-sf","e3a0e32cf5649cc46d5401c4067a364759df4612e57126ed2736a05aeaacdc1b",450],
["balvarin-v2-2e-sf","0b808b8ed9beefffca04129dd8fd6a665da1e84c8c7c28f8d47f507d760c23b0",560],
["balvarix-v2-2e-sf","913cc522068749d3de103bb3407baa40b2a952d3d6b58eb8e1b81443dc50625d",650],
["centurion-v2-2e-sf","3aae5b04e5d1ac998306cb200aa033c154a45d8064c4b46ac89f8bbe9d93f783",725],
["covran-v2-2e-sf","16164d2d1c02a49d838c958d134ee172a5e3e4922214e2bb86893994b6421311",730],
["darkner-v2-2e-sf","0ea28e38cf72824a506e71b7e4f5467b4ff79db2f00a32a817fb5adb3084ed47",525],
["darmoti-v2-2e-sf","307c43658db9f2c5aa266c8356b52d824840970ac51f56475d97717e42c3c511",575],
["decurion-v2-2e-sf","ccb96841df9ea585abb4b17b8656792f772efd5579e8a34c46f581e71ed58a25",700],
["demos-v3-2e-sf","adff4d1974ce53aeb2565bc83eea33c81539e80c349fb84d88d3f8e2af7c4fd2",575],
["elutarian-v2-2e-sf","fb9c1677c85a56c380797b48b75b884bb1bc62316ddf0020d97251077ce6dadd",650],
["haven-v2-2e-sf","83961b3d26e09aa8a6e48aaa8494fc2e91521c3abd70d4d700dc6e8020c89d3e",325],
["kutai-v2-2e-sf","9fad3af99e4e1f28ebad4ebddd50c5b6a8899cd097585cbe343668bffc3507d8",535],
["lias-v2-2e-sf","8b35333c0a30145fd6e3feaeee54d555109400e3e31391d588a2b43af0c33ff0",375],
["maximus-v2-2e-sf","d9a3166864a71a280c8d0f21e1c3996869f440da960bd05e1ce21e343c59169a",475],
["mograth-v2-2e-sf","432e42bdf68fe67a2e245842670a647fb27f8fecedfb50bcfc72cecff1c73ba8",450],
["mogratti-v2-2e-sf","7d2e2be7b38eeb000d2de9248acef416f6daf8bd1f15889fd7513bc2f217e451",575],
["octurion-v2-2e-sf","c98d44be090c5a7ce6a48dd1bda4be1091797c854bfa6891bfa0b0c903892287",1350],
["primus-v3-2e-sf","8cd2c51fa15cd652a2b625a97c8f8c4773810d28be422dc248bdf9a2abe2c9bc",830],
["secundus-v2-2e-sf","50a96c9da9a01c19d5fd12e60e8931a8d320a435b264be30005cadd29f5b5f31",975],
["sulust-v2-2e-sf","54e018cd671457d7e4d50c9a9d34e2947b1a75459d46f2466600316bfb5914f8",535],
["vasachi-v2-2e-sf","59ff7cd785d3b603e99bce7ebaf6a0b1918465fa959193454cc36cf2204d1a1e",650],
["vorchan-v3-2e-sf","04d59dec44a446771c50aa5e617d90652ff96e758b7b4617c5e05d68a1e76af9",360],
["vorchar-v2-2e-sf","be22e5eed91450be9d4479997d158b0a45a4434810e2d8247cdd765788a054c0",500],
["privateer-pillum-v1-2e-v6","ba804cce8be7fda511a3c7d330268a48d7f4745eea5672e4f248bb1b7993c696",400],
["balcirax-v3-2e-wcr","9a37fe15bc29bbe39d05f0cb4baee21ae62a376d929fda9588a5eff3c3524ea3",430],
["jenas-v3-2e-wcr","e985c41e2722109fe9fd93bb55e9c9a3604b5d4badd911d91bb505cc57ad68bd",275],
["tatros-v3-2e-wcr","dfea2711b9a7d8d4750f117f119662f84253f0ca327c9f480edf1cacf43a6f0a",225],
["lupa-matter-v2-2e-v4","db6440e5f757570da6d506cb73a72ac0e0aa2d864bbb0c6700c5d42a25249782",180],
["lupa-particle-v2-2e-v4","db6440e5f757570da6d506cb73a72ac0e0aa2d864bbb0c6700c5d42a25249782",200],
["lupa-plasma-v2-2e-v4","db6440e5f757570da6d506cb73a72ac0e0aa2d864bbb0c6700c5d42a25249782",170],
["lupa-escort-v2-2e-v4","db6440e5f757570da6d506cb73a72ac0e0aa2d864bbb0c6700c5d42a25249782",175],
["kendari-upgraded-v2-2e-sf2","d0a4344e368e7d203404a64b955afc4dd857d65ef86dfd25ed15193ac0a4da1f",625],
["kendari-upgraded-v2-2e-sf2-2196","d0a4344e368e7d203404a64b955afc4dd857d65ef86dfd25ed15193ac0a4da1f",625]
].map(([id,hash,points])=>['centauri-'+id,hash,[['',points]]]));
const sourceIds=new Set(sourceFamilies.flatMap(([base,,variants])=>variants.map(([suffix])=>base+suffix)));
test('Original source snapshot covers all 67 official configurations',()=>{
 assert.equal(sourceIds.size,67);
 for(const id of sourceIds)assert.ok(hulls.some(h=>h.id===id),id);
});
for(const [base,hash,variants] of sourceFamilies)for(const [suffix,points] of variants)test('Centauri printed source and combat points: '+base+suffix,()=>{
 const h=getBuiltinShip(base+suffix);assert.ok(h);
 assert.equal(h.source.sha256??h.scs.source?.sha256,hash);
 assert.equal(h.combatPoints,points);
});
