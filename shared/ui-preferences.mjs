export const DEFAULT_UI=Object.freeze({preview:true,facing:true,travel:true,pivot:true,score:true,labels:true,animation:'normal',hudSize:'normal',hudOpacity:95});
export const UI_STORAGE_KEY='b5w-ui-workspace-v1';
export function readUiPreferences(storage){
 try{const v=JSON.parse(storage?.getItem(UI_STORAGE_KEY)??'{}');return {...DEFAULT_UI,
  ...Object.fromEntries(['preview','facing','travel','pivot','score','labels'].filter(k=>typeof v[k]==='boolean').map(k=>[k,v[k]])),
  ...(['normal','fast','instant'].includes(v.animation)?{animation:v.animation}:{}),
  ...(['compact','normal','large'].includes(v.hudSize)?{hudSize:v.hudSize}:{}),
  ...(Number.isFinite(v.hudOpacity)&&v.hudOpacity>=60&&v.hudOpacity<=100?{hudOpacity:v.hudOpacity}:{})};}catch{return {...DEFAULT_UI};}
}
