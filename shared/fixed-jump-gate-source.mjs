// Babylon 5 Wars 2E original, PDF page 118, Version 2: 2E/SF.
export const FIXED_GATE_SOURCE=Object.freeze({
 id:'civilian-fixed-jump-gate',name:'Civilian Fixed Jump Gate (Generic)',class:'enormous',defence:{forward:20,aft:20,port:20,starboard:20},rammingFactor:800,jumpDelay:20,sensorStrength:2,blocksLOS:false,shuttles:1,fighters:0,
 systems:[{id:'reactor',kind:'reactor',boxes:50,armour:4},{id:'jump-engine',kind:'jump-engine',boxes:10,armour:8},{id:'command',kind:'command',boxes:8,armour:6},{id:'sensors',kind:'sensors',boxes:6,armour:3},{id:'hangar',kind:'hangar',boxes:1,armour:3},{id:'forward',kind:'structure',boxes:200,armour:2},{id:'port',kind:'structure',boxes:240,armour:2},{id:'starboard',kind:'structure',boxes:240,armour:2},{id:'primary',kind:'structure',boxes:160,armour:3},{id:'aft',kind:'structure',boxes:200,armour:2}],
 hitTables:{forward:[[1,18,'forward'],[19,20,'primary-hit']],port:[[1,18,'port'],[19,20,'primary-hit']],starboard:[[1,18,'starboard'],[19,20,'primary-hit']],aft:[[1,18,'aft'],[19,20,'primary-hit']],primary:[[1,10,'primary'],[11,13,'sensors'],[14,17,'reactor'],[18,18,'hangar'],[19,19,'jump-engine'],[20,20,'command']]}
});
// Aft track: 10 columns × 2 top rows, 20 × 2, 30 × 4, 10 × 2 bottom rows = 200 boxes.
