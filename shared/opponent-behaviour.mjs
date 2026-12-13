// Stable, serialisable solo-opponent settings. Legacy records default to passive.
export const OPPONENT_BEHAVIOURS=Object.freeze({passive:'Passive Opponent',basic:'Basic Combat AI'});
export function isOpponentBehaviour(value){return typeof value==='string'&&Object.hasOwn(OPPONENT_BEHAVIOURS,value);}
export function opponentBehaviour(value){return isOpponentBehaviour(value)?value:'passive';}

export const MAX_BATTLE_PARTICIPANTS=4;
export const MAX_HUMAN_PARTICIPANTS=2;
// Stage 1 identities keep their old policy field. New internal identities
// carry an immutable controller policy, scoped to one battle, without a schema migration.
export function aiParticipantId(gameId,behaviour,nonce){if(!isOpponentBehaviour(behaviour))throw new RangeError('Invalid opponent behaviour');return 'passive:'+gameId+':'+behaviour+':'+nonce;}
export function aiParticipantPolicy(id,gameId,legacy){const prefix='passive:'+gameId+':';return id.startsWith(prefix)?opponentBehaviour(id.slice(prefix.length).split(':')[0]):opponentBehaviour(legacy);}
export function aiParticipantName(name,id){return name+' ('+id+')';}
export function visibleAiName(name,id,behaviour){const suffix=' ('+id+')';return name.endsWith(suffix)?name.slice(0,-suffix.length):OPPONENT_BEHAVIOURS[behaviour];}
export function aiControllerPolicy(state,id){return typeof id==='string'?(state.aiPlayers&&Object.hasOwn(state.aiPlayers,id)?state.aiPlayers[id]:id===state.passivePlayerId?opponentBehaviour(state.opponentBehaviour):null):null;}
export function validParticipantCount(players){return players.length>=2&&players.length<=MAX_BATTLE_PARTICIPANTS&&new Set(players.map(p=>p.user_id)).size===players.length&& (players.length===2||players.filter(p=>p.role!=='passive').length<=MAX_HUMAN_PARTICIPANTS&&players.some(p=>p.role!=='passive'));}
