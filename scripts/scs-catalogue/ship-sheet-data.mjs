// Export the printable subset and the inventory used by the SCS composer.
export function inventoryRecord(hull,systems=hull?.scs?.systems??[]){
 if(!Array.isArray(systems)||!systems.length||!(hull?.hitCharts||hull?.weaponMounts))return undefined;
 const pick=(o,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(o,k)).map(k=>[k,o[k]]));
 return {id:hull.id,systems:systems.map(s=>pick(s,['id','kind','section','label','weaponId','weaponCardId','hitSections','hitWeight'])),
  weaponMounts:(hull.weaponMounts??[]).map(m=>pick(m,['id','weaponId'])),
  hitCharts:hull.hitCharts,hitLocationOverrides:hull.hitLocationOverrides??{}};
}
export function sheetRecord(hull,systems=hull?.scs?.systems??[]){
 if(!hull||typeof hull.id!=='string')throw new Error('Unknown hull');
 const keys=['id','name','class','source','serviceYear','combatPoints','rammingFactor',
  'jumpDelay','initiativeBonus','extraPower','engineEfficiency','accelerationCost',
  'pivotCost','rollCost','turnCost','turnDelay','turnCostRatio','turnDelayRatio',
  'turnCostDivisor','turnDelayDivisor','servicePeriod',
  'defence','sensorStrength'];
 const record=Object.fromEntries(keys.filter(k=>Object.hasOwn(hull,k)).map(k=>[k,hull[k]]));
 record.systems=systems.filter(s=>s.kind==='sensor').map(s=>Object.fromEntries(
  ['id','kind','sensorStrength','iconValue'].filter(k=>Object.hasOwn(s,k)).map(k=>[k,s[k]])));
 const inventory=inventoryRecord(hull,systems);
 if(inventory)record.inventory=inventory;
 return record;
}
