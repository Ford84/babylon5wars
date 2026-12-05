import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {KENDARI_VENTRUS_SOURCES as sources} from '../shared/kendari-ventrus-sources.mjs';
import {prepareShipData} from '../scripts/import-ship.mjs';
import {hullProfile,hullWeapon} from '../shared/hull-registry.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {damageSystemCandidates,rollVorchanDamage} from '../shared/vorchan-damage.mjs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
const expected=[[500,9,7,421,10],[540,10,9,409,10],[520,7,9,420,9],[560,8,9,422,9]];
for(const [i,source] of sources.entries())test(source.name+' has matching source inventory, catalogue and SCS',async()=>{
 const h=hullProfile(source.id),[points,sensors,mounts,boxes,shuttle]=expected[i];
 assert.equal(h.combatPoints,points);assert.equal(h.sensorStrength,sensors);assert.equal(h.weaponMounts.length,mounts);assert.equal(h.damageDiagram.totalBoxes,boxes);assert.equal(h.hangar.shuttleDamageBoxes,shuttle);assert.equal(h.elint,i<2);assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);assert.equal(h.modelDeferred,false);assert.equal(h.modelUrl,'/models/ships/centauri-kendari-ventrus.glb.gz');assert.equal(h.verification.exactProjectFontsVerified,true);assert.equal(h.verification.sourceVectorTracksVerified,true);assert.equal(getBuiltinShip(h.id).id,h.id);
 const checked=prepareShipData({...source,selectable:false,automaticCombatReady:false},[]);assert.equal(checked.verification.valid,true);assert.equal(checked.verification.damageBoxCount,boxes);
 for(const m of h.weaponMounts){assert.equal(hullWeapon(h.id,m.id).id,m.weaponId);assert.equal(hullWeapon(h.id,m.id).powerRequired,weaponRecord(m.weaponId).powerRequired);}
 for(const [section,chart] of Object.entries(h.hitCharts))for(const [, ,token] of chart){if(token==='primary')continue;const ids=damageSystemCandidates(token,section,h.id);assert.ok(ids.length,section+' '+token);assert.ok(ids.every(id=>h.scs.systems.some(s=>s.id===id)));}
 for(const url of [h.scsImage,h.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg')]){const xml=await readFile(new URL('../public'+url,import.meta.url),'utf8');assert.match(xml,/viewBox="0 0 612 792"/);if(url.endsWith('-live.svg')){assert.match(xml,/<text /);assert.match(xml,/font-family="City"/);assert.doesNotMatch(xml,/font-family="[^"]*,/);}else{assert.doesNotMatch(xml,/<text(?:\s|>)/);assert.match(xml,/data-artwork="exact-project-font-outlines"/);}}
});
test('historical refits replace mounts and improve printed armour without duplicating weapon data',()=>{
 const [k,kr,v,vr]=sources;assert.equal(k.weapons.find(w=>w.id==='particle-projector').mounts,4);assert.equal(kr.weapons.find(w=>w.id==='light-particle-beam').mounts,6);assert.equal(kr.scs.systems.find(s=>s.id==='jump_aft_centre').armour,5);
 assert.equal(v.weapons.find(w=>w.id==='tactical-laser').mounts,2);assert.equal(vr.weapons.find(w=>w.id==='assault-laser').mounts,2);assert.equal(vr.scs.systems.find(s=>s.id==='aft_port_thrust').armour,4);assert.deepEqual(damageSystemCandidates('particle_weapon','port',kr.id),['weapon_6','weapon_7']);assert.deepEqual(damageSystemCandidates('side_laser','starboard',vr.id),['weapon_4']);
});
test('Ventrus uses the actual shared medium plasma damage resolver',()=>{const h=sources[2];const r=rollVorchanDamage({libraryId:h.id,mountId:'weapon_1',range:5,dice:[5,5,5],mode:'Standard'});assert.equal(r.damage,16);assert.equal(r.plasma,true);});
