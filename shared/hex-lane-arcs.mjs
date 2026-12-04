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
