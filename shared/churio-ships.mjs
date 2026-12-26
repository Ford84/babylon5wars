// House Churio's recorded B5 Wars refit. Review-branch test records only.
// Exact new-track positions follow the approved-for-review Stage 2 layout.
import {PRIMUS} from './primus.mjs';
import {MOGRATH} from './mograth.mjs';
import {shipWeapon} from './weapon-catalog.mjs';
export const VARLA_PRIDO_ID='centauri-primus-varla-prido';
export const CHURIO_MOGRATH_ID='centauri-mograth-churio';
export const CHURIO_HULL_IDS=Object.freeze([VARLA_PRIDO_ID,CHURIO_MOGRATH_ID]);
const sentri='centauri-sentri-v3-2e-sf';
const track=(id,x,y,cols,count)=>Array.from({length:count},(_,i)=>{const X=x+(i%cols)*6.75,Y=y+Math.floor(i/cols)*6.75;return {id:id+':'+(i+1),rect:[X,Y,X+6.75,Y+6.75]};});
const rows=(cols,n)=>Array.from({length:Math.ceil(n/cols)},(_,i)=>Math.min(cols,n-i*cols));
function addWeapon(h,id,weaponId,mountNumber,section,armour,count,x,y,cols,start,end,coverageDegrees){
 const arc={verified:true,start,end,coverageDegrees,
  orientation:coverageDegrees===360?'ship-relative':section,
  source:weaponId==='twin-array'?'House Churio PR #440, original Primus forward arc':'House Churio campaign refit, Stage 2 and Stage 4 notes'};
 h.weaponMounts.push({id,weaponId,mountNumber,section,armour,damageBoxes:count,arc});
 h.scs.systems.push({id,kind:'weapon',section,armour,verified:true,boxes:count,rows:rows(cols,count),damageBoxes:track(id,x,y,cols,count),weaponCardId:weaponId,mountNumber,displayName:shipWeapon(weaponId).name+' · Mount '+mountNumber});
 const card=h.weapons.find(w=>w.id===weaponId);if(card)card.mounts=h.weaponMounts.filter(m=>m.weaponId===weaponId).length;else h.weapons.push(shipWeapon(weaponId,1));
}
function baseVariant(original,id,name,slug,combatPoints,pricing){
 const h=structuredClone(original);Object.assign(h,{id,name,combatPoints,crewQuality:'elite',variantOf:original.id,customRefit:{baseId:original.id,crew:'elite',combatPointsProvisional:true,pricing},uniqueVessel:true,selectable:true,automaticCombatReady:true,completeForAutomaticCombat:true,supportedScenarios:[],scsImage:'/images/'+slug+'-v2-schematic.svg',source:{...original.source,classification:'custom',authority:'House Churio campaign refit. Scenario price is provisional.',customRevision:'House Churio Stage 2'+(id===VARLA_PRIDO_ID?' with PR #440 Twin Array correction':'')},verification:{sourceReviewed:false,readyForCombat:false,manualTestOnly:true}});
 h.damageDiagram={...original.damageDiagram,status:'custom-refit-draft',verifiedArmour:false};return h;
}
function makePrimus(){
 const h=baseVariant(PRIMUS,VARLA_PRIDO_ID,'Varla Prido (Primus Refit)','varla-prido',1475,{base:830,eliteCrew:415,expertNavigator:58,expertSecurityOfficer:42,estimatedHardwareDelta:128.49,estimatedSubtotal:1473.49,roundingAdjustment:1.51,unpriced:['dedicated power','permanent initiative +2','additional firing arc effects']});
 Object.assign(h.customRefit,{dedicatedWeaponPower:8,officers:['expert-navigator','expert-security-officer'],captain:'Churio',plannedSentri:13});
 h.initiativeBonus=2;h.hangar.fighters=13;h.hangar.allowedFighterIds=[sentri];h.fixedFighterComplement={id:sentri,count:13};
 const hangar=h.scs.systems.find(s=>s.id==='hangar');const first=hangar.damageBoxes.filter(b=>b.rect[1]<412.75);if(first.length!==12)throw Error('Primus hangar baseline changed');
 hangar.boxes=15;hangar.rows=[4,4,4,3];hangar.damageBoxes=[...first,...track('hangar',246.375,412.75,3,3)].map((b,i)=>({...b,id:'hangar:'+(i+1)}));
 addWeapon(h,'twin_13','twin-array',13,'forward',3,6,204,348,3,240,120,240);
 addWeapon(h,'twin_14','twin-array',14,'forward',3,6,397,348,3,240,120,240);
 addWeapon(h,'heavy_15','heavy-array',15,'aft',3,8,348,732,4,90,270,180);
 h.hitCharts.forward=[[1,3,'retro_thrust'],[4,9,'twin_array'],[10,18,'forward_structure'],[19,20,'primary']];
 h.hitCharts.aft=[[1,7,'main_thrust'],[8,12,'jump_drive'],[13,14,'heavy_array'],[15,18,'aft_structure'],[19,20,'primary']];
 h.damageDiagram.totalBoxes=528;return h;
}
function makeMograth(){
 const h=baseVariant(MOGRATH,CHURIO_MOGRATH_ID,'Mograth (Confederation Refit)','mograth-churio',876,{base:450,eliteCrew:225,advancedDefensiveTargeting:72,thrusterRatings:84,advancedEngineModule:45,unpriced:['two Guardian Arrays','jump engine installation','dedicated power']});
 Object.assign(h.customRefit,{dedicatedWeaponPower:4,jumpPowerAssumed:3,advancedDefensiveTargetingMounts:['guardian','guardian_7','guardian_8'],advancedEngineModule:true});
 h.jumpDelay=20;h.engineEfficiency={power:3,thrust:2};
 h.turnDelay=[1,1,1,2,2,2,3,3,3,4,4,4];h.turnDelayDivisor=3;
 h.hangar={fighters:0,shuttles:1,shuttleThrust:4,shuttleArmour:0,shuttleDamageBoxes:10,shuttleDefence:[8,10]};
 for(const s of h.scs.systems)if(s.kind==='thruster')s.iconValue++;
 addWeapon(h,'guardian_7','guardian-array',7,'primary',0,4,126,527,2,0,360,360);
 addWeapon(h,'guardian_8','guardian-array',8,'primary',0,4,473,527,2,0,360,360);
 h.scs.systems.push({id:'jump_aft_centre',kind:'jump-engine',section:'aft',armour:4,powerRequired:3,verified:true,boxes:10,rows:[5,5],damageBoxes:track('jump_aft_centre',295,636,5,10)});
 h.hitCharts.aft=[[1,8,'main_thrust'],[9,10,'jump_drive'],[11,17,'primary_structure'],[18,20,'primary']];
 h.hitCharts.primary=[[1,5,'side_thrust'],[6,9,'guardian_array'],[10,12,'sensors'],[13,15,'engine'],[16,16,'hangar'],[17,19,'reactor'],[20,20,'command']];
 h.damageDiagram.totalBoxes=215;return h;
}
export const VARLA_PRIDO=makePrimus(),CHURIO_MOGRATH=makeMograth();
export const CHURIO_SHIPS=Object.freeze([VARLA_PRIDO,CHURIO_MOGRATH]);
