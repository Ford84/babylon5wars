// Source transcription only. See docs/tfs/drazi-satellite-source-review.md.
// Weapon arcs and physical damage tracks require SCS mapping before activation.
const standardBeam=Object.freeze({name:'Standard Particle Beam',damage:'1d10+6',rangePenalty:[-1,1],fireControl:[4,4,4],intercept:-2,rate:1,mode:'Standard'});
const particleCannon=Object.freeze({name:'Particle Cannon',damage:'2d10+15',rangePenalty:[-1,2],fireControl:[5,4,2],intercept:-1,rate:2,mode:'Raking'});
const heavyPlasma=Object.freeze({name:'Heavy Plasma Cannon',damage:'4d10+8',rangePenalty:[-2,3],fireControl:[3,1,-5],intercept:null,rate:3,mode:'Standard',damagePerRange:[-1,2]});
const dudromaWeapons=main=>Object.freeze([{...main,mounts:2},{...standardBeam,mounts:2}]);
export const DRAZI_OSAT_SOURCE=Object.freeze({
 'dudroma-a':Object.freeze({year:1938,points:165,defence:[11,11],extraPower:0,initiative:12,ramming:30,quantity:4,sha256:'c1f5ce6428d8b6cc553fc9d138aad66ae1c9e16084f93c2a38fe27dadd8447f1',weapons:dudromaWeapons(particleCannon)}),
 'dudroma-b':Object.freeze({year:1998,points:175,defence:[11,11],extraPower:0,initiative:12,ramming:30,quantity:4,sha256:'c1f5ce6428d8b6cc553fc9d138aad66ae1c9e16084f93c2a38fe27dadd8447f1',weapons:dudromaWeapons(heavyPlasma)}),
 'dudroma-c':Object.freeze({year:2019,points:170,defence:[11,11],extraPower:2,initiative:12,ramming:30,quantity:4,sha256:'175fb14f1efd1a4e221bb60a362f9616fdb3fcae10129b975aaff558aa5a5677',weapons:[{mounts:1,name:'Particle Hammer',damage:'2d10+15',rangePenalty:[-1,3],fireControl:[3,1,-2],intercept:null,rate:4,mode:'Standard'},{...standardBeam,mounts:2}]}),
 shodroma:Object.freeze({year:2226,points:300,defence:[10,10],extraPower:0,initiative:13,ramming:30,quantity:4,sha256:'d203718a2d77265c16d0bb81bd99defacf5b8af2cd2a686971660b0eb4b2d832',weapons:[{mounts:1,name:'Heavy Particle Cannon',damage:'6d10+60',rangePenalty:[-1,3],fireControl:[6,4,0],intercept:null,rate:6,mode:'Raking'},{...standardBeam,mounts:2}]})
});
