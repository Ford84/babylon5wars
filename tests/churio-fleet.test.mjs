import test from 'node:test';
import assert from 'node:assert/strict';
import {VARLA_PRIDO,CHURIO_MOGRATH,CHURIO_SHIPS} from '../shared/churio-ships.mjs';
import {PRIMUS} from '../shared/primus.mjs';
import {MOGRATH} from '../shared/mograth.mjs';
import {hullProfile,hullThrusters} from '../shared/hull-registry.mjs';
import {getBuiltinShip,listBuiltinShips} from '../shared/ship-catalog.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {crewFor} from '../shared/crew-rules.mjs';
import {enhancementInitiative} from '../shared/ship-enhancement-rules.mjs';
import {defensiveInterceptRating} from '../shared/defensive-targeting-rules.mjs';
import {fighterPurchase,validateFleet,fleetTotals} from '../shared/fleet-setup.mjs';
import {applyFleetPreset,fleetPresetAvailable} from '../shared/fleet-presets.mjs';
import {initialiseBattle} from '../shared/battle-initialisation.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {SHOWCASE_MODELS} from '../shared/ship-assets.mjs';
import {readFile} from 'node:fs/promises';
const members=[{user_id:'a',role:'host'},{user_id:'b',role:'passive'}],opponent={ownerId:'b',catalogId:PRIMUS.id,q:15,r:10,facing:3,speed:0,fighterFlights:{}};
test('unique variants have complete, non-overlapping SCS tracks and independent baselines',async()=>{
 for(const h of CHURIO_SHIPS){const a=validateShipRecord(h);assert.ok(a.valid,JSON.stringify(a.issues));assert.deepEqual(a.warnings,[]);assert.equal(getBuiltinShip(h.id),h);assert.equal(hullProfile(h.id),h);const rects=h.scs.systems.flatMap(s=>s.damageBoxes.map(b=>b.rect));for(let i=0;i<rects.length;i++){const a=rects[i];assert.ok(a[0]>=0&&a[1]>=0&&a[2]<=612&&a[3]<=792);for(const b of rects.slice(i+1))assert.ok(!(a[0]<b[2]-.02&&a[2]>b[0]+.02&&a[1]<b[3]-.02&&a[3]>b[1]+.02),'Overlapping boxes '+a+' / '+b);}
 const svg=await readFile(new URL('../public'+h.scsImage,import.meta.url),'utf8'),live=await readFile(new URL('../public'+h.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg'),import.meta.url),'utf8');assert.equal(svg,live);assert.match(live,/viewBox="0 0 612 792"/);assert.match(live,/id="churio-refit"/);assert.match(live,/<text /);}
 assert.equal(PRIMUS.weaponMounts.length,12);assert.equal(MOGRATH.weaponMounts.length,6);assert.equal(PRIMUS.hangar.fighters,12);
 assert.equal(VARLA_PRIDO.weaponMounts.length,15);assert.equal(CHURIO_MOGRATH.weaponMounts.length,8);assert.equal(VARLA_PRIDO.damageDiagram.totalBoxes,528);assert.equal(CHURIO_MOGRATH.damageDiagram.totalBoxes,215);
});
test('only Churio hulls have elite crew; guardian upgrade and officer bonuses remain per hull',()=>{assert.equal(crewFor(PRIMUS).level,0);assert.equal(crewFor(MOGRATH).level,0);for(const h of CHURIO_SHIPS)assert.equal(crewFor(h).level,1);assert.equal(enhancementInitiative(VARLA_PRIDO,{}),4);assert.equal(enhancementInitiative(CHURIO_MOGRATH,{}),13);assert.equal(hullThrusters(CHURIO_MOGRATH.id).aft_port_thrust,7);for(const id of ['guardian','guardian_7','guardian_8'])assert.equal(defensiveInterceptRating(CHURIO_MOGRATH,id,-3),-4);assert.equal(defensiveInterceptRating(MOGRATH,'guardian',-3),-3);});
test('13 fixed Sentri are billed individually and instantiated as 6+6+1',()=>{const p=fighterPurchase(VARLA_PRIDO);assert.equal(p.count,13);assert.equal(p.points,546);assert.deepEqual(p.flights.map(f=>f.fighters.length),[6,6,1]);assert.throws(()=>fighterPurchase(VARLA_PRIDO,{'centauri-razik-v2-2e-sf':1}),/fixed/i);assert.equal(listBuiltinShips().find(x=>x.id===VARLA_PRIDO.id).fixedFighterComplement.count,13);});
test('preset replaces just chosen side, deploys five ships, retains opponent, rejects duplicate unique hull',()=>{assert.ok(fleetPresetAvailable('house-churio'));const entries=applyFleetPreset([opponent,{...opponent,ownerId:'a'}],members,'a','standard','free','house-churio');assert.equal(entries.length,6);assert.deepEqual(entries[0],opponent);assert.equal(entries.filter(x=>x.catalogId==='centauri-demos-v3-2e-sf').length,2);assert.equal(entries.filter(x=>x.catalogId==='centauri-maximus-v2-2e-sf').length,1);assert.equal(validateFleet(entries,members,'standard').length,6);assert.equal(fleetTotals(entries,members)[0].points,4392);assert.throws(()=>applyFleetPreset(entries,members,'b','standard','free','house-churio'),/unique/);assert.throws(()=>validateFleet([...entries,{...entries[1],ownerId:'b'}],members,'standard'),/unique/i);});
test('preset starts actual battle with three Sentri flights and five ships on selected side',()=>{const entries=validateFleet(applyFleetPreset([opponent],members,'a','standard','free','house-churio'),members,'standard');const rows=entries.map((e,i)=>({id:'s'+i,owner_id:e.ownerId,label:e.catalogId,q:e.q,r:e.r,facing:e.facing,speed:e.speed,private_state:{trial:{...newVorchanTrialState('s'+i,e.ownerId,e.q,e.r,e.facing),libraryId:e.catalogId,shipDataRevision:hullProfile(e.catalogId).dataRevision,fighterFlights:e.fighterFlights,fighterComplement:fighterPurchase(getBuiltinShip(e.catalogId),e.fighterFlights).flights}}}));const b=initialiseBattle(rows,members,'standard',{operations:true});assert.equal(b.ships.filter(x=>x.owner_id==='a').length,5);assert.deepEqual(b.fighterFlights.map(f=>f.fighters.length),[6,6,1]);const flagship=b.ships.find(x=>x.public_state.libraryId===VARLA_PRIDO.id);assert.equal(flagship.public_state.combatPoints,1891);});
test('Vorchar display label contains no Shared Hull',()=>{assert.equal(SHOWCASE_MODELS.find(x=>x.id==='vorchar').label,'Vorchar Warscout');});
