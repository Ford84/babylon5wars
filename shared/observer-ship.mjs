import {hullProfile} from './hull-registry.mjs';
// Every consumer uses the server-selected visible identity. Never resolve an
// opponent's true trial or derive an identity from a hidden mount or damage key.
export function observerShipSummary(ship){
 const libraryId=ship.public_state?.libraryId,hull=hullProfile(libraryId);
 return {libraryId,label:ship.label,hullClass:ship.public_state?.hullClass??hull?.class,defence:hull?.defence,damage:ship.public_state?.damage,shipDestroyed:ship.public_state?.condition?.shipDestroyed===true};
}
export function observerSheet(ship,viewerId,apparent=false){
 return apparent&&ship.owner_id===viewerId&&ship.private_state?.apparentShip?ship.private_state.apparentShip:ship;
}
export const observerSheetKey=ship=>ship.id+':'+ship.public_state?.libraryId;
