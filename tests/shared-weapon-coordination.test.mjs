import test from 'node:test';
import assert from 'node:assert/strict';
import {laterTierDefenceInputs} from '../shared/later-tier-defence.mjs';
import {conventionalInterception,retainFighterInterception} from '../shared/interception-policy.mjs';
import {ballisticInterception} from '../shared/ballistic-weapons.mjs';
import {weaponForMode} from '../shared/weapon-mode-profile.mjs';
import {newSentriFlight,resolveFighterVolleys} from '../shared/centauri-combat-data.mjs';

const gun=(shipId,mountId,gun=1,extra={})=>({shipId,mountId,gun,role:'defensive',...extra});
const ship=(id,condition={},deactivated=[])=>({id,kind:'ship',owner_id:'defender',private_state:{trial:{condition,powerAllocation:{deactivated}}}});
const flight=(id,slots)=>({id,kind:'fighter-flight',status:'deployed',slots,owner_id:'attacker'});
const status=f=>({activeCount:f.slots.length,activeSlots:f.slots});
const group=(flightId,slot,modifier=-2)=>({groupId:JSON.stringify(['fighter-defence',flightId,1,slot,1]),modifier});
function fixture(){
 const target=ship('target',{destroyedSystems:['lost','prong2'],weapons:{twin:{destroyedGuns:[2]}}},['offline']);
 const a=flight('a',[1]), defender={...flight('defending',[2]),owner_id:'defender'};
 const reserves=[gun('target','lost'),gun('target','live'),gun('target','offline'),gun('target','twin',1),gun('target','twin',2),gun('target','prong1',1,{vorlon:{mountIds:['prong1','prong2']}}),gun('dead','other')];
 const declarations=[{playerId:'defender',fire:{shots:reserves}},{playerId:'attacker',fire:{shots:[{role:'offensive',shipId:'enemy',mountId:'laser',gun:1}]}}];
 const fighterAttacks=[{id:'to-ship',source:{...a,slots:[1,2,3]},target,flightSize:3},{id:'to-flight',source:a,target:defender,flightSize:3}];
 const assignments=[...reserves.map(x=>({...x,attackId:'to-ship'})),{...reserves[1],attackId:'old-ship'}];
 const defences=[{playerId:'defender',defence:{assignments},fighterAttacks,fighterModifiers:{'to-flight':{total:-4,contributions:[group('defending',1),group('defending',2)]},'old-ship':{total:-2,contributions:[group('defending',2)]}}}];
 return {turn:1,units:[target,a,defender,ship('dead',{shipDestroyed:true})],declarations,defences,condition:t=>t.condition,flightStatus:status};
}
test('later ship-target fighter tier cancels lost guns, twin barrels, combined prongs and power-disabled mounts without changing commitments',()=>{
 const args=fixture(),before=structuredClone(args.declarations),old=structuredClone(args.defences);
 const x=laterTierDefenceInputs({...args,shipTargets:true});
 assert.deepEqual(x.defences[0].defence.assignments.map(a=>[a.mountId,a.gun]),[['live',1],['twin',1]]);
 assert.equal(x.fighterAttacks[0].flightSize,1);
 assert.equal(x.fighterAttacks[0].source,args.units[1]);
 assert.deepEqual(x.fighterModifiers,{});
 assert.deepEqual(args.declarations,before);assert.deepEqual(args.defences,old);
});
test('fighter exchange drops only the lost defensive fighter groups; no cancelled assignment is retargeted',()=>{
 const args=fixture(),x=laterTierDefenceInputs({...args,shipTargets:false});
 assert.deepEqual(x.fighterAttacks.map(a=>a.id),['to-flight']);
 assert.deepEqual(x.defences[0].defence.assignments,[]);
 assert.equal(x.fighterModifiers['to-flight'].total,-2);
 assert.deepEqual(x.fighterModifiers['to-flight'].contributions,[group('defending',2)]);
});
test('destroyed command, reactor and forced power loss suppress later interception',()=>{
 for(const c of [{commandDisabled:true},{powerOff:true},{burstPower:{forced:['live','twin']}}]){
  const args=fixture();Object.assign(args.units[0].private_state.trial.condition,c);
  assert.deepEqual(laterTierDefenceInputs({...args,shipTargets:true}).defences[0].defence.assignments,[]);
 }
});
test('three conventional interceptors degrade, ballistic interceptors do not, and one-fighter flight has no flight penalty',()=>{
 const guns=['a','b','c'].map(gunId=>({gunId,base:-3}));
 assert.equal(conventionalInterception(guns).total,-6);
 assert.equal(ballisticInterception(guns).total,-9);
 assert.equal(conventionalInterception(guns.map(g=>({...g,flightReduction:1}))).total,-3);
 assert.equal(conventionalInterception(guns.map(g=>({...g,flightReduction:0}))).total,-6);
});
test('dual-mode weapon projection selects a single mode without changing installed data',()=>{
 const card={name:'Array',modes:['Raking','Pulse'],modeProfiles:{Raking:{intercept:null,damage:'3d10'},Pulse:{intercept:-2,damage:'1d10'}},behaviour:{}};
 const original=structuredClone(card);
 assert.equal(weaponForMode(card,'Raking').intercept,null);
 assert.equal(weaponForMode(card,'Pulse').intercept,-2);
 assert.throws(()=>weaponForMode(card,'Raking+Pulse'),/Unsupported/);
 assert.deepEqual(card,original);
});

test('earlier ballistic casualties remove a defensive airframe, not the rest of its flight',()=>{
 const m={total:-6,contributions:[group('sentri',1),group('sentri',2),group('sentri',3)]};
 const filtered=retainFighterInterception(m,(id,slot)=>id==='sentri'&&slot!==2);
 assert.equal(filtered.total,-4);
 assert.deepEqual(filtered.contributions,[m.contributions[0],m.contributions[2]]);
 assert.equal(m.total,-6);
 assert.deepEqual(retainFighterInterception(filtered,()=>false),{total:0,contributions:[]});
});
test('linked fighter volleys each pay armour, then waste any later hit on the same destroyed fighter',()=>{
 const flight=newSentriFlight();
 const first=resolveFighterVolleys(flight,{slot:1,direction:'forward',volleys:[5,5],linked:true});
 assert.deepEqual(first.results.map(r=>r.armourApplied),[3,3]);
 assert.deepEqual(first.results.map(r=>r.structureDamage),[2,2]);
 const second=resolveFighterVolleys(first.flight,{slot:1,direction:'forward',volleys:[20,20],linked:true});
 assert.equal(second.results[0].destroyed,true);
 assert.equal(second.results[1].wasted,true);
 assert.equal(second.flight.fighters.find(f=>f.slot===2).damage,0);
 assert.equal(flight.fighters.find(f=>f.slot===1).damage,0);
});
