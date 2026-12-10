import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import * as armour from '../shared/advanced-armour.mjs';
import * as sensors from '../shared/advanced-sensors.mjs';
import * as legacy from '../shared/vorlon-power.mjs';
import {hasFirstOneCapability,weaponTechnologyOrigin} from '../shared/first-one-technology.mjs';
const ancient={firstOne:{technology:true,capabilities:{advancedArmour:true,advancedSensors:true}}};
const hybrid={hybridTechnology:true,firstOne:{technology:false,capabilities:{advancedArmour:true,advancedSensors:true}}};
const ordinary={};
test('legacy exports are the exact same functions',()=>{
 for(const [key,fn] of Object.entries({...armour,...sensors}).filter(([name])=>['advancedArmourPolicy','advancedTrackArmour','attachmentBlocked','advancedEMImmune','advancedSensorPolicy','sensorBypassesTechnology'].includes(name)))assert.equal(legacy[key],fn,key);
});
test('pinned armour policies preserve ordinary, hybrid and First One weapon outcomes',()=>{
 const base={permanent:5,adaptive:1,ordinaryPermanent:2,erodesArmour:false};
 const cases=[
  [{category:'plasma'},3,true,false,true],
  [{advanced:true,category:'plasma'},6,false,false,false],
  [{advanced:true,category:'matter',ordinaryPermanent:0},4,false,false,false],
  [{advanced:true,category:'electromagnetic',ignoresArmour:true,ordinaryPermanent:0},4,false,false,false],
  [{advanced:true,category:'ballistic',ordinaryPermanent:5},8,false,false,false],
  [{advanced:true,category:'plasma',erodesArmour:true},6,false,false,false],
  [{advanced:true,firstOneWeapon:true,category:'plasma',erodesArmour:true},3,true,true,true]
 ];
 for(const [args,effective,allowEM,allowErosion,allowAttachment] of cases){
  const input={...base,...args};
  assert.deepEqual(armour.advancedArmourPolicy(input),{effective,allowEM,allowErosion,allowAttachment});
 }
 assert.deepEqual(armour.advancedTrackArmour({...base,advanced:true,category:'matter'}),{armour:3,adaptive:1,allowErosion:false});
 assert.deepEqual(armour.advancedTrackArmour({...base,advanced:true,alreadyPaid:true,erodesArmour:true}),{armour:0,adaptive:0,allowErosion:false});
 assert.throws(()=>armour.advancedArmourPolicy({permanent:-1}),{name:'RangeError',message:'Invalid armour values'});
});
test('pinned technology and sensor exceptions preserve existing capability precedence',()=>{
 assert.equal(weaponTechnologyOrigin({technologyOrigin:'younger-race'},ancient),'younger-race');
 assert.equal(weaponTechnologyOrigin({technologyOrigin:'first-one'},ordinary),'first-one');
 assert.equal(weaponTechnologyOrigin({},hybrid),'hybrid');
 const disabled={advancedArmour:true,firstOne:{technology:true,capabilities:{advancedArmour:false}}};
 assert.equal(hasFirstOneCapability(disabled,'advancedArmour'),false);
 for(const fn of [armour.attachmentBlocked,armour.advancedEMImmune]){
  assert.equal(fn(ancient,ordinary),true);
  assert.equal(fn(ancient,ancient),false);
  assert.equal(fn(hybrid,ordinary),true);
  assert.equal(fn(ordinary,ancient),false);
  assert.equal(fn(disabled,ordinary),false);
 }
 assert.equal(sensors.sensorBypassesTechnology(ancient,ordinary),true);
 assert.equal(sensors.sensorBypassesTechnology(ancient,ancient),false);
 assert.equal(sensors.sensorBypassesTechnology(ancient,hybrid),true);
 assert.equal(sensors.sensorBypassesTechnology(ordinary,ordinary),false);
 for(const [advanced,defenceFirstOne,bypass] of [[false,false,false],[true,true,false],[true,false,true]]){
  assert.deepEqual(sensors.advancedSensorPolicy({advanced,defenceFirstOne}),{bypassMasking:bypass,bypassDefensiveElint:bypass,immuneElintDisruption:bypass,bypassShieldHitModifier:bypass,bypassPassiveDefenceModifier:bypass,ignoreDefensiveEW:false,ignoreShieldAbsorption:false,ignoreDefensiveFire:false});
 }
});
test('universal modules have only the technology dependency and production generic callers bypass the racial facade',()=>{
 for(const name of ['advanced-armour','advanced-sensors']){
  const source=readFileSync(new URL('../shared/'+name+'.mjs',import.meta.url),'utf8');
  assert.deepEqual([...source.matchAll(/from ['"]([^'"]+)['"]/g)].map(x=>x[1]),['./first-one-technology.mjs']);
 }
 const moved=new Set([...Object.keys(armour).filter(name=>name!=='hasHardenedAdvancedArmour'),...Object.keys(sensors)]);
 for(const dir of ['shared','worker','src']){
  const root=new URL('../'+dir+'/',import.meta.url);
  for(const name of readdirSync(root).filter(n=>/\.(?:mjs|js|jsx)$/.test(n)&&n!=='vorlon-power.mjs')){
   const source=readFileSync(new URL(name,root),'utf8');
   for(const match of source.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"][^'"]*vorlon-power\.mjs['"]/g)){
    for(const binding of match[1].split(',').map(x=>x.trim().split(/\s+/)[0]))assert.ok(!moved.has(binding),dir+'/'+name+' uses racial compatibility import '+binding);
   }
  }
 }
});
