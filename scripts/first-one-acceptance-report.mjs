import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {firstOneAcceptanceReport} from '../shared/first-one-release-policy.mjs';
const rows=firstOneAcceptanceReport(HULL_PROFILES);
console.log(JSON.stringify({hulls:rows,summary:{records:rows.length,active:rows.filter(x=>x.active).length,dimensionalCandidates:rows.filter(x=>x.dimensional.allowed).length}},null,2));
