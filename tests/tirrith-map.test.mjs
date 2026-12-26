import test from 'node:test';
import assert from 'node:assert/strict';
import {MAP_PRESETS,isMapPreset,boardHexes,boardContains,boardHexAt} from '../shared/battle-setup.mjs';
import {storedBoard,gameBoard} from '../worker/game-access.mjs';

test('Tirrith is a 140 by 80 rectangular tactical board',()=>{
 const map=MAP_PRESETS.tirrith_system;
 assert.equal(isMapPreset('tirrith_system'),true);
 assert.equal(map.columns,140);assert.equal(map.rows,80);assert.equal(map.shape,'rectangular');
 assert.equal([...boardHexes(map)].length,11200);
 assert.equal(boardContains(map,boardHexAt(map,139,79)),true);
 assert.equal(boardContains(map,boardHexAt(map,140,79)),false);
});
test('custom and legacy map identifiers survive storage round trips',()=>{
 for(const preset of Object.keys(MAP_PRESETS)){
  const stored=storedBoard(preset);
  const row={map_preset:stored.size,map_shape:stored.shape,custom_map_preset:stored.customPreset??null};
  assert.equal(gameBoard(row).map_preset,preset);
 }
 assert.equal(gameBoard({map_preset:'inner',map_shape:'rectangular'}).map_preset,'inner-rect');
});
