import {fail} from './http.mjs';
import {moduleFeatures} from '../shared/module-features.mjs';
import {campaignEnabled} from '../shared/campaign-state.mjs';
// Only catalogue/approval routes go through this switch. Saved battle runtime is core.
export async function optionalModuleRoute(context){
 const {path,req,env}=context;
 if(path==='/api/grand-campaigns'||path.startsWith('/api/grand-campaigns/')){
  const {grandCampaignRoute}=await import('./grand-campaign-routes.mjs');
  return grandCampaignRoute(context);
 }
 if(path==='/api/campaigns'||path.startsWith('/api/campaigns/')){
  if(!campaignEnabled(env))return fail('Tactical Campaign disabled',404);
  const [{campaignRoute},{campaignFleetRules}]=await Promise.all([import('./campaign-routes.mjs'),import('../shared/campaign-fleet.mjs')]);
  return campaignRoute(context,campaignFleetRules);
 }
 if(path!=='/api/shipyard'&&!path.startsWith('/api/shipyard/'))return null;
 const f=moduleFeatures(env).starshipDesigner;
 if(!f.enabled)return fail('Starship Designer disabled',403);
 if(!f.experimentalBattles&&(path.endsWith('/solo-test')||path.endsWith('/approval')&&req.method!=='GET'))return fail('New experimental battles disabled',403);
 if(!f.balanceLaboratory&&path.endsWith('/balance-input'))return fail('Combat Balance Laboratory disabled',403);
 const {shipyardModuleRoute}=await import('../modules/starship-designer/integration/routes.mjs');
 return shipyardModuleRoute(context);
}
