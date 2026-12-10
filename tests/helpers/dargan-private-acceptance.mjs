import assert from 'node:assert/strict';
import {getBuiltinShip} from '../../shared/ship-catalog.mjs';
import {prepareCSSPrivateStart} from '../../worker/chameleon-admission.mjs';
import {newVorchanTrialState} from '../../shared/vorchan-trial-library.mjs';
import {cssResearchView,executeCSSResearchCommand} from '../../shared/chameleon-interactive-research.mjs';
import {requiredActors} from '../../shared/automated-battle.mjs';
import {cssPublicEvents} from '../../shared/chameleon-privacy.mjs';
const trial=u=>u.private_state.trial,marked=d=>Object.values(d.tracks).reduce((n,t)=>n+t.marked,0);
export function assertDarganPrivateAcceptance(hullId='centauri-dargan-v2-2e-sf'){
 const apparent='centauri-vorchan-v3-2e-sf',members=[{user_id:'p1',role:'host'},{user_id:'p2',role:'player'}];
 const game={id:'g',status:'setup',turn:1,revision:1,host_id:'p1',private_fleets:1,mode:'multiplayer',map_preset:'standard',map_environment:'normal-space',terrain_type:'clear-space',terrain_hazards:[]};
 const row=(id,ownerId,libraryId,q,r,facing,disguise)=>({id,game_id:'g',owner_id:ownerId,label:getBuiltinShip(libraryId).name,q,r,facing,speed:0,public_state_json:'{}',private_state_json:JSON.stringify({trial:{...newVorchanTrialState(id,ownerId,q,r,facing),libraryId,shipDataRevision:getBuiltinShip(libraryId).dataRevision,fighterFlights:{},...(disguise?{chameleonDisguiseHullId:disguise,chameleonDefenderPreferences:['sensors']}:{})}})});
 let s=prepareCSSPrivateStart({rows:[row('a','p1',apparent,3,14,0),row('b','p2',hullId,9,8,3,apparent)],members,game,body:{expectedRevision:1},actorId:'p1'});
 let shots=0,steps=0,initiative=0;
 const events=[],phases=new Set(),die=(sides,context={})=>/Initiative/i.test(context.label??'')?++initiative:sides===20?1:sides;
 for(;s.turn===1&&s.status==='active'&&steps<100;steps++){
  const p=requiredActors(s)[0],view=cssResearchView(s,p),ship=s.ships.find(x=>x.owner_id===p);
  const enemy=cssResearchView(s,'p1'),owner=cssResearchView(s,'p2');
  assert.ok(!JSON.stringify(enemy).includes(hullId));assert.equal(enemy.ships.find(x=>x.id==='b').private_state,undefined);
  assert.equal(owner.ships.find(x=>x.id==='b').private_state.trial.libraryId,hullId);
  phases.add(s.phase);let cmd;
  if(view.privatePhase)cmd={type:'private-phase-complete',taskId:view.privatePhase.id,value:view.privatePhase.choices[0]};
  else if(view.damageChoice)cmd={type:'damage-choice',attackId:view.damageChoice.attackId,value:view.damageChoice.choices[0]};
  else switch(s.phase){
   case 'power':cmd={type:'power',shipId:ship.id};break;
   case 'initiative':cmd={type:'initiative',unitId:ship.id};break;
   case 'ew_commit':cmd={type:'ew',shipId:ship.id,offensive:p==='p1'?{b:8}:{}};break;
   case 'jump_formation':cmd={type:'jump',shipId:ship.id,open:false};break;
   case 'movement':cmd={type:'movement-done'};break;
   case 'fire_commit':{const fire=p==='p1'?[{shipId:'a',targetId:'b',mountId:'twin_nose_port',gun:1,role:'offensive',mode:'Standard',order:1}]:[];shots+=fire.length;cmd={type:'fire',shipId:ship.id,fire:{shots:fire}};break;}
   case 'fire_resolution':{const d=view.researchDefence;cmd={type:'defence',assignments:[],directions:Object.fromEntries(d.directions.map(x=>[x.id,x.choices[0]])),shieldChoices:Object.fromEntries(d.shieldChoices.map(x=>[x.id,x.choices[0].id]))};break;}
   case 'vortex_closure':cmd={type:'vortex',shipId:ship.id,maintain:false};break;
   case 'hangar':cmd={type:'hangar',shipId:ship.id};break;
   default:assert.fail('Unexpected private phase '+s.phase);
  }
  s=executeCSSResearchCommand(JSON.parse(JSON.stringify(s)),p,cmd,die);events.push(...cssPublicEvents(s.journal));
 }
 assert.equal(s.turn,2);assert.equal(shots,1);assert.ok(steps<100);assert.ok(events.some(x=>x.type==='css_public_damage'));
 const t=trial(s.ships.find(x=>x.id==='b'));assert.ok(marked(t.condition.damage)>0);assert.ok(marked(t.chameleon.apparentDamage)>0);assert.equal(t.chameleon.revealed,false);
 const before=cssResearchView(s,'p1');assert.equal(before.ships.find(x=>x.id==='b').public_state.libraryId,apparent);
 s=executeCSSResearchCommand(s,'p2',{type:'power',shipId:'b',deactivated:['sensors']},die);
 const after=cssResearchView(s,'p1').ships.find(x=>x.id==='b');assert.equal(after.public_state.libraryId,hullId);assert.equal(after.private_state,undefined);assert.deepEqual(after.public_state.damage,trial(s.ships.find(x=>x.id==='b')).condition.damage);
 return {turn:s.turn,steps,shots,phases:[...phases],result:'complete private automatic turn and real revelation'};
}
