import test from 'node:test';
import assert from 'node:assert/strict';
import {advancedTrackArmour,advancedArmourPolicy,advancedEMImmune,attachmentBlocked,hasHardenedAdvancedArmour} from '../shared/advanced-armour.mjs';
import {ballisticWeaponOrigin} from '../shared/ballistic-profiles.mjs';
import {resolveFighterVolleys,newSentriFlight,SENTRI_FLIGHT_DATA} from '../shared/centauri-combat-data.mjs';
const advanced={firstOne:{technology:true,capabilities:{advancedArmour:true}}};
const hybrid={hybridTechnology:true};
const base={permanent:5,adaptive:2,ordinaryPermanent:5,advanced:true,firstOneWeapon:false,erodesArmour:false};
test('source matrix covers permanent and adaptive armour and all weapon origins',()=>{
 const cases=[
  [{category:'plasma',ordinaryPermanent:2},5,2],
  [{category:'matter',ordinaryPermanent:0},3,2],
  [{category:'electromagnetic',ordinaryPermanent:0,ignoresArmour:true},3,2],
  [{category:'ballistic'},7,2],
  [{category:'plasma',firstOneWeapon:true,ordinaryPermanent:2},2,2],
  [{category:'ballistic',firstOneWeapon:true},5,2],
  [{category:'matter',permanent:1,ordinaryPermanent:0},0,2]
 ];
 for(const [input,armour,adaptive] of cases)assert.deepEqual(advancedTrackArmour({...base,...input}),{armour,adaptive,allowErosion:false});
 assert.equal(advancedTrackArmour({...base,category:'plasma',erodesArmour:true}).allowErosion,false);
 assert.equal(advancedTrackArmour({...base,category:'plasma',firstOneWeapon:true,erodesArmour:true}).allowErosion,true);
 assert.equal(advancedTrackArmour({...base,category:'laser',alreadyPaid:true}).armour,0);
});
test('EM immunity is determined by actual weapon origin, not faction',()=>{
 for(const origin of ['younger-race','hybrid'])assert.equal(advancedEMImmune(advanced,advanced,{technologyOrigin:origin}),true);
 assert.equal(advancedEMImmune(advanced,{}, {technologyOrigin:'first-one'}),false);
 assert.equal(advancedEMImmune(advanced,hybrid,{}),true);
 assert.equal(advancedEMImmune(hybrid,{},{}),false);
 assert.equal(attachmentBlocked(advanced,{}),true);
 assert.equal(attachmentBlocked(hybrid,{}),false);
});
test('explicit optional hardened rules preserve minimum armour and Flash/plasma exceptions',()=>{
 const cases=[
  [{category:'matter',firstOneWeapon:true,ordinaryPermanent:0},2,2],
  [{category:'plasma',firstOneWeapon:true,ordinaryPermanent:2},5,2],
  [{category:'laser',firstOneWeapon:true,ordinaryPermanent:5},5,2],
  [{category:'laser',firstOneWeapon:true,alreadyPaid:true,rakingSubVolley:true},2,0],
  [{category:'laser',alreadyPaid:true,rakingSubVolley:true},2,0],
  [{category:'plasma',firstOneWeapon:true,flash:true,ordinaryPermanent:2},10,4],
  [{category:'ballistic',flash:true},12,4]
 ];
 for(const [input,armour,adaptive] of cases)assert.deepEqual(advancedTrackArmour({...base,hardened:true,...input}),{armour,adaptive,allowErosion:false});
 assert.equal(hasHardenedAdvancedArmour(advanced),false);
 assert.equal(hasHardenedAdvancedArmour({...advanced,hardenedAdvancedArmour:true}),true);
});
test('ballistic weapon origin resolves reviewed card and persisted origin ahead of platform',()=>{
 const profile={...advanced,weapons:[{id:'ballistic-torpedo',technologyOrigin:'first-one'}],weaponMounts:[{id:'m',weaponId:'ballistic-torpedo'}]};
 const salvo={weaponId:'ballistic-torpedo',mountId:'m'};
 assert.equal(ballisticWeaponOrigin(salvo,profile),'first-one');
 assert.equal(ballisticWeaponOrigin({...salvo,technologyOrigin:'hybrid'},profile),'hybrid');
 assert.equal(ballisticWeaponOrigin(salvo,advanced),'younger-race');
});
test('hardened fighter receives full First One plasma and double Flash armour only with explicit flag',()=>{
 const f=newSentriFlight(1),d={...SENTRI_FLIGHT_DATA,firstOne:{capabilities:{advancedArmour:true}},hardenedAdvancedArmour:true};
 const hit=opts=>resolveFighterVolleys(f,{slot:1,direction:'forward',volleys:[10],weaponOrigin:'first-one',...opts},d).results[0].armourApplied;
 assert.equal(hit({plasma:true}),3);
 assert.equal(hit({plasma:true,flash:true}),6);
 assert.equal(hit({matter:true}),1);
});
