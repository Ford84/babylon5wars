import {isStarbase} from './starbase-rules.mjs';
// 2E Rules Compendium PDF p15, Multiple Sensors and Buying Extra EW.
import {extraEWCost} from './preturn.mjs';
export const isOracleGamma=hull=>[hull?.id,hull?.historicalRefitOf].includes('earth-oracle-v2-2e-sf');
export const hasMultipleSensors=hull=>!isStarbase(hull)&&(hull?.scs?.systems??[]).filter(s=>s.kind==='sensor').length>1;
export function sensorArrayStates(hull,trial,{destroyedSystems=[],deactivated=[],crewBonus=0}={}){
 const arrays=(hull?.scs?.systems??[]).filter(s=>s.kind==='sensor');
 const dead=new Set(destroyedSystems),off=new Set(deactivated);
 // Crew increases the hull rating once, not once per array. Attach to the
 // strongest printed array, with stable ID tie-breaking.
 const chief=[...arrays].sort((a,b)=>(b.sensorStrength??b.iconValue)-(a.sensorStrength??a.iconValue)||a.id.localeCompare(b.id))[0]?.id;
 return arrays.map(s=>{
  const original=(s.sensorStrength??s.iconValue)+(s.id===chief&&!isOracleGamma(hull)?crewBonus:0);
  const loss=trial?.condition?.effects?.sensorArrayLoss?.[s.id]??0;
  return {id:s.id,original,current:original-loss,loss,active:!dead.has(s.id)&&!off.has(s.id)&&!(isOracleGamma(hull)&&s.id==='sensors_forward'&&dead.has('forward_structure'))};
 });
}
export function strongestSensor(arrays){
 return arrays.filter(s=>s.active).sort((a,b)=>b.current-a.current||a.original-b.original||a.id.localeCompare(b.id))[0]??null;
}
export function boostableSensor(hull,arrays){return isOracleGamma(hull)?arrays.find(s=>s.id==='sensors'&&s.active)??null:strongestSensor(arrays);}
export function sensorBoostPlan(hull,trial,{destroyedSystems=[],deactivated=[],crewBonus=0,points=0}={}){
 if(!hasMultipleSensors(hull))return {power:extraEWCost(hull.sensorStrength+crewBonus,points),arrayId:null};
 const chosen=boostableSensor(hull,sensorArrayStates(hull,trial,{destroyedSystems,deactivated,crewBonus}));
 if(points&&!chosen)throw new RangeError('Inactive sensors cannot purchase EW');
 return {power:points?extraEWCost(chosen.original,points):0,arrayId:chosen?.id??null};
}
export function sensorPool(arrays,globalLoss=0,{boostId=null,points=0}={}){
 return Math.max(0,arrays.reduce((n,s)=>n+(s.active?Math.max(0,s.current+(s.id===boostId?points:0)):0),0)-globalLoss);
}
export function purchasedUsableEW(condition,allocation){
 if(condition.shadowCloud?.consecutive>0)return 0;
 if(!condition.sensorArrays)return condition.sensorStrength>0?(allocation?.extraEW??0):0;
 if(condition.commandDisabled||condition.powerOff)return 0;
 const points=allocation?.extraEW??0,id=allocation?.sensorBoostId;
 return Math.max(0,sensorPool(condition.sensorArrays,condition.sensorGlobalLoss,{boostId:id,points})-condition.sensorStrength);
}
