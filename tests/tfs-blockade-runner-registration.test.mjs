import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile,hullWeapon} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {IMPORTED_SHIP_DEFINITIONS} from '../shared/imported-ships.mjs';
import {activationManifest} from '../shared/ship-activation-registry.mjs';
const id='tfs-blockade-runner-v1-2e-rpp';
test('permanent Blockade Runner resolves with reviewed permanent activation',()=>{
 const h=hullProfile(id);assert.ok(h);assert.equal(h.class,'heavy_combat');assert.equal(h.combatPoints,320);assert.equal(h.serviceYear,2249);assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);assert.ok(activationManifest.enabled.includes(id));assert.equal(IMPORTED_SHIP_DEFINITIONS.filter(x=>x.id===id).length,1);
 assert.equal(Object.keys(newCondition(id).damage.tracks).length,17);assert.equal(h.scs.systems.reduce((n,s)=>n+s.boxes,0),277);
 for(const m of h.weaponMounts)assert.equal(hullWeapon(id,m.id).id,'standard-particle-beam');
});

import {readFileSync} from 'node:fs';
test('permanent Blockade Runner artwork and shuttle coordinates use canonical SCS space',()=>{
 const h=hullProfile(id);const read=url=>readFileSync(new URL('../public'+url,import.meta.url),'utf8');
 const schematic=read(h.scsImage),live=read(h.scsImage.replace(/-v\\d+-schematic\\.svg$/,'-live.svg'));
 for(const svg of [schematic,live]){assert.match(svg,/viewBox="0 0 612 792"/);assert.equal((svg.match(/data-cell="/g)||[]).length,277);assert.equal((svg.match(/data-shuttle-cell="/g)||[]).length,9);}
 assert.doesNotMatch(live,/<style\\b|<desc\\b|\\sstyle="/);const cells=h.smallCraftDamageTracks.ordinaryShuttles[0];assert.equal(cells.length,9);for(let i=0;i<9;i++){const [x,y,X,Y]=cells[i].rect;assert.ok(Math.abs(x-(690+12*i)*612/1087)<0.001);assert.ok(Math.abs(y-387*792/1400)<0.001);assert.ok(Math.abs(X-(702+12*i)*612/1087)<0.001);assert.ok(Math.abs(Y-399*792/1400)<0.001);}
});

import {listBuiltinShips} from '../shared/ship-catalog.mjs';
import {addFleetPurchase,fleetEntryPoints,validateFleet} from '../shared/fleet-setup.mjs';
import {captureCampaignCondition,restoreCampaignCondition} from '../shared/campaign-condition.mjs';
test('activated Runner is selectable under Tirrith and costs 320 from 2249',()=>{
 const row=listBuiltinShips().find(x=>x.id===id);assert.equal(row.faction,'Tirrith Free State');assert.equal(row.selectable,true);
 const members=[{user_id:'p1'},{user_id:'p2'}];
 const entries=members.map((m,side)=>({ownerId:m.user_id,catalogId:id,q:side?15:3,r:10,facing:side?3:0,speed:0,fighterFlights:{}}));
 assert.equal(fleetEntryPoints(entries[0]),320);
 assert.equal(validateFleet(entries,members,'clear','free',{battleYear:2249}).length,2);
 assert.throws(()=>validateFleet(entries,members,'clear','free',{battleYear:2248}));
});
test('activated Runner restores real component damage and surviving shuttle',()=>{
 const h=hullProfile(id),condition=newCondition(id);
 condition.damage.tracks.port_structure.marked=8;condition.damage.tracks.port_structure.armourLost=1;condition.damage.tracks.sensors.marked=2;condition.effects.sensorLoss=2;condition.effects.qualifyingSensorCriticalLoss=2;
 const old={id:'old',owner_id:'p1',private_state:{trial:{libraryId:id,shipDataRevision:h.dataRevision,condition}}};
 const saved=captureCampaignCondition({status:'finished',turn:3,ships:[old],shuttles:[{id:'s',carrierId:'old',owner_id:'p1',status:'aboard',damage:2}]},old);
 const next={id:'new',owner_id:'p1',q:3,r:10,facing:0,speed:0,private_state:{trial:{libraryId:id,condition:newCondition(id)}}};
 const battle={fighterFlights:[],shuttles:[]};const restored=restoreCampaignCondition(battle,next,saved,{catalogId:id,dataRevision:h.dataRevision});
 assert.equal(restored.condition.damage.tracks.port_structure.marked,8);assert.equal(restored.condition.damage.tracks.port_structure.armourLost,1);assert.equal(restored.condition.effects.qualifyingSensorCriticalLoss,2);assert.equal(battle.shuttles[0].damage,2);
});
