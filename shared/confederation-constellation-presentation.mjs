import index from '../docs/historical-scs/constellation/confederation-migration-index.json' with {type:'json'};

export const CONFEDERATION_SHEET='/images/confederation-constellation-v2-schematic.svg';
const {scale,translate:[tx,ty]}=index.transform;
const toSheet=([x,y,r,b])=>[x*scale+tx,y*scale+ty,r*scale+tx,b*scale+ty];
const cells=new Map(index.systems.flatMap(s=>s.cells.map(c=>
  [c.id,toSheet([c.xy[0],c.xy[1],c.xy[0]+6.75,c.xy[1]+6.75])])));
const bounds=boxes=>[
  Math.min(...boxes.map(b=>b[0])),Math.min(...boxes.map(b=>b[1])),
  Math.max(...boxes.map(b=>b[2])),Math.max(...boxes.map(b=>b[3]))
];
const mounts=new Map(index.systems.filter(s=>/^(phaser_|interceptor_|heavy_interceptor_|photon_)/.test(s.id))
  .map(s=>[s.id,bounds(s.cells.map(c=>cells.get(c.id)))]));
const shieldSource={forward:[284.4,165.9],starboard:[508.4,432.8],aft:[285.1,749.3],port:[121.8,441.6]};
const shields=Object.fromEntries(Object.entries(shieldSource).map(([face,[x,y]])=>
  [face,[x*scale+tx,y*scale+ty]]));

export function confederationPresentation(hull){
  return hull?.id===index.hullId && hull.dataRevision===1 &&
    hull.scsImage==='/images/confederation-constellation-v1-schematic.svg'
    ? {sheet:CONFEDERATION_SHEET}:null;
}
export const confederationCell=id=>cells.get(id);
export const confederationMountBounds=id=>mounts.get(id);
export const confederationShieldLabels=()=>shields;
