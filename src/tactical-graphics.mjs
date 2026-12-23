// Presentation only: no graphics choices enter a saved battle or rule calculation.
export const GRAPHICS_KEY='b5w_tactical_graphics';
export const GRAPHICS_CHOICES=Object.freeze({auto:'Automatic',performance:'Performance',balanced:'Balanced',high:'High'});
export const GRAPHICS_PROFILES=Object.freeze({
 performance:Object.freeze({pixelRatio:1,pixelBudget:1500000,antialias:false,fps:15,density:.25,planet:'standard',detailed:false,loads:1,animateAt:100}),
 balanced:Object.freeze({pixelRatio:1.5,pixelBudget:3000000,antialias:true,fps:24,density:.5,planet:'high',detailed:true,loads:1,animateAt:100}),
 high:Object.freeze({pixelRatio:2,pixelBudget:8000000,antialias:true,fps:30,density:1,planet:'ultra',detailed:true,loads:2,animateAt:100})
});
export const normaliseGraphics=value=>Object.hasOwn(GRAPHICS_CHOICES,value)?value:'auto';
export function readGraphics(storage){try{return normaliseGraphics(storage?.getItem(GRAPHICS_KEY));}catch{return 'auto';}}
export function saveGraphics(storage,value){try{storage?.setItem(GRAPHICS_KEY,normaliseGraphics(value));}catch{}}
export function resolveGraphics(value,device={}){
 const choice=normaliseGraphics(value);
 if(choice!=='auto')return choice;
 const appleTouch=/iPad|iPhone|iPod/i.test(device.userAgent??'')||(/Mac/i.test(device.platform??'')&&device.maxTouchPoints>1);
 if(appleTouch||device.deviceMemory>0&&device.deviceMemory<=4)return 'performance';
 if(/Android|Mobile/i.test(device.userAgent??'')||device.maxTouchPoints>1)return 'balanced';
 return 'high';
}
export function graphicsPixelRatio(profile,width,height,dpr=1){
 return Math.min(Math.max(.25,dpr),profile.pixelRatio,Math.sqrt(profile.pixelBudget/Math.max(1,width*height)));
}
// Even deterministic sampling, not a prefix: preserve coverage across the whole footprint.
export function visualSample(items,fraction){
 if(!items.length||fraction>=1)return items;
 const count=Math.max(1,Math.round(items.length*fraction));
 return Array.from({length:count},(_,i)=>items[Math.floor((i+.5)*items.length/count)]);
}
export function visualPoint(item){
 if(Number.isFinite(item.x)&&Number.isFinite(item.z))return [item.x,item.y??0,item.z];
 if(item.start&&item.end)return item.start.map((v,i)=>(v+item.end[i])/2);
 if(item.points?.length)return item.points[Math.floor(item.points.length/2)];
 return null;
}
// Bounded spatial batches let distant and off-camera portions sleep independently.
export function visualBatches(plan,keys,size=96){
 const groups=new Map();
 for(const key of keys)for(const item of plan[key]??[]){
  const p=visualPoint(item);const id=p?Math.floor(p[0]/size)+':'+Math.floor(p[2]/size):'all';
  if(!groups.has(id))groups.set(id,Object.fromEntries(keys.map(k=>[k,[]])));
  groups.get(id)[key].push(item);
 }
 return [...groups.values()].map(group=>({...plan,...group}));
}
export function visualBounds(items,padding=28){
 const points=items.flatMap(item=>item.start&&item.end?[item.start,item.end]:item.points??[visualPoint(item)]).filter(Boolean);
 if(!points.length)return null;
 const min=[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))-padding),max=[0,1,2].map(i=>Math.max(...points.map(p=>p[i]))+padding);
 return {min,max};
}
// Hysteresis avoids flickering at the activation threshold.
export function terrainAnimationActive({visible=true,hexPixels=0,wasActive=false,threshold=100}){
 return visible&&hexPixels>=(wasActive?threshold*.85:threshold);
}

 // One failure notification per renderer; never submit draws after loss or retirement.
export function tacticalContextGuard(onUnavailable){
 let retired=false,lost=false;
 return {
  canRender(context){return !retired&&!lost&&!context.isContextLost();},
  lose(event){event.preventDefault();if(retired||lost)return;lost=true;onUnavailable(event.statusMessage||'WebGL context lost');},
  retire(){retired=true;}
 };
}

// Celestial rotation is independent of zoom. Local effects require proximity.
export function terrainEffectAnimationActive({celestial=false,graphics=null,hasView=false,visible=true,hexPixels=0,wasActive=false}){
 return celestial||(!graphics?visible:hasView&&terrainAnimationActive({visible,hexPixels,wasActive,threshold:graphics.animateAt}));
}

// Respect actual WebGL framebuffer and viewport limits, not user-agent guesses.
export function framebufferPixelRatio(ratio,width,height,gl){
 let max=Infinity,viewport=[Infinity,Infinity];
 try{const n=gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);if(Number.isFinite(n)&&n>0)max=n;}catch{}
 try{const v=gl.getParameter(gl.MAX_VIEWPORT_DIMS);if(v?.length>=2)viewport=Array.from(v,x=>Number.isFinite(x)&&x>0?x:Infinity);}catch{}
 return Math.min(ratio,max/Math.max(1,width),max/Math.max(1,height),viewport[0]/Math.max(1,width),viewport[1]/Math.max(1,height));
}
