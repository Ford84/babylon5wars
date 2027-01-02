import {tacticalHullModel,tacticalFighterModel,tacticalShuttleModel,SHUTTLE_VISUAL_SIZE,FIGHTER_VISUAL_SIZE} from '../shared/ship-assets.mjs';

export function mapUnitSize(unit){
 if(unit.kind==='fighter-flight')return tacticalFighterModel(unit)?.mapSize??FIGHTER_VISUAL_SIZE.mapSize;
 if(unit.kind==='shuttle')return tacticalShuttleModel(unit)?.mapSize??SHUTTLE_VISUAL_SIZE.mapSize;
 if(unit.kind==='jump-point'||unit.kind==='ballistic-marker'||unit.kind==='patrol-marker')return 0;
 return tacticalHullModel(unit)?.mapSize??14;
}
