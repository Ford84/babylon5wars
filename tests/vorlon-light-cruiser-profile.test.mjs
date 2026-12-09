import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {reviewedLightCruiserProfile,createVorlonPower,beginVorlonPower,beforeVorlonMovement,capacitorCharge} from '../shared/vorlon-power.mjs';
import {modernProfiles,modernMountCard,planVorlonFire} from '../shared/vorlon-modern-weapons.mjs';

const hull=JSON.parse(fs.readFileSync(new URL('../ship-imports/vorlon-light-cruiser-review/ship.json',import.meta.url)));
const scenario=()=>({condition:{damage:{tracks:{'power-capacitor':{marked:0}}}},vorlonPower:beforeVorlonMovement(beginVorlonPower(createVorlonPower(hull,{'power-capacitor':24}),1),1)});

test('Light Cruiser capacitor profile is pinned to source identity and physical loadout',()=>{
 assert.equal(reviewedLightCruiserProfile(hull),true);
 assert.equal(reviewedLightCruiserProfile({...hull,source:{...hull.source,sha256:'0'.repeat(64)}}),false);
 assert.equal(modernProfiles(hull),modernProfiles({...hull,vorlonWeaponProfile:'lightCruiser'}));
});

test('four Light Cruiser selector strengths map to source power and damage cards',()=>{
 const profile=modernProfiles(hull),mounts=hull.weaponMounts;
 assert.deepEqual(profile.lightning.map(x=>[x.prongs,x.power,x.damageDice.count,x.damageDice.bonus,x.interceptable]),[[1,1,1,8,false],[2,4,2,16,false],[3,12,4,32,false],[4,24,8,64,false]]);
 const cases=[['Standard',1,1,1,8],['Raking',2,4,2,16],['Piercing',3,12,4,32],['Piercing',4,24,8,64]];
 for(const [mode,cannons,cost,dice,bonus] of cases){
  const t=scenario(),n=cannons;
  const result=planVorlonFire({hull,trial:t,turn:1,profiles:profile,orders:[{id:'selector-'+n,kind:'lightning',role:'offensive',mountIds:mounts.slice(0,n).map(m=>m.id),targetId:'target',order:n,mode}],eligibleMounts:()=>true});
  const shot=result.shots[0];assert.equal(shot.power,cost);assert.equal(shot.profile.damageDice.count,dice);assert.equal(shot.profile.damageDice.bonus,bonus);assert.equal(shot.profile.interceptable,false);assert.equal(capacitorCharge(result.ledger),24-cost);
 }
});

test('per-mount card adapter exposes the Light setting while selector chooses combined strength',()=>{
 const card=modernMountCard(hull,hull.weaponMounts[0]);
 assert.equal(card.powerRequired,1);assert.equal(card.firingOptions[0].damageDice.count,1);assert.equal(card.firingOptions[0].damageDice.bonus,8);
});
