// Hull-specific compulsory DEW, independent of faction and controller.
// Critical loss must be supplied separately from temporary output modifiers.
export const BLOCKADE_RUNNER_DEW=Object.freeze({minimum:4,criticalLossPerReduction:2});
export function minimumDefensiveEW(config,{available=0,sensorCriticalLoss=0,ewProhibited=false}={}){
 if(!config)return 0;
 const {minimum,criticalLossPerReduction}=config;
 if(!Number.isInteger(minimum)||minimum<0||!Number.isInteger(criticalLossPerReduction)||criticalLossPerReduction<1)throw new RangeError('Invalid compulsory defensive EW configuration');
 if(!Number.isInteger(available)||available<0||!Number.isInteger(sensorCriticalLoss)||sensorCriticalLoss<0)throw new RangeError('Invalid compulsory defensive EW sensor budget');
 if(ewProhibited)return 0;
 return Math.min(available,Math.max(0,minimum-Math.floor(sensorCriticalLoss/criticalLossPerReduction)));
}

// Legacy conditions lack this field; never infer it from mixed sensorLoss.
export const qualifyingSensorCriticalLoss=trial=>trial?.condition?.effects?.qualifyingSensorCriticalLoss??0;

// Fixed command-damage allocations take precedence over new allocation rules.
export function compulsoryEWForHull(hull,trial,{available,terrainType,ewLock}={}){
 return minimumDefensiveEW(hull?.compulsoryDefensiveEW,{available,sensorCriticalLoss:qualifyingSensorCriticalLoss(trial),ewProhibited:terrainType==='nebula'||!!ewLock});
}
export function validateCompulsoryDefensiveEW(defensive,minimum){
 if(defensive<minimum)throw new RangeError('Compulsory defensive EW requires at least '+minimum+' points');
}

export function allocateCompulsoryEW({available,minimum,offensiveCap=available,targetId,preferredOffensive=available}){
 const offensive=targetId?Math.max(0,Math.min(offensiveCap,available-minimum,preferredOffensive)):0;
 return {defensive:available-offensive,offensive:offensive?{[targetId]:offensive}:{}};
}
