import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const load = p => JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const d=load('../ship-imports/civilian-freedom-station-2258/stage2-layout.json');
const original=load('../ship-imports/civilian-freedom-station/ship.json');
test('2258 layout remains inactive and distinct',()=>{
 assert.notEqual(d.id,original.id); assert.equal(d.selectable,false); assert.equal(d.automaticCombatReady,false); assert.equal(d.combatPoints,null); assert.equal(original.serviceYear,2243);
});
test('section systems preserve structure and revised capacities',()=>{
 assert.equal(new Set(d.systems.map(s=>s.id)).size,d.systems.length);
 for(const section of ['forward','port','starboard','aft','primary']){
 const s=d.systems.filter(x=>x.section===section);
 assert.ok(s.every(x=>x.armour===5));
 const structure=s.find(x=>x.kind==='structure');
 assert.equal(structure.normalBoxes+structure.megaboxes*structure.megaboxValue,80);
 assert.equal(s.find(x=>x.kind==='reactor').boxes,section==='primary'?10:14);
 assert.equal(s.find(x=>x.kind==='cargo').boxes,section==='primary'?36:29);
 assert.equal(s.filter(x=>x.kind==='hangar').length,section==='primary'?0:2);
 }
 assert.equal(d.systems.filter(s=>s.kind==='sensor').reduce((a,s)=>a+s.sensorStrength,0),16);
});
test('eight independent hangars',()=>{
 assert.equal(d.hangar.bays.length,8);
 assert.equal(new Set(d.hangar.bays.map(b=>b.systemId)).size,8);
 for(const b of d.hangar.bays){assert.equal(b.capacity,7);assert.equal(b.fighters,6);assert.equal(b.shuttles,1);assert.equal(b.launchRate,6);assert.ok(d.systems.some(s=>s.id===b.systemId&&s.boxes===7));}
 assert.equal(d.hangar.fighters,48);assert.equal(d.shuttles,8);assert.equal(d.hangarRate,48);
});

import {validateStarbaseLayout,systemDamageCapacity,weightedDamageMarkers,baseDestroyedSections,reconcileBaseReactorDestruction} from '../shared/starbase-rules.mjs';
import {setClientBattleHulls} from '../shared/hull-registry.mjs';
import {shipWeapon} from '../shared/weapon-catalog.mjs';
import {initialVorchanDamage,applyFlashSystem} from '../shared/vorchan-damage.mjs';
import {scsDamageMarkers} from '../shared/scs-markers.mjs';
const raw2258=load('../ship-imports/civilian-freedom-station-2258/ship.json');
const refit={...raw2258,id:'custom-test:freedom-2258',weapons:raw2258.weapons.map(w=>shipWeapon(w.id,w.mounts))};
setClientBattleHulls([refit]);
test('2258 real base rules validate all weighted cells and every damage total',()=>{
 assert.equal(validateStarbaseLayout(refit),true);
 assert.equal(refit.scs.systems.reduce((n,s)=>n+systemDamageCapacity(refit,s),0),883);
 for(const s of refit.scs.systems.filter(s=>s.kind==='structure')){
  assert.equal(systemDamageCapacity(refit,s),80);
  for(let n=0;n<=80;n++){
   const marks=weightedDamageMarkers(refit,s,n);
   assert.equal(marks.reduce((a,b)=>a+b.markedDamagePoints,0),n);
   assert.equal(new Set(marks.map(b=>b.id)).size,marks.length);
   assert.equal(marks.filter(b=>b.damageCapacity===10).length,Math.min(5,Math.floor(n/10)));
  }
 }
});
test('2258 cumulative damage survives serialisation and destroys only the correct section',()=>{
 for(const section of refit.scs.sections){
  const id=section+'_structure', state=initialVorchanDamage(refit.id);
  state.tracks[id].marked=79;
  const restored=JSON.parse(JSON.stringify(state));
  assert.equal(scsDamageMarkers(restored,refit.id).filter(b=>b.systemId===id).reduce((n,b)=>n+b.markedDamagePoints,0),79);
  const next=applyFlashSystem({state:restored,systemId:id,damage:6}).state;
  assert.equal(next.tracks[id].marked,80);
  assert.equal(next.shipDestroyed,section==='primary');
  if(section!=='primary')assert.ok(baseDestroyedSections(refit,next).includes(section));
  for(const other of refit.scs.sections.filter(s=>s!==section))assert.equal(next.tracks[other+'_structure'].marked,0);
 }
});
test('2258 reactor destruction marks full weighted section capacity',()=>{
 for(const section of refit.scs.sections){
  const state=initialVorchanDamage(refit.id), reactor=refit.scs.systems.find(s=>s.id==='reactor_'+section);
  state.tracks[reactor.id].marked=reactor.boxes;
  const next=reconcileBaseReactorDestruction(refit,state);
  assert.equal(next.tracks[section+'_structure'].marked,80);
  assert.equal(next.shipDestroyed,section==='primary');
 }
});

import {blastAmmunitionMarkers} from '../shared/scs-markers.mjs';
import {commitBlastRound} from '../shared/battle-combat-phase.mjs';
import {removeBlastAmmo,destroyBlast,blastCriticalLoss} from '../shared/freedom-refit-weapon-rules.mjs';
test('2258 ammunition grids follow live per-mount history without exposing enemy stores',()=>{
 const trial={weaponReadiness:{w_33:{1:{ammo:{basic:18,penetrating:1,cluster:1}}},w_34:{1:{ammo:{basic:20,penetrating:0,cluster:0}}}}};
 const marks=(id)=>blastAmmunitionMarkers(refit,trial).filter(b=>b.mountId===id&&b.marked);
 assert.equal(blastAmmunitionMarkers(refit,trial).length,40);
 assert.deepEqual(blastAmmunitionMarkers(refit,undefined),[]);
 assert.equal(marks('w_33').length,0);
 commitBlastRound(trial,refit,{mountId:'w_33',gun:1,ammoType:'cluster'},1);
 assert.equal(marks('w_33').length,1);
 commitBlastRound(trial,refit,{mountId:'w_33',gun:1,ammoType:'cluster'},1);
 assert.equal(marks('w_33').length,1);
 const gun=trial.weaponReadiness.w_33[1];
 gun.ammo=removeBlastAmmo(gun.ammo,{basic:2,penetrating:1},blastCriticalLoss(gun.ammo,21));
 assert.equal(marks('w_33').length,4);
 assert.equal(marks('w_34').length,0);
 assert.deepEqual(blastAmmunitionMarkers(refit,JSON.parse(JSON.stringify(trial))),blastAmmunitionMarkers(refit,trial));
 gun.ammo=destroyBlast(gun).ammo;
 assert.equal(marks('w_33').length,20);
 assert.equal(marks('w_34').length,0);
});

test('2258 public SCS artwork is byte-identical to approved stage 6.7 assets',()=>{
 const base='../ship-imports/civilian-freedom-station-2258/stage67/';
 for(const [suffix,source] of [['schematic','outlined'],['live','editable']]){
  const actual=readFileSync(new URL('../public/images/civilian-freedom-station-2258-'+suffix+'.svg',import.meta.url));
  const expected=readFileSync(new URL(base+'Freedom_2258_stage63_'+source+'.svg',import.meta.url));
  assert.ok(actual.equals(expected));
 }
});
test('2258 live overlay retains every rotated flak polygon and isolates individual cells',()=>{
 for(const id of ['w_29','w_30','w_31','w_32']){
  const system=refit.scs.systems.find(s=>s.id===id);
  for(let n=0;n<=4;n++){
   const state=initialVorchanDamage(refit.id);
   state.tracks[id].marked=n;
   const marks=scsDamageMarkers(state,refit.id);
   assert.equal(marks.length,n);
   for(const [i,mark] of marks.entries()){
    const cell=system.damageBoxes[i];
    assert.equal(mark.id,cell.id);
    assert.equal(mark.systemId,id);
    assert.deepEqual(mark.polygon,cell.polygon);
    assert.deepEqual(mark.rect,cell.rect);
    assert.equal(mark.polygon.length,4);
    const xs=mark.polygon.map(p=>p[0]),ys=mark.polygon.map(p=>p[1]);
    assert.deepEqual([Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)],mark.rect);
   }
  }
 }
});
test('2258 all physical damage markers retain reviewed source coordinates',()=>{
 const state=initialVorchanDamage(refit.id);
 for(const s of refit.scs.systems)state.tracks[s.id].marked=systemDamageCapacity(refit,s);
 const marks=scsDamageMarkers(state,refit.id);
 assert.equal(marks.length,658);
 const byId=new Map(marks.map(b=>[b.id,b]));
 for(const s of refit.scs.systems)for(const cell of s.damageBoxes){
  const mark=byId.get(cell.id);
  assert.equal(mark.systemId,s.id);
  assert.deepEqual(mark.rect,cell.rect);
  assert.deepEqual(mark.polygon,cell.polygon);
 }
 assert.equal(marks.reduce((n,b)=>n+b.markedDamagePoints,0),883);
});

import {hullModel,hullAssets} from '../shared/ship-assets.mjs';
test('Freedom Station shared model configuration and GLB integrity',()=>{
 const model=hullModel('civilian-freedom-station');
 assert.equal(model.url,raw2258.modelUrl);
 assert.equal(hullAssets('civilian-freedom-station').modelUrl,model.url);
 assert.equal(model.format,raw2258.modelFormat);
 for(const key of ['mapSize','previewSize','mapRotation','previewRotation'])assert.deepEqual(model[key],raw2258.modelConfig[key]);
 const bytes=readFileSync(new URL('../public'+model.url,import.meta.url));
 assert.equal(bytes.toString('ascii',0,4),'glTF');
 assert.equal(bytes.readUInt32LE(4),2);
 assert.equal(bytes.readUInt32LE(8),bytes.length);
 assert.equal(bytes.readUInt32LE(16),0x4e4f534a);
 const json=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
 assert.ok(json.meshes.length>0&&json.scenes.length>0);
 for(const item of [...(json.buffers??[]),...(json.images??[])])assert.ok(!item.uri||item.uri.startsWith('data:'));
 assert.equal(raw2258.selectable,false);
});

import {validateHangarBays,hangarBayStates,planHangarTransaction} from '../shared/hangar-bays.mjs';
import {initialiseCarrierBayAssignments,carrierBayOccupants} from '../shared/carrier-bay-operations.mjs';
const stationCarrier=()=>{
 const ship={id:'station'},state={fighterFlights:Array.from({length:8},(_,i)=>({id:'flight-'+i,carrierId:ship.id,status:'aboard',flightType:i<4?'raider-delta-v-v2-2e-rpp':['raider-double-v-v1-2e-rpp','narn-gorith-v2-2e-sf','drazi-star-snake-v2-2e-sf','gaim-koist-v2-2e-sf'][i-4],label:'Test flight',fighters:Array.from({length:6},(_,j)=>({slot:j+1,damage:0}))})),shuttles:Array.from({length:8},(_,i)=>({id:'shuttle-'+i,carrierId:ship.id,status:'aboard',label:'Shuttle'}))};
 initialiseCarrierBayAssignments(state,ship,refit);
 const trial={condition:{damage:{tracks:Object.fromEntries(refit.hangar.bays.map(b=>[b.systemId,{marked:0}]))},effects:{}}};
 return {ship,state,trial,occupants:carrierBayOccupants(state,ship)};
};
test('2258 eight physical bays allocate 48 fighters and eight shuttles and launch 48 fighters simultaneously',()=>{
 assert.deepEqual(validateHangarBays(refit),[]);
 const {ship,state,trial,occupants}=stationCarrier(),bays=hangarBayStates(refit,trial);
 assert.equal(occupants.length,56);
 assert.equal(bays.reduce((n,b)=>n+b.rate,0),48);
 for(const b of bays){const c=occupants.filter(x=>x.bayId===b.systemId);assert.equal(c.filter(x=>x.kind==='fighter').length,6);assert.equal(c.filter(x=>x.kind==='shuttle').length,1);}
 const launch=occupants.filter(x=>x.kind==='fighter').map(x=>x.id);
 const plan=planHangarTransaction(refit,bays,occupants,{launch});
 assert.equal(plan.reduce((n,b)=>n+b.launched.length,0),48);
 assert.ok(plan.every(b=>b.remaining.length===1&&b.remaining[0].kind==='shuttle'));
 assert.throws(()=>planHangarTransaction(refit,bays,occupants,{launch:occupants.map(x=>x.id)}),/rate exceeded/);
 initialiseCarrierBayAssignments(state,ship,refit);
 assert.deepEqual(carrierBayOccupants(state,ship),occupants);
 const remaining=plan.flatMap(b=>b.remaining);
 const recovery=occupants.filter(x=>x.kind==='fighter');
 assert.equal(planHangarTransaction(refit,bays,remaining,{recover:recovery}).reduce((n,b)=>n+b.recovered.length,0),48);
});
test('2258 hangar destruction, shutdown and criticals isolate the affected bay',()=>{
 const {trial,occupants}=stationCarrier(),id='hangar_forward_2';
 trial.condition.damage.tracks[id].marked=7;
 let bays=hangarBayStates(refit,trial);
 const lost=occupants.filter(x=>x.bayId===id).map(x=>x.id);
 const launch=occupants.filter(x=>x.bayId!==id&&x.kind==='fighter').map(x=>x.id);
 const plan=planHangarTransaction(refit,bays,occupants,{loss:lost,launch});
 assert.equal(plan.reduce((n,b)=>n+b.lost.length,0),7);
 assert.equal(plan.reduce((n,b)=>n+b.launched.length,0),42);
 assert.throws(()=>planHangarTransaction(refit,bays,occupants,{loss:lost.slice(1),launch}),/losses in/);
 trial.condition.damage.tracks[id].marked=0;
 trial.condition.effects.hangarBays={[id]:{collapse:1,slow:1}};
 bays=hangarBayStates(refit,trial);
 assert.equal(bays.reduce((n,b)=>n+b.rate,0),45);
 assert.equal(bays.find(b=>b.systemId===id).pilotTurns,4);
 trial.powerAllocation={deactivated:[id]};
 assert.equal(hangarBayStates(refit,trial).reduce((n,b)=>n+b.rate,0),42);
});

import {fighterOptionsForCarrier,fighterPurchaseLimit} from '../shared/fighter-catalog.mjs';
import {fighterPurchase,validateFleetHangarAllocation} from '../shared/fleet-setup.mjs';
test('2258 independent station purchases contemporary conventional fighters in eight flights',()=>{
 const h=raw2258, options=fighterOptionsForCarrier(h),sentri=options.find(f=>f.id==='raider-delta-v-v2-2e-rpp'),razik=options.find(f=>f.id==='narn-gorith-v2-2e-sf');
 assert.ok(sentri&&razik);
 assert.deepEqual(options.map(f=>f.id).sort(),['raider-delta-v-v2-2e-rpp','raider-double-v-v1-2e-rpp','narn-gorith-v2-2e-sf','drazi-star-snake-v2-2e-sf','gaim-koist-v2-2e-sf','gaim-ittaka-v3-2e-s6'].sort());
 assert.throws(()=>fighterPurchase(h,{'centauri-sentri-v3-2e-sf':1}));
 assert.ok(options.every(f=>f.serviceYear<=2258&&f.fighterCount===6&&(f.selectable!==false||f.id==='gaim-ittaka-v3-2e-s6')));
 assert.equal(fighterPurchaseLimit(h,sentri),4);
 const specialist=options.find(f=>f.id==='gaim-ittaka-v3-2e-s6');
 assert.equal(specialist.selectable,false);
 assert.equal(fighterPurchaseLimit(h,specialist),4);
 assert.equal(fighterPurchaseLimit(h,razik),4);
 const selection={[sentri.id]:4,[razik.id]:4};
 const purchase=fighterPurchase(h,selection);
 assert.equal(purchase.count,48);
 assert.equal(purchase.flights.length,8);
 assert.equal(purchase.points,4*(sentri.fullFlightCombatPoints+razik.fullFlightCombatPoints));
 const assigned=validateFleetHangarAllocation(h,purchase,{count:0},{shuttles:0});
 assert.equal(Object.keys(assigned).length,16);
 for(const b of h.hangar.bays)assert.equal(Object.values(assigned).filter(id=>id===b.systemId).length,2);
 assert.throws(()=>fighterPurchase(h,{[sentri.id]:9}));
 assert.throws(()=>fighterPurchase(h,{[sentri.id]:5,[razik.id]:4}));
 assert.throws(()=>fighterPurchase(h,{[razik.id]:5}));
});

import {carrierBayOptions,validateCarrierBayOrders} from '../shared/carrier-bay-operations.mjs';
test('2258 shuttle departures and recoveries use independent physical bays',()=>{
 const {ship,state,trial,occupants}=stationCarrier(),bays=hangarBayStates(refit,trial);
 const shuttles=occupants.filter(c=>c.kind==='shuttle');
 const orders={loss:[],launch:shuttles.map(c=>c.id),launchFighters:[],launchFighterSlots:[],recover:[],tractorRecover:[],recoverFighters:[]};
 const options={recover:[],tractorRecover:[],fighterSupport:{recover:[]},fighterSlots:[],fighterAboard:[]};
 Object.assign(options,carrierBayOptions(state,ship,refit,bays,options));
 const departure=validateCarrierBayOrders(refit,options,orders);
 assert.equal(departure.plan.reduce((n,b)=>n+b.launched.length,0),8);
 assert.ok(departure.plan.every(b=>b.used===1&&b.remaining.length===6));
 for(const shuttle of state.shuttles)shuttle.status='deployed';
 const incoming={recover:shuttles.map(c=>c.id),tractorRecover:[],fighterSupport:{recover:[]},fighterSlots:[],fighterAboard:[]};
 Object.assign(incoming,carrierBayOptions(state,ship,refit,bays,incoming));
 const recovery={...orders,launch:[],recover:shuttles.map(c=>c.id),recoveryBays:Object.fromEntries(shuttles.map(c=>[c.id,c.bayId]))};
 assert.throws(()=>validateCarrierBayOrders(refit,incoming,{...recovery,recoveryBays:{}}),/Choose a compatible/);
 const plan=validateCarrierBayOrders(refit,incoming,recovery);
 assert.equal(plan.plan.reduce((n,b)=>n+b.recovered.length,0),8);
 assert.ok(plan.plan.every(b=>b.remaining.length===7));
 const first=shuttles[0],second=shuttles[1];
 assert.throws(()=>validateCarrierBayOrders(refit,incoming,{...recovery,recoveryBays:{...recovery.recoveryBays,[second.id]:first.bayId}}),/intact spaces/);
 trial.powerAllocation={deactivated:[first.bayId]};
 const blocked={recover:shuttles.map(c=>c.id),tractorRecover:[],fighterSupport:{recover:[]},fighterSlots:[],fighterAboard:[]};
 Object.assign(blocked,carrierBayOptions(state,ship,refit,hangarBayStates(refit,trial),blocked));
 assert.throws(()=>validateCarrierBayOrders(refit,blocked,recovery),/compatible available bay/);
});

import {newCondition,resolveShipCritical} from '../shared/ship-condition.mjs';
import {interruptFighterHangar} from '../shared/fighter-hangar.mjs';
test('2258 actual hangar critical resolution affects only the struck physical bay',()=>{
 const id='hangar_forward_2';
 let trial={libraryId:refit.id,condition:newCondition(refit.id)};
 trial=resolveShipCritical(trial,1,{systemId:id,kind:'damage'},13).trial;
 assert.equal(trial.condition.effects.hangarBays[id].slow,1);
 assert.equal(hangarBayStates(refit,trial).find(b=>b.systemId===id).pilotTurns,4);
 for(const rate of [3,1,0]){
  trial=resolveShipCritical(trial,1,{systemId:id,kind:'damage'},20).trial;
  const bays=hangarBayStates(refit,trial);
  assert.equal(bays.find(b=>b.systemId===id).rate,rate);
  assert.ok(bays.filter(b=>b.systemId!==id).every(b=>b.rate===6&&b.capacity===7));
 }
 assert.equal(trial.condition.damage.tracks[id].marked,7);
 assert.equal(trial.condition.effects.hangarCollapse,0);
});
test('2258 destroyed outer section removes both hangars and their embarked craft only',()=>{
 for(const section of ['forward','port','starboard','aft']){
  const {trial,occupants}=stationCarrier();
  const damage=initialVorchanDamage(refit.id);
  damage.tracks['reactor_'+section].marked=refit.scs.systems.find(s=>s.id==='reactor_'+section).boxes;
  trial.condition.damage=reconcileBaseReactorDestruction(refit,damage);
  const bays=hangarBayStates(refit,trial);
  const lost=occupants.filter(c=>bays.find(b=>b.systemId===c.bayId).section===section);
  assert.equal(lost.length,14);
  assert.equal(bays.reduce((n,b)=>n+b.rate,0),36);
  const plan=planHangarTransaction(refit,bays,occupants,{loss:lost.map(c=>c.id)});
  assert.equal(plan.reduce((n,b)=>n+b.remaining.length,0),42);
  assert.equal(lost.filter(c=>c.kind==='fighter').length,12);
  assert.equal(lost.filter(c=>c.kind==='shuttle').length,2);
 }
});
test('2258 fighter servicing interruption is local and idempotent per turn',()=>{
 const {ship,state}=stationCarrier(),id='hangar_forward_2';
 state.turn=3;
 for(const f of state.fighterFlights)f.recoveredTurn=1;
 interruptFighterHangar(state,ship,id);
 interruptFighterHangar(state,ship,id);
 for(const f of state.fighterFlights)assert.equal(f.hangarInterruptedTurns??0,f.hangarBayId===id?1:0);
 state.turn=4;
 interruptFighterHangar(state,ship,id);
 for(const f of state.fighterFlights)assert.equal(f.hangarInterruptedTurns??0,f.hangarBayId===id?2:0);
});

import {stationHangarSummary} from '../shared/scs-markers.mjs';
test('2258 live SCS displays eight private bay summaries and local craft damage',()=>{
 const {ship,state,trial}=stationCarrier();
 const summary=()=>stationHangarSummary(raw2258,trial,ship.id,state.shuttles,state.fighterFlights);
 assert.equal(summary().length,8);
 assert.ok(summary().every(b=>b.fighterCount===6&&b.shuttleCount===1&&b.rate===6&&b.capacity===7));
 assert.deepEqual(stationHangarSummary(raw2258,null,ship.id,state.shuttles,state.fighterFlights),[]);
 const shuttle=state.shuttles[0],id=shuttle.hangarBayId;
 shuttle.damage=3;
 assert.equal(summary().find(b=>b.systemId===id).craft[0].damage,3);
 trial.condition.damage.tracks[id].marked=2;
 assert.equal(summary().find(b=>b.systemId===id).lossRequired,2);
 shuttle.status='deployed';
 assert.equal(summary().find(b=>b.systemId===id).shuttleCount,0);
 assert.equal(summary().find(b=>b.systemId===id).lossRequired,1);
 assert.ok(summary().filter(b=>b.systemId!==id).every(b=>b.lossRequired===0));
});

import {baseRotationOptions,validateBaseDeployment,rotateStarbase} from '../shared/starbase-rules.mjs';
test('2258 station rotates one facing per turn without translating or changing bay assignments',()=>{
 assert.deepEqual(baseRotationOptions(raw2258),['clockwise']);
 assert.throws(()=>validateBaseDeployment(raw2258,0,'fixed'));
 assert.throws(()=>validateBaseDeployment(raw2258,0,'anticlockwise'));
 assert.equal(rotateStarbase(raw2258,{q:10,r:12,speed:0,facing:0},1).facing,1);
 for(const direction of baseRotationOptions(raw2258)){
  const {ship,state,trial,occupants}=stationCarrier();
  let base={...ship,q:10,r:12,speed:0,facing:0,baseRotation:direction};
  for(let turn=1;turn<=6;turn++){
   base=rotateStarbase(raw2258,base,turn);
   assert.equal(base.facing,direction==='fixed'?0:direction==='clockwise'?turn%6:(6-turn)%6);
   assert.deepEqual([base.q,base.r,base.speed],[10,12,0]);
   assert.deepEqual(rotateStarbase(raw2258,base,turn),base);
   assert.deepEqual(carrierBayOccupants(state,ship),occupants);
   assert.equal(hangarBayStates(refit,trial).reduce((n,b)=>n+b.rate,0),48);
  }
 }
 assert.throws(()=>validateBaseDeployment(raw2258,1,'clockwise'));
});
test('2258 multi-turn mixed carrier cycle persists assignments and local compulsory losses',()=>{
 let {ship,state,trial,occupants}=stationCarrier();
 const launch=occupants.filter(c=>c.kind==='fighter').map(c=>c.id);
 const plan=planHangarTransaction(refit,hangarBayStates(refit,trial),occupants,{launch});
 assert.equal(plan.reduce((n,b)=>n+b.launched.length,0),48);
 for(const f of state.fighterFlights)f.status='deployed';
 ({ship,state,trial}=JSON.parse(JSON.stringify({ship,state,trial})));
 assert.equal(carrierBayOccupants(state,ship).length,8);
 const dead='hangar_forward_2';
 trial.condition.damage.tracks[dead].marked=7;
 const remaining=carrierBayOccupants(state,ship),loss=remaining.filter(c=>c.bayId===dead).map(c=>c.id);
 const recover=occupants.filter(c=>c.kind==='fighter'&&c.bayId!==dead);
 const result=planHangarTransaction(refit,hangarBayStates(refit,trial),remaining,{loss,recover});
 assert.equal(loss.length,1);
 assert.equal(result.reduce((n,b)=>n+b.recovered.length,0),42);
 assert.equal(result.reduce((n,b)=>n+b.remaining.length,0),49);
 assert.throws(()=>planHangarTransaction(refit,hangarBayStates(refit,trial),remaining,{loss,recover:occupants.filter(c=>c.kind==='fighter')}));
});

import {IMPORTED_SHIP_DEFINITIONS,IMPORTED_SHIPS} from '../shared/imported-ships.mjs';
test('2258 registered separately with provisional valuation and playable activation',()=>{
 const id=raw2258.id,definition=IMPORTED_SHIP_DEFINITIONS.find(h=>h.id===id),runtime=IMPORTED_SHIPS.find(h=>h.id===id);
 assert.equal(IMPORTED_SHIP_DEFINITIONS.filter(h=>h.id===id).length,1);
 assert.ok(IMPORTED_SHIPS.some(h=>h.id==='civilian-freedom-station'));
 assert.deepEqual(definition.scs,raw2258.scs);
 assert.deepEqual(definition.weaponMounts,raw2258.weaponMounts);
 assert.equal(runtime.selectable,activationManifest.enabled.includes(id));
 assert.equal(runtime.automaticCombatReady,activationManifest.enabled.includes(id));
 assert.equal(runtime.provisionalCombatPoints,true);
 assert.equal(runtime.importContractVersion,2);
});

import {pendingStationPreview,fleetHullPointLabel} from '../shared/fleet-setup-visibility.mjs';
import {getBuiltinShip as stationCatalogueLookup} from '../shared/ship-catalog.mjs';
import {showcaseSheet as stationPreviewSheet} from '../shared/showcase-sheets.mjs';
test('2258 provisional hull is activated and no longer requires pending preview',()=>{
 const h=stationCatalogueLookup(raw2258.id);
 assert.equal(fleetHullPointLabel(h),'Points TBD');
 assert.equal(h.combatPoints,0);
 assert.equal(h.source.printedPointValue,'?');
 assert.equal(pendingStationPreview(h,null),!activationManifest.enabled.includes(h.id));
 assert.equal(pendingStationPreview(h,2257),false);
 assert.equal(pendingStationPreview(h,2258),!activationManifest.enabled.includes(h.id));
 assert.equal(pendingStationPreview({...h,selectable:true,automaticCombatReady:true},2258),false);
 assert.equal(pendingStationPreview(stationCatalogueLookup('civilian-freedom-station'),2258),false);
 assert.equal(stationPreviewSheet({id:h.id,label:h.name}).url,h.scsImage);
 assert.equal(h.selectable,activationManifest.enabled.includes(h.id));
 assert.equal(h.automaticCombatReady,activationManifest.enabled.includes(h.id));
});

import {fleetEntryPoints} from '../shared/fleet-setup.mjs';
import {purchaseBlastAmmo} from '../shared/freedom-refit-weapon-rules.mjs';
import {initialiseBattleShip} from '../shared/battle-initialisation.mjs';
test('2258 registered hull purchases and initialises mixed complement and independent blast magazines',()=>{
 const h=stationCatalogueLookup(raw2258.id);
 const fighterFlights={'narn-gorith-v2-2e-sf':4,'raider-delta-v-v2-2e-rpp':4};
 const blastLoadout={w_33:{penetrating:2},w_34:{cluster:2}};
 const fighters=fighterPurchase(h,fighterFlights);
 const ammo=purchaseBlastAmmo(h,blastLoadout);
 assert.equal(fighters.count,48);
 assert.equal(ammo.points,36);
 assert.deepEqual(ammo.ammunition,{w_33:{basic:18,penetrating:2,cluster:0},w_34:{basic:18,penetrating:0,cluster:2}});
 assert.equal(fleetEntryPoints({catalogId:h.id,fighterFlights,blastLoadout}),fighters.points+36);
 const row={id:'station-8c',owner_id:'p1',label:h.name,q:10,r:10,facing:0,speed:0,private_state:{trial:{libraryId:h.id,shipDataRevision:h.dataRevision,fighterFlights,blastLoadout,baseRotation:'clockwise'}}};
 const options={operations:true,mapEnvironment:'normal-space',terrainType:'clear-space',scenario:{},initialDie:()=>10};
 const ship=initialiseBattleShip(row,options);
 assert.equal(ship.private_state.trial.fighterComplement.length,8);
 assert.equal(ship.public_state.combatPoints,fighters.points+36);
 assert.deepEqual(ship.public_state.blastLoadout,blastLoadout);
 for(const [id,load] of Object.entries(ammo.ammunition))assert.deepEqual(ship.private_state.trial.weaponReadiness[id][1].ammo,load);
 assert.throws(()=>initialiseBattleShip({...row,private_state:{trial:{...row.private_state.trial,fighterFlights:{'narn-gorith-v2-2e-sf':9}}}},options));
 assert.throws(()=>purchaseBlastAmmo(h,{w_33:{penetrating:2,cluster:1}}));
 assert.throws(()=>purchaseBlastAmmo(h,{w_01:{cluster:1}}));
});

import {tacticalHullModel,tacticalHullModelKey,tacticalModelYaw} from '../shared/ship-assets.mjs';
import {tacticalAsset} from '../shared/tactical-models.mjs';
test('2258 registered tactical and preview assets retain identity across compulsory rotation',()=>{
 const h=stationCatalogueLookup(raw2258.id),model=hullModel(h.id);
 assert.equal(model.url,'/models/freedom-station.glb');
 assert.equal(model.format,'glb');
 assert.equal(model.mapSize,42);
 assert.equal(model.previewSize,84);
 assert.equal(hullAssets(h.id).scsImage,'/images/civilian-freedom-station-2258-schematic.svg');
 let unit={id:'station',public_state:{libraryId:h.id},q:10,r:12,speed:0,facing:0};
 const start=tacticalModelYaw(unit.facing,model);
 for(let turn=1;turn<=6;turn++){
  unit=rotateStarbase(h,unit,turn);
  const asset=tacticalHullModel(unit);
  assert.equal(tacticalHullModelKey(unit),h.id);
  // Tactical map intentionally uses the smaller station footprint; preview retains catalogue size.
  assert.deepEqual(tacticalAsset(asset),{...model,mapSize:30});
  assert.ok(Math.abs(Math.sin(tacticalModelYaw(unit.facing,asset)-start+turn*Math.PI/3))<1e-10);
  assert.ok(Math.abs(Math.cos(tacticalModelYaw(unit.facing,asset)-start+turn*Math.PI/3)-1)<1e-10);
  assert.deepEqual([unit.q,unit.r],[10,12]);
 }
});

test('2258 registered live SCS preserves weighted damage and independent ammunition after reload',()=>{
 const h=stationCatalogueLookup(raw2258.id);
 const trial={condition:{damage:initialVorchanDamage(h.id)},weaponReadiness:{w_33:{1:{ammo:{basic:17,penetrating:0,cluster:1}}},w_34:{1:{ammo:{basic:20,penetrating:0,cluster:0}}}}};
 trial.condition.damage.tracks.forward_structure.marked=79;
 trial.condition.damage.tracks.w_29.marked=2;
 const restored=JSON.parse(JSON.stringify(trial));
 const marks=scsDamageMarkers(restored.condition.damage,h.id);
 assert.equal(marks.filter(b=>b.systemId==='forward_structure').reduce((n,b)=>n+b.markedDamagePoints,0),79);
 assert.equal(marks.filter(b=>b.systemId==='w_29').length,2);
 assert.ok(marks.filter(b=>b.systemId==='w_29').every(b=>b.polygon?.length));
 assert.equal(blastAmmunitionMarkers(h,restored).filter(b=>b.marked&&b.mountId==='w_33').length,2);
 assert.equal(blastAmmunitionMarkers(h,restored).filter(b=>b.marked&&b.mountId==='w_34').length,0);
});

import {activationManifest} from '../shared/ship-activation-registry.mjs';

import {initialiseBattle as initialiseSortieBattle} from '../shared/battle-initialisation.mjs';
import {applyHangar as sortieHangar,hangarOptions as sortieOptions} from '../shared/carrier-operations.mjs';
import {newVorchanTrialState as sortieTrial} from '../shared/vorchan-trial-library.mjs';
import {newRazikFlight as sortieOpponent,fighterFlightStatus as sortieStatus} from '../shared/centauri-combat-data.mjs';
import {prepareFighterExchange as sortieExchange,advanceFighterExchange as sortieAdvance,fighterExchangePrompt as sortiePrompt,finishFighterExchange as sortieFinish} from '../shared/fighter-combat.mjs';
test('2258 Stage 9A station fighter launch, combat exchange and survivor recovery',()=>{
 const row=(id,owner,h,flights)=>({id,owner_id:owner,label:id,q:10,r:10,facing:0,speed:0,private_state:{trial:{...sortieTrial(id,owner,10,10,0),libraryId:h.id,shipDataRevision:h.dataRevision,fighterFlights:flights,baseRotation:'clockwise'}}});
 const h=stationCatalogueLookup(raw2258.id),enemy=stationCatalogueLookup('centauri-vorchan-v3-2e-sf');
 let s=initialiseSortieBattle([row('station','p1',h,{'narn-gorith-v2-2e-sf':1}),row('enemy','p2',enemy,{})],[{user_id:'p1'},{user_id:'p2'}],'standard',{operations:true,initialDie:()=>10});
 let ship=s.ships[0],o=sortieOptions(s,ship),id=o.fighterAboard[0].id,bay=o.occupantBays[id+':1'];
 sortieHangar(s,ship,{launchFighters:[id]});
 const flight=s.fighterFlights.find(f=>f.status==='deployed');
 assert.equal(sortieStatus(flight).activeCount,6);
 assert.equal(flight.hangarBayId,bay);
 const hostile={...sortieOpponent(),id:'sortie-hostile',owner_id:'p2',kind:'fighter-flight',status:'deployed',q:flight.q,r:flight.r,speed:flight.speed,facing:flight.facing};
 // A depleted hostile flight ensures a damaging exchange with recoverable survivors.
 hostile.fighters=hostile.fighters.map((f,i)=>i<3?f:{...f,destroyed:true});
 s.fighterFlights.push(hostile);
 s.turn=2;
 let exchange=sortieExchange([flight,hostile],[{attackerId:flight.id,targetId:hostile.id},{attackerId:hostile.id,targetId:flight.id}],()=>({allowed:true,range:0,direction:'forward'}),n=>n===20?1:n,s.turn);
 assert.equal(exchange.attacks.length,2);
 assert.ok(exchange.attacks.every(a=>a.result.hits>0));
 while(sortiePrompt(exchange)){const p=sortiePrompt(exchange);exchange=sortieAdvance(exchange,p.actorId,p.slots[0]);}
 const resolved=sortieFinish(exchange,()=>1);
 assert.ok(resolved.damageLog.length>0);
 const returning=resolved.flights.find(f=>f.id===flight.id);
 assert.ok(returning.fighters.some(f=>f.damage>0||f.destroyed));
 const survivors=sortieStatus(returning).activeCount;
 assert.ok(survivors>0&&survivors<=6);
 s.fighterFlights=s.fighterFlights.map(f=>resolved.flights.find(x=>x.id===f.id)??f);
 s=JSON.parse(JSON.stringify(s));s.turn=2;ship=s.ships[0];
 o=sortieOptions(s,ship);
 const recover=o.fighterSupport.recover.filter(x=>x.id.startsWith(flight.id+':')).map(x=>x.id);
 assert.equal(recover.length,survivors);
 sortieHangar(s,ship,{recoverFighters:recover,recoveryBays:Object.fromEntries(recover.map(id=>[id,bay]))});
 const landed=s.fighterFlights.filter(f=>f.carrierId===ship.id&&f.status==='aboard');
 assert.equal(landed.reduce((n,f)=>n+sortieStatus(f).activeCount,0),survivors);
 assert.ok(landed.every(f=>f.hangarBayId===bay));
 assert.deepEqual(landed.flatMap(f=>f.fighters.filter(x=>!x.destroyed&&!x.droppedOut).map(x=>x.damage)).sort((a,b)=>a-b),returning.fighters.filter(x=>!x.destroyed&&!x.droppedOut).map(x=>x.damage).sort((a,b)=>a-b));
});
