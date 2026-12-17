// Explicit experimental operations admission. Ordinary battles do not use it.
import {terrainUnitProfile} from './terrain-unit-profile.mjs';
import {waveformClass} from './hyperspace-hazards.mjs';
export function validateHyperspaceCraftTrial(s,{waveforms=false}={}){
 if(!s.operations)return;
 if(s.scenario?.hyperspaceCraftTrial!==true||s.passivePlayerId)throw new RangeError('Hyperspace hazards require explicit small-craft trial admission');
 // Equipment on a hull is inert until a link is created. The trial
 // excludes active links and boarding operations, regardless of hull fit.
 if(s.tractorLinks?.length||s.grappleLinks?.length||s.grapplePending||s.podPending)
  throw new RangeError('Active linked units or boarding are not accepted in this hyperspace trial');
 for(const u of s.ships){
  const t=u.private_state?.trial??{};
  const b=t.boarding??{};
  // Extra Marines alone do not create attached craft.
  if(b.count||b.shuttles||b.fighters||b.assault||b.dedicated)
   throw new RangeError('Breaching pod purchases are not supported in the hyperspace trial');
  if(t.chameleon?.disguiseHullId&&!t.chameleon.revealed)
   throw new RangeError('Active Chameleon disguises are not supported in the hyperspace trial');
 }
 for(const u of s.shuttles??[])if(u.podAttachment||u.craftType?.includes('breaching')||u.kind!=='shuttle')throw new RangeError('Unreviewed attached craft');
 if(waveforms)for(const f of s.fighterFlights??[])waveformClass(terrainUnitProfile(f),'fighter-flight');
}
