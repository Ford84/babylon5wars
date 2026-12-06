import {shipyardTestRoute} from '../catalogue/shipyard-test-routes.mjs';
import {shipyardRoute} from '../catalogue/shipyard-routes.mjs';
export async function shipyardModuleRoute(context){return (await shipyardTestRoute(context))??(await shipyardRoute(context));}
