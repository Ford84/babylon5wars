import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {hullProfile} from '../shared/hull-registry.mjs';
import {initialVorchanDamage,applyVorchanStandardVolley} from '../shared/vorchan-damage.mjs';
import {criticalChecksForShip,newCondition,resolveShipCritical} from '../shared/ship-condition.mjs';
import {resolveUnreliableTurn} from '../shared/unreliable-systems.mjs';
import {initialisePreExistingDamage} from '../shared/pre-existing-damage.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
const id='centauri-optine-v3-2e-wcr',base=hullProfile(id),hull={...base,traits:['pre-existing-damage','weapon-misfirings','vulnerable-to-criticals']};
const exempt=new Set(['command','sensor','engine','reactor','hangar']);
const clone=x=>JSON.parse(JSON.stringify(x));
test('Optine parent tracks each roll once; six guarantees one even at armour six; exemptions and immutability',()=>{
 assert.ok(base);const damage=initialVorchanDamage(id),before=clone(damage),seen=[];
 const r=initialisePreExistingDamage(hull,damage,(n,ctx)=>{assert.equal(n,6);assert.equal(ctx.label,'Pre-Existing Damage');assert.equal(ctx.actorId,'p1');seen.push(ctx.systemId);return 6;},{actorId:'p1',unitId:'a'});
 assert.deepEqual(seen,base.scs.systems.filter(s=>!exempt.has(s.kind)).map(s=>s.id));
 assert.equal(new Set(seen).size,seen.length);assert.deepEqual(damage,before);
 assert.equal(r.damage.tracks.primary_structure.marked,1);
 for(const s of base.scs.systems){assert.equal(r.damage.tracks[s.id].marked,exempt.has(s.kind)?0:Math.max(1,6-s.armour),s.id);}
 assert.deepEqual(r.damage.criticalCandidates,[]);assert.deepEqual(r.damage.preExistingDamageRolls,r.rolls);
 const loaded=clone(r.damage);assert.equal(initialisePreExistingDamage(hull,loaded,()=>{throw Error('rerolled')}).damage,loaded);
 assert.equal(initialisePreExistingDamage(base,damage,()=>{throw Error('unnecessary roll')}).damage,damage);
});
test('setup uses ordinary standard armour and overflow into the owning structure',()=>{
 const damage=initialVorchanDamage(id);damage.tracks.weapon_1.marked=base.scs.systems.find(s=>s.id==='weapon_1').boxes-1;
 // Exercise cumulative armour loss without changing the source profile.
 damage.armourLoss={forward_structure:4};
 const r=initialisePreExistingDamage(hull,damage,(n,c)=>c.systemId==='weapon_1'?6:1);
 const event=r.rolls.find(x=>x.systemId==='weapon_1');
 assert.equal(event.trace[0].marked,1);assert.equal(event.trace[0].damageOut,2);
 assert.equal(event.trace[1].systemId,'forward_structure');assert.equal(event.trace[1].armour,1);assert.equal(event.trace[1].marked,1);
 assert.equal(r.damage.tracks.forward_structure.marked,1);assert.equal(r.damage.tracks.weapon_1.marked,base.scs.systems.find(s=>s.id==='weapon_1').boxes);
 assert.deepEqual(r.damage.criticalCandidates,[]);
});
test('section loss applies before turn one; no starting candidates but later hits include existing damage',()=>{
 const damage=initialVorchanDamage(id);damage.tracks.forward_structure.marked=base.scs.systems.find(s=>s.id==='forward_structure').boxes-1;
 const loss=initialisePreExistingDamage(hull,damage,(n,c)=>c.systemId==='forward_structure'?6:1).damage;
 assert.ok(loss.sectionsLost.includes('forward'));for(const s of base.scs.systems.filter(x=>x.section==='forward'))assert.equal(loss.tracks[s.id].marked,s.boxes);
 const start=initialisePreExistingDamage(hull,initialVorchanDamage(id),(n,c)=>c.systemId==='weapon_1'?5:1).damage;
 const trial={libraryId:id,condition:newCondition(id)};trial.condition.damage=start;
 assert.equal(start.tracks.weapon_1.marked,2);assert.deepEqual(criticalChecksForShip(trial,1),[]);
 const subsequent=applyVorchanStandardVolley({state:start,damage:4,incoming:'forward',linkedLocation:{section:'forward',token:'weapon_1',systemId:'weapon_1'}});
 trial.condition.damage=subsequent.state;assert.equal(trial.condition.damage.tracks.weapon_1.marked,3);
 const [check]=criticalChecksForShip(trial,1);assert.equal(check.systemId,'weapon_1');
 const result=resolveShipCritical(trial,1,check,10);assert.equal(result.result.modifierBreakdown.marked,3);
 // The real Optine has misfires, not a fluctuating weapon critical chart.
 assert.deepEqual(resolveUnreliableTurn(hull,trial,1,()=>{throw Error('unexpected extra critical')}).results,[]);
});
// Exercise the actual scenario setup route, without promoting a staged hull.
const real=new URL('../shared/pre-existing-damage.mjs',import.meta.url).href;
const parent=new URL('../shared/battle-initialisation.mjs',import.meta.url).href;
const shim='data:text/javascript,'+encodeURIComponent('import {initialisePreExistingDamage as init} from '+JSON.stringify(real)+';export const initialisePreExistingDamage=(h,d,die,c)=>init(c.unitId==="a"?{...h,traits:["pre-existing-damage"]}:h,d,die,c);');
const hook=registerHooks({resolve(specifier,context,next){if(context.parentURL===parent&&specifier==='./pre-existing-damage.mjs')return {url:shim,shortCircuit:true};return next(specifier,context);}});
let api;try{api=await import('../shared/automated-battle.mjs');}finally{hook.deregister();}
test('scenario setup journals damage once and publishes it through the actual battle view; no first-turn critical reroll',()=>{
 const rows=[{id:'a',owner_id:'p1',label:'Alpha',q:3,r:10,facing:0},{id:'b',owner_id:'p2',label:'Beta',q:6,r:7,facing:3}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}}));
 let calls=0,s=api.createBattle(rows,[{user_id:'p1'},{user_id:'p2'}],'standard',{initialDie:(n,c)=>{assert.equal(n,6);assert.equal(c.actorId,'p1');calls++;return 6;}});
 const a=s.ships[0].private_state.trial,receipt=a.condition.damage.preExistingDamageRolls;
 assert.equal(calls,receipt.length);assert.ok(calls>0);assert.equal(s.journal.filter(x=>x.type==='pre_existing_damage_initialised').length,1);
 assert.equal(s.ships[1].private_state.trial.condition.damage.preExistingDamageRolls,undefined);
 assert.deepEqual(api.battleView(s,'p2').ships[0].public_state.damage.tracks,a.condition.damage.tracks);
 assert.deepEqual(criticalChecksForShip(a,1),[]);
 const noDice=()=>{throw Error('unexpected dice')};
 for(const p of ['p1','p2'])s=api.executeBattle(clone(s),p,{type:'power'},noDice);
 s=api.executeBattle(s,'p1',{type:'initiative'},()=>1);s=api.executeBattle(s,'p2',{type:'initiative'},()=>20);
 for(const p of ['p1','p2'])s=api.executeBattle(s,p,{type:'ew'},noDice);
 for(const p of s.moveOrder)s=api.executeBattle(s,p,{type:'movement-done'},noDice);
 for(const p of ['p1','p2'])s=api.executeBattle(clone(s),p,{type:'fire',fire:{shots:[]}},noDice);
 assert.equal(s.turn,2);assert.deepEqual(s.ships[0].private_state.trial.condition.damage.preExistingDamageRolls,receipt);assert.equal(calls,receipt.length);
});
