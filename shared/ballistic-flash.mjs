// Missile Flash uses the ordinary Flash damage replay, with a fixed warhead
// and the launch hex rather than the launching ship's post-movement position.
import {replayFlashAttack} from './flash-damage.mjs';
import {confederationPhotonDamage} from './confederation-torpedoes.mjs';
import {rollDice} from './dice.mjs';
// Use the saved post-interception roll for replay and public damage results.
export function photonFlashResult(a){
 if(a.salvo.weaponId!=='confederation-photon-torpedo'||!a.result.hits)return null;
 return confederationPhotonDamage({targetNumber:a.preview.targetNumber,roll:a.result.roll,hit:true},{antimatterDamageReduced:a.salvo.antimatterDamageReduced===true});
}
export function flashMissileReplayArgs(a){
 const s=a.salvo,origin=a.flashOrigin??(a.preview.origin?{q:a.preview.origin.q,r:a.preview.origin.r,sameHexPrevious:a.preview.origin.sameHexPrevious}:s.origin);
 const photon=s.weaponId==='confederation-photon-torpedo';
 const damage=photon?(photonFlashResult(a)?.damage??0):Math.max(0,20-(s.damageLoss??0));
 return {attack:{id:s.id,shipId:s.sourceId,targetId:s.targetId,mountId:s.mountId,hit:a.result.hits>0,breakdown:{shield:a.preview.shield}},incoming:a.preview.direction,missileFlash:{damage,origin,...(photon?{weaponId:s.weaponId,category:['ballistic','antimatter']}:{})}};
}
export function advanceFlashMissile(attack,units,states,turn,die,baseSectionLedger={}){
 const a=structuredClone(attack),s=a.salvo,journal=a.flashJournal??=[];
 if(!a.result.hits)return {attack:a,states,trace:[],exposures:[],complete:true,pending:null};
 for(let guard=0;guard<10000;guard++){
  const r=replayFlashAttack({units,states,...flashMissileReplayArgs(a),turn,journal,baseSectionLedger});
  if(r.complete)return {...r,attack:a};
  const p=r.pending;
  if(p.type==='location'){const [value]=rollDice(die,20,1,{actorId:p.actorId,unitId:s.sourceId,targetId:p.targetId,attackId:s.id,label:'Flash Missile Hit Location'});journal.push({type:p.type,targetId:p.targetId,value});continue;}
  return {...r,attack:a,pending:{attackId:s.id,hitIndex:journal.length,actorId:p.actorId,targetId:p.targetId,choiceType:'missileFlash',flashChoice:p.type,choices:p.choices}};
 }
 throw new RangeError('Flash missile replay limit exceeded');
}
