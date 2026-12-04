import {LANDSCAPE_ANGLE} from './map-camera.mjs';
// Stored facings are clockwise axial directions; zero is (+1,-1).
// Compass labels refer to the DEFAULT landscape board, not the unrotated
// world plane or a player's temporarily orbited camera.
// Preserve numeric facings for movement, firing arcs and existing saves.
export const FACING_NAMES=Object.freeze(['North West','North East','East','South East','South West','West']);
export const facingLabel=facing=>FACING_NAMES[facing]??'Unknown';
// Present directions clockwise from North East, retaining the stored values.
export const FACING_OPTIONS=Object.freeze([1,2,3,4,5,0].map(value=>Object.freeze({value,label:facingLabel(value)})));
// Angles measured clockwise from up in the original world plane.
export const facingSVGDegrees=facing=>30+facing*60;
export const landscapeFacingDegrees=facing=>facingSVGDegrees(facing)+LANDSCAPE_ANGLE;
// Three.js positive yaw turns a canonical -Z nose towards -X.
export const facingYawRadians=facing=>-facingSVGDegrees(facing)*Math.PI/180;
