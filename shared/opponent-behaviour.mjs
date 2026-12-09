// Stable, serialisable solo-opponent settings. Legacy records default to passive.
export const OPPONENT_BEHAVIOURS=Object.freeze({passive:'Passive Opponent',basic:'Basic Combat AI'});
export function isOpponentBehaviour(value){return typeof value==='string'&&Object.hasOwn(OPPONENT_BEHAVIOURS,value);}
export function opponentBehaviour(value){return isOpponentBehaviour(value)?value:'passive';}
