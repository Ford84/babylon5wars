import {fighterShieldArmour} from './fighter-shield-configuration.mjs';
// Wars of the Ancients, printed p56 (PDF p57): one pose per flight.
// Explicit reviewed fighter sources; no catalogue activation or point changes.
const sources=Object.freeze({
 'vorlon-heavy-fighter-v2-2e-sf':'e2cbce9ffbccc046ab3a1bfb8033cba541869b13efc75a5fe3bccf479cbb3aa9',
 'vorlon-assault-fighter-v2-2e-sf2':'cba32841df1264da2f0727c7e8026948de046ee04fd978c7b6998361fa5293c7'
});
export function hasFighterPetals(data){
 return data?.faction==='Vorlon Empire'&&Object.hasOwn(sources,data.id)&&sources[data.id]===data.source?.sha256;
}
export function fighterPetalsOpen(f,data){return f?.flightType===data?.id&&hasFighterPetals(data)&&f.vorlonPetalsOpen===true;}
export function fighterPetalDefence(f,data,values=data.defence){
 return fighterPetalsOpen(f,data)?Object.fromEntries(Object.entries(values).map(([k,v])=>[k,v+1])):values;
}
export function fighterPetalArmour(f,data,direction){
 return Math.max(0,fighterShieldArmour(f,data,direction)-(fighterPetalsOpen(f,data)&&['port','starboard','side'].includes(direction)?2:0));
}
export function fighterPetalThrust(f,data){return fighterPetalsOpen(f,data)?2:0;}
export function setFighterPetals(f,data,open,turn){
 if(!hasFighterPetals(data)||f.flightType!==data.id||f.status!=='deployed'||!f.fighters?.some(x=>!x.destroyed&&!x.droppedOut&&x.damage<data.structureBoxes)||typeof open!=='boolean'||!Number.isSafeInteger(turn)||turn<1||f.petalAdjustmentTurn===turn)throw new RangeError('Fighter petal adjustment unavailable');
 return {...f,vorlonPetalsOpen:open,petalAdjustmentTurn:turn};
}
