import {campaignEnabled} from './campaign-state.mjs';
// Core capability contract. No dependency on optional designer implementation.
const enabled=v=>v===undefined||v===true||v==='true'||v==='1';
export function moduleFeatures(env={}){
 const master=enabled(env.STARSHIP_DESIGNER_ENABLED);
 return {grandCampaign:{enabled:env.GRAND_CAMPAIGN_ENABLED===true||env.GRAND_CAMPAIGN_ENABLED==='true'||env.GRAND_CAMPAIGN_ENABLED==='1'},tacticalCampaign:{enabled:campaignEnabled(env)},starshipDesigner:{enabled:master,experimentalBattles:master&&enabled(env.STARSHIP_EXPERIMENTAL_BATTLES_ENABLED),balanceLaboratory:master&&enabled(env.STARSHIP_BALANCE_LAB_ENABLED)}};
}

