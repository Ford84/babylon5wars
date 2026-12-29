// One manifest of distinct regression cases; original specialist scripts remain runnable.
// Every case has a stable ID, preserving separate screenshots/results for repeated script invocations.
const c=(script,args=[],id=script.replace(/\.mjs$/,''))=>({script,args,id});
const ship=(id,period)=>c('stage2-browser-acceptance.mjs',['--ship='+id,...(period?['--period='+period]:[])],id);
export const BROWSER_SUITES=Object.freeze({
 'heavy-gunboat-artwork':{server:'vite',cases:[c('heavy-gunboat-artwork-browser.mjs')]},
 'tfs-models':{server:'vite',cases:[c('tfs-model-visual-browser.mjs')]},
 'ship-scs':{server:'vite',cases:[c('stage2-browser-acceptance.mjs'),c('showcase-scs-browser.mjs'),c('federation-constellation-browser.mjs'),c('minbari-scs-browser.mjs')]},
 'ship-centauri':{server:'vite',cases:[ship('centauri-altaron-v2-2e-v4'),ship('centauri-emperors-transport-v2-2e-sf'),ship('centauri-primus-maximus-v2-2e-v4'),ship('centauri-accelerator-primus-v1-2e-s5','2090-2205'),ship('centauri-accelerator-primus-v1-2e-s5-2206','2206+'),ship('centauri-kendari-upgraded-v2-2e-sf2','2193-2195'),ship('centauri-kendari-upgraded-v2-2e-sf2-2196','2196+')]},
 'ship-minbari':{server:'vite',cases:['ashinta-v2-2e-sf','grey-sharlin-v2-2e-sf','neshatan-v2-2e-sf','rolentha-v2-2e-sf2','sharaal-v2-2e-sf','tigarin-v4-2e-v4','tradana-v1-2e-s3','trolata-v4-2e-v4',"esharan-v2-2e-sf","retlata-v2-2e-sf2","rogata-v2-2e-sf","shargoti-v2-2e-sf","torotha-v2-2e-sf","troligan-v2-2e-sf","shaveen-v1-2e-rpp","shaveen-police-leader-v3-2e-v4","rolatha-v1-2e-rp2"].map(x=>ship('minbari-'+x)).concat(c('stage2-browser-acceptance.mjs',['--fighter=tishat'],'tishat'))},
 'small-craft':{server:'worker',cases:[c('secundus-shuttle-browser-smoke.mjs'),c('breaching-pod-browser-smoke.mjs'),c('white-star-browser-smoke.mjs'),c('churio-boarding-browser-acceptance.mjs'),c('carrier-browser-acceptance.mjs')]},
 interface:{server:'worker',cases:[c('babylon5-font-browser.mjs'),c('scs-positioned-text-browser.mjs'),c('showcase-scs-desktop-browser.mjs'),c('self-repair-browser-smoke.mjs'),c('churio-browser-smoke.mjs'),c('map-environment-browser-smoke.mjs'),c('campaign-browser-smoke.mjs'),c('campaign-battle-browser-smoke.mjs')]},
 tactical:{server:'vite',cases:[c('jump-point-browser.mjs'),c('minbari-tactical-acceptance.mjs',['--regression-only']),c('small-craft-tactical-browser.mjs'),c('tactical-lod-browser.mjs'),c('gpu-optimisation-benchmark.mjs')]},
 performance:{server:'vite',cases:[c('stage3-fleet-performance.mjs'),c('stage3-worker-performance.mjs')]},
 'planet-cracker':{server:'worker',cases:[c('planet-cracker-browser.mjs'),c('planet-cracker-browser.mjs',['--victory'],'planet-cracker-victory')]},
 ai:{server:'worker',cases:[c('ai-opponent-browser-smoke.mjs'),c('ai-npc-browser-smoke.mjs')]},
 api:{server:'worker',cases:[c('solo-circle-browser-smoke.mjs'),c('lobby-preview-browser-smoke.mjs'),c('hyperspace-current-browser-smoke.mjs')]},
 'gpu-runtime':{server:'vite',cases:[c('gpu-runtime-browser.mjs')]},
 'fleet-comparison':{server:'vite',cases:[c('stage3-fleet-performance.mjs',['--compare'],'fleet-performance-comparison')]},
 'animated-planets':{server:'vite',cases:[c('animated-planets-browser.mjs'),c('tactical-graphics-browser.mjs')]},
 'battle-fullscreen':{server:'worker',cases:[c('battle-fullscreen-browser.mjs')]},
 'hyperspace-terrain':{server:'vite',cases:[c('hyperspace-terrain-browser.mjs')]}
});
