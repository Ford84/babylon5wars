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

// Compact UI/availability path. Keep one minimum-engine-cost and one
// minimum-overthrust allocation per directional split, not permutations.
// A drive may contribute to only one group; prior directions remain locked.
export function representativeBioManoeuvreAllocations({cost,groups,ratings,prior={},ledger={},effects={}}){
 if(!Number.isSafeInteger(cost)||cost<0||groups.length>2)return [];
 if(cost===0)return [{allocation:{},directions:{}}];
 if(!groups.length||groups.some(d=>d!=='any'&&!BIO_DIRECTIONS.includes(d)))return [];
 const ids=Object.keys(ratings).filter(id=>Number.isSafeInteger(ratings[id])&&ratings[id]>0);
 const splits=groups.length===1?[[cost,0]]:[...new Set([Math.ceil(cost/2),Math.floor(cost/2)])].map(n=>[n,cost-n]);
 const results=[];
 for(const [left,right] of splits)for(const safeFirst of [false,true]){
  let dp=new Map([['0:0',{a:0,b:0,cost:0,risk:0,allocation:{},directions:{}}]]);
  const better=(a,b)=>!b||(safeFirst?a.risk-b.risk||a.cost-b.cost:a.cost-b.cost||a.risk-b.risk)<0;
  for(const id of ids){
   const rating=ratings[id],used=ledger[id]?.used??0,e=effects[id]??{},next=new Map(dp);
   for(const prev of dp.values())for(let g=0;g<groups.length;g++){
    const d=groups[g]==='any'?(prior[id]??'aft'):groups[g];
    if(prior[id]&&prior[id]!==d)continue;
    const cap=Math.min(g===0?left-prev.a:right-prev.b,Math.max(0,2*rating-used));
    for(let n=1;n<=cap;n++){
     const a=prev.a+(g===0?n:0),b=prev.b+(g===1?n:0);
     const row={a,b,cost:prev.cost+n*(1+(e.efficiencyLosses??0))+(used===0?(e.outletFailures??0):0),
      risk:prev.risk+Math.max(0,used+n-rating)-Math.max(0,used-rating),
      allocation:{...prev.allocation,[id]:n},directions:{...prev.directions,[id]:d}};
     const key=a+':'+b;if(better(row,next.get(key)))next.set(key,row);
    }
   }
   dp=next;
  }
  const best=dp.get(left+':'+right);
  if(best){const row={allocation:best.allocation,directions:best.directions};if(!results.some(x=>JSON.stringify(x)===JSON.stringify(row)))results.push(row);}
 }
 return results;
}
