// Only the reviewed Drazi satellite sheets use this generic OSAT capability.
const sheets=Object.freeze({
 'drazi-dudroma-a-v2-2e-s8':'c1f5ce6428d8b6cc553fc9d138aad66ae1c9e16084f93c2a38fe27dadd8447f1',
 'drazi-dudroma-b-v2-2e-s8':'c1f5ce6428d8b6cc553fc9d138aad66ae1c9e16084f93c2a38fe27dadd8447f1',
 'drazi-dudroma-c-v1-2e-s8':'175fb14f1efd1a4e221bb60a362f9616fdb3fcae10129b975aaff558aa5a5677',
 'drazi-shodroma-v2-2e-sf':'d203718a2d77265c16d0bb81bd99defacf5b8af2cd2a686971660b0eb4b2d832'
});
export function reviewedDraziOsatSource(h){
 return h?.faction==='Drazi Freehold'&&h.class==='osat'&&h.unmanned===true&&Object.hasOwn(sheets,h.id)&&h.source?.sha256===sheets[h.id];
}
