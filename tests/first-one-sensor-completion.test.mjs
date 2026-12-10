import test from 'node:test';
import assert from 'node:assert/strict';
import {sensorBypassesTechnology,sensorPenetratesJammer,enhancedSensorDefensiveEW} from '../shared/advanced-sensors.mjs';
import {setClientBattleHulls,hullProfile} from '../shared/hull-registry.mjs';
import {defenceRange,jammerBlocksLink,defensiveDamage,sensorBypasses} from '../shared/advanced-defences.mjs';
import {elintAttackEffects,validateElint,disruptionQueue,effectiveOwnOEW,effectiveCCEWReserve,ewPositionSnapshot} from '../shared/elint.mjs';
import {prepareChameleonTrial,refreshBattleChameleons,projectedChameleonShip} from '../shared/battle-chameleon.mjs';
import {VORCHAR_ID} from '../shared/vorchar.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
const advanced={technology:true,capabilities:{advancedSensors:true}};
const normal=hullProfile(LIB.id),scout=hullProfile(VORCHAR_ID);
const profiles=[
 {...normal,id:'custom-test:fo3-advanced',faction:'Test First One',firstOne:advanced},
 {...normal,id:'custom-test:fo3-hybrid',faction:'Test Hybrid',firstOne:{technology:false,capabilities:{advancedSensors:true}},hybridTechnology:true},
 {...normal,id:'custom-test:fo3-disabled',faction:'Shadows',firstOne:{technology:true,capabilities:{advancedSensors:false}}},
 {...scout,id:'custom-test:fo3-ancient-scout',faction:'Test Ancient Scout',firstOne:advanced},
 {...normal,id:'custom-test:fo3-masked',faction:'Test Younger',chameleonSensors:{sensorSystemId:'sensors'},elint:true},
 {...normal,id:'custom-test:fo3-ancient-mask',faction:'Test Ancient Mask',firstOne:{technology:true,capabilities:{advancedSensors:false}},chameleonSensors:{sensorSystemId:'sensors'},elint:true}
];
const [ancient,hybrid,disabled,ancientScout,masked,ancientMask]=profiles;
const unit=(id,owner,q,profile=normal,ew={})=>({id,owner_id:owner,q,r:0,facing:0,public_state:{libraryId:profile.id},ewAllocation:{defensive:0,offensive:{},...ew}});
function withProfiles(fn){setClientBattleHulls(profiles);try{return fn()}finally{setClientBattleHulls([])}}
test('jammer penetration is capability-based, not named-race based; same-race and legacy rule retained',()=>withProfiles(()=>{
 const target=unit('t','b',3,masked);target.public_state.advancedDefence={jammers:{j:{installed:true,powered:true,critical:'none'}}};
 for(const profile of [ancient,hybrid]){const a=unit('a','a',0,profile);assert.equal(jammerBlocksLink(a,target,1),false);assert.equal(defenceRange({attacker:a,target,turn:1,baseRangePenalty:-4,offensiveEW:3}).rangePenalty,-4)}
 const d=unit('d','a',0,disabled);assert.equal(jammerBlocksLink(d,target,1),true);
 target.public_state.libraryId=ancientMask.id;assert.equal(jammerBlocksLink(unit('a','a',0,ancient),target,1),true);
 assert.equal(sensorPenetratesJammer({faction:'Minbari Federation'},{faction:'Minbari'}),true);
 assert.equal(sensorPenetratesJammer({firstOneTechnology:true},{}),true);
 assert.equal(sensorPenetratesJammer({faction:'Shadows'},{}),false);
 assert.equal(sensorBypasses(unit('a','a',0,hybrid),target),false);
}));
test('advanced ELINT matrix: own OEW/DEW, ordinary offensive support, advanced defensive support, and movement',()=>withProfiles(()=>{
 const a=unit('a','a',0,ancient,{offensive:{b:4},closeCombatReserve:3}),b=unit('b','b',3,normal,{defensive:2});
 const o=unit('o','a',1,scout,{offensive:{a:1,b:6}}),d=unit('d','b',2,scout,{elint:{defensive:{b:6},disruption:{a:3}}}),v=unit('v','b',4,scout,{elint:{blanket:8}});
 const units=[a,b,o,d,v],initial=ewPositionSnapshot(units),effect=()=>elintAttackEffects({shooter:a,target:b,units,initial,baseDefence:12});
 assert.equal(effect().offensive,3);assert.equal(effect().ownOffensive,4);assert.equal(effect().defensive,0);
 assert.equal(disruptionQueue(units,()=>1).queue.length,0);
 assert.throws(()=>validateElint({ship:d,units,offensive:{},elint:{disruption:{a:3}}}));
 const old=[{scoutId:'d',targetId:'a',removed:{b:1,'@ccew':1}}];
 assert.equal(effectiveOwnOEW(a,'b',units,initial,old).value,4);assert.equal(effectiveCCEWReserve(a,old,units,initial),3);
 d.public_state.libraryId=ancientScout.id;v.public_state.libraryId=ancientScout.id;
 assert.equal(effect().defensive,5);assert.equal(disruptionQueue(units,()=>1).queue[0].targetId,'a');
 assert.equal(effectiveCCEWReserve(a,old,units,initial),2);assert.equal(effectiveOwnOEW(a,'b',units,initial,old).value,3);
 d.q=40;assert.equal(effectiveCCEWReserve(a,old,units,initial),3);
}));
test('CSS defeats only younger masking, never discloses an inactive or friendly observer',()=>withProfiles(()=>{
 const condition=t=>({shipDestroyed:t.condition.damage.shipDestroyed===true,sensorStrength:t.sensorStrength??4,destroyedSystems:[],powerOff:false});
 const build=(targetProfile,observerProfile,observerOwner='b',sensorStrength=4)=>{
  const ship=(id,owner,q,h)=>({...unit(id,owner,q,h),private_state:{trial:{libraryId:h.id,condition:{damage:{tracks:{}}}}}});
  const target=ship('t','a',0,targetProfile),observer=ship('a',observerOwner,12,observerProfile);
  observer.private_state.trial.sensorStrength=sensorStrength;
  target.private_state.trial.chameleon=prepareChameleonTrial(targetProfile,normal.id,hullProfile,id=>({libraryId:id,tracks:{}}));
  return {turn:1,phase:'movement',ships:[target,observer],journal:[],fighterFlights:[],shuttles:[]};
 };
 for(const [target,observer,owner,strength,expected] of [[masked,ancient,'b',4,true],[masked,hybrid,'b',4,true],[ancientMask,ancient,'b',4,false],[masked,disabled,'b',4,false],[masked,ancient,'a',4,false],[masked,ancient,'b',0,false]]){
  const s=build(target,observer,owner,strength);refreshBattleChameleons(s,condition);
  assert.equal(s.ships[0].private_state.trial.chameleon.revealed,expected);
  if(expected){assert.equal(s.ships[0].private_state.trial.chameleon.reveal.reason,'advanced-sensors');assert.deepEqual(s.journal,[{turn:1,phase:'movement',type:'chameleon_revealed',shipId:'t'}]);refreshBattleChameleons(s,condition);assert.equal(s.journal.length,1)}
 }
}));
test('sensor enhancement seam is explicitly opt-in; no DEW bonus to advanced attackers or +50% to fighters',()=>{
 const base={targetProfile:ancient,defensiveEW:5};
 assert.equal(enhancedSensorDefensiveEW(base),5);
 assert.equal(enhancedSensorDefensiveEW({...base,enhancedShipDefence:true}),7);
 assert.equal(enhancedSensorDefensiveEW({...base,enhancedShipDefence:true,attackerProfile:hybrid}),5);
 assert.equal(enhancedSensorDefensiveEW({...base,attackerKind:'fighter-flight',enhancedShipDefence:true}),0);
 assert.equal(enhancedSensorDefensiveEW({...base,attackerKind:'fighter-flight',enhancedShipDefence:true,enhancedFighterDefence:true}),5);
 assert.equal(enhancedSensorDefensiveEW({...base,attackerKind:'fighter-flight',enhancedFighterDefence:true,attackerProfile:ancient}),0);
 assert.equal(defensiveDamage({damage:10,shield:{id:'shield',strength:2}}).damage,8);
});
