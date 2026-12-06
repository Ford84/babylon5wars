import {fail} from './http.mjs';
import {moduleFeatures} from '../shared/module-features.mjs';
// Only catalogue/approval routes go through this switch. Saved battle runtime is core.
export async function optionalModuleRoute(context){
 const {path,req,env}=context;
 if(path!=='/api/shipyard'&&!path.startsWith('/api/shipyard/'))return null;
 const f=moduleFeatures(env).starshipDesigner;
 if(!f.enabled)return fail('Starship Designer disabled',403);
 if(!f.experimentalBattles&&(path.endsWith('/solo-test')||path.endsWith('/approval')&&req.method!=='GET'))return fail('New experimental battles disabled',403);
 if(!f.balanceLaboratory&&path.endsWith('/balance-input'))return fail('Combat Balance Laboratory disabled',403);
 const {shipyardModuleRoute}=await import('../modules/starship-designer/integration/routes.mjs');
 return shipyardModuleRoute(context);
}
