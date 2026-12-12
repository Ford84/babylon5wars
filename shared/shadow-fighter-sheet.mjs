// Shadow Medium Fighters, 2E/SF v2 p1, PDF top-left points, rounded to 0.01 pt.
// Each flight has six independent 12-box grids, two 3-cell tendrils and one
// destroyed marker per fighter. No dropout marker exists on the source.
export const SHADOW_FIGHTER_SOURCE_SHA='86a3f84e59fa31c45d512bffe73a0f6d839365a04529fa6bb878e9fa7b0b7664';
const round=n=>Math.round(n*100)/100;
const cell=(x,y,w)=>[x,y,x+w,y+w].map(round);
export const SHADOW_FIGHTER_TRACKS=Object.freeze(Array.from({length:8},(_,i)=>{
 const row=Math.floor(i/2),x=92.25-row*2.25+(i%2)*290.25,y=253+row*132.75;
 return {flight:i+1,fighters:Array.from({length:6},(_,j)=>{
  const a=x+j*36,dx=row===3&&i%2===0?.0415:0;
  return {slot:j+1,damageBoxes:Array.from({length:12},(_,k)=>cell(a+(k%3)*9+(k<3&&k%3!==1?dx:0),y+Math.floor(k/3)*9,9)),
   diffuserBoxes:Array.from({length:2},(_,t)=>Array.from({length:3},(_,k)=>cell(a+(j===0||j===5?4.5:3.9375)+t*11.8125,y+42.75+k*6.75,6.75))),destroyedRect:cell(a+9,y+65.25,9)};
 })};
}));
// Geometry and markers use only the supplied, already-visible battle snapshot.
// Missing slots are not destroyed fighters, and do not display fictitious damage.
export function shadowFighterSheetMarkers(flight,printedFlight=1){
 const track=SHADOW_FIGHTER_TRACKS[printedFlight-1];
 if(!track||flight?.flightType!=='shadow-medium-fighter-v2-2e-sf')return [];
 return track.fighters.flatMap(t=>{
  const f=flight.fighters?.find(x=>x.slot===t.slot);if(!f)return [];
  const damage=Number.isSafeInteger(f.damage)?Math.max(0,Math.min(12,f.damage)):0;
  const stored=f.shadowDiffuser?.tendrils;
  return [...t.damageBoxes.map((rect,i)=>({slot:t.slot,kind:'structure',index:i,rect,marked:f.destroyed===true||i<damage})),
   ...(Array.isArray(stored)&&stored.length===2&&stored.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=3)?t.diffuserBoxes.flatMap((boxes,j)=>boxes.map((rect,i)=>({slot:t.slot,kind:'diffuser',tendril:j,index:i,rect,marked:i<stored[j]}))):[]),
   {slot:t.slot,kind:'destroyed',index:0,rect:t.destroyedRect,marked:f.destroyed===true||damage===12}];
 });
}
