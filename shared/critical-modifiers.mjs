import {hasShipTrait} from './ship-traits.mjs';
// Kitchen Sink 10.14.1, printed p200: +1 to every primary critical check.
// Does not change unmodified secondary resolution rolls.
export const vulnerabilityCriticalModifier=hull=>hasShipTrait(hull,'vulnerable-to-criticals')?1:0;
