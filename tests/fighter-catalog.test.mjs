import test from 'node:test';
import assert from 'node:assert/strict';
import {fighterOptionsForCarrier,FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
import {fighterPurchase} from '../shared/fleet-setup.mjs';
import {PRIMUS} from '../shared/primus.mjs';
import {fighterFlightData} from '../shared/centauri-combat-data.mjs';
const [sentri,razik,rutarian,razarik,sitara]=['sentri','razik','rutarian','razarik','sitara'].map(name=>FIGHTER_CATALOG.find(f=>f.id===`centauri-${name}-v${name==='sentri'?3:2}-2e-sf`));
test('Primus retains five original fighters and offers five reviewed historical configurations',()=>{
 assert.deepEqual(fighterOptionsForCarrier(PRIMUS).slice(0,5).map(f=>f.id),[sentri.id,razik.id,rutarian.id,razarik.id,sitara.id]);
 assert.equal(fighterOptionsForCarrier(PRIMUS).length,10);assert.ok(fighterOptionsForCarrier(PRIMUS).slice(5).every(f=>f.verification?.sourceReviewed));
 const p=fighterPurchase(PRIMUS,{[sentri.id]:1,[razik.id]:1});
 assert.equal(p.count,12);assert.equal(p.points,432);
 assert.equal(p.flights.length,2);assert.ok(p.flights.every(f=>f.fighters.length===6));
 assert.equal(fighterFlightData(sentri.id),sentri);
 assert.equal(fighterPurchase(PRIMUS,{[sitara.id]:1}).points,270);
 const q=fighterPurchase(PRIMUS,{[rutarian.id]:1});assert.equal(q.count,6);assert.equal(q.points,450);
});
test('foreign faction and carrier restrictions enforced',()=>{
 const foreign={...PRIMUS,faction:'Earth Alliance'};
 assert.deepEqual(fighterOptionsForCarrier(foreign).map(f=>f.faction),['Earth Alliance','Earth Alliance','Earth Alliance','Earth Alliance','Earth Alliance','Earth Alliance']);
 assert.throws(()=>fighterPurchase(foreign,{[sentri.id]:1}),RangeError);
 const restricted={...PRIMUS,hangar:{...PRIMUS.hangar,allowedFighterIds:[razik.id]}};
 assert.deepEqual(fighterOptionsForCarrier(restricted),[razik]);
 assert.throws(()=>fighterPurchase(restricted,{[sentri.id]:1}),RangeError);
 assert.throws(()=>fighterPurchase(PRIMUS,{[sentri.id]:2,[razik.id]:1}),RangeError);
 assert.deepEqual(fighterOptionsForCarrier({...PRIMUS,hangar:{fighters:0}}),[]);
});
