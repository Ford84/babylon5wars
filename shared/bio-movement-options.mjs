// B5W Compendium, Bio-Drives: a physical system may face any one
// direction in a turn; location on the SCS is not a fixed direction.
// Enumerate disjoint physical allocations and keep actual server validation.
export const BIO_DIRECTIONS=Object.freeze(['forward','aft','port','starboard']);
export function* bioManoeuvreAllocations({cost,groups,ratings,prior={},ledger={}}){
 if(!Number.isSafeInteger(cost)||cost<0||groups.length>2)return;
 if(cost===0){yield {allocation:{},directions:{}};return;}
 if(!groups.length||groups.some(d=>d!=='any'&&!BIO_DIRECTIONS.includes(d)))return;
 const ids=Object.keys(ratings).filter(id=>Number.isSafeInteger(ratings[id])&&ratings[id]>0);
 const splits=groups.length===1?[[cost]]:[...new Set([Math.ceil(cost/2),Math.floor(cost/2)])].map(n=>[n,cost-n]);
 // Safe allocations before voluntary overthrust; do not bind an unused drive.
 for(const multiplier of [1,2])for(const needs of splits){
  function* visit(i,left,allocation,directions,over){
   if(left.every(n=>n===0)){if(multiplier===1||over)yield {allocation,directions};return;}
   if(i===ids.length)return;
   const id=ids[i],rating=ratings[id],used=ledger[id]?.used??0,cap=Math.max(0,rating*multiplier-used);
   for(let group=0;group<groups.length;group++){
    const possible=groups[group]==='any'?(prior[id]?[prior[id]]:BIO_DIRECTIONS):[groups[group]];
    for(const d of possible){
     if(prior[id]&&prior[id]!==d)continue;
     for(let n=Math.min(cap,left[group]);n>0;n--){
      const next=[...left];next[group]-=n;
      yield* visit(i+1,next,{...allocation,[id]:n},{...directions,[id]:d},over||used+n>rating);
     }
    }
   }
   yield* visit(i+1,left,allocation,directions,over);
  }
  yield* visit(0,needs,{}, {},false);
 }
}
