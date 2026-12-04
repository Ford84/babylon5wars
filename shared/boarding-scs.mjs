import {shuttleBoxes} from './flyer-shuttle.mjs';
export function boardingScsCards(pods){
 return pods.map((craft,i)=>{const x=30+(i%2)*282,y=96+Math.floor(i/2)*128,boxes=shuttleBoxes(craft),damage=craft.status==='destroyed'?boxes:Math.max(0,Math.min(boxes,craft.public_state?.damage?.shuttleDamage??craft.damage??0));return {craft,x,y,boxes,damage,rects:Array.from({length:boxes},(_,j)=>[x+8+j*6.75,y+96,6.75,6.75])};});
}
