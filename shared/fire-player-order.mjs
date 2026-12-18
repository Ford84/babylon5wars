import {rollDice} from './dice.mjs';
// A single persisted draw governs the conventional ship-fire sequence.
export function drawFirePlayerOrder(shots, ships, die) {
 const owners=new Map(ships.map(s=>[s.id,s.owner_id]));
 const players=[...new Set(shots.map(s=>owners.get(s.shipId)).filter(id=>id!=null))];
 for(let i=players.length-1;i>0;i--){
  const j=rollDice(die,i+1,1,{privateTo:'server'})[0]-1;
  if(!Number.isInteger(j)||j<0||j>i)throw new RangeError('Invalid firing-order draw');
  [players[i],players[j]]=[players[j],players[i]];
 }
 return players;
}
export function fireSequenceComparator(playerOrder, ships) {
 const owners=new Map(ships.map(s=>[s.id,s.owner_id]));
 const rank=new Map((playerOrder??[]).map((id,i)=>[id,i]));
 const priority=s=>rank.get(owners.get(s.shipId))??Number.MAX_SAFE_INTEGER;
 return (a,b)=>priority(a)-priority(b)||Number(a.mode==='Special')-Number(b.mode==='Special')||a.order-b.order||String(a.id??'').localeCompare(String(b.id??''));
}
