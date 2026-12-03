// Original Centauri Secundus Assault Cruiser, v2 2E/SF, page 1.
// Vector shaded sectors reviewed: 1/2 forward, 3 port-forward, 4 starboard-forward,
// 5/6 port 240 degrees, 7/8 starboard 240 degrees. Angles clockwise from bow.
// Source PDF SHA256: 50a96c9da9a01c19d5fd12e60e8931a8d320a435b264be30005cadd29f5b5f31
const arc=(start,end,coverageDegrees)=>Object.freeze({verified:true,start,end,coverageDegrees,orientation:'forward',source:'Official Secundus v2 SCS shaded vector firing arc'});
export const SECUNDUS_ARCS=Object.freeze({1:arc(300,60,120),2:arc(300,60,120),3:arc(240,0,120),4:arc(0,120,120),5:arc(180,60,240),6:arc(180,60,240),7:arc(300,180,240),8:arc(300,180,240)});
export const SECUNDUS_TRACTORS=Object.freeze([Object.freeze({id:'tractor_9',mountNumber:9,kind:'tractor',section:'port',armour:4,boxes:4,displayName:'Tractor Beam · Mount 9 (Port)',powerRequired:0,variablePower:true}),Object.freeze({id:'tractor_10',mountNumber:10,kind:'tractor',section:'starboard',armour:4,boxes:4,displayName:'Tractor Beam · Mount 10 (Starboard)',powerRequired:0,variablePower:true})]);
export function prepareSecundusMounts(input){
 const ship=structuredClone(input);
 if(ship.weaponMounts.length!==8)throw new RangeError('Expected eight conventional weapons');
 for(const m of ship.weaponMounts){const a=SECUNDUS_ARCS[m.mountNumber];if(!a)throw new RangeError('Unknown Secundus weapon number');m.arc={...a};}
 for(const spec of SECUNDUS_TRACTORS){const s=ship.scs.systems.find(s=>s.id===spec.id);if(!s||s.boxes!==spec.boxes||s.armour!==spec.armour||s.section!==spec.section)throw new RangeError('Tractor damage track mismatch');Object.assign(s,spec);}
 for(const chart of Object.values(ship.hitCharts))for(const row of chart)if(row[2]==='tractor_beam')row[2]='tractor';
 ship.selectable=false;ship.automaticCombatReady=false;
 return ship;
}
