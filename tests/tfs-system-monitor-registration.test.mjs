import test from 'node:test';
import assert from 'node:assert/strict';
import {IMPORTED_SHIP_DEFINITIONS} from '../shared/imported-ships.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
test('Monitor permanent reviewed registration',()=>{const id='tfs-system-monitor-v2-2e-sf2';assert.equal(IMPORTED_SHIP_DEFINITIONS.filter(h=>h.id===id).length,1);const h=hullProfile(id);assert.ok(h);assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);assert.equal(h.extraPower,-4);assert.equal(h.compulsoryDefensiveEW??null,null);assert.equal(h.weaponMounts.length,18);assert.equal(h.scs.systems.reduce((n,s)=>n+s.boxes,0),487);assert.equal(h.smallCraftDamageTracks.ordinaryShuttles.flat().length,18);assert.equal(h.limitedDeploymentPercent,33);});

import {fighterOptionsForCarrier, GORITH_FLIGHT_DATA, FRAZI_FLIGHT_DATA, fighterAllowedInHangar} from '../shared/fighter-catalog.mjs';
import {fighterPurchase} from '../shared/fleet-setup.mjs';
test('Monitor accepts one purchased Gorith flight, not arbitrary Narn fighters',()=>{
 const h=hullProfile('tfs-system-monitor-v2-2e-sf2');
 assert.equal(h.hangar.fighters,6);
 assert.ok(fighterOptionsForCarrier(h).some(f=>f.id===GORITH_FLIGHT_DATA.id));
 assert.equal(fighterAllowedInHangar(h,FRAZI_FLIGHT_DATA),false);
 const p=fighterPurchase(h,{[GORITH_FLIGHT_DATA.id]:1},{},{preview:true});
 assert.equal(p.flights.length,1);
 assert.equal(p.flights[0].fighters.length,6);
 assert.throws(()=>fighterPurchase(h,{[GORITH_FLIGHT_DATA.id]:2},{},{preview:true}),/purchase|capacity/i);
});

import {fleetDeploymentLimits} from '../shared/fleet-setup.mjs';
test('Monitor limited deployment counts eligible faction ships, rounding up',()=>{
 const monitor=hullProfile('tfs-system-monitor-v2-2e-sf2');
 const records={monitor,runner:{id:'runner',name:'Runner',faction:'Tirrith Free State',class:'medium'},foreign:{id:'foreign',name:'Foreign',faction:'Centauri',class:'capital'}};
 const members=[{user_id:'p1'}];
 const check=(ids)=>fleetDeploymentLimits(ids.map(catalogId=>({ownerId:'p1',catalogId})),members,id=>records[id]);
 assert.equal(check(['monitor']),true);
 assert.throws(()=>check(['monitor','monitor','runner']),/Limited Deployment/);
 assert.equal(check(['monitor','monitor','runner','runner']),true);
 assert.throws(()=>check(['monitor','monitor','runner','foreign']),/Limited Deployment/);
 assert.equal(check(['monitor','monitor','monitor','runner','runner','runner','runner']),true);
});
