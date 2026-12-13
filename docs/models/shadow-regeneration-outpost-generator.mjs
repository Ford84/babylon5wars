// Reproducible model generator. Original geometry: Ships of the Fleet v2 Outpost SCS.
import {writeFileSync} from 'node:fs';
function build(){
const pos=[],norm=[],uv=[],idx=[],col=[];
const TAU=Math.PI*2, N=10;
const unit=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
function vert(p,n,u,v,c){const k=pos.length/3;pos.push(...p);norm.push(...unit(n));uv.push(u,v);col.push(...c.map(x=>Math.round(Math.max(0,Math.min(1,x))*255)),255);return k;}
function tri(a,b,c){const p=i=>pos.slice(i*3,i*3+3),n=norm.slice(a*3,a*3+3);if(cross(sub(p(b),p(a)),sub(p(c),p(a))).reduce((s,x,i)=>s+x*n[i],0)<0)idx.push(a,c,b);else idx.push(a,b,c);}
function grid(rings,sides,fn){const start=pos.length/3;for(let i=0;i<=rings;i++)for(let j=0;j<=sides;j++){const q=fn(i/rings,j/sides);vert(q.p,q.n,j/sides,q.v??i/rings,q.c);}for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){const a=start+i*(sides+1)+j,b=a+sides+1;tri(a,b,a+1);tri(a+1,b,b+1);}}
function body(cx,cy,cz,rx,ry,rz,lobes=0,tint=[.7,.67,.76]){grid(20,40,(t,u)=>{const a=u*TAU,lat=(t-.5)*Math.PI,r=Math.max(.001,Math.cos(lat)),f=1+lobes*Math.cos(4*a)*r*r;return {p:[cx+rx*r*f*Math.cos(a),cy+ry*Math.sin(lat),cz+rz*r*f*Math.sin(a)],n:[r*Math.cos(a)/rx,Math.sin(lat)/ry,r*Math.sin(a)/rz],c:tint,v:t*1.5};});}
function blade(a,root,angle,length,width,depth,sweep,tint,seed){const sx=Math.cos(a)*root,sz=Math.sin(a)*root;
function centre(t){const b=angle+sweep*t;return [sx+Math.cos(b)*length*t,depth*.22*Math.sin(Math.PI*t)+.035*Math.sin(t*Math.PI*2+seed)*Math.sin(Math.PI*t),sz+Math.sin(b)*length*t];}
grid(19,N,(t,u)=>{const c=centre(t),v=unit(sub(centre(Math.min(1,t+.001)),centre(Math.max(0,t-.001)))),side=unit([v[2],0,-v[0]]),up=unit(cross(v,side)),phi=u*TAU,profile=Math.max(.008,Math.pow(1-t,.82)*(1+.12*Math.sin(t*Math.PI*3))),r=width*profile*(1+.07*Math.sin(t*TAU*3+seed)),h=depth*profile,cs=Math.cos(phi),sn=Math.sin(phi),ridge=.84+.16*Math.cos(phi*4);return {p:c.map((x,i)=>x+side[i]*r*cs*ridge+up[i]*h*sn*ridge),n:side.map((x,i)=>x*cs+up[i]*sn),c:tint.map(x=>x*(.88+.12*Math.cos(phi*2))),v:t*3+seed*.08};});}
body(0,0,0,.98,.28,.98,.16,[.76,.75,.84]);body(0,-.12,0,.78,.22,.78,.10,[.56,.55,.64]);
for(let q=0;q<4;q++){const a=-Math.PI/4+q*Math.PI/2;
 body(.65*Math.cos(a),.07,.65*Math.sin(a),.30,.27,.30,.05,[.62,.61,.76]);
 body(.65*Math.cos(a),.18,.65*Math.sin(a),.19,.15,.19,0,[.88,.79,.91]);
 for(let j=0;j<7;j++){const angle=a+(j-3)*.205;const lengths=[2.1,2.65,2.95,3.15,2.72,2.3,1.87];blade(a,.67,angle,lengths[j],.105+.012*(j%3),.115+(j===3?.035:0),.15+.022*(j-3),[.71,.70,.80],q*7+j);}
 const b=q*Math.PI/2;blade(b,.58,b,1.05,.20,.17,.018,[.62,.62,.73],q+30);
 body(1.24*Math.cos(b),.03,1.24*Math.sin(b),.14,.13,.14,0,[.89,.83,.98]);
}
function ascii(s){return Uint8Array.from(s,c=>c.charCodeAt(0));}
function cat(...xs){const a=new Uint8Array(xs.reduce((n,x)=>n+x.length,0));let o=0;for(const x of xs){a.set(x,o);o+=x.length;}return a;}
function u32(n,le=true){const a=new Uint8Array(4);new DataView(a.buffer).setUint32(0,n>>>0,le);return a;}
function crc(a){let n=0xffffffff;for(const x of a){n^=x;for(let j=0;j<8;j++)n=(n>>>1)^((n&1)?0xedb88320:0);}return (n^0xffffffff)>>>0;}
function deflate(a){const xs=[];for(let i=0;i<a.length;i+=65535){const n=Math.min(65535,a.length-i);xs.push(Uint8Array.of(i+n===a.length?1:0,n&255,n>>>8,(~n)&255,((~n)>>>8)&255),a.subarray(i,i+n));}return cat(...xs);}
function zlib(a){let x=1,y=0;for(const b of a){x=(x+b)%65521;y=(y+x)%65521;}return cat(Uint8Array.of(0x78,1),deflate(a),u32(y*65536+x,false));}
function chunk(type,data){const b=cat(ascii(type),data);return cat(u32(data.length,false),b,u32(crc(b),false));}
const size=128,pix=new Uint8Array(size*(size*3+1));for(let y=0;y<size;y++)for(let x=0;x<size;x++){const u=x/size*TAU,v=y/size*TAU;const wave=Math.sin(5*u+2*Math.sin(3*v))+Math.sin(7*v+1.7*Math.sin(4*u));const fine=Math.sin(19*u+7*v)*Math.cos(23*v-9*u);const vein=Math.exp(-Math.abs(wave)*13);const m=Math.max(0,Math.min(255,40+18*wave+13*fine+70*vein));const i=y*(size*3+1)+1+x*3;pix[i]=m*.91;pix[i+1]=m*.95;pix[i+2]=Math.min(255,m*1.11+8);}
const png=cat(Uint8Array.of(137,80,78,71,13,10,26,10),chunk("IHDR",cat(u32(size,false),u32(size,false),Uint8Array.of(8,2,0,0,0))),chunk("IDAT",zlib(pix)),chunk("IEND",new Uint8Array(0)));
const views=[],acc=[],parts=[];let off=0;
function add(bytes,target){const pad=(4-off%4)%4;if(pad){parts.push(new Uint8Array(pad));off+=pad;}const i=views.length;views.push({buffer:0,byteOffset:off,byteLength:bytes.length,...(target?{target}:{})});parts.push(bytes);off+=bytes.length;return i;}
function floats(xs){const a=new Uint8Array(xs.length*4),v=new DataView(a.buffer);xs.forEach((x,i)=>v.setFloat32(i*4,x,true));return a;}
const min=[0,1,2].map(i=>Math.min(...pos.filter((_,j)=>j%3===i))),max=[0,1,2].map(i=>Math.max(...pos.filter((_,j)=>j%3===i)));
function accessor(bytes,target,componentType,count,type,extra={}){const i=acc.length;acc.push({bufferView:add(bytes,target),componentType,count,type,...extra});return i;}
const n=pos.length/3,pa=accessor(floats(pos),34962,5126,n,"VEC3",{min,max}),na=accessor(floats(norm),34962,5126,n,"VEC3"),ua=accessor(floats(uv),34962,5126,n,"VEC2"),ca=accessor(Uint8Array.from(col),34962,5121,n,"VEC4",{normalized:true});
if(n>65535)throw Error("Index overflow");const ib=new Uint8Array(idx.length*2),iv=new DataView(ib.buffer);idx.forEach((x,i)=>iv.setUint16(i*2,x,true));const ia=accessor(ib,34963,5123,idx.length,"SCALAR"),im=add(png);
const bin=cat(...parts,new Uint8Array((4-off%4)%4));
const j={asset:{version:"2.0",generator:"B5 Wars procedural Outpost model v1"},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name:"Shadow Regeneration Outpost"}],meshes:[{primitives:[{attributes:{POSITION:pa,NORMAL:na,TEXCOORD_0:ua,COLOR_0:ca},indices:ia,material:0}]}],materials:[{name:"Organic charcoal carapace",pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:.12,roughnessFactor:.76},doubleSided:false}],textures:[{sampler:0,source:0}],samplers:[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}],images:[{bufferView:im,mimeType:"image/png"}],accessors:acc,bufferViews:views,buffers:[{byteLength:bin.length}]};
let json=ascii(JSON.stringify(j));json=cat(json,new Uint8Array((4-json.length%4)%4).fill(32));const glb=cat(ascii("glTF"),u32(2),u32(12+8+json.length+8+bin.length),u32(json.length),ascii("JSON"),json,u32(bin.length),Uint8Array.of(66,73,78,0),bin);
const gz=cat(Uint8Array.of(31,139,8,0,0,0,0,0,0,255),deflate(glb),u32(crc(glb)),u32(glb.length));
return {gz,glb,n,faces:idx.length/3,min,max};
}
const m=build();writeFileSync(process.argv[2]??'shadow-regeneration-outpost.glb.gz',m.gz);
