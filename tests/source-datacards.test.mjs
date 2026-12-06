import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';

// Independent datacard extraction from the supplied minbari.zip (PDF p1).
// The rows deliberately do not come from ship-imports or runtime data.
// Fields: ID suffix, archive folder/file, PDF SHA256, class, service year,
// points, ramming, jump delay if printed, turn cost/delay ratios,
// acceleration, pivot, roll, fwd/side defence, engine power/thrust,
// extra power, initiative, fighters, combat flyers if printed.
const rows=[
['esharan-v2-2e-sf','Ships of the Fleet/minbari esharan anti-fighter frigate.pdf','17ffd85e16e211857b5b1f468a06b7d17ebca6cce8b46df43dfb604253522d2a','heavy_combat',2063,800,190,12,[1,1],[2,3],3,[3,3],[3,3],14,17,3,4,7,6,2],
['leshath-v2-2e-sf','Ships of the Fleet/minbari leshath heavy scout.pdf','b9e254d6e01587e12c2bc8183e63ed0f6eb9375169ef04faf2dda28fead216ed','capital',1995,1500,300,16,[1,1],[1,1],4,[4,4],[3,3],15,17,3,0,1,6,2],
['letann-v2-2e-sf2','Ships of the Fleet/minbari letann scout.pdf','126d9fc139eb72283549c6f910a54fd4345f8f2e5138db19db5b672344fd7579','heavy_combat',2020,900,190,12,[1,1],[2,3],3,[3,3],[3,3],14,17,3,6,7,0,2],
['morshin-v2-2e-sf','Ships of the Fleet/minbari morshin carrier.pdf','0659a7d4a766029a72c736203f4b6c8155df9587c83af8081efe62084caf39c4','heavy_combat',2022,650,130,null,[3,4],[2,3],3,[2,2],[3,3],14,16,3,2,7,48,2],
['retlata-v2-2e-sf2','Ships of the Fleet/minbari retlata transport.pdf','e4374c6b0942546015a9d8949a1d7db0016d55f41dfac6a1d43a5bf95b4bc31d','heavy_combat',2006,600,120,null,[4,3],[4,3],3,[4,4],[3,3],17,17,3,2,3,0,null],
['rogata-v2-2e-sf','Ships of the Fleet/minbari rogata tug.pdf','b938ac917396046b239d9799b28b0e0969333344ea0bfa4cd729c4ab17a7237f','heavy_combat',2105,650,120,null,[4,3],[4,3],3,[4,4],[3,3],17,17,3,12,5,0,2],
['rolentha-v2-2e-sf2','Ships of the Fleet/minbari rolentha combat tug.pdf','616560e4deba805d0a60e18a6a152cc5888f27837c07b344ee36bf1cc35b588f','heavy_combat',2267,725,120,null,[4,3],[4,3],3,[4,4],[3,3],17,17,3,0,5,0,2],
['shantavi-v2-2e-sf','Ships of the Fleet/minbari shantavi heavy battle frigate.pdf','1c0157b87bacd92b5fc06e85148d57bf05bf4504f2134155492b0b55d05050bd','heavy_combat',2259,950,190,12,[1,1],[2,3],3,[3,3],[3,3],14,17,3,6,7,0,2],
['sharaal-v2-2e-sf','Ships of the Fleet/minbari sharaal war cruiser.pdf','6f69898528476af98548e4eb80e716a9887adc2598303ae863329de78e392d33','capital',1999,1600,430,12,[4,3],[1,1],5,[5,5],[4,4],15,19,4,-2,1,24,4],
['shargoti-v2-2e-sf','Ships of the Fleet/minbari shargoti heavy battlecruiser.pdf','e595ff16532f35e56ba25e0331e4b0ea9ac50f788aff4fb99ebad8861e097e8b','capital',2112,2500,500,10,[3,2],[4,3],6,[5,5],[5,5],16,20,5,0,1,24,6],
['sharlin-v3-2e-sf','Ships of the Fleet/minbari sharlin war cruiser.pdf','706b3262da09bef3c4af114ccb7aaf8279db8c7388af50cfb39999d33572b452','capital',2058,1825,440,10,[4,3],[1,1],5,[5,5],[4,4],15,19,4,0,1,24,4],
['tigara-v2-2e-sf','Ships of the Fleet/minbari tigara attack cruiser.pdf','c46a399eb6486a9e789168c204b239cd00d1f730048b0f21b92a56956ce81115','capital',1990,1100,300,null,[1,1],[1,1],4,[4,4],[3,3],15,17,3,0,1,6,2],
['tinashi-v3-2e-sf','Ships of the Fleet/minbari tinashi war frigate.pdf','072900b062d93662d9f08e6dc9a4200f55dc664907160333c3c6d10c0f756d2b','heavy_combat',2052,850,190,12,[1,1],[2,3],3,[3,3],[3,3],14,17,3,4,7,0,2],
['torotha-v2-2e-sf','Ships of the Fleet/minbari torotha assault frigate.pdf','d4a97d0db5f0613a6d46f106487cf6f4f9346c11c8fc31f70fcd66dcadc90e44','medium',2006,550,70,null,[2,3],[2,3],3,[2,2],[2,2],15,15,2,0,13,0,2],
['troligan-v2-2e-sf','Ships of the Fleet/minbari troligan armored cruiser.pdf','42668ddc61f29181aed1fcc8982eaaba07ea464a1dc80562a0704cde56e9677d','capital',2166,950,260,null,[1,1],[1,1],4,[4,4],[3,3],16,16,3,0,1,0,2],
['tradana-v1-2e-s3','Showdowns-3/minbari tradana.pdf','032f906e7762f254b8db534660f85b221e553d7c61be34dc682fe5183eac171f','medium',2266,525,70,null,[2,3],[2,3],3,[2,2],[2,2],15,15,2,0,13,0,2],
['tigarin-v4-2e-v4','Variants-4/minbari tigarin patrol cruiser.pdf','b8203dc349a87b8fec65f6d5de13b43aedb8518f429867a3f06f02ea49f2bea8','capital',2059,1500,310,null,[1,1],[1,1],4,[4,4],[3,3],15,17,3,0,1,6,2],
['trolata-v4-2e-v4','Variants-4/minbari trolata armored cruiser.pdf','dad265ea29300a10a74c0e51ed13ebaef330ecb0b987369b862a4f58cae76029','capital',2201,1100,260,null,[1,1],[1,1],4,[4,4],[3,3],16,16,3,0,1,0,2]
];
export const datacardReferenceIds=Object.freeze(rows.map(r=>'minbari-'+r[0]));
// These two Protectorate sheets explicitly prescribe additional points in Minbari service.
const minbariService={'rolentha-v2-2e-sf2':75,'tradana-v1-2e-s3':50};
const speeds=([n,d])=>Array.from({length:12},(_,i)=>Math.ceil((i+1)*n/d));
for(const [suffix,member,sha,shipClass,year,points,ramming,jump,cost,delay,accel,pivot,roll,forward,side,efficiency,power,initiative,fighters,flyers] of rows){
 const id='minbari-'+suffix;
 test('SOURCE printed datacard: '+id,()=>{
  const h=hullProfile(id);assert.ok(h,'Source hull is absent');
  const expected={class:shipClass,serviceYear:year,combatPoints:points+(minbariService[suffix]??0),rammingFactor:ramming,turnCost:speeds(cost),turnDelay:speeds(delay),accelerationCost:accel,pivotCost:pivot,rollCost:roll,defence:{forward,aft:forward,port:side,starboard:side},engineEfficiency:{power:efficiency,thrust:1},extraPower:power,initiativeBonus:initiative,...(jump===null?{}:{jumpDelay:jump})};
  const actual=Object.fromEntries(Object.keys(expected).map(k=>[k,h[k]]));
  assert.deepEqual(actual,expected);
  assert.equal(h.source?.sha256,sha,'Original PDF hash');assert.equal(h.source?.archiveMember,'Minbari/'+member);
  assert.equal(h.hangar?.fighters,fighters,'Printed fighter capacity');
  if(suffix==='torotha-v2-2e-sf'){
   // The printed two flyers are explicitly Assault Flyers, not Combat Flyers.
   assert.equal(h.hangar?.assaultShuttles,2);
   assert.equal(h.hangar?.flyers??0,0);
   assert.equal(h.assaultShip,true);
   assert.equal(h.assaultShuttleComplement?.capacity,2);
   assert.equal(h.assaultShuttleComplement?.combatPointsEach,40);
   assert.equal(h.assaultShuttleComplement?.damageBoxesEach,16);
  }else if(flyers!==null)assert.equal(h.hangar?.flyers,flyers,'Printed combat flyer capacity');
 });
}
