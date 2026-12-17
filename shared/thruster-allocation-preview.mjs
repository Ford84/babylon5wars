// Presentation/availability only: retain the authoritative movement reducer.
const LIMIT=256;
function combinations(n,k){let v=1;for(let i=1;i<=k;i++){v=v*(n+i)/i;if(v>LIMIT)return LIMIT+1;}return v;}
const groupCount=(ids,n)=>!ids.length?Number(n===0):combinations(n,ids.length-1);
const splits=(groups,cost)=>groups.length===1?[[cost]]:[...new Set([Math.ceil(cost/2),Math.floor(cost/2)])].map(n=>[n,cost-n]);
export function largeAllocationSpace(groups,cost){
 return Number.isSafeInteger(cost)&&cost>=0&&groups.length>0&&splits(groups,cost).reduce((n,split)=>n+split.reduce((p,amount,i)=>p*groupCount(groups[i],amount),1),0)>LIMIT;
}
// Exact bounded dynamic programme. Each partial output retains the cheapest
// legal allocation for that output; the alternative prioritises overthrust.
function bestGroup(ids,amount,ledger,effects,safeFirst,maxMultiplier){
 let dp=new Map([[0,{cost:0,risk:0,allocation:{}}]]);
 const better=(a,b)=>!b||(safeFirst?a.risk-b.risk||a.cost-b.cost:a.cost-b.cost||a.risk-b.risk)<0;
 for(const id of ids){
  const l=ledger[id],e=effects[id]??{},next=new Map();
  if(!l)continue;
  for(const [done,prev] of dp){
   const max=Math.min(amount-done,Math.max(0,maxMultiplier*l.rating-l.used));
   for(let n=0;n<=max;n++){
    const row={cost:prev.cost+n*(1+(e.efficiencyLosses??0))+(n>0&&l.used===0?(e.outletFailures??0):0),risk:prev.risk+Math.max(0,l.used+n-l.rating),allocation:n?{...prev.allocation,[id]:n}:prev.allocation};
    if(better(row,next.get(done+n)))next.set(done+n,row);
   }
  }
  dp=next;
 }
 return dp.get(amount)?.allocation??null;
}
export function representativeThrusterAllocations(groups,cost,ledger,effects={}, {maxMultiplier=2}={}){
 const candidates=[];
 for(const split of splits(groups,cost))for(const safeFirst of [false,true]){
  const partial=groups.map((ids,i)=>bestGroup(ids,split[i],ledger,effects,safeFirst,maxMultiplier));
  if(partial.some(a=>a===null))continue;
  const allocation=Object.assign({},...partial);
  if(!candidates.some(x=>JSON.stringify(x)===JSON.stringify(allocation)))candidates.push(allocation);
 }
 return candidates;
}
