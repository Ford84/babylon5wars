// Canonical B5W hex-lane sectors (clockwise from bow); all boundary lanes are included.
// For 60-degree lattice rays, positive-area overlap includes the boundary-centred hex row;
// the next parallel row is outside the boundary. No floating point is needed.
// Noncanonical/custom arcs return null to retain their existing angular interpretation.
const directions=[[1,-1],[1,0],[0,1],[-1,1],[-1,0],[0,-1]];
const mod=(x,n)=>(x%n+n)%n;
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
export function canonicalHexLaneArc({q,r,facing,rolled=false,arc}){
 if(!arc?.verified||![q,r,facing].every(Number.isSafeInteger)||facing<0||facing>5||q===0&&r===0)return null;
 const {start,end}=arc;
 if(![start,end].every(x=>Number.isFinite(x)&&x%60===0))return null;
 const span=mod(end-start,360);
 if(!span||arc.coverageDegrees!=null&&arc.coverageDegrees!==span)return null;
 const first=directions[mod(facing+(rolled?-end:start)/60,6)],last=directions[mod(facing+(rolled?-start:end)/60,6)];
 const p=[q,r],left=cross(first,p)>=0,right=cross(p,last)>=0;
 return span<=180?left&&right:left||right;
}

// Composite source arcs preserve separated lobes instead of filling the gap.
export function validCompositeArc(arc){
 if(!arc||!Object.hasOwn(arc,'additionalSectors'))return true;
 const extra=arc.additionalSectors;if(!Array.isArray(extra)||extra.length!==1)return false;
 const sectors=[arc,...extra],parts=[];
 for(const s of sectors){
  if(!s||s.verified!==true||s!==arc&&Object.hasOwn(s,'additionalSectors')||![s.start,s.end,s.coverageDegrees].every(Number.isFinite)||s.start<0||s.start>=360||s.end<0||s.end>=360||s.coverageDegrees<=0||s.coverageDegrees>=360||mod(s.end-s.start,360)!==s.coverageDegrees)return false;
  if(s.start<s.end)parts.push([s.start,s.end]);else {parts.push([s.start,360]);if(s.end>0)parts.push([0,s.end]);}
 }
 return sectors.reduce((n,s)=>n+s.coverageDegrees,0)<360&&parts.every((p,i)=>parts.every((q,j)=>i===j||Math.min(p[1],q[1])<=Math.max(p[0],q[0])));
}
