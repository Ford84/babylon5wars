// Shared admission checks for public hyperspace hazard scenarios.
// These restrictions mirror the implemented runtime adapters.
import {waveformClass} from './hyperspace-hazards.mjs';
import {isLightCombatVessel} from './lcv-rules.mjs';
import {isStarbase} from './starbase-rules.mjs';
import {isOrbitalSatellite} from './orbital-satellite.mjs';

export function validateHyperspaceHull(h,{whirlpool=false,waveform=false}={}){
 if(!h)throw new RangeError('Unknown hyperspace ship');
 if(isStarbase(h)||isOrbitalSatellite(h))throw new RangeError('Starbases and orbital satellites require normal space');
 if(h.scenarioOnly)throw new RangeError('Scenario-only ships require their own supported scenario');
 if(waveform&&isLightCombatVessel(h))throw new RangeError('Light combat vessels are not supported with waveforms');
 if(whirlpool||waveform)waveformClass(h);
 if(whirlpool&&(!Number.isSafeInteger(h.pivotCost?.[1])||h.pivotCost[1]<=0||/travell?er/i.test(JSON.stringify(h.specialRules??{}))||/travell?er/i.test(String(h.driveType??h.jumpDriveType??''))))
  throw new RangeError('This ship has an unreviewed whirlpool pivot or Traveller drive');
}

export function validateHyperspaceFleetAdmission(entries,hazards,lookup){
 if(!Array.isArray(hazards)||!hazards.some(h=>h.type?.startsWith('hyperspace-')))return;
 const whirlpools=hazards.filter(h=>h.type==='hyperspace-whirlpool');
 const waveform=hazards.some(h=>h.type==='hyperspace-waveform');
 for(const entry of entries){
  const hull=lookup(entry.catalogId);
  try{
   validateHyperspaceHull(hull,{whirlpool:!!whirlpools.length,waveform});
   if(whirlpools.some(w=>w.centre?.q===entry.q&&w.centre?.r===entry.r))
    throw new RangeError('Move the ship away from the whirlpool singularity');
  }catch(e){throw new RangeError((hull?.name??entry.catalogId)+' · '+e.message);}
 }
}
