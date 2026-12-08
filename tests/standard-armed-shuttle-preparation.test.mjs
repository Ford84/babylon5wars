import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {validateHangarBays,hangarBayDefinitions,hangarBayStates,bayFits,allocateHangarGroups,planHangarTransaction} from '../shared/hangar-bays.mjs';
import {standardArmedShuttleUpgrade,standardArmedShuttleIdentified,standardArmedShuttleDefaults} from '../shared/standard-armed-shuttle-rules.mjs';
import {carrierExternalShuttleTracks} from '../shared/scs-markers.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {validateDevelopmentSource} from '../scripts/ship-development.mjs';
import {purchaseMissileMagazine} from '../shared/ship-missile-technology.mjs';
const h=JSON.parse(readFileSync(new URL('../ship-imports-pending/earth-tethys-light-escort-carrier-v2-2e-sf/ship.source.json',import.meta.url)));
const [primary,aft]=hangarBayDefinitions(h);
const craft=(kind,id)=>({id,kind});
const ordinary=n=>Array.from({length:n},(_,i)=>craft('shuttle','s'+i));
const armed=n=>Array.from({length:n},(_,i)=>craft('standardArmedShuttle','a'+i));
test('printed independent bay geometry and aggregate rate',()=>{
 assert.deepEqual(validateHangarBays(h),[]);assert.equal(h.shuttles,8);assert.equal(h.hangarRate,4);assert.equal(primary.capacity,2);assert.equal(aft.capacity,6);assert.equal(aft.launchRate,2);
});
test('mixed six-space bay uses one physical slot per craft',()=>{
 assert.ok(bayFits(h,aft,[...ordinary(3),...armed(3)]));assert.ok(bayFits(h,aft,armed(6)));assert.ok(bayFits(h,aft,ordinary(6)));assert.ok(!bayFits(h,aft,[...ordinary(3),...armed(4)]));
});
test('shuttle-only bay rejects fighters, pods, cargo and assault craft',()=>{
 for(const kind of ['fighter','pod','cargoFlyer','assaultShuttle'])assert.ok(!bayFits(h,aft,[{kind,id:'x',podSlot:'shuttles'}]));
 assert.ok(bayFits(h,primary,[{kind:'pod',id:'x',podSlot:'shuttles'}]));
});
test('source-only fields cannot expand capacity or change type',()=>{
 for(const edit of [{externalShuttleTracks:7},{shuttleOnly:'yes'},{shuttles:5,fighters:1}]){const copy=structuredClone(h);Object.assign(copy.hangar.bays[1],edit);assert.ok(validateHangarBays(copy).length>0);}
});
test('independent bay assignment accounts for eight mixed craft',()=>{
 const groups=[...ordinary(5),...armed(3)].map(c=>({id:c.id,craft:[c]}));const a=allocateHangarGroups(h,[primary,aft],groups);assert.equal(Object.values(a).filter(x=>x===primary.systemId).length,2);assert.equal(Object.values(a).filter(x=>x===aft.systemId).length,6);
 assert.throws(()=>allocateHangarGroups(h,[primary,aft],[...groups,{id:'extra',craft:[craft('shuttle','extra')]}]),/cannot be allocated/);
});
test('damaged aft bay loses craft independently of primary and enforces rate',()=>{
 const trial={condition:{damage:{tracks:{aft_hangar:{marked:1}}},effects:{}}};const bays=hangarBayStates(h,trial);assert.equal(bays[0].capacity,2);assert.equal(bays[1].capacity,5);
 const occupants=[...ordinary(2).map(c=>({...c,bayId:'hangar'})),...armed(6).map(c=>({...c,bayId:'aft_hangar'}))];
 assert.throws(()=>planHangarTransaction(h,bays,occupants,{launch:['a0']}),/Select 1 losses/);
 assert.throws(()=>planHangarTransaction(h,bays,occupants,{loss:['a5'],launch:['a0','a1','a2']}),/rate exceeded/);
 const plan=planHangarTransaction(h,bays,occupants,{loss:['a5'],launch:['a0','a1']});assert.equal(plan[0].remaining.length,2);assert.deepEqual(plan[1].lost,['a5']);assert.equal(plan[1].remaining.length,3);
});
test('replacement preserves total craft and charges full verified cost (synthetic fixture)',()=>{
 assert.deepEqual(standardArmedShuttleUpgrade({ordinary:6,upgrade:0}),{ordinary:6,armed:0,points:0});
 const profile={sourceReviewed:true,sourceReference:'synthetic test only',weaponId:'test-only',cost:17};assert.deepEqual(standardArmedShuttleUpgrade({ordinary:6,upgrade:3,profile}),{ordinary:3,armed:3,points:51});
 assert.throws(()=>standardArmedShuttleUpgrade({ordinary:6,upgrade:1}),/Source-reviewed/);assert.throws(()=>standardArmedShuttleUpgrade({ordinary:6,upgrade:1,profile:{...profile,cost:0}}),/Source-reviewed/);assert.throws(()=>standardArmedShuttleUpgrade({ordinary:6,upgrade:7,profile}),/count/);
});
test('armed identification is front aspect within correct distance',()=>{
 const q={observerKind:'ship',range:8,aspect:'forward'};assert.ok(standardArmedShuttleIdentified(q));assert.ok(!standardArmedShuttleIdentified({...q,range:9}));assert.ok(!standardArmedShuttleIdentified({...q,aspect:'port'}));
 for(const observerKind of ['fighter','fighter-flight','shuttle','combat-flyer']){assert.ok(standardArmedShuttleIdentified({...q,observerKind,range:4}));assert.ok(!standardArmedShuttleIdentified({...q,observerKind,range:5}));}
 assert.ok(standardArmedShuttleIdentified({alreadyIdentified:true}));assert.ok(standardArmedShuttleIdentified({owner:true}));assert.deepEqual(standardArmedShuttleDefaults,{rangePenaltyPerHex:-2,shotsPerTurn:1,jinkLimit:0,combatPivotMultiplier:3});
});
test('external damage records use actual craft state without fake source rectangles',()=>{
 const craft=[{id:'aft1',carrierId:'ship',hangarBayId:'aft_hangar',stats:{boxes:10},damage:3,status:'deployed'},{id:'aft2',carrierId:'ship',hangarBayId:'aft_hangar',stats:{boxes:10},damage:0,status:'destroyed'},{id:'primary1',carrierId:'ship',hangarBayId:'hangar',damage:1},{id:'other',carrierId:'other',hangarBayId:'aft_hangar',damage:1}];
 const [r]=carrierExternalShuttleTracks(h,'ship',craft);assert.equal(r.capacity,6);assert.deepEqual(r.craft.map(c=>[c.id,c.damage,c.markers.filter(m=>m.marked).length]),[['aft1',3,3],['aft2',10,10]]);assert.ok(r.craft.every(c=>c.markers.every(m=>!('rect'in m))));
 assert.deepEqual(carrierExternalShuttleTracks({},'ship',craft),[]);
});
test('Class-A magazines included, limited to A ammunition',()=>{
 assert.deepEqual(purchaseMissileMagazine('class-a-missile-rack'),{counts:{A:20},stored:20,points:0});assert.throws(()=>purchaseMissileMagazine('class-a-missile-rack',{B:1}),/forbidden/);
});
test('actual candidate validates for development but cannot activate',()=>{
 assert.ok(validateDevelopmentSource(h).valid);const r=shipCapabilityReport(h,{existing:HULL_PROFILES});assert.equal(r.counts['missing-or-invalid'],0);assert.equal(r.counts.unsupported,4);assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);assert.ok(!HULL_PROFILES.some(x=>x.id===h.id));
 const noDeclarations=structuredClone(h);noDeclarations.sourceMechanics=[];const blocked=shipCapabilityReport(noDeclarations,{existing:HULL_PROFILES});assert.ok(blocked.activation.blockers.some(x=>x.path==='hangar.bays.shuttleOnly'));assert.ok(blocked.activation.blockers.some(x=>x.path==='hangar.bays.externalShuttleTracks'));
});
test('existing registered independent bays remain valid',()=>{
 for(const hull of HULL_PROFILES)assert.deepEqual(validateHangarBays(hull),[],hull.id);
});
