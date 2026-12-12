import test from 'node:test';
import assert from 'node:assert/strict';
import {availableInBattleYear,fleetHullAvailableInYear,validateBattleYear,dateFleetEntry,validateFleetBattleYear,DEFAULT_BATTLE_YEAR} from '../shared/battle-year.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
import {validateFleet} from '../shared/fleet-setup.mjs';
import {isAsturiasId} from '../shared/asturias-deployment.mjs';
import {hasHistoricalCentauriFighters} from '../shared/centauri-historical-fighter-source.mjs';
const fighterLookup=id=>FIGHTER_CATALOG.find(f=>f.id===id);
const lookup={shipLookup:getBuiltinShip,fighterLookup};
const dates={isAsturias:isAsturiasId,hasHistoricalFighters:hasHistoricalCentauriFighters};
const optine='centauri-optine-v3-2e-wcr',kendari='centauri-kendari-v3-2e-wcr',upgraded='centauri-kendari-upgraded-v2-2e-sf2';
test('service periods are inclusive and superseded historical configurations are unavailable',()=>{
 assert.equal(DEFAULT_BATTLE_YEAR,2258);
 for(const [id,year,expected] of [[optine,1839,false],[optine,1840,true],[optine,1965,true],[optine,1966,false],[optine+'-1966',1966,true],[optine+'-1966',2005,false],[optine+'-2005',2205,true],[optine+'-2005',2206,false],[kendari+'-1966',2193,false],[upgraded,2192,false],[upgraded,2193,true],[upgraded,2196,false],[upgraded+'-2196',2196,true]])assert.equal(availableInBattleYear(getBuiltinShip(id),year),expected,id+' '+year);
});
test('unknown retirement is not invented; future introduction and invalid years rejected',()=>{
 assert.equal(availableInBattleYear({serviceYear:2100},2099),false);
 assert.equal(availableInBattleYear({serviceYear:2100},2258),true);
 assert.equal(availableInBattleYear({serviceYear:2259},null),true);
 for(const x of [0,10000,2258.5,'2258',null])assert.throws(()=>validateBattleYear(x),RangeError);
});
test('one common date drives historical purchases and rejects spoofed dates',()=>{
 const x={catalogId:'centauri-asturias-v1-2e-v6-2005',fighterFlights:{'centauri-phalan-v2-2e-wcr':1}};
 assert.deepEqual(dateFleetEntry(x,2005,dates),{...x,asturiasScenarioYear:2005,historicalFighterYear:2005});
 assert.throws(()=>dateFleetEntry({...x,asturiasScenarioYear:2004},2005,dates),/battle year/);
});
test('fleet validation rejects future ships and fighters even with client-crafted entries',()=>{
 assert.throws(()=>validateFleetBattleYear([{catalogId:optine+'-2005'}],2258,lookup),/not available/);
 assert.throws(()=>validateFleetBattleYear([{catalogId:optine,fighterFlights:{'centauri-sentri-v3-2e-sf':1}}],1900,lookup),/not available/);
 assert.equal(validateFleetBattleYear([{catalogId:optine+'-2005'}],2100,lookup),true);
 const members=[{user_id:'a'},{user_id:'b'}],entries=members.map((m,i)=>({ownerId:m.user_id,catalogId:optine+'-2005',q:i+1,r:3,facing:0,speed:0,fighterFlights:{}}));
 assert.throws(()=>validateFleet(entries,members,'standard','free',{battleYear:2258}),/not available/);
});

test('undated source-reviewed Planet-Killer remains selectable in a dated battle; scenario-only admission is separate',()=>{
 const id='vorlon-planet-killer-v2-2e-sf',h=getBuiltinShip(id);
 assert.ok(h?.selectable&&h.automaticCombatReady&&h.scenarioOnly);
 assert.equal(h.serviceYear,null);
 assert.equal(fleetHullAvailableInYear(h,2258,fighterLookup),true);
 assert.equal(validateFleetBattleYear([{catalogId:id}],2258,lookup),true);
});
