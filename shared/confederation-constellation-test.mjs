// Isolated test identity, derived from the registered hull so its systems,
// geometry, movement tables and installations cannot drift from production.
// Tests may mutate this copy without changing the registered record.
import registered from './ships/confederation/confederation-constellation-v1-2e-st.mjs';
import {confederationConstellationCards,constellationPhotonCard} from './confederation-weapon-profiles.mjs';

export function constellationTestHull(){
 const cards=confederationConstellationCards();
 return {...structuredClone(registered),
  id:'custom-test:confederation-constellation',
  name:'Confederation Constellation — isolated test',
  weapons:[cards.phaser,cards.interceptor,cards.heavyInterceptor,constellationPhotonCard()],
  completeForAutomaticCombat:false,selectable:false,automaticCombatReady:false
 };
}
