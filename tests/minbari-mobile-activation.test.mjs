import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {validateFleet,fleetDeploymentLimits} from '../shared/fleet-setup.mjs';
import {hullModel} from '../shared/ship-assets.mjs';
import {damageSystemCandidates} from '../shared/vorchan-damage.mjs';

const patrol='minbari-shaveen-v1-2e-rpp',leader='minbari-shaveen-police-leader-v3-2e-v4',freighter='minbari-rolatha-v1-2e-rp2';
const members=[{user_id:'p1'},{user_id:'p2'}];
const entry=(catalogId,ownerId='p1',q=4)=>({catalogId,ownerId,q,r:4,facing:ownerId==='p1'?1:4,speed:0,fighterFlights:{}});

test('Three reviewed mobile Minbari hulls are playable with their printed points and exact models',()=>{
 for(const [id,points,boxes,mounts,model] of [[patrol,525,212,6,'shaveen'],[leader,600,214,6,'shaveen'],[freighter,180,303,2,'rolatha']]){
  const h=getBuiltinShip(id);
  assert.equal(h.selectable,true,id);
  assert.equal(h.automaticCombatReady,true,id);
  assert.equal(h.combatPoints,points);
  assert.equal(h.damageDiagram.totalBoxes,boxes);
  assert.equal(h.weaponMounts.length,mounts);
  assert.equal(hullModel(id).url,'/models/ships/minbari-'+model+'-textured.glb.gz');
  assert.equal(validateFleet([entry(id),entry('centauri-primus-v3-2e-sf','p2',7)],members,'standard','free').length,2);
  for(const [section,chart] of Object.entries(h.hitCharts))for(const [,,token] of chart)if(token!=='primary')assert.ok(damageSystemCandidates(token,section,id).length,id+' '+section+' '+token);
 }
});

test('Shaveen Police Leader retains the printed Uncommon variant limit',()=>{
 const h=getBuiltinShip(leader);
 assert.equal(h.variantOf,patrol);
 assert.equal(h.deployment,'Uncommon');
 const owner=[members[0]];
 assert.equal(fleetDeploymentLimits([entry(leader),entry(patrol),entry(patrol)],owner),true);
 assert.throws(()=>fleetDeploymentLimits([entry(leader),entry(leader),entry(patrol)],owner),/variant deployment limit/i);
});

test('All three mobile Minbari hulls retain the printed Fusion Cannon fire control',()=>{
 for(const id of [patrol,leader,freighter]){
  const weapon=getBuiltinShip(id).weapons.find(w=>w.id==='fusion-cannon');
  assert.deepEqual(weapon.fireControl,[3,3,4],id);
 }
});
