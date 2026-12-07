import {labelSystem} from '../shared/ship-condition.mjs';
export function currentNegativeEffects(ship,turn){
 const p=ship.public_state||{},t=ship.private_state?.trial,c=p.condition||{},e=t?.condition?.effects||{},d=p.damage||t?.condition?.damage||{},out=[];
 const add=(test,label)=>{if(test)out.push(label);};
 add(c.shipDestroyed,'Ship Destroyed');add(ship.withdrawn,'Withdrawn From Battle');
 for(const id of new Set([...(d.destroyedSections||[]),...(d.sectionsLost||[])]))out.push('Section Lost: '+labelSystem(id,ship.public_state?.libraryId??t?.libraryId));
 for(const id of c.destroyedSystems||[])out.push(labelSystem(id,ship.public_state?.libraryId??t?.libraryId)+' Destroyed');
 add(c.capturedWeaponsLocked,'Captured Vessel: Weapons Locked');add(c.marineHavoc?.initiative>0,'Marine Havoc: Initiative −'+c.marineHavoc?.initiative);add(c.marineHavoc?.sensors>0,'Marine Havoc: Sensors −'+c.marineHavoc?.sensors);add(c.marineHavoc?.thrust>0,'Marine Havoc: Free Thrust −'+c.marineHavoc?.thrust);add(c.marineHavoc?.lockOn>0,'Marine Havoc: Enemy Lock-On Bonus +'+c.marineHavoc?.lockOn);add(c.commandDisabled,'Command Systems Disabled');add(c.powerOff,'Reactor Shut Down');
 add(c.engineShort==='off','Engine Offline This Turn');add(c.engineShort==='runaway','Forced Acceleration This Turn');
 add(t?.advancedEngineModuleDestroyed,'Advanced Engine Module Destroyed · Original Efficiency Restored');
 add(e.engineLoss>0,'Free Thrust Reduced By '+e.engineLoss);
 add(e.sensorLoss>0,'Sensor Output Reduced By '+e.sensorLoss);
 for(const [id,loss] of Object.entries(e.sensorArrayLoss??{}))add(loss>0,id.replaceAll('_',' ')+' Output Reduced By '+loss);
 add(c.reactorLoss>0,'Reactor Power Reduced By '+c.reactorLoss);
 add(c.initiativeModifier<0,'Initiative Modifier: '+c.initiativeModifier);
 add(c.fireModifier<0,'Current Fire Modifier: '+c.fireModifier);
 add(c.offensiveLimited,'Offensive EW Limited');add(c.ewLock,'EW Allocation Fixed This Turn');
 add(e.containmentBreach,'Reactor Containment Breach');
 add(e.hangarSlow>0,'Docking Links Damaged ×'+e.hangarSlow);add(e.hangarCollapse>0,'Partial Bay Collapse ×'+e.hangarCollapse);
 for(const [id,w] of Object.entries(e.weapons||{})){add(w.rangeLoss>0,labelSystem(id,ship.public_state?.libraryId??t?.libraryId)+': Range Penalty Worsened By '+w.rangeLoss);add(w.damageLoss>0,labelSystem(id,ship.public_state?.libraryId??t?.libraryId)+': Damage Reduced By '+w.damageLoss+' Per Die (Minimum 1)');for(const gun of w.destroyedGuns||[])out.push(labelSystem(id,ship.public_state?.libraryId??t?.libraryId)+': Gun '+gun+' Destroyed');}
 for(const [id,v] of Object.entries(e.thrusters||{})){add(v.outletFailures>0,labelSystem(id,ship.public_state?.libraryId??t?.libraryId)+': Outlet Failures ×'+v.outletFailures);add(v.efficiencyLosses>0,labelSystem(id,ship.public_state?.libraryId??t?.libraryId)+': Efficiency Losses ×'+v.efficiencyLosses);}
 for(const id of p.deactivated||[])if(!(c.destroyedSystems||[]).includes(id))out.push(labelSystem(id,ship.public_state?.libraryId??t?.libraryId)+' Deactivated');
 for(const [id,n] of Object.entries(d.armourLoss||{}))add(n>0,labelSystem(id,ship.public_state?.libraryId??t?.libraryId)+': Armour Reduced By '+n);
 if(t?.powerAllocation?.turn===turn&&t.powerAllocation.availablePower<0)out.push('Power Deficit');
 add(e.disabledTurn===turn+1,'Command Systems Disabled Next Turn');add(e.ewLock?.turn===turn+1,'EW Allocation Fixed Next Turn');add(e.engineShort?.turn===turn+1,e.engineShort?.mode==='off'?'Engine Offline Next Turn':'Forced Acceleration Next Turn');
 return [...new Set(out)];
}
