import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {WHITE_STAR_SCS,flyerTrackMarkers} from '../shared/white-star-scs-view.mjs';
import {scsDamageMarkers} from '../shared/scs-markers.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {hullAssets} from '../shared/ship-assets.mjs';
import {shieldDecisions,validateShieldDecisions,automaticShieldDecisions} from '../shared/shield-decisions.mjs';
import {damageCalculation,attackCalculation} from '../shared/roll-presentation.mjs';
import {buildPulseDamage} from '../shared/advanced-fire-resolution.mjs';
import {STAGED_WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {initialiseAdvancedState} from '../shared/advanced-ship-state.mjs';
const h=JSON.parse(readFileSync(new URL('../ship-imports/white-star/ship.json',import.meta.url)));
test('presentation-only White Star uses exact source systems and coordinates, never activates hull',()=>{
 assert.equal(hullProfile(h.id),null);assert.equal(hullAssets(h.id).scsImage,h.scsImage);
 assert.equal(WHITE_STAR_SCS.systems.reduce((n,s)=>n+s.boxes,0),275);
 assert.deepEqual(scsDamageMarkers({tracks:{laser_1:{marked:2}}},h.id).map(b=>b.rect),h.scs.systems.find(s=>s.id==='laser_1').damageBoxes.slice(0,2).map(b=>b.rect));
});
test('each original Flyer track contains 16 separate source boxes, unused slots not damage',()=>{
 const all=flyerTrackMarkers([]);assert.equal(all.length,32);assert.equal(all.filter(x=>x.marked).length,0);
 assert.equal(new Set(all.map(x=>x.rect.join(','))).size,32);
 assert.equal(all.filter(x=>!x.purchased).length,32);
 const f=flyerTrackMarkers([{slot:2,craftType:'minbari-combat-flyer',status:'deployed',damage:7}]);
 assert.equal(f.filter(x=>x.marked).length,7);assert.equal(f.filter(x=>x.slot===1&&x.purchased).length,0);
 assert.equal(f.filter(x=>x.slot===2&&x.purchased).length,16);
});
test('overlapping shield choices are mandatory and owned by the defender',()=>{
 const options=[{attackId:'a:gun:1',choices:[{id:'port',strength:1},{id:'starboard',strength:2}]}];
 assert.throws(()=>validateShieldDecisions(options,{}));
 assert.throws(()=>validateShieldDecisions(options,{'a:gun:1':'bad'}));
 assert.throws(()=>validateShieldDecisions(options,{'a:gun:1':'port',other:'port'}));
 assert.deepEqual(validateShieldDecisions(options,{'a:gun:1':'port'}),{'a:gun:1':'port'});
 assert.deepEqual(automaticShieldDecisions(options),{'a:gun:1':'starboard'});
});
test('actual White Star boundary exposes only working covering shields',()=>{
 const target={id:'ws',owner_id:'p2',q:0,r:0,facing:1,private_state:{trial:{libraryId:h.id,advancedSystems:initialiseAdvancedState({...h,weapons:Object.values(STAGED_WEAPON_CATALOG)}),condition:{damage:{tracks:{}}}}}};
 const source={id:'a',owner_id:'p1',q:3,r:0,facing:4};
 const args={attacks:[{id:'one',source,target}],turn:2,lookup:()=>h};
 assert.equal(shieldDecisions({...args,playerId:'p1'}).length,0);
 const options=shieldDecisions({...args,playerId:'p2'});assert.equal(options.length,1);assert.equal(options[0].choices.length,2);
 target.private_state.trial.condition.damage.tracks.shield_port={marked:6};
 assert.equal(shieldDecisions({...args,playerId:'p2'}).length,0);
});
test('pulse count uses actual d3/d5 instead of invented d10 damage roll',()=>{
 const w=STAGED_WEAPON_CATALOG['molecular-pulsar'];
 for(const n of [1,2]){const d=buildPulseDamage({weapon:w,rateOfFireTurns:n,targetNumber:12,attackRoll:5,volleyRoll:2,shield:{id:'s',strength:2}});assert.deepEqual(d.dice,[2]);assert.equal(d.dieSides,n===1?3:5);assert.equal(damageCalculation(d).formula,'1d'+d.dieSides+' Pulses');assert.match(damageCalculation(d).arithmetic,/Shield/);}
});
