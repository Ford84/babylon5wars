// Compendium PDF p91, Kitchen Sink §8.7.1 pp116–117.
// Pure staged calculations, no registry promotion or battle routing.
import {systemDamageCapacity,isStarbase} from './starbase-rules.mjs';
const int=n=>Number.isSafeInteger(n)&&n>=0;
export function massDriverTargetStatus({shooterSpeed,targetSpeed,targetHull,targetIsPlanet=false,totalDerelict=false}){
 if(!int(shooterSpeed)||!int(targetSpeed))throw new RangeError('Invalid Mass Driver speed');
 if(shooterSpeed!==0)return {allowed:false,reason:'Launching ship must be speed zero'};
 if(targetIsPlanet)return {allowed:false,reason:'Planetary bombardment requires separate scenario rules'};
 if(!targetHull||targetSpeed!==0||!(isStarbase(targetHull)||targetHull.class==='enormous'||totalDerelict===true))return {allowed:false,reason:'Target must be stationary base, enormous unit or total derelict'};
 return {allowed:true};
}
// Caller must choose the facing structure and run destruction reconciliation.
export function massDriverStructureDamage({hull,section,marked,damage}){
 if(!int(marked)||!int(damage))throw new RangeError('Invalid Mass Driver damage');
 const tracks=(hull?.scs?.systems??[]).filter(s=>s.kind==='structure'&&s.section===section);
 if(tracks.length!==1||!tracks[0].verified)throw new RangeError('Expected one verified facing structure track');
 const track=tracks[0],capacity=systemDamageCapacity(hull,track);
 if(marked>capacity)throw new RangeError('Invalid structure damage state');
 const applied=Math.min(damage,capacity-marked);
 return {systemId:track.id,marked:marked+applied,applied,armourPaid:0,discarded:damage-applied,destroyed:marked+applied===capacity};
}
