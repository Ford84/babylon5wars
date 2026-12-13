// Original WCR Version 2: 2E/WCR, page 1. Compact disabled source facts.
// Full polygon/cell evidence is in the local preparation archive. These
// are deliberately not canonical hulls or approved import bundles.
const freeze=o=>{if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
export const DAVEROUS_ID='centauri-daverous-v2-2e-wcr',WORTHUS_ID='centauri-worthus-v2-2e-wcr',LEGION_A_ID='centauri-legion-a-v2-2e-wcr',LEGION_B_ID='centauri-legion-b-v2-2e-wcr';
export const STAGE6_ARCHIVE_SHA256='87e6d7a273d641fefb2a51bedd714db3f01111d0a19955d106739e7f23a59da9';
const L='light-particle-beam',T='tactical-laser',I='imperial-laser';
const dsrc='41c5d31a4cf083f429964ff76834cf89a3ed57b06733c4c62051709cd78a16c5',wsrc='052dabfa284e97a0bb05dd2223101162da8f09fe8175e5a037ac90534c4f060c',osrc='f04b1c692c723716009d5cd63ba908b4df0e6d763a17689f68fb656cb2831f73';
const s=(id,kind,section,armour,boxes,sourceGroup,extra={})=>({id,kind,section,armour,boxes,sourceGroup,...extra});
const w=(n,weaponId,section,armour,boxes,sourceGroup,extra={})=>s('weapon_'+n,'weapon',section,armour,boxes,sourceGroup,{mountNumber:n,weaponId,...extra});
const st=(section,a,boxes,mega,group)=>s(section+'_structure','structure',section,a,boxes,group,{megaboxes:mega});
const sides=['forward','port','starboard','aft'];
const arcsD={forward:[270,90,540],port:[180,0,558],starboard:[0,180,567],aft:[90,270,549],primary:[0,360,350]};
const arcsW={forward:[300,60,1217],port:[210,330,1832],starboard:[30,150,1841],aft:[120,240,1529],primary:[0,360,499],forward_port:[270,0,1567],forward_starboard:[0,90,1946],aft_port:[180,270,2004],aft_starboard:[90,180,2059]};
const arc=([start,end,sourcePathSequence])=>({start,end,coverageDegrees:(end-start+360)%360||360,sourcePathSequence,verified:false});
const D=[],W=[];
for(const [idx,sec,sg,rg,cg,tg,lg,rg2] of [[0,'forward',10,6,5,7,8,9],[1,'port',20,14,23,21,11,29],[2,'starboard',19,15,24,22,12,30],[3,'aft',31,35,34,36,32,33]]){
 D.push(st(sec,4,35,5,sg),s(sec+'_reactor','reactor',sec,4,16,rg),s('cargo_'+'abcd'[idx],'cargo',sec,4,20,cg,{transferRate:3}),w(idx+1,T,sec,4,5,tg),w(idx*2+5,L,sec,4,2,lg),w(idx*2+6,L,sec,4,2,rg2));
}
D.push(st('primary',4,55,5,16),s('reactor','reactor','primary',4,24,17),s('command','command','primary',4,25,18),s('hangar','hangar','primary',4,16,13,{iconValue:6,fighters:12,shuttles:4,allowedFighterClass:'light fighter'}),s('sensors_port','sensor','primary',4,16,25,{iconValue:6,power:3}),s('sensors_starboard','sensor','primary',4,16,26,{iconValue:6,power:3}),w(13,L,'primary',4,2,27),w(14,L,'primary',4,2,28));
for(const [idx,sec,sg,rg,cg,tg,lg,rg2] of [[0,'forward',11,9,8,5,6,7],[1,'port',29,21,33,30,26,35],[2,'starboard',28,22,34,31,27,36],[3,'aft',46,52,51,55,53,54]]){
 W.push(st(sec,5,54,6,sg),s(sec+'_reactor','reactor',sec,5,25,rg),s('cargo_'+'abcd'[idx],'cargo',sec,5,25,cg,{transferRate:3}),w(idx+7,T,sec,5,5,tg),w(idx*2+13,L,sec,5,2,lg),w(idx*2+14,L,sec,5,2,rg2));
}
for(const [idx,sec,adjacentSections,hg,ig,lg,rg] of [[0,'forward_port',['forward','port'],16,14,13,18],[1,'forward_starboard',['forward','starboard'],15,12,10,17],[2,'aft_port',['aft','port'],43,47,42,49],[3,'aft_starboard',['aft','starboard'],44,48,45,50]]){
 W.push(s('hangar_'+sec,'hangar',sec,5,6,hg,{iconValue:6,fighters:6,shuttles:0,adjacentSections}),w(idx+1,I,sec,5,8,ig,{adjacentSections}),w(idx*2+21,L,sec,5,2,lg,{adjacentSections}),w(idx*2+22,L,sec,5,2,rg,{adjacentSections}));
}
W.push(st('primary',6,50,10,23),s('reactor','reactor','primary',6,48,32),s('command_port','command','primary',6,25,19),s('command_starboard','command','primary',6,25,20),s('sensors_port','sensor','primary',6,24,24,{iconValue:8,power:4}),s('sensors_starboard','sensor','primary',6,24,25,{iconValue:8,power:4}),s('hangar','hangar','primary',6,4,41,{iconValue:1,fighters:0,shuttles:4}),w(5,I,'primary',6,8,39),w(6,I,'primary',6,8,40),w(11,T,'primary',6,5,37),w(12,T,'primary',6,5,38));
const A=[st('primary',4,24,0,5),s('sensors','sensor','primary',4,6,9,{iconValue:6,power:3}),s('reactor','reactor','primary',4,6,7),s('pivot_thruster','thruster','primary',3,4,15,{printedRating:null}),w(1,T,'primary',3,5,1,{arc:[270,90,53]}),w(2,T,'primary',3,5,2,{arc:[270,90,62]}),w(3,L,'primary',2,2,11,{arc:[180,0,603]}),w(4,L,'primary',2,2,12,{arc:[0,180,612]})];
const B=[st('primary',4,24,0,19),s('sensors','sensor','primary',4,6,23,{iconValue:6,power:3}),s('reactor','reactor','primary',4,6,21),s('pivot_thruster','thruster','primary',3,4,29,{printedRating:null}),w(1,I,'primary',3,8,17,{arc:[300,60,325]}),w(2,L,'primary',2,2,25,{arc:[180,0,150]}),w(3,L,'primary',2,2,26,{arc:[0,180,159]})];
const dSide=[[1,3,L],[4,5,T],[6,9,'cargo'],[10,10,'reactor'],[11,18,'structure'],[19,20,'primary']];
const dPri=[[1,11,'structure'],[12,12,L],[13,14,'sensor'],[15,16,'hangar'],[17,18,'reactor'],[19,20,'command']];
const wSide=[[1,2,I],[3,5,L],[6,7,T],[8,9,'cargo'],[10,10,'reactor'],[11,11,'hangar'],[12,18,'structure'],[19,20,'primary']];
const wPri=[[1,9,'structure'],[10,11,I],[12,13,T],[14,16,'sensor'],[17,17,'hangar'],[18,18,'reactor'],[19,20,'command']];
const oPri=[[1,9,'structure'],[10,11,'thruster'],[12,14,'laser'],[15,16,L],[17,18,'sensor'],[19,20,'reactor']];
function record(id,name,stem,sha256,year,combatPoints,rammingFactor,defence,sensorStrength,systems,arcs,side,primary,fighters,shuttles,extra={}){
 const osat=!arcs;
 const tracks=systems.map(x=>({...x,...(x.kind==='weapon'?{arc:arc(x.arc??arcs[x.section])}:{})}));
 const shipBoxes=tracks.reduce((n,x)=>n+x.boxes,0),megaboxes=tracks.reduce((n,x)=>n+(x.megaboxes??0),0);
 return {id,name,faction:'Centauri Republic',class:osat?'osat':'enormous',source:{publication:'Wars of the Centauri Republic',revision:'Version 2: 2E/WCR',archiveMember:'Wars of the Centauri Republic/centauri '+stem+'.pdf',page:1,sha256},serviceYear:year,combatPoints,rammingFactor,sensorStrength,defence:{forward:defence,aft:defence,port:defence,starboard:defence},extraPower:0,initiativeBonus:osat?12:0,jumpDelay:null,conventionalMovementPrinted:null,selectable:false,automaticCombatReady:false,registrationAllowed:false,shipBoxes,megaboxes,damagePoints:shipBoxes+9*megaboxes,shuttleBoxes:shuttles*9,systems:tracks,weaponMounts:tracks.filter(x=>x.kind==='weapon'),sectionArcs:Object.fromEntries(Object.entries(arcs??{}).map(([k,v])=>[k,arc(v)])),physicalSections:osat?['primary']:[...sides,'primary'],hitCharts:{primary,...(side?Object.fromEntries(sides.map(k=>[k,side])):{})},fighters,shuttles,...extra};
}
export const CENTAURI_STAGE6_CANDIDATES=freeze([
 record(DAVEROUS_ID,'Daverous Civilian Base','daverous civilian base',dsrc,2003,850,440,20,12,D,arcsD,dSide,dPri,12,4),
 record(WORTHUS_ID,'Worthus Starbase','worthus starbase',wsrc,2001,2000,600,21,16,W,arcsW,wSide,wPri,24,4,{specialSectionNote:'Angled systems hit on either adjacent section and fall off only if both adjacent sections are lost'}),
 record(LEGION_A_ID,'Legion-A Orbital Satellite','legion orbital satellites',osrc,1966,175,30,10,6,A,null,null,oPri,0,0,{printedSheetCount:4,copiesOfVariant:2,unmannedReviewPending:true}),
 record(LEGION_B_ID,'Legion-B Orbital Satellite','legion orbital satellites',osrc,1966,125,30,10,6,B,null,null,oPri,0,0,{printedSheetCount:4,copiesOfVariant:2,unmannedReviewPending:true})
]);
export const stage6Candidate=id=>CENTAURI_STAGE6_CANDIDATES.find(h=>h.id===id)??null;
// Pure source-specific helpers. Only the original reviewed Worthus geometry
// is accepted. Not installed into battle routing or base power until the
// shared-reactor allocation and called-shot/overflow integration is resolved.
function worthus(h){if(h?.id!==WORTHUS_ID||h.source?.sha256!==wsrc)throw new RangeError('Expected exact Worthus source');return stage6Candidate(WORTHUS_ID);}
const matches=(s,token)=>s.kind===token||s.weaponId===token;
export function worthusSectionHitCandidates(h,section,token){
 const source=worthus(h);if(!source.physicalSections.includes(section))throw new RangeError('Expected physical Worthus section');
 return source.systems.filter(s=>(s.section===section||s.adjacentSections?.includes(section))&&matches(s,token)).map(s=>s.id);
}
export function worthusSectionLossSystems(h,lostSections){
 const source=worthus(h);if(!Array.isArray(lostSections)||lostSections.some(sec=>!sides.includes(sec)))throw new RangeError('Expected physical side sections');
 const lost=new Set(lostSections);
 return source.systems.filter(s=>s.adjacentSections?s.adjacentSections.every(sec=>lost.has(sec)):lost.has(s.section)).map(s=>s.id);
}
