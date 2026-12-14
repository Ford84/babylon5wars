import {validateFleet,validateFleetPurchaseGroups,fleetEntryPoints} from './fleet-setup.mjs';
import {getBuiltinShip,listBuiltinShips} from './ship-catalog.mjs';

// Strategic hexes are not combat coordinates. Temporary legal positions are
// used solely to invoke the existing roster/date/purchase validators.
const members=s=>s.participants.map(p=>({user_id:p.id}));
const entry=(p,ownerId,i)=>({...p,ownerId,q:i,r:0,facing:0,speed:0});
function strip(x){const {ownerId,q,r,facing,speed,...purchase}=x;return purchase;}
const reviewed=new Set(listBuiltinShips().map(h=>h.id));
function lookup(id){return reviewed.has(id)?getBuiltinShip(id):null;}
function known(entries){if(entries.some(x=>!lookup(x.catalogId)))throw new RangeError('Choose a reviewed built-in hull');}
export const campaignFleetRules={lookup,points:fleetEntryPoints,
 validate(purchases,s,actor){known(purchases);const m=members(s);const e=validateFleet(purchases.map((p,i)=>entry(p,actor,i)),m,'standard','free',{ownerId:actor,battleYear:s.definition.year});validateFleetPurchaseGroups(e,m.filter(x=>x.user_id===actor));return e.map(strip);},
 validateCombined(s){const m=members(s);const e=s.units.map((u,i)=>entry(u.purchase,u.ownerId,i%17));known(e);try{const v=validateFleet(e,m,'standard','free',{battleYear:s.definition.year});validateFleetPurchaseGroups(v,m);}catch{throw new RangeError('Combined fleets no longer meet campaign deployment restrictions');}}
};
