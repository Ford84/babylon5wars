import {parseChurioConfiguredId} from './churio-bonuses.mjs';
import {shipBallisticProfile} from './ballistic-profiles.mjs';
import {magazineSpaces} from './ship-missile-technology.mjs';
export const CHURIO_BATTLE_DAMAGE = [
  {
    "hullId": "centauri-primus-varla-prido",
    "label": "Varla Prido",
    "marked": {
      "port_structure": 27,
      "starboard_structure": 9,
      "primary_structure": 26,
      "laser_1": 6,
      "twin_10": 6,
      "twin_12": 2
    },
    "effects": {
      "weapons": {
        "twin_12": {
          "rangeLoss": 0,
          "damageLoss": 0
        }
      },
      "thrusters": {},
      "engineLoss": 0,
      "sensorLoss": 0,
      "reactorLoss": 0,
      "initiativeLoss": 0,
      "fireControlLoss": 0,
      "offensiveLimited": false,
      "hangarSlow": 0,
      "hangarCollapse": 0
    },
    "destroyedSections": [],
    "sectionsLost": []
  },
  {
    "hullId": "centauri-demos-v3-2e-sf",
    "label": "Demos 1",
    "marked": {
      "plasma_accelerator": 6,
      "heavy_starboard": 8,
      "forward_structure": 23,
      "forward_port_thrust": 10
    },
    "effects": {
      "weapons": {
        "plasma_accelerator": {
          "rangeLoss": 0,
          "damageLoss": 2
        }
      },
      "thrusters": {
        "forward_starboard_thrust": {
          "outletFailures": 1,
          "efficiencyLosses": 0
        }
      },
      "engineLoss": 0,
      "sensorLoss": 0,
      "reactorLoss": 0,
      "initiativeLoss": 0,
      "fireControlLoss": 0,
      "offensiveLimited": false,
      "hangarSlow": 0,
      "hangarCollapse": 0
    },
    "destroyedSections": [],
    "sectionsLost": []
  },
  {
    "hullId": "centauri-demos-v3-2e-sf",
    "label": "Demos 2",
    "marked": {},
    "effects": {
      "weapons": {},
      "thrusters": {
        "aft_starboard_thrust": {
          "outletFailures": 1,
          "efficiencyLosses": 0
        },
        "port_thrust": {
          "outletFailures": 0,
          "efficiencyLosses": 0
        }
      },
      "engineLoss": 0,
      "sensorLoss": 0,
      "reactorLoss": 0,
      "initiativeLoss": 0,
      "fireControlLoss": 0,
      "offensiveLimited": false,
      "hangarSlow": 0,
      "hangarCollapse": 0
    },
    "destroyedSections": [],
    "sectionsLost": []
  },
  {
    "hullId": "centauri-mograth-churio",
    "label": "Mograth",
    "marked": {
      "matter_port": 7,
      "matter_starboard": 7,
      "twin_port": 6,
      "twin_starboard": 5,
      "primary_structure": 41,
      "forward_starboard_thrust": 3,
      "port_thrust": 6,
      "engine": 3
    },
    "effects": {
      "weapons": {
        "twin_starboard": {
          "rangeLoss": 0,
          "damageLoss": 0,
          "destroyedGuns": [
            2
          ]
        }
      },
      "thrusters": {
        "forward_starboard_thrust": {
          "outletFailures": 0,
          "efficiencyLosses": 1
        },
        "port_thrust": {
          "outletFailures": 0,
          "efficiencyLosses": 0
        }
      },
      "engineLoss": 0,
      "sensorLoss": 0,
      "reactorLoss": 0,
      "initiativeLoss": 0,
      "fireControlLoss": 0,
      "offensiveLimited": false,
      "hangarSlow": 0,
      "hangarCollapse": 0
    },
    "destroyedSections": [],
    "sectionsLost": []
  },
  {
    "hullId": "centauri-maximus-v2-2e-sf",
    "label": "Maximus",
    "marked": {},
    "effects": {
      "weapons": {},
      "thrusters": {},
      "engineLoss": 0,
      "sensorLoss": 0,
      "reactorLoss": 0,
      "initiativeLoss": 0,
      "fireControlLoss": 0,
      "offensiveLimited": false,
      "hangarSlow": 0,
      "hangarCollapse": 0
    },
    "destroyedSections": [],
    "sectionsLost": []
  }
];

// Initially captured from Churio Battle at the start of turn 7, power phase.
// Refresh with scripts/update-churio-preset.mjs after a finished battle.
// The game was still active. These are the recorded marks and critical effects,
// with no repair or unrecorded surrender damage inferred.
export function churioBattleDamage(slot,hullId){
 if(!Number.isInteger(slot)||slot<0||slot>=CHURIO_BATTLE_DAMAGE.length)return null;
 const entry=CHURIO_BATTLE_DAMAGE[slot];
 return entry.hullId===(parseChurioConfiguredId(hullId)?.base??hullId)?entry:null;
}
export function validateChurioDamageSlots(entries){
 const used=new Set();
 for(const e of entries){
  if(e.churioDamageSlot===undefined)continue;
  if(!churioBattleDamage(e.churioDamageSlot,e.catalogId)||(churioBattleDamage(e.churioDamageSlot,e.catalogId)?.vesselName&&churioBattleDamage(e.churioDamageSlot,e.catalogId).vesselName!==e.vesselName)||used.has(e.churioDamageSlot))throw new RangeError('Invalid or duplicate Churio battle damage slot');
  used.add(e.churioDamageSlot);
 }
}
export function applyChurioBattleDamage(condition,hull,slot){
 const entry=churioBattleDamage(slot,hull.id);
 if(!entry)throw new RangeError('Invalid Churio battle damage slot');
 const result=structuredClone(entry.condition??condition);
 if(entry.condition){for(const [id,track] of Object.entries(result.damage.tracks)){const system=hull.scs.systems.find(s=>s.id===id);if(!system||!Number.isInteger(track.marked)||track.marked<0||track.marked>system.boxes)throw new RangeError('Invalid recorded condition track '+id);}if(result.damage.shipDestroyed||result.damage.criticalCandidates?.length)throw new RangeError('Unresolved recorded ship condition');}
 for(const [id,marked] of Object.entries(entry.marked)){
  const system=hull.scs.systems.find(s=>s.id===id),track=result.damage.tracks[id];
  if(!system||!track||!Number.isInteger(marked)||marked<0||marked>system.boxes)throw new RangeError('Invalid recorded Churio damage: '+id);
  track.marked=marked;
 }
 if(entry.armourLoss)result.damage.armourLoss=structuredClone(entry.armourLoss);
 result.effects=structuredClone(entry.effects);
 result.damage.destroyedSections=[...entry.destroyedSections];
 result.damage.sectionsLost=[...entry.sectionsLost];
 return result;
}

 // Preserve consumables only; turn-specific firing and charging history starts anew.
export function captureChurioAmmunition(trial,hull){
 const launchers=Object.fromEntries(Object.entries(trial.ballisticLaunchers??{}).filter(([id,l])=>{const mount=hull?.weaponMounts?.find(m=>m.id===id),profile=shipBallisticProfile(mount?.weaponId);return l.missileCounts!==undefined||profile?.magazine||profile?.finiteAmmo||mount?.emMissileLauncher?.verified===true||hull?.scs?.systems?.some(s=>s.id===id&&s.kind==='reload-rack');}).map(([id,l])=>[id,{stored:l.stored,...(l.missileCounts!==undefined?{missileCounts:structuredClone(l.missileCounts)}:{})}]));
 const weaponAmmo=Object.fromEntries(Object.entries(trial.weaponReadiness??{}).flatMap(([id,guns])=>Object.entries(guns).filter(([,g])=>g?.ammo!==undefined).map(([gun,g])=>[id+':'+gun,structuredClone(g.ammo)])));
 return {launchers,weaponAmmo};
}
export function restoreChurioAmmunition(trial,saved){
 if(!saved)return;
 for(const [id,stock] of Object.entries(saved.launchers??{})){
  const l=trial.ballisticLaunchers?.[id];
  if(!l||!Number.isInteger(stock.stored)||stock.stored<0||stock.stored>l.stored)throw new RangeError('Invalid recorded launcher stock '+id);
  l.stored=stock.stored;
  if(stock.missileCounts!==undefined){if(Object.values(stock.missileCounts).some(v=>!Number.isInteger(v)||v<0)||magazineSpaces(stock.missileCounts)!==stock.stored)throw new RangeError('Invalid recorded missile inventory '+id);l.missileCounts=structuredClone(stock.missileCounts);}
 }
 for(const [key,ammo] of Object.entries(saved.weaponAmmo??{})){
  const [id,gun]=key.split(':'),g=trial.weaponReadiness?.[id]?.[gun];
  if(!g||g.ammo===undefined)throw new RangeError('Invalid recorded weapon ammunition '+key);
  g.ammo=structuredClone(ammo);
 }
}

export function captureChurioCraft(battle,shipId){
 if(!Array.isArray(battle?.fighterFlights)||!Array.isArray(battle?.shuttles))throw new RangeError('Complete battle craft inventories required');
 const capture=items=>items.filter(c=>c.carrierId===shipId).map(c=>structuredClone(c));
 return {fighterFlights:capture(battle.fighterFlights),shuttles:capture(battle.shuttles)};
}
export function restoreChurioCraft(battle,ship,saved){
 if(!saved)return;
 for(const key of ['fighterFlights','shuttles']){
  if(!Array.isArray(saved[key]))throw new RangeError('Incomplete recorded craft inventory');
  const records=saved[key];
  if(records.some(c=>c.status==='deployed'))throw new RangeError('Unrecovered craft require a recovery decision');
  const aboard=records.filter(c=>c.status==='aboard').map((c,i)=>{
   const next=structuredClone(c);
   for(const field of ['launchedTurn','escapedTurn','movement','moveOrder','fireOrder','targetId','bayId'])delete next[field];
   return {...next,id:ship.id+'-persistent-'+key+'-'+(i+1),carrierId:ship.id,owner_id:ship.owner_id,q:ship.q,r:ship.r,facing:ship.facing,motionFacing:ship.facing,speed:0};
  });
  battle[key]=[...battle[key].filter(c=>c.carrierId!==ship.id),...aboard];
 }
}
