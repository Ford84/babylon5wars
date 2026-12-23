import {isRepairLocked} from './repair-restoration.mjs';
// Kitchen Sink 7.3.8, pp65–66: independent C&C criticals and EW-time selection.
// No changes to legacy single-command ships or their saved effect records.
export const commandSystems=hull=>(hull?.scs?.systems??[]).filter(s=>s.kind==='command');
export const hasBackupCommand=hull=>commandSystems(hull).length>1;
export function availableCommandSystems(hull,trial){
 return commandSystems(hull).filter(s=>(trial.condition?.damage?.tracks?.[s.id]?.marked??0)<s.boxes&&!isRepairLocked(trial.condition,s.id)&&!trial.condition?.damage?.emMissileShutdown?.[s.id]);
}
export function currentCommandSystem(hull,trial){
 const available=availableCommandSystems(hull,trial);
 return available.find(s=>s.id===trial.activeCommandSystemId)?.id??available[0]?.id??null;
}
export function chooseCommandSystem(hull,trial,id){
 if(!hasBackupCommand(hull)){
  if(id!==undefined&&id!==null)throw new RangeError('This ship does not have a selectable backup C&C');
  return trial;
 }
 const available=availableCommandSystems(hull,trial);
 if(!available.length){
  if(id!==undefined&&id!==null)throw new RangeError('All command systems are destroyed');
  return {...trial,activeCommandSystemId:null};
 }
 const selected=id===undefined?currentCommandSystem(hull,trial):id;
 if(!available.some(s=>s.id===selected))throw new RangeError('Choose a surviving command system on this ship');
 return {...trial,activeCommandSystemId:selected};
}
const blank=()=>({sensorLoss:0,initiativeLoss:0,fireControlLoss:0,offensiveLimited:false});
export function commandEffects(hull,trial,turn){
 if(!hasBackupCommand(hull))return null;
 const id=currentCommandSystem(hull,trial);
 if(!id)return {...blank(),sensorLoss:2,initiativeLoss:2,fireControlLoss:1,offensiveLimited:true,disabled:true,majorPenalty:0,ewLock:null};
 const e=trial.condition?.effects?.commandSystems?.[id]??blank();
 return {...blank(),...e,disabled:e.disabledTurn===turn,majorPenalty:e.majorInitiativeTurn===turn?(e.majorInitiativeCount??1)*2:0,ewLock:e.ewLock?.turn===turn?e.ewLock:null};
}
export function applyCommandCritical(effects,id,total,turn,ewAllocation){
 effects.commandSystems??={};
 const e=effects.commandSystems[id]??=blank(),labels=[];
 const sensors=()=>{e.sensorLoss+=2;e.offensiveLimited=true;labels.push('Sensor Controls Damaged');};
 const major=()=>{e.initiativeLoss+=2;e.majorInitiativeCount=e.majorInitiativeTurn===turn+1?(e.majorInitiativeCount??1)+1:1;e.majorInitiativeTurn=turn+1;labels.push('Major Communications Disruption');};
 if(total<=8){e.ewLock={turn:turn+1,defensive:ewAllocation?.defensive||0,offensive:structuredClone(ewAllocation?.offensive||{}),elint:structuredClone(ewAllocation?.elint||{})};labels.push('EW Fixed Next Turn');}
 else if(total<=11){e.initiativeLoss++;labels.push('Initiative Reduced By 1');}
 else if(total<=14){e.fireControlLoss++;labels.push('Fire Control Reduced By 1');}
 else if(total<=17)sensors();
 else if(total<=20)major();
 else if(total<=23){sensors();major();}
 else{e.disabledTurn=turn+1;e.fireControlLoss++;sensors();major();labels.push('Systems Disabled Next Turn');}
 return labels;
}
