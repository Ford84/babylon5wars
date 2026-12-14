import {validateFleet,validateFleetPurchaseGroups,fleetEntryPoints} from './fleet-setup.mjs';
import {getBuiltinShip,listBuiltinShips} from './ship-catalog.mjs';
import {isStarbase} from './starbase-rules.mjs';
import {isOrbitalSatellite} from './orbital-satellite.mjs';
import {hasFirstOneCapability} from './first-one-technology.mjs';

// Strategic hexes are not combat coordinates. Temporary legal positions are
// used solely to invoke the existing roster/date/purchase validators.
const members=s=>s.participants.map(p=>({user_id:p.id}));
const entry=(p,ownerId,i)=>({...p,ownerId,q:i,r:0,facing:0,speed:0});
function strip(x){const {ownerId,q,r,facing,speed,...purchase}=x;return purchase;}
const reviewed=new Set(listBuiltinShips().map(h=>h.id));
function lookup(id){return reviewed.has(id)?getBuiltinShip(id):null;}
function known(entries){if(entries.some(x=>!lookup(x.catalogId)))throw new RangeError('Choose a reviewed built-in hull');}
export const campaignFleetRules={lookup,points:fleetEntryPoints,
 movementCapability(u){const h=lookup(u.catalogId);if(!h||!h.selectable||!h.automaticCombatReady||u.dataRevision!==(h.dataRevision??null))throw new RangeError('Campaign hull revision unavailable');
 // Stage 5/6 must supply operational damage-derived capabilities. Until then
 // only fresh hulls are supported; do not silently treat damaged ships as intact.
 if(u.condition?.initial!==true)throw new RangeError('Damaged movement capability requires battle integration');
 const base=isStarbase(h),mobile=!base&&!isOrbitalSatellite(h),ew=h.sensorStrength??0,elint=!!h.elint;
 // Provisional shadow-only interpretation of overlapping Table 16 rows.
 const shadowRange=hasFirstOneCapability(h,'advancedSensors')||elint&&ew>=15?5:elint&&ew>=10?4:base||elint||ew>12?2:ew>0?1:0;
 const commerce=h.faction==='Civilian'||h.scs?.systems?.some(s=>s.kind==='cargo')===true;
 return {mobile,jump:mobile&&Number.isFinite(h.jumpDelay)&&h.jumpDelay>0,elint,shadowRange,commerce};
 },
 validate(purchases,s,actor){known(purchases);const m=members(s);const e=validateFleet(purchases.map((p,i)=>entry(p,actor,i)),m,'standard','free',{ownerId:actor,battleYear:s.definition.year});validateFleetPurchaseGroups(e,m.filter(x=>x.user_id===actor));return e.map(strip);},
 validateCombined(s){const m=members(s);const e=s.units.map((u,i)=>entry(u.purchase,u.ownerId,i%17));known(e);try{const v=validateFleet(e,m,'standard','free',{battleYear:s.definition.year});validateFleetPurchaseGroups(v,m);}catch{throw new RangeError('Combined fleets no longer meet campaign deployment restrictions');}}
};
