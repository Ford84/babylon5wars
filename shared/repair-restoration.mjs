// Compendium PDF pp232–233. A fully destroyed device remains offline until all damage is repaired.
export const selfRepairLockedSystems=condition=>condition?.selfRepair?.restoring??[];
export const isRepairLocked=(condition,id)=>selfRepairLockedSystems(condition).includes(id);
