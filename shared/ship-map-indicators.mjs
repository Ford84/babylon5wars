import {facingYawRadians,landscapeFacingDegrees} from './ship-facing.mjs';

export const MAP_FACING_COLOUR='#ffd98a';
export const MAP_TRAVEL_COLOUR='#59e58a';
const valid=n=>Number.isInteger(n)&&n>=0&&n<6;

// Presentation uses only the facing and travel heading already exposed to this view.
export function shipMapDirections(unit){
 if(!unit||['jump-point','ballistic-marker'].includes(unit.kind)||!valid(unit.facing))return [];
 const directions=[{kind:'facing',direction:unit.facing,colour:MAP_FACING_COLOUR}];
 const travel=unit.public_state?.travelFacing;
 if(valid(travel)&&travel!==unit.facing)directions.push({kind:'travel',direction:travel,colour:MAP_TRAVEL_COLOUR});
 return directions;
}
export function shipMapIndicatorAngles(direction){
 if(!valid(direction))throw new RangeError('Invalid map direction');
 return {svgDegrees:landscapeFacingDegrees(direction),yaw:facingYawRadians(direction)};
}
