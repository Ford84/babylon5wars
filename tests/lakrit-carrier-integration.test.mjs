import test from 'node:test';
import assert from 'node:assert/strict';
import {LAKRIT,createArmedShuttles} from '../shared/combat-flyers.mjs';
import {carrierFlyers,combatFlyerCapacity} from '../shared/flyer-shuttle.mjs';
import {bayFits,configureCarrierHangar,planHangarTransaction,allocateHangarGroups} from '../shared/hangar-bays.mjs';
import {carrierCargoFlyers,CENTAURI_CARGO_SHUTTLE_11_THRUST4,CENTAURI_CARGO_SHUTTLE_11_THRUST3} from '../shared/cargo-rules.mjs';
import {validateFleetHangarAllocation} from '../shared/fleet-setup.mjs';
import {shuttleBayCraft} from '../shared/carrier-bay-operations.mjs';
import {marineLoadOptions,validateMarineLoad,loadMarines} from '../shared/boarding-battle.mjs';
import {prepareCombatFlyerSmallCraftAttack} from '../shared/flyer-fire.mjs';

const astur={id:'centauri-astur-v2-2e-wcr',faction:'Centauri Republic',source:{sha256:'fbf929010f8238753664185325a8496db7556d2a65165b0934537bdcbcdff9bc'},combatPoints:430,hangarRate:14,hangar:{assaultShuttles:24,shuttles:5,bays:[{systemId:'hangar_port',section:'port',capacity:12,launchRate:6,assaultShuttles:12,shuttles:0,fighters:0},{systemId:'hangar_starboard',section:'starboard',capacity:12,launchRate:6,assaultShuttles:12,shuttles:0,fighters:0},{systemId:'hangar',section:'primary',capacity:5,launchRate:2,assaultShuttles:0,shuttles:5,fighters:0}]},assaultShuttleComplement:{id:LAKRIT.id,capacity:24,combatPointsEach:20,damageBoxesEach:8}};
const falenna={...astur,id:'centauri-falenna-v2-2e-wcr',source:{sha256:'5ec56bc39bf31b6bba72420df11f284e6a51fdc4977c70892c8a33309d06cc3c'},hangarRate:6,hangar:{assaultShuttles:6,shuttles:2,fighters:6,bays:[{systemId:'hangar_forward',section:'forward',capacity:14,launchRate:6,assaultShuttles:6,shuttles:2,fighters:6}]},assaultShuttleComplement:{...astur.assaultShuttleComplement,capacity:6}};
const ship={id:'carrier',label:'Carrier',owner_id:'p1',q:0,r:0,facing:0,speed:0};

test('Astur and Falenna preserve Lakrit source capacities and physical bay assignments',()=>{
 assert.equal(combatFlyerCapacity(astur),24);assert.equal(combatFlyerCapacity(falenna),6);
 const a=carrierFlyers(ship,astur,24),f=carrierFlyers(ship,falenna,6);
 assert.equal(a.length,24);assert.equal(f.length,6);assert.ok([...a,...f].every(x=>x.craftType===LAKRIT.id&&x.stats.boxes===8));
 const first=shuttleBayCraft(a[0]);assert.equal(first.kind,'assaultShuttle');
 assert.ok(bayFits(astur,astur.hangar.bays[0],[first]));assert.equal(bayFits(astur,astur.hangar.bays[2],[first]),false);
 assert.ok(bayFits(falenna,falenna.hangar.bays[0],[shuttleBayCraft(f[0])]));
 const bays=astur.hangar.bays.map(b=>({...b,available:true,rate:b.launchRate}));
 const occupants=[{...first,bayId:'hangar_port'}];
 const launched=planHangarTransaction(astur,bays,occupants,{launch:[first.id]});assert.equal(launched[0].launched[0],first.id);
 const recovered=planHangarTransaction(astur,bays,[],{recover:[{...first,bayId:'hangar_port'}]});assert.equal(recovered[0].recovered[0],first.id);
 assert.throws(()=>configureCarrierHangar(astur,{hangar_port:1}),/Lakrit carrier hangar conversions/);
 assert.equal(configureCarrierHangar(astur,{}).hull.assaultShuttleComplement.id,LAKRIT.id);
});

test('Lakrits load Marines for boarding and fire through the individual armed-shuttle resolver',()=>{
 const craft=carrierFlyers(ship,astur,1)[0],carrier={id:ship.id,private_state:{trial:{marineReserve:1}}},s={shuttles:[craft],journal:[],turn:1};
 const eligible=marineLoadOptions(s,carrier).eligible;assert.deepEqual(eligible,[craft.id]);
 const loaded=validateMarineLoad(s,carrier,[craft.id],[craft.id],[]);loadMarines(s,carrier,loaded);assert.equal(craft.marineLoaded,true);assert.equal(carrier.private_state.trial.marineReserve,0);
 const flyer={...craft,status:'deployed',q:0,r:0,facing:0,motionFacing:0,speed:0,movement:{turn:2,remaining:0,complete:true}};
 const target={id:'target',owner_id:'p2',kind:'shuttle',status:'deployed',q:1,r:-1,facing:3,speed:0,damage:0,stats:{boxes:9,armour:2,defence:{forward:9,aft:9,port:9,starboard:9}}};
 const shot=prepareCombatFlyerSmallCraftAttack(flyer,target,{gun:1},2,n=>n===3?3:1);assert.equal(shot.weaponCategory,'plasma');assert.equal(shot.volleys[0][0],4);
});

// Original Orto 2E/WCR p1: forward bay 18 cargo shuttles, rate 4;
// primary bay 12 Lakrits, rate 6. Source fixture, not a registered hull.
test('Orto mixed bays allocate all 30 craft, isolate rate and damage, reject cross-bay recovery',()=>{
 const h={...astur,id:'centauri-orto-v3-2e-wcr',source:{sha256:'aa187ca0131b53bf1d2f077d592eef61cc88b462f0856429d61714b6c032b62f'},combatPoints:315,hangarRate:10,hangar:{fighters:0,shuttles:0,assaultShuttles:12,cargoFlyers:18,cargoFlyerProfile:CENTAURI_CARGO_SHUTTLE_11_THRUST4.id,cargoFlyerDamageBoxes:11,bays:[{systemId:'hangar_forward',section:'forward',capacity:18,launchRate:4,cargoFlyers:18},{systemId:'hangar_primary',section:'primary',capacity:12,launchRate:6,assaultShuttles:12}]},assaultShuttleComplement:{...astur.assaultShuttleComplement,capacity:12}};
 const cargo=carrierCargoFlyers(ship,h),lakrit=carrierFlyers(ship,h,12);
 assert.equal(cargo.length,18);assert.equal(lakrit.length,12);assert.ok(cargo.every(c=>c.hangarBayId==='hangar_forward'&&c.stats.boxes===11));
 const bays=h.hangar.bays.map(b=>({...b,available:true,rate:b.launchRate}));
 const groups=[...cargo,...lakrit].map(c=>({id:c.id,bayId:c.hangarBayId,craft:[shuttleBayCraft(c)]}));
 const assignment=allocateHangarGroups(h,bays,groups);
 assert.ok(lakrit.every(c=>assignment[c.id]==='hangar_primary'));
 const purchased=validateFleetHangarAllocation(h,{flights:[]},{count:12},{shuttles:0});assert.equal(Object.values(purchased).filter(b=>b==='hangar_forward').length,18);assert.equal(Object.values(purchased).filter(b=>b==='hangar_primary').length,12);
 const occupants=groups.map(g=>({...g.craft[0],bayId:assignment[g.id]}));
 const launch=[...cargo.slice(0,4),...lakrit.slice(0,6)].map(c=>c.id);
 const plan=planHangarTransaction(h,bays,occupants,{launch});assert.deepEqual(plan.map(p=>p.used),[4,6]);
 assert.throws(()=>planHangarTransaction(h,bays,occupants,{launch:cargo.slice(0,5).map(c=>c.id)}),/rate exceeded/);
 const remaining=plan.flatMap(p=>p.remaining),incoming={...shuttleBayCraft(cargo[0]),bayId:'hangar_primary'};
 assert.throws(()=>planHangarTransaction(h,bays,remaining,{recover:[incoming]}),/compatible/);
 assert.equal(planHangarTransaction(h,bays,remaining,{recover:[{...incoming,bayId:'hangar_forward'}]})[0].recovered[0],cargo[0].id);
 const damaged=bays.map((b,i)=>i===0?{...b,capacity:17}:b);assert.throws(()=>planHangarTransaction(h,damaged,occupants,{loss:[lakrit[0].id]}),/losses in/);assert.equal(planHangarTransaction(h,damaged,occupants,{loss:[cargo[0].id]})[0].lost[0],cargo[0].id);
});

test('Virlisi source fixture separates eight cargo shuttles and three ordinary shuttles',()=>{
 const h={hangar:{fighters:0,shuttles:3,cargoFlyers:8,cargoFlyerProfile:CENTAURI_CARGO_SHUTTLE_11_THRUST3.id,cargoFlyerDamageBoxes:11,bays:[{systemId:'hangar_forward',section:'forward',capacity:8,launchRate:2,cargoFlyers:8},{systemId:'hangar_primary',section:'primary',capacity:3,launchRate:1,shuttles:3}]}};
 const cargo=carrierCargoFlyers(ship,h);assert.equal(cargo.length,8);assert.ok(cargo.every(c=>c.stats.thrust===3&&c.hangarBayId==='hangar_forward'));
 const assigned=validateFleetHangarAllocation(h,{flights:[]},{count:0},{shuttles:0});assert.equal(Object.values(assigned).filter(b=>b==='hangar_forward').length,8);assert.equal(Object.values(assigned).filter(b=>b==='hangar_primary').length,3);
 assert.equal(bayFits(h,h.hangar.bays[0],[{id:'ordinary',kind:'shuttle'}]),false);assert.equal(bayFits(h,h.hangar.bays[1],[shuttleBayCraft(cargo[0])]),false);
});
