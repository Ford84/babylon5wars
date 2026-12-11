import {isShadowFighter} from './shadow-fighter-bombs.mjs';
import {tractorTargetLink} from './battle-tractors.mjs';
import {fighterFlightStatus} from './centauri-combat-data.mjs';
import {movementHeading} from './movement-rules.mjs';

export const SHUTTLE=Object.freeze({id:'centauri-unarmed-shuttle',thrust:4,boxes:10,armour:0,defence:{forward:8,aft:8,port:10,starboard:10},initiativeBonus:9,turnFraction:1/3});
export const activeShuttles=s=>(s.shuttles||[]).filter(x=>x.status==='deployed'&&x.escapedTurn!==s.turn);
export const activeFighterFlights=s=>(s.fighterFlights||[]).filter(x=>x.status==='deployed'&&x.escapedTurn!==s.turn&&(!isShadowFighter(x)||x.launchedTurn<s.turn)&&fighterFlightStatus(x).activeCount>0);
export const activeSmallCraft=s=>[...activeShuttles(s),...activeFighterFlights(s)];
export const currentMover=s=>s.operations?(s.unitMoveOrder||[]).map(id=>[...s.ships,...activeSmallCraft(s)].find(x=>x.id===id)).find(x=>x&&!x.withdrawn&&!x.terrainLanded&&!x.private_state?.trial?.condition?.damage?.shipDestroyed&&!s.unitLocks?.[x.id]&&tractorTargetLink(s,x.id)?.kind!=='capture'):null;
export function shuttleCombatUnit(x){return {...x,public_state:{libraryId:x.stats?.id??SHUTTLE.id,hullClass:'shuttle',rolled:!!x.rolled},private_state:{trial:{ewAllocation:{defensive:0,offensive:{}}}}};}
export function shuttleView(x){return {...x,public_state:{libraryId:x.stats?.id??SHUTTLE.id,hullClass:'shuttle',rolled:!!x.rolled,travelFacing:x.speed===0?null:movementHeading(x),condition:{shipDestroyed:x.status==='destroyed',commandDisabled:false},damage:{shuttleDamage:x.damage}},stats:x.stats||SHUTTLE};}
