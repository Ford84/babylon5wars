import test from 'node:test';
import assert from 'node:assert/strict';
import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newCondition,effectiveCondition} from '../shared/ship-condition.mjs';
import {initialWeaponHistory,resolveVorchanShipFire} from '../shared/weapon-resolution.mjs';
import {initialiseChameleon} from '../shared/chameleon-sensors.mjs';
import {prepareCSSStandardTier,replayCSSStandardTier} from '../shared/chameleon-standard-tier.mjs';
import {coordinateCombat} from '../shared/battle-combat-phase.mjs';
import {buildCSSPrivatePreview,cssChoiceCommand,cssPublicEvents} from '../shared/chameleon-privacy.mjs';
import {executeWithDice,diceRequestView} from '../shared/battle-dice.mjs';
const real=hullProfile('centauri-centurion-v2-2e-sf');
const make=(id,owner,q,facing,h)=>({id,owner_id:owner,label:h.name,q,r:0,facing,speed:0,public_state:{libraryId:h.id,combatPoints:999},private_state:{trial:{libraryId:h.id,condition:newCondition(h.id),weaponReadiness:initialWeaponHistory(1,h.id),powerAllocation:{turn:1,deactivated:[]},ewAllocation:{turn:1,offensive:{},defensive:0}}}});
function setup(){
 const source=make('a','p1',0,1,LIB),target=make('b','p2',6,4,real),t=target.private_state.trial;
 const sensor=real.scs.systems.find(s=>s.kind==='sensor');
 t.chameleon=initialiseChameleon({...real,elint:true,chameleonSensors:{sensorSystemId:sensor.id}},LIB,newCondition(LIB.id).damage);
 source.private_state.trial.ewAllocation.offensive.b=2;
 const shot={shipId:'a',targetId:'b',mountId:'twin_nose_port',gun:1,role:'offensive',mode:'Standard',order:1};
 const s={turn:1,phase:'fire_resolution',status:'active',ships:[source,target],declarations:[{playerId:'p1',fire:{shots:[shot]}}],defences:[{playerId:'p1',defence:{assignments:[]},directions:{}},{playerId:'p2',defence:{assignments:[]},directions:{}}],locks:{p1:true,p2:true},choices:{},journal:[]};
 return s;
}
const id='a:twin_nose_port:1';
const marked=d=>Object.values(d.tracks).reduce((n,t)=>n+t.marked,0);
const options={lookup:hullProfile,condition:effectiveCondition,requiredActors:s=>s.pending?.length?['p2']:[]};
function hiddenRoll(s){
 const a=resolveVorchanShipFire({turn:1,ships:s.ships,declarations:s.declarations,defences:s.defences,rolls:[{attackId:id,roll:1}],terrainVerified:true,compareChameleon:true}).results[0];
 assert.equal(a.blockers.length,0,JSON.stringify(a.blockers));
 const roll=a.cssComparison.apparent.targetNumber+1;
 assert.ok(roll>=1&&roll<=20&&roll<=a.targetNumber);
 return roll;
}
const sequence=(values,seen=[])=>{let i=0;const die=(sides,context={})=>{const value=values[i++];assert.ok(Number.isInteger(value)&&value>=1&&value<=sides,'unexpected die '+sides+' #'+i+' = '+value);seen.push({sides,context,value});return value;};return die;};
test('hidden-only final shot resolves using private umpire fallback without public damage dice',()=>{
 const s=setup(),roll=hiddenRoll(s),seen=[];
 const tier=prepareCSSStandardTier(s,s.ships,sequence([roll,12,1,9],seen));
 assert.equal(tier.publicJournal[0].hit,false);
 assert.deepEqual(tier.publicJournal[0].damageDice,[]);
 assert.equal(tier.publicTape.length,1);
 assert.equal(seen.filter(x=>x.context.privateTo==='p2').length,3);
 assert.deepEqual(tier.privateJournal[id].damageDice,[9]);
 const r=replayCSSStandardTier(tier);
 assert.equal(r.complete,true,JSON.stringify(r.pending));
 assert.ok(marked(r.states.b)>0);assert.equal(marked(r.cssStates.b.apparentDamage),0);
 assert.equal(marked(s.ships[1].private_state.trial.condition.damage),0);
});
test('subsequent visible dice are reused before private fallback',()=>{
 const s=setup(),roll=hiddenRoll(s),seen=[];
 s.declarations[0].fire.shots.push({...s.declarations[0].fire.shots[0],gun:2,order:2});
 const tier=prepareCSSStandardTier(s,s.ships,sequence([roll,1,12,1,9],seen));
 assert.equal(seen.length,5);assert.equal(seen.filter(x=>x.context.privateTo).length,0);
 assert.deepEqual(tier.privateJournal[id].damageDice,[9]);
 assert.equal(tier.privateJournal[id].locationRoll,1);
 assert.equal(tier.privateJournal[id].primaryRoll,12);
 assert.equal(tier.publicJournal[1].hit,true);
});
test('coordinator commits both records, retains owner-only real result and emits apparent public fire',()=>{
 const s=setup(),roll=hiddenRoll(s);let ended=0;
 coordinateCombat(s,sequence([roll,12,1,9]),{attackShips:s=>s.ships,members:()=>['p1','p2'],endTurn:()=>{ended++;}});
 assert.equal(ended,1);assert.equal(s.cssShipTier,undefined);
 const t=s.ships[1].private_state.trial;
 assert.ok(marked(t.condition.damage)>0);assert.equal(marked(t.chameleon.apparentDamage),0);
 assert.equal(t.chameleon.revealed,false);
 assert.equal(t.chameleon.combatJournal[0].attack.hit,true);
 assert.equal(t.chameleon.combatJournal[0].attack.id,'css-1-1');
 const own=buildCSSPrivatePreview(s,'p2',options),enemy=buildCSSPrivatePreview(s,'p1',options);
 assert.equal(own.ships[1].public_state.libraryId,real.id);
 assert.equal(enemy.ships[1].public_state.libraryId,LIB.id);
 assert.equal(enemy.ships[1].private_state,undefined);
 assert.equal(enemy.ships[1].public_state.combatPoints,undefined);
 assert.equal(enemy.attacks[0].hit,false);assert.equal(enemy.attacks[0].id,'css-1-1');
 assert.equal(enemy.events.find(x=>x.type==='css_public_damage').outcomes.length,0);
 assert.equal(JSON.stringify(enemy).includes(real.id),false);
 assert.equal(JSON.stringify(enemy).includes('twin_nose_port'),true); // own ship may legitimately expose its own mount
 assert.equal(JSON.stringify(enemy.events).includes('twin_nose_port'),false);
 assert.equal(s.ships[0].private_state.trial.weaponReadiness.twin_nose_port[1].lastFiredTurn,1);
});
test('only the defender can submit an apparent system choice via an opaque attack ID',()=>{
 const s=setup(),seen=[];
 const tier=prepareCSSStandardTier(s,s.ships,sequence([1,6,1,9],seen));
 s.cssShipTier=tier;
 const r=replayCSSStandardTier(tier);
 assert.equal(r.complete,false);assert.equal(r.pending[0].privateCSS,undefined);
 s.pending=r.pending.map(x=>({...x,targetId:'b'}));
 const own=buildCSSPrivatePreview(s,'p2',options),enemy=buildCSSPrivatePreview(s,'p1',options);
 assert.equal(enemy.damageChoice,null);
 assert.equal(own.damageChoice.attackId,'css-1-1');
 const command={type:'damage-choice',attackId:own.damageChoice.attackId,value:own.damageChoice.choices[0]};
 assert.throws(()=>cssChoiceCommand(s,'p1',command));assert.throws(()=>cssChoiceCommand(s,'p2',{...command,attackId:id}));
 const internal=cssChoiceCommand(s,'p2',command);
 assert.equal(internal.attackId,id);
 const done=replayCSSStandardTier(tier,{[id]:{systemChoice:internal.value}});
 assert.equal(done.complete,true,JSON.stringify(done.pending));
});
test('private dice replay deterministically without public request, journal entry or serial gap',()=>{
 const initial={turn:1,phase:'fire_resolution',interactiveDice:true,combatFlow:'guided',journal:[]};
 const run=(s,actor,command,die)=>{
  const hidden=die.roll(10,1,{privateTo:'p2',label:'secret'})[0];
  const publicRoll=die.roll(20,1,{actorId:'p1',label:'visible'})[0];
  return {...s,hidden,publicRoll,journal:[]};
 };
 const random=sequence([8,12]);
 let s=executeWithDice(initial,'p1',{type:'resolve'},random,run);
 assert.equal(s.diceSerial,1);assert.equal(s.diceRequest.id,'1');
 assert.equal(s.diceRequest.label,'visible');assert.equal(s.diceTransaction.rolls[0].values[0],8);
 assert.equal(JSON.stringify(diceRequestView(s)).includes('secret'),false);
 assert.equal(JSON.stringify(s.journal).includes('secret'),false);
 s=executeWithDice(s,'p1',{type:'dice-roll',requestId:'1'},random,run);
 s=executeWithDice(s,'p1',{type:'dice-ok',requestId:'1'},random,run);
 assert.equal(s.hidden,8);assert.equal(s.publicRoll,12);assert.equal(s.diceSerial,1);assert.equal(s.diceTransaction,null);
});
test('public journal drops unreviewed event types and strips extra nested payloads',()=>{
 const events=cssPublicEvents([{turn:1,phase:'power',type:'power_committed',allocation:{secret:true}},{turn:1,phase:'initiative',type:'initiative_rolled',bonus:12},{turn:1,phase:'fire_resolution',type:'css_public_fire',attacks:[{id:'css-1-1',shipId:'a',targetId:'b',weaponId:'twin-array',hit:false,cssComparison:{secret:true}}]}]);
 assert.equal(events.length,1);
 assert.equal(JSON.stringify(events).includes('secret'),false);
});
test('restricted standard coordinator rejects specialist modes before generating dice',()=>{
 const s=setup();s.declarations[0].fire.shots[0].mode='Flash';
 assert.throws(()=>prepareCSSStandardTier(s,s.ships,()=>{throw Error('unexpected die');}),/specialist-fire/);
});

import {newSentriFlight} from '../shared/centauri-combat-data.mjs';
import {shuttleCombatUnit,SHUTTLE} from '../shared/small-craft-state.mjs';
function mixedCraft(kind){
 const s=setup();s.operations=true;
 const common={id:'craft',owner_id:'p2',carrierId:'b',label:'Craft',q:2,r:0,facing:4,speed:0,status:'deployed'};
 if(kind==='fighter-flight'){s.fighterFlights=[{...newSentriFlight(),...common,kind}];s.shuttles=[];}
 else{s.fighterFlights=[];s.shuttles=[{...common,kind:'shuttle',damage:0,stats:SHUTTLE}];}
 s.declarations[0].fire.shots.push({...s.declarations[0].fire.shots[0],gun:2,targetId:'craft',order:2});
 const units=()=>[...s.ships,...s.fighterFlights,...s.shuttles.map(shuttleCombatUnit)];
 return {s,units};
}
for(const kind of ['fighter-flight','shuttle'])test('CSS mixed simultaneous Standard ship fire commits '+kind+' damage and hides the real hull',()=>{
 const {s,units}=mixedCraft(kind);const seen=[];
 const die=(sides,context={})=>{const value=sides===20?1:sides;seen.push({sides,context,value});return value;};
 const ctx={attackShips:units,members:()=>['p1','p2'],endTurn:()=>{}};
 coordinateCombat(s,die,ctx);
 for(let i=0;s.pending?.length&&i<10;i++){
  const p=s.pending[0],v=buildCSSPrivatePreview(s,'p2',options).damageChoice;
  assert.ok(v);assert.equal(buildCSSPrivatePreview(s,'p1',options).damageChoice,null);
  const c=cssChoiceCommand(s,'p2',{type:'damage-choice',attackId:v.attackId,value:v.choices[0]});
  const key={system:'systemChoice',hitChart:'sideChoice',incoming:'incoming',fighterSlot:'fighterSlot'}[p.type];
  assert.ok(key);s.choices[c.attackId]={...s.choices[c.attackId],[key]:c.value};coordinateCombat(s,die,ctx);
 }
 assert.equal(s.cssShipTier,undefined);
 assert.ok(s.journal.some(e=>e.type==='css_public_damage'));
 if(kind==='fighter-flight')assert.ok(s.fighterFlights[0].fighters.some(f=>f.damage>0&&f.lastDamagedTurn===1));
 else assert.ok(s.shuttles[0].damage>0);
 assert.ok(!JSON.stringify(buildCSSPrivatePreview(s,'p1',options)).includes(real.id));
 const outcome=s.journal.find(e=>e.type==='css_public_damage').outcomes.find(o=>o.targetId==='craft');
 assert.ok(outcome?.trace.length);
 if(kind==='fighter-flight')assert.ok(Number.isInteger(outcome.trace[0].slot));
 assert.equal(seen.filter(x=>x.context.targetId==='craft'&&x.sides===20).length,1);
});
test('CSS small-craft specialist modes fail before dice are generated',()=>{
 const {s,units}=mixedCraft('fighter-flight');s.declarations[0].fire.shots[1].mode='Pulse';
 assert.throws(()=>prepareCSSStandardTier(s,units(),()=>{throw Error('unexpected die');}),/specialist fire against small craft/);
});

test('CSS coordinator executes a source-reviewed Sho\'Kos Burst Beam without conventional damage dice',()=>{
 const s=setup(),h=hullProfile('narn-shokos-v2-2e-sf'),source=make('a','p1',0,1,h),t=source.private_state.trial;
 for(const guns of Object.values(t.weaponReadiness))for(const gun of Object.values(guns)){gun.lastFiredTurn=0;gun.lastActivatedTurn=0;}
 t.ewAllocation.offensive.b=6;s.ships[0]=source;
 s.declarations[0].fire.shots=[{shipId:'a',targetId:'b',mountId:'w_02',gun:1,role:'offensive',mode:'Special',order:1}];
 const seen=[],die=(sides,context={})=>{assert.equal(sides,20);seen.push(context);return seen.length===1?1:15;};
 let ended=0;coordinateCombat(s,die,{attackShips:s=>s.ships,members:()=>['p1','p2'],endTurn:()=>{ended++;}});
 assert.equal(ended,1);
 const realTrial=s.ships[1].private_state.trial,view=buildCSSPrivatePreview(s,'p1',options);
 assert.equal(marked(realTrial.condition.damage),0);assert.equal(marked(realTrial.chameleon.apparentDamage),0);
 assert.ok(realTrial.chameleon.apparentDamage.burstBeam);
 const o=view.events.find(e=>e.type==='css_public_damage').outcomes[0];assert.equal(o.weaponId,'burst-beam');assert.ok(o.kind);
 assert.ok(!JSON.stringify(view).includes(real.id));
 assert.ok(realTrial.chameleon.combatJournal[0].dice.burstJournal.length);
 const publicBurst=view.events.find(e=>e.type==='css_public_burst_journal');assert.equal(publicBurst.attacks[0].attackId,'css-1-1');assert.ok(publicBurst.attacks[0].entries.length);assert.equal(publicBurst.attacks[0].entries.every(x=>Object.keys(x).length===2),true);
});

test('hidden-only Burst Beam journals never announce damage or private location choices',()=>{
 const s=setup(),h=hullProfile('narn-shokos-v2-2e-sf'),source=make('a','p1',0,1,h),t=source.private_state.trial;
 for(const guns of Object.values(t.weaponReadiness))for(const gun of Object.values(guns)){gun.lastFiredTurn=0;gun.lastActivatedTurn=0;}
 t.ewAllocation.offensive.b=6;s.ships[0]=source;
 const a={shipId:'a',targetId:'b',mountId:'w_02',gun:1,role:'offensive',mode:'Special',order:1};s.declarations[0].fire.shots=[a];
 const pair=resolveVorchanShipFire({turn:1,ships:s.ships,declarations:s.declarations,defences:s.defences,rolls:[{attackId:'a:w_02:1',roll:1}],terrainVerified:true,compareChameleon:true}).results[0].cssComparison;
 assert.ok(pair);const roll=pair.apparent.targetNumber+1;assert.ok(roll<=pair.actual.targetNumber&&roll>=1&&roll<=20);
 const seen=[],die=(sides,context={})=>{assert.equal(sides,20);seen.push(context);return seen.length===1?roll:15;};
 coordinateCombat(s,die,{attackShips:s=>s.ships,members:()=>['p1','p2'],endTurn:()=>{}});
 const actual=s.ships[1].private_state.trial,enemy=buildCSSPrivatePreview(s,'p1',options),own=buildCSSPrivatePreview(s,'p2',options);
 assert.ok(actual.condition.damage.burstBeam);assert.equal(actual.chameleon.apparentDamage.burstBeam,undefined);
 assert.equal(enemy.attacks[0].hit,false);assert.equal(enemy.events.find(e=>e.type==='css_public_damage').outcomes.length,0);
 assert.equal(enemy.events.some(e=>e.type==='css_public_burst_journal'),false);
 assert.ok(seen.slice(1).every(c=>c.privateTo==='p2'));
 assert.ok(own.ships[1].private_state.trial.chameleon.combatJournal[0].dice.burstJournal.length);
 assert.ok(!JSON.stringify(enemy).includes(real.id));
});

test('public Burst Beam defender choice is owner-only, survives save and never rerolls the apparent location',()=>{
 const s=setup(),h=hullProfile('narn-shokos-v2-2e-sf'),source=make('a','p1',0,1,h),t=source.private_state.trial;
 for(const guns of Object.values(t.weaponReadiness))for(const gun of Object.values(guns)){gun.lastFiredTurn=0;gun.lastActivatedTurn=0;}
 t.ewAllocation.offensive.b=6;s.ships[0]=source;
 s.declarations[0].fire.shots=[{shipId:'a',targetId:'b',mountId:'w_02',gun:1,role:'offensive',mode:'Special',order:1}];
 const seen=[],die=(sides,context={})=>{assert.equal(sides,20);seen.push(context);return seen.length===1?1:6;};
 coordinateCombat(s,die,{attackShips:s=>s.ships,members:()=>['p1','p2'],endTurn:()=>{}});
 assert.equal(s.pending[0]?.type,'burstChoice',JSON.stringify(s.pending));
 const saved=JSON.parse(JSON.stringify(s)),p=buildCSSPrivatePreview(saved,'p2',options).damageChoice;
 assert.ok(p.choices.length>1);assert.equal(buildCSSPrivatePreview(saved,'p1',options).damageChoice,null);
 assert.throws(()=>cssChoiceCommand(saved,'p1',{type:'damage-choice',attackId:p.attackId,value:p.choices[0]}));
 const c=cssChoiceCommand(saved,'p2',{type:'damage-choice',attackId:p.attackId,value:p.choices[0]});
 saved.choices[c.attackId]={burstChoices:{[saved.pending[0].index]:c.value}};
 coordinateCombat(saved,die,{attackShips:s=>s.ships,members:()=>['p1','p2'],endTurn:()=>{}});
 assert.equal(saved.cssShipTier,undefined);
 assert.equal(seen.filter(c=>c.label==='Burst Beam Hit Location').length,1);
 const journal=buildCSSPrivatePreview(saved,'p1',options).events.find(e=>e.type==='css_public_burst_journal');
 assert.ok(journal.attacks[0].entries.some(e=>e.kind==='system'&&e.value===p.choices[0]));
});

import {applyBattleElectroPulseDropouts} from '../shared/electro-pulse-resolution.mjs';
for(const kind of ['fighter-flight','shuttle'])test('CSS EP gun '+kind+' resolves zero damage and delays dropout until end of turn',()=>{
 const {s,units}=mixedCraft(kind),h=hullProfile('minbari-sharlin-v3-2e-sf'),source=make('a','p1',0,1,h),t=source.private_state.trial;
 for(const guns of Object.values(t.weaponReadiness))for(const gun of Object.values(guns)){gun.lastFiredTurn=-2;gun.lastActivatedTurn=-2;}
 t.ewAllocation.offensive[kind==='shuttle'?'b-shuttle-flight':'craft']=6;s.ships[0]=source;
 s.declarations[0].fire.shots=[{shipId:'a',targetId:'craft',mountId:'ep_25',gun:1,role:'offensive',mode:'Special',order:1}];
 const seen=[],die=(sides,context={})=>{seen.push(sides);return 1;},ctx={attackShips:units,members:()=>['p1','p2'],endTurn:()=>{}};
 coordinateCombat(s,die,ctx);
 if(kind==='fighter-flight'){
  assert.equal(s.pending[0]?.type,'epSlot');
  const p=buildCSSPrivatePreview(s,'p1',options).damageChoice;
  assert.ok(p);assert.equal(buildCSSPrivatePreview(s,'p2',options).damageChoice,null);
  const c=cssChoiceCommand(s,'p1',{type:'damage-choice',attackId:p.attackId,value:p.choices[0]});
  s.choices[c.attackId]={epSlot:c.value};coordinateCombat(s,die,ctx);
 }
 assert.equal(s.cssShipTier,undefined);
 assert.deepEqual(seen,[20]);
 assert.equal(s.electroPulseDropouts.effects.length,1);
 const o=buildCSSPrivatePreview(s,'p1',options).events.find(e=>e.type==='css_public_damage').outcomes[0];
 assert.equal(o.weaponId,'electro-pulse-gun');assert.equal(o.damage,0);assert.equal(o.effect,true);
 assert.equal((kind==='fighter-flight'?s.fighterFlights[0]:s.shuttles[0]).status,'deployed');
 applyBattleElectroPulseDropouts(s,()=>{});
 if(kind==='fighter-flight')assert.ok(s.fighterFlights[0].fighters.some(f=>f.droppedOut));
 else assert.equal(s.shuttles[0].status,'dropped-out');
});

import {assertCSSFlashRecipients,resolveCSSFlash} from '../shared/chameleon-flash-journal.mjs';
import magGun from '../shared/weapons/mag-gun.mjs';
function flashFixture(){
 const s=setup(),source=s.ships[0],target=s.ships[1];
 const shot={id:'flash-test',shipId:'a',targetId:'b',mountId:'twin_nose_port',mode:'Flash',roll:1,targetNumber:12,hit:true,breakdown:{}};
 const states=Object.fromEntries(s.ships.map(u=>[u.id,u.private_state.trial.condition.damage]));
 const journal={damageDice:Array(8).fill(1)},progress={public:[],private:{}},choices={};let rolls=0;
 const args={ships:s.ships,states,cssStates:{},shot,weapon:magGun,turn:1,publicJournal:journal,privateJournal:journal,incoming:'forward',choices,progress,publicDie:()=>{rolls++;return 1;},privateDie:()=>1};
 const run=()=>{let result=resolveCSSFlash(args);for(let i=0;result.publicPending&&i<30;i++){const p=result.publicPending;choices[p.index]=p.choices[0];result=resolveCSSFlash(args);}assert.ok(!result.publicPending);return result;};
 return {s,source,target,shot,states,args,run,rolls:()=>rolls};
}
test('Flash direct apparent-only hit does not mark the real CSS record',()=>{
 const f=flashFixture(),shown={...f.shot,hit:true},actual={...f.shot,hit:false,targetNumber:0};
 f.args.shot={...actual,cssComparison:{apparent:shown,actual,apparentHit:true,actualHit:false}};
 const result=f.run();assert.ok(marked(result.cssStates.b.apparentDamage)>0);assert.equal(marked(result.states.b),0);
 assert.equal(result.privateOutcomes.length,0);assert.ok(result.publicOutcomes[0].trace.length);
 const rolls=f.rolls();f.run();assert.equal(f.rolls(),rolls);
});
test('Flash ordinary target and disguised collateral use separate real and apparent systems',()=>{
 const f=flashFixture(),ordinary=make('c','p2',f.target.q,4,LIB);
 f.args.ships=[...f.s.ships,ordinary];f.args.states={...f.states,c:ordinary.private_state.trial.condition.damage};f.args.shot={...f.shot,targetId:'c'};
 const result=f.run();assert.ok(marked(result.states.c)>0);assert.ok(marked(result.states.b)>0);assert.ok(marked(result.cssStates.b.apparentDamage)>0);
 assert.equal(result.publicOutcomes.length,2);assert.equal(result.privateOutcomes.length,1);assert.equal(result.privateOutcomes[0].targetId,'b');
 assert.ok(result.privateOutcomes[0].trace.every(x=>x.targetId==='b'));assert.equal(marked(f.states.b),0);
 assert.throws(()=>assertCSSFlashRecipients(f.args.ships,f.shot),/ordinary collateral/);
});
test('Flash hidden-only hit has no visible dice or apparent damage',()=>{
 const f=flashFixture(),shown={...f.shot,hit:false,targetNumber:0};
 f.args.shot={...f.shot,cssComparison:{apparent:shown,actual:f.shot,apparentHit:false,actualHit:true}};
 const result=f.run();assert.equal(f.rolls(),0);assert.equal(result.publicOutcomes.length,0);assert.equal(result.cssStates.b,undefined);assert.ok(marked(result.states.b)>0);
});

test('CSS simultaneous tier uses registered Bin\'Tak Mag Gun against both signatures without standard location dice',()=>{
 const s=setup(),h=hullProfile('narn-bintak-v2-2e-sf'),source=make('a','p1',0,1,h),t=source.private_state.trial;
 for(const guns of Object.values(t.weaponReadiness))for(const gun of Object.values(guns)){gun.lastFiredTurn=-3;gun.lastActivatedTurn=-3;}
 t.ewAllocation.offensive.b=6;s.ships[0]=source;
 s.declarations[0].fire.shots=[{shipId:'a',targetId:'b',mountId:'w_01',gun:1,role:'offensive',mode:'Flash',order:1}];
 const seen=[],die=(sides,context={})=>{seen.push({sides,...context});return sides===20&&context.label==='Flash Hit Location'?12:sides===20&&context.label==='Private CSS Flash Location'?12:1;};
 const ctx={attackShips:s=>s.ships,members:()=>['p1','p2'],endTurn:()=>{}};
 coordinateCombat(s,die,ctx);
 for(let i=0;s.pending?.length&&i<30;i++){
  const p=s.pending[0],v=buildCSSPrivatePreview(s,p.actorId??'p2',options).damageChoice;
  assert.equal(p.type,'flashChoice');assert.ok(v);
  const c=cssChoiceCommand(s,p.actorId??'p2',{type:'damage-choice',attackId:v.attackId,value:v.choices[0]});
  (s.choices[c.attackId]??={}).flashChoices={...s.choices[c.attackId].flashChoices,[p.index]:c.value};coordinateCombat(s,die,ctx);
 }
 assert.equal(s.cssShipTier,undefined);
 const target=s.ships[1].private_state.trial;
 assert.ok(marked(target.condition.damage)>0);assert.ok(marked(target.chameleon.apparentDamage)>0);
 assert.equal(seen.filter(x=>x.sides===10).length,8);
 assert.equal(seen.filter(x=>x.sides===20&&x.label==='Weapon Damage').length,0);
 const view=buildCSSPrivatePreview(s,'p1',options),o=view.events.find(e=>e.type==='css_public_damage').outcomes;
 assert.equal(o[0].flash,true);assert.ok(o[0].trace.length);
 assert.ok(!JSON.stringify(view).includes(real.id));
 assert.ok(target.chameleon.combatJournal.some(x=>x.dice?.flashJournal?.length));
});

import {privatePhaseActor,privatePhaseView,queuePrivatePhase,completePrivatePhase} from '../shared/battle-private-phases.mjs';
import {completeCSSPrivateDamage} from '../shared/chameleon-private-phase.mjs';
import {requiredActors} from '../shared/automated-battle.mjs';
test('generic private phase is durable, invisible to other viewers and cannot be skipped or forged',()=>{
 const s={turn:3,phase:'fire_resolution',status:'active',locks:{p1:true,p2:true},journal:[]};
 queuePrivatePhase(s,{actorId:'p2',kind:'test',choices:['one','two'],context:{private:'server-only'}});
 const saved=JSON.parse(JSON.stringify(s)),task=privatePhaseView(saved,'p2');
 assert.equal(saved.phase,'fire_resolution');assert.deepEqual(saved.locks,{p1:true,p2:true});
 assert.equal(privatePhaseView(saved,'p1'),null);assert.equal(privatePhaseActor(saved),'p2');
 assert.deepEqual(Object.keys(task),['id','kind','choices']);assert.deepEqual(saved.journal,[]);
 const c={type:'private-phase-complete',taskId:task.id,value:'one'};
 for(const [actor,cmd] of [['p1',c],['p2',{...c,taskId:'stale'}],['p2',{...c,value:'fake'}],['p2',{...c,context:{}}]])assert.throws(()=>completePrivatePhase(saved,actor,cmd));
 assert.equal(completePrivatePhase(saved,'p2',c).value,'one');
 assert.equal(privatePhaseActor(saved),null);assert.equal(saved.phase,'fire_resolution');assert.deepEqual(saved.journal,[]);
 assert.throws(()=>completePrivatePhase(saved,'p2',c));
});
test('actual hidden-only choice holds fire resolution without a public hit or secret-step journal',()=>{
 // Find an actual source hit-chart choice (not a manufactured pending result).
 let selected;
 for(let location=1;location<=20&&!selected;location++){
  const s=setup(),roll=hiddenRoll(s),values=[roll,location,6,9];
  const tier=prepareCSSStandardTier(s,s.ships,sequence(values));
  const r=replayCSSStandardTier(tier,{},null,{interactivePrivate:true});
  if(r.pending[0]?.privateCSS)selected={s,values};
 }
 assert.ok(selected,'Expected a real defender choice in the reviewed hit charts');
 let {s,values}=selected;s.cssInteractiveResearch=1;
 let ended=0;const ctx={attackShips:x=>x.ships,members:()=>['p1','p2'],endTurn:()=>{ended++;}};
 coordinateCombat(s,sequence(values),ctx);
 assert.equal(s.phase,'fire_resolution');assert.equal(ended,0);assert.deepEqual(s.pending,[]);
 assert.deepEqual(requiredActors(s),['p2']);
 const opponent=buildCSSPrivatePreview(s,'p1',{...options,requiredActors});
 assert.equal(opponent.needsAction,false);assert.equal(opponent.damageChoice,null);
 assert.equal(opponent.attacks[0].hit,false);assert.equal(opponent.privatePhase,undefined);
 assert.ok(!JSON.stringify(opponent).includes(real.id));
 s=JSON.parse(JSON.stringify(s));
 for(let i=0;privatePhaseActor(s)&&i<10;i++){
  const task=privatePhaseView(s,'p2'),cmd={type:'private-phase-complete',taskId:task.id,value:task.choices[0]};
  assert.equal(privatePhaseView(s,'p1'),null);assert.throws(()=>completeCSSPrivateDamage(s,'p1',cmd));
  completeCSSPrivateDamage(s,'p2',cmd);
  coordinateCombat(s,()=>{throw Error('Private replay must reuse the stored dice');},ctx);
 }
 assert.equal(ended,1);assert.equal(s.privatePhaseTask,undefined);
 const t=s.ships[1].private_state.trial;
 assert.ok(marked(t.condition.damage)>0);assert.equal(marked(t.chameleon.apparentDamage),0);
 assert.ok(!cssPublicEvents(s.journal).some(e=>e.type.includes('private')));
});
