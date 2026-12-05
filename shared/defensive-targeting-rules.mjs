// Kitchen Sink 11.1.2. Per-mount defensive upgrade, not an energy-web bonus.
export const advancedDefensiveTargeting=(hull,mountId)=>(hull?.advancedDefensiveTargetingMounts??hull?.customRefit?.advancedDefensiveTargetingMounts??[]).includes(mountId);
export function defensiveInterceptRating(hull,mountId,base,{energyWeb=false}={}){if(!Number.isInteger(base)||base>=0)throw RangeError('Weapon cannot intercept');if(!advancedDefensiveTargeting(hull,mountId)||energyWeb)return base;if(base<=-4)throw RangeError('Advanced Defensive Targeting cannot improve beyond -4');return base-1;}
