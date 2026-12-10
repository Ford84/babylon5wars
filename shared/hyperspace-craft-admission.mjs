// Explicit experimental operations admission. Ordinary battles do not use it.
import {terrainUnitProfile} from './terrain-unit-profile.mjs';
import {waveformClass} from './hyperspace-hazards.mjs';
export function validateHyperspaceCraftTrial(s,{waveforms=false}={}){
 if(!s.operations)return;
 if(s.scenario?.hyperspaceCraftTrial!==true||s.passivePlayerId)throw new RangeError('Hyperspace hazards require explicit small-craft trial admission');
 // Linked forced movement needs its own reviewed policy. Exclude the
 // equipment itself, not merely a currently empty attachment list.
 for(const u of s.ships){
  const h=terrainUnitProfile(u),t=u.private_state.trial;
  if(h.scs.systems.some(x=>['tractor','grappling-claw','grapple'].includes(x.kind))||t.boarding?.count||t.chameleon)throw new RangeError('Linked units or boarding are not accepted in this hyperspace trial');
 }
 for(const u of s.shuttles??[])if(u.podAttachment||u.craftType?.includes('breaching')||u.kind!=='shuttle')throw new RangeError('Unreviewed attached craft');
 if(waveforms)for(const f of s.fighterFlights??[])waveformClass(terrainUnitProfile(f),'fighter-flight');
}
