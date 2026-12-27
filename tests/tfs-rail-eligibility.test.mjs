import test from 'node:test';
import assert from 'node:assert/strict';
import station from '../shared/ships/civilian/civilian-freedom-station-2258.mjs';
import {fighterFlightData,fighterAllowedInHangar,TFS_FIGHTER_IDS} from '../shared/fighter-catalog.mjs';
import {tfsHistoricalFighterComposition} from '../shared/tfs-faction.mjs';
import {bayAcceptsFighter} from '../shared/hangar-bays.mjs';
test('TFS8: external rails and internal bays retain distinct fighter eligibility',()=>{
 const ext=station.hangar.bays.find(b=>b.fighterInstallation==='external-standard');
 const internal=station.hangar.bays.find(b=>b.fighterInstallation==='internal');
 assert.ok(ext&&internal);
 for(const id of TFS_FIGHTER_IDS){
  const f=fighterFlightData(id);
  assert.ok(fighterAllowedInHangar(station,f),id);
  assert.equal(bayAcceptsFighter(station,ext,f),id.startsWith('raider-delta-v'),id);
  assert.equal(bayAcceptsFighter(station,internal,f),!id.startsWith('raider-delta-v'),id);
 }
 const doubleRail={...ext,fighterInstallation:'external-double-v'};
 assert.equal(bayAcceptsFighter(station,doubleRail,fighterFlightData('raider-double-v-v1-2e-rpp')),true);
 assert.equal(bayAcceptsFighter(station,doubleRail,fighterFlightData(TFS_FIGHTER_IDS[0])),false);
});
test('TFS8: historical composition remains advisory',()=>{
 assert.equal(tfsHistoricalFighterComposition({'Delta-V':6,'Double-V':1,'Gorith':1,'Star Snake':1,'Koist':1}).historical,true);
 assert.equal(tfsHistoricalFighterComposition({'Gorith':4}).historical,false);
 assert.equal(fighterAllowedInHangar(station,fighterFlightData('narn-gorith-v2-2e-sf')),true);
});
