import source from './death-four-horsemen-data.mjs';
import {shipWeapon} from './weapon-catalog.mjs';
import {isReleasedCustomConversion} from './reviewed-custom-conversions.mjs';
if(!isReleasedCustomConversion(source))throw new Error('Death custom conversion release does not match its reviewed geometry');
export const DEATH_FOUR_HORSEMEN=Object.freeze({...source,
 weapons:source.weapons.map(w=>shipWeapon(w.id,w.mounts))
});
