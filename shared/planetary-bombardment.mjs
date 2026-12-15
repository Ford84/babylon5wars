// Kitchen Sink campaign rules §§14.14.1–14.14.2, Table 22, printed p281.
// Separate campaign-domain research: orbital control, not ordinary ship fire.
// No tactical planet target, fleet registration or strategic economy mutation.
const BASE_BP=Object.freeze({medium:2,heavy_combat:4,capital:6,osat:4,orbital_satellite:4,'atmospheric-fighter':1});
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const int=n=>Number.isSafeInteger(n)&&n>=0;
const checkedRoll=(die,sides)=>{const r=die(sides);check(Number.isSafeInteger(r)&&r>=1&&r<=sides,'Invalid bombardment die');return r;};
// Caller supplies a server-reviewed campaign roster: one entry per bombarding
// ship or individual atmospheric fighter. Weapon flags describe installed
// source-verified equipment, not weapons fired or per-mount BP bonuses.
export function planetaryBombardmentPoints({orbitalControl,units,defendingGroundFighters=0}){
 check(orbitalControl===true,'Orbital control is required before bombardment');
 check(Array.isArray(units)&&units.length>0&&int(defendingGroundFighters),'Invalid bombardment roster');
 const seen=new Set(),breakdown=units.map(u=>{
  check(typeof u?.id==='string'&&u.id.length>0&&!seen.has(u.id),'Duplicate or invalid bombardment unit');seen.add(u.id);
  check(Object.hasOwn(BASE_BP,u.class)&&typeof u.matter==='boolean'&&typeof u.wmd==='boolean'&&typeof u.massDriver==='boolean','Unreviewed bombardment unit or weapon classification');
  const matter=u.matter||u.massDriver,wmd=u.wmd||u.massDriver,base=BASE_BP[u.class];
  return {id:u.id,class:u.class,base,matterBonus:matter?2:0,wmdBonus:wmd?8:0,points:base+(matter?2:0)+(wmd?8:0)};
 });
 const gross=breakdown.reduce((n,u)=>n+u.points,0),bombardingFighters=breakdown.filter(u=>u.class==='atmospheric-fighter').length;
 const fighterPenalty=Math.min(defendingGroundFighters,bombardingFighters);
 return {gross,bombardingFighters,fighterPenalty,points:gross-fighterPenalty,breakdown};
}
// Table 22 specifies the location and secondary die. Store events, rather than
// inventing strategic stockpile selection, resource rounding or a campaign map.
export function resolvePlanetaryBombardment({orbitalControl,units,defendingGroundFighters=0,die}){
 check(typeof die==='function','A campaign dice source is required');
 const result=planetaryBombardmentPoints({orbitalControl,units,defendingGroundFighters});
 const hits=Array.from({length:result.points},()=>{
  const locationRoll=checkedRoll(die,10);
  if(locationRoll<=2){const roll=checkedRoll(die,2);return {locationRoll,secondaryRoll:roll,location:roll===1?'planet-defence':'ground-battery',loss:1};}
  if(locationRoll<=4){const roll=checkedRoll(die,10);return {locationRoll,secondaryRoll:roll,location:'fighter-bases-or-storage',craftLost:roll};}
  if(locationRoll<=7){const roll=checkedRoll(die,3);return {locationRoll,secondaryRoll:roll,location:['factory','training','storage'][roll-1],destroyContents:true};}
  const roll=checkedRoll(die,3);return {locationRoll,secondaryRoll:roll,location:'population',populationLost:roll,temporaryMaintenanceLoss:100,temporaryProductionLossPercent:25};
 });
 return {...result,hits};
}
// §14.14.2: the explicit campaign objective needs 500 points in consecutive
// tactical turns. An interruption invalidates the current accumulated total.
export function advanceBarrenObjective(state,{turn,orbitalControl,continuousBombardment,points}){
 check(state&&int(state.lastTurn)&&int(state.consecutivePoints)&&typeof state.complete==='boolean'&&Number.isSafeInteger(turn)&&turn>state.lastTurn&&int(points)&&typeof continuousBombardment==='boolean'&&typeof orbitalControl==='boolean','Invalid bombardment objective state');
 if(state.complete)return {...state,lastTurn:turn};
 if(!orbitalControl||!continuousBombardment||points===0)return {lastTurn:turn,consecutivePoints:0,complete:false};
 const consecutivePoints=(turn===state.lastTurn+1?state.consecutivePoints:0)+points;
 check(int(consecutivePoints),'Invalid accumulated bombardment points');
 return {lastTurn:turn,consecutivePoints,complete:consecutivePoints>=500};
}
