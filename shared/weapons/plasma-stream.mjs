// Authoritative weapon data, migrated without changing values.
import {weapon} from './standard-card.mjs';
const record=weapon('plasma-stream','Plasma Stream','Plasma',3,4,-1,-1,1,[2,2,-4],7,2,'Raking (5)');
export default record;
export const behaviours=["armour-erosion"];
export const modeOverrides={"rakingVolleySize":5};
