// Convert cumulative damage into visible markers without changing stored damage.
export function megaboxMarkers(cells, damage) {
 if (!Number.isSafeInteger(damage) || damage < 0) throw new RangeError('Invalid damage');
 const ordered=cells.map((cell,index)=>({cell,index,value:cell.value??1})).sort((a,b)=>b.value-a.value||a.index-b.index);
 if(ordered.some(x=>!Number.isSafeInteger(x.value)||x.value<1))throw new RangeError('Invalid cell value');
 let remaining=damage;
 const marked=[];
 for(const x of ordered)if(remaining>=x.value){marked.push(x.index);remaining-=x.value;}
 return {marked,remaining};
}
