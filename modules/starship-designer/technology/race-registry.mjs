import {HULL_PROFILES} from '../../../shared/hull-registry.mjs';
import {RACE_CAPABILITIES} from './race-profile.mjs';
import {CENTAURI_PROFILE} from './profiles/centauri.mjs';
import {MINBARI_PROFILE} from './profiles/minbari.mjs';
import {NARN_PROFILE} from './profiles/narn.mjs';
const profiles=Object.freeze([CENTAURI_PROFILE,MINBARI_PROFILE,NARN_PROFILE]);
const byId=new Map(),byFaction=new Map();
for(const p of profiles){
 if(byId.has(p.id))throw new Error('Duplicate race '+p.id);byId.set(p.id,p);
 for(const f of p.factions){if(byFaction.has(f))throw new Error('Duplicate faction '+f);byFaction.set(f,p);}
}
export const DEFAULT_DESIGNER_RACE='centauri';
export function designerRaces(){return profiles.map(({id,name,capabilities,note})=>({id,name,capabilities,note}));}
export function getRaceProfile(id){const p=byId.get(id);if(!p)throw new RangeError('Unknown designer race '+String(id));return p;}
export function requireRaceCapability(profile,capability){
 if(!RACE_CAPABILITIES.includes(capability)||profile.capabilities[capability]!=='available')throw new RangeError(profile.name+' designer '+capability+' unavailable: '+profile.note);
 return profile;
}
export function raceForHull(h,expectedRace){
 const p=byFaction.get(h?.faction);
 if(!p)throw new RangeError('Unsupported designer hull faction '+String(h?.faction));
 if(expectedRace!==undefined&&getRaceProfile(expectedRace)!==p)throw new RangeError('Race mismatch: '+p.id+' hull cannot use '+expectedRace+' technology');
 return p;
}
export function resolveReference(id,expectedRace){
 const h=HULL_PROFILES.find(x=>x.id===id);
 if(!h)throw new RangeError('No reconciled published base for '+id);
 const p=requireRaceCapability(raceForHull(h,expectedRace),'references'),row=p.referenceRows.find(x=>x[0]===id),cp=row?.[1];
 if(!cp||h.combatPoints!==cp||!p.referenceEligible(h))throw new RangeError('No reconciled published base for '+id);
 return {hull:h,cp,profile:p};
}
export function designerFighters(h){
 const p=requireRaceCapability(raceForHull(h),'construction');
 return p.fighterInventory().filter(f=>p.fighterCompatible(h,f));
}
