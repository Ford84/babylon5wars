import test from 'node:test';
import assert from 'node:assert/strict';
import {FIRST_ONE_CAPABILITIES,firstOneTechnologyProfile,hasFirstOneCapability,isFirstOneTechnology,isFirstOneWeapon,weaponTechnologyOrigin} from '../shared/first-one-technology.mjs';
import vorlonBattleDestroyer from '../shared/ships/vorlon/vorlon-battle-destroyer-v2-2e-sf.mjs';
import {hyperspaceCurrentForUnit} from '../shared/hyperspace-currents.mjs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
import {modernShotCard} from '../shared/vorlon-modern-weapons.mjs';

test('race identity does not automatically grant First One technology or capabilities',()=>{
 const vorlon={faction:'Vorlon Empire'};
 assert.equal(isFirstOneTechnology(vorlon),false);
 assert.equal(hasFirstOneCapability(vorlon,'advancedArmour'),false);
 assert.equal(firstOneTechnologyProfile(vorlon).race,'Vorlon Empire');
});
test('capabilities are assigned independently and do not imply First One identity',()=>{
 const hybrid={faction:'Earth Alliance',hybridTechnology:true,firstOne:{capabilities:{advancedArmour:true,advancedSensors:true}}};
 assert.equal(isFirstOneTechnology(hybrid),false);
 assert.equal(hasFirstOneCapability(hybrid,'advancedArmour'),true);
 assert.equal(hasFirstOneCapability(hybrid,'advancedSensors'),true);
 assert.equal(hasFirstOneCapability(hybrid,'selfRepair'),false);
 assert.equal(firstOneTechnologyProfile(hybrid).capabilities.advancedArmour,true);
});
test('capability registry is explicit and rejects misspellings',()=>{
 assert.ok(FIRST_ONE_CAPABILITIES.includes('hyperspaceResistance'));
 assert.throws(()=>hasFirstOneCapability({},'advancedArmor'),RangeError);
});
test('weapon origin can be younger, hybrid or First One independently of platform identity',()=>{
 const vorlon={firstOne:{technology:true}};
 assert.equal(weaponTechnologyOrigin({technologyOrigin:'younger-race'},vorlon),'younger-race');
 assert.equal(weaponTechnologyOrigin({technologyOrigin:'hybrid'},vorlon),'hybrid');
 assert.equal(isFirstOneWeapon({technologyOrigin:'first-one'},{faction:'Earth Alliance',hybridTechnology:true}),true);
 assert.equal(isFirstOneWeapon({}, {faction:'Earth Alliance',hybridTechnology:true}),false);
 assert.equal(weaponTechnologyOrigin({},vorlon),'younger-race');
 assert.equal(isFirstOneWeapon({},vorlon),false); // canonical profiles require per-weapon origin
 assert.equal(isFirstOneWeapon({}, {firstOneTechnology:true}),true); // legacy fallback
 assert.throws(()=>weaponTechnologyOrigin({technologyOrigin:'unknown'},vorlon),RangeError);
 const modernCard=modernShotCard({mode:'Standard',vorlon:{kind:'lightning',profile:{damageDice:{count:1,sides:10},modes:['Standard'],power:1,fireControl:[5,5,8],rangePenaltyPerHex:1,rangeHexesPerStep:1,intercept:-4,interceptable:true}}},weaponRecord('lightning-cannon'));
 assert.equal(weaponTechnologyOrigin(modernCard,vorlon),'first-one');
});
test('Vorlon source hull declares race technology and enabled capabilities separately',()=>{
 const profile=firstOneTechnologyProfile(vorlonBattleDestroyer);
 assert.equal(profile.race,'Vorlon Empire');
 assert.equal(profile.technology,true);
 assert.equal(profile.capabilities.advancedArmour,true);
 assert.equal(profile.capabilities.advancedSensors,true);
 assert.equal(profile.capabilities.selfRepair,true);
 assert.equal(profile.capabilities.hyperspaceResistance,true);
 assert.equal(profile.capabilities.environmentalResistance,true);
});
test('canonical profiles grant hyperspace resistance only when that capability is assigned',()=>{
 const current={roll:14,thrusterPenalty:1};
 assert.equal(hyperspaceCurrentForUnit(current,{firstOne:{technology:true,capabilities:{}}}),current);
 assert.equal(hyperspaceCurrentForUnit(current,{firstOne:{technology:true,capabilities:{hyperspaceResistance:true}}}).thrusterPenalty,0);
});
test('canonical capability maps override legacy aliases for omitted capabilities',()=>{
 const profile={firstOne:{technology:true,capabilities:{advancedArmour:false}},advancedArmour:true,advancedSensors:true,selfRepair:true};
 assert.equal(hasFirstOneCapability(profile,'advancedArmour'),false);
 assert.equal(hasFirstOneCapability(profile,'advancedSensors'),false);
 assert.equal(hasFirstOneCapability(profile,'selfRepair'),false);
});

test('explicit technology and armour denials override conflicting legacy values',()=>{
 const profile={firstOneTechnology:true,firstOne:{technology:false,capabilities:{advancedArmour:false,advancedArmor:true}}};assert.equal(isFirstOneTechnology(profile),false);assert.equal(hasFirstOneCapability(profile,'advancedArmour'),false);
 for(const value of [0,'false','yes',[],42])assert.equal(hasFirstOneCapability({selfRepair:value},'selfRepair'),false);
 assert.equal(hasFirstOneCapability({selfRepair:{repairRate:4}},'selfRepair'),true);
});
