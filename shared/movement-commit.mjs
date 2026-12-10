import {applyVorchanStage} from './vorchan-stage-server.mjs';
import {MAP_PRESETS} from './battle-setup.mjs';
export function commitMovement({ship,privateState=ship.private_state,turn,action,advanceAfter=0,mapPreset='standard',onStep=null}){
 if(!Number.isInteger(advanceAfter)||advanceAfter<0||advanceAfter>10000||advanceAfter&&['advance','slide','extended-cancel'].includes(action?.type))throw new RangeError('Invalid automatic movement segment');
 const args={ship,privateState,turn,action,mapBounds:MAP_PRESETS[mapPreset],allowExit:true};
 let result=applyVorchanStage(args);
 if(onStep)onStep({...ship,private_state:privateState},result);
 if(advanceAfter&&!result.nextPrivateState.trial.condition.damage.shipDestroyed){const before={...ship,...result.nextShip,private_state:result.nextPrivateState};result=applyVorchanStage({...args,ship:before,privateState:before.private_state,action:{type:'advance',hexes:advanceAfter}});if(onStep)onStep(before,result);}
 return result;
}
