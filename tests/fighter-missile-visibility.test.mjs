import test from 'node:test';import assert from 'node:assert/strict';
import {fighterFlightData} from '../shared/fighter-catalog.mjs';
import {fighterPurchase} from '../shared/fleet-setup.mjs';
import {DUMMY_MISSILE_ID,fighterMissileLoss,spendFighterAmmunition,ammunitionReloadOptions} from '../shared/fighter-ammunition.mjs';
import {fighterAmmunitionView} from '../shared/fighter-ammunition-visibility.mjs';
const id='earth-thunderbolt-v3-2e-sf',p=fighterFlightData(id).ammunitionWeapon,ship={faction:'Earth Alliance',hangar:{fighters:6}};
const setup=()=>({...fighterPurchase(ship,{[id]:1},{dummyPerFighter:2}).flights[0],id:'f',owner_id:'a',kind:'fighter-flight',status:'deployed',q:0,r:0});
test('decoys cost 1 CP, share hardpoints and are automatically lost before live missiles',()=>{
 const f=setup(),x=f.fighters[0];assert.equal(x.ammunition[p.id],4);assert.equal(x.ammunition[DUMMY_MISSILE_ID],2);
 assert.equal(fighterPurchase(ship,{[id]:1},{dummyPerFighter:2}).points,480+6*(4*8+2));
 assert.throws(()=>fighterPurchase(ship,{[id]:1},{dummyPerFighter:2,loadedPerFighter:5}));
 assert.throws(()=>fighterPurchase(ship,{}, {dummyPerFighter:1}));
 const loss=fighterMissileLoss(x,p,2);assert.equal(loss.fighter.ammunition[DUMMY_MISSILE_ID],1);assert.equal(loss.fighter.ammunition[p.id],4);
 assert.throws(()=>spendFighterAmmunition({ammunition:{[p.id]:0,[DUMMY_MISSILE_ID]:6}},p,1,1));
 assert.deepEqual(ammunitionReloadOptions({...f,status:'aboard',recoveredTurn:1},p,8,2),[]);
});
test('range-dependent detection does not disclose actual rounds until range 4',()=>{
 const f=setup(),o=(q,kind)=>({id:'o',owner_id:'b',q,r:0,...(kind?{kind,status:'deployed',fighters:[{damage:0}]}:{})});
 const get=(q,kind)=>fighterAmmunitionView(f,p,[o(q,kind)],'b').fighters[0];
 assert.equal(get(17).missileObservation,undefined);assert.equal(get(16).missileObservation.total,6);
 assert.equal(get(13,'fighter-flight').missileObservation,undefined);assert.deepEqual(get(12,'fighter-flight').missileObservation,{total:6});
 assert.deepEqual(get(4).missileObservation,{total:6,real:4,dummy:2});assert.equal(get(4).ammunition,undefined);
 assert.equal(fighterAmmunitionView(f,p,[o(4)],'a').fighters[0].ammunition[p.id],4);
 assert.equal(fighterAmmunitionView(f,p,[o(4)],'b',{launchPending:true}).fighters[0].missileObservation,undefined);
});
