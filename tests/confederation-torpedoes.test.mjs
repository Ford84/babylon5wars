import test from 'node:test';
import assert from 'node:assert/strict';
import {newGeneratedTorpedoLauncher,powerGeneratedTorpedoLauncher,launchGeneratedTorpedoes} from '../shared/confederation-torpedoes.mjs';
test('Constellation spread four and reload two preserve independent target assignments',()=>{
 const initial=newGeneratedTorpedoLauncher({capacity:4,reload:2});
 let state=powerGeneratedTorpedoLauncher(initial,{turn:1,powered:true});
 let result=launchGeneratedTorpedoes(state,{turn:1,targets:['a','b','b']});state=result.state;
 assert.deepEqual(result.salvos.map(x=>x.targetId),['a','b','b']);assert.equal(state.stock,1);assert.equal(initial.stock,4);
 assert.throws(()=>launchGeneratedTorpedoes(state,{turn:1,targets:['a','b']}));
 state=powerGeneratedTorpedoLauncher(state,{turn:2,powered:false});assert.equal(state.stock,1);
 assert.throws(()=>launchGeneratedTorpedoes(state,{turn:2,targets:['a']}));
 state=powerGeneratedTorpedoLauncher(state,{turn:3,powered:true});assert.equal(state.stock,3);
 state=launchGeneratedTorpedoes(state,{turn:3,targets:['a','a','b']}).state;assert.equal(state.stock,0);
 state=powerGeneratedTorpedoLauncher(state,{turn:4,powered:true});assert.equal(state.stock,2);
 assert.throws(()=>powerGeneratedTorpedoLauncher(state,{turn:4,powered:true}));
});

test('photon damage follows hit margin, cap and antimatter criticals',async()=>{
 const {confederationPhotonDamage}=await import('../shared/confederation-torpedoes.mjs');
 assert.equal(confederationPhotonDamage({targetNumber:15,roll:10,hit:true}).damage,20);
 assert.equal(confederationPhotonDamage({targetNumber:30,roll:1,hit:true}).damage,30);
 assert.equal(confederationPhotonDamage({targetNumber:15,roll:10,hit:true},{antimatterDamageReduced:true}).damage,16);
 assert.equal(confederationPhotonDamage({targetNumber:5,roll:10,hit:false}).damage,0);
});

test('existing ballistic launch reducer keeps generated stock and makes independent attacks',async()=>{
 const {constellationPhotonLaunchProfile}=await import('../shared/confederation-torpedoes.mjs');
 const {newBallisticLauncher,updateBallisticPower,commitBallisticLaunch}=await import('../shared/ballistic-weapons.mjs');
 const profile=constellationPhotonLaunchProfile(),source={id:'s',owner_id:'p1',q:0,r:0},targets=[{id:'a',owner_id:'p2',q:1,r:0},{id:'b',owner_id:'p2',q:2,r:0}];
 let state=newBallisticLauncher({profile});
 const geometry=()=>({arcAllowed:true,losClear:true,jammed:false});
 let result=commitBallisticLaunch({state,profile,turn:1,source,mountId:'tube',targets,geometry,orders:[{targetId:'a',mode:'normal',count:2},{targetId:'b',mode:'normal',count:1}]});
 assert.equal(result.state.stored,1);assert.equal(result.salvos.length,3);assert.ok(result.salvos.every(x=>x.count===1));assert.equal(new Set(result.salvos.map(x=>x.id)).size,3);
 state=updateBallisticPower(result.state,{profile,turn:2,powered:false});assert.equal(state.stored,1);
 state=updateBallisticPower(state,{profile,turn:3,powered:true});assert.equal(state.stored,3);
 assert.throws(()=>commitBallisticLaunch({state,profile,turn:3,source,mountId:'tube',targets,geometry,orders:[{targetId:'a',mode:'saturation',count:2}]}),RangeError);
});

test('photon ballistic hit enters flash replay with hit-margin damage',async()=>{
 const {flashMissileReplayArgs}=await import('../shared/ballistic-flash.mjs');
 const attack={salvo:{id:'p',sourceId:'s',targetId:'t',mountId:'tube',weaponId:'confederation-photon-torpedo',origin:{q:1,r:2}},preview:{direction:'forward',targetNumber:15,shield:null},result:{hits:1,roll:10}};
 const args=flashMissileReplayArgs(attack);
 assert.equal(args.missileFlash.damage,20);assert.deepEqual(args.missileFlash.category,['ballistic','antimatter']);
 assert.equal(flashMissileReplayArgs({...attack,salvo:{...attack.salvo,antimatterDamageReduced:true}}).missileFlash.damage,16);
 const ordinary=flashMissileReplayArgs({...attack,salvo:{...attack.salvo,weaponId:'class-s-missile-rack'}});assert.equal(ordinary.missileFlash.damage,20);
});

test('individual photon interception uses the modified margin and misses never require damage rolls',async()=>{
 const {flashMissileReplayArgs,photonFlashResult}=await import('../shared/ballistic-flash.mjs');
 const {ballisticInterception}=await import('../shared/ballistic-weapons.mjs');
 const salvo={id:'p',sourceId:'a',targetId:'flight',targetKind:'fighter-flight',mountId:'photon_aft',weaponId:'confederation-photon-torpedo',origin:{q:2,r:3}};
 const modifier=ballisticInterception([{gunId:'gun',base:-3}]).total;
 const attack={salvo,preview:{targetNumber:15+modifier,direction:'aft'},result:{hits:1,roll:10}};
 assert.equal(photonFlashResult(attack).x,2);
 assert.equal(flashMissileReplayArgs(attack).missileFlash.damage,14);
 assert.equal(photonFlashResult(attack).collateral,4);
 const blocked={...attack,result:{hits:0,roll:null,automaticallyIntercepted:true}};
 assert.equal(photonFlashResult(blocked),null);
 assert.equal(flashMissileReplayArgs(blocked).missileFlash.damage,0);
});
