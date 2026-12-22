import {readFileSync,writeFileSync,lstatSync,mkdirSync,unlinkSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
export const aliases=[
  {
    "path": "public/images/earth-osat-heavy-beta-live.svg",
    "target": "public/images/earth-osat-heavy-alpha-live.svg",
    "sha": "5e541fab6cb59430ca93086adb8800f714eac4b5",
    "size": 594184
  },
  {
    "path": "public/images/earth-osat-heavy-beta-v2-schematic.svg",
    "target": "public/images/earth-osat-heavy-alpha-v2-schematic.svg",
    "sha": "833c9529b3866cd5b2ecb2143d58a0eb8992f838",
    "size": 795631
  },
  {
    "path": "public/images/minbari-ashinar-v1-2e-babcom-live.svg",
    "target": "public/images/minbari-ashinar-v1-2e-babcom-2067-live.svg",
    "sha": "1ce54dff7918d8307fc9b733dec3a1a2df90cdf0",
    "size": 375776
  },
  {
    "path": "public/images/minbari-ashinar-v1-2e-babcom-v1-schematic.svg",
    "target": "public/images/minbari-ashinar-v1-2e-babcom-2067-v1-schematic.svg",
    "sha": "ec1103d652c13ba7ccb3382edbd20e718ac73a1e",
    "size": 664641
  },
  {
    "path": "public/images/minbari-tinshara-v1-2e-babcom-live.svg",
    "target": "public/images/minbari-tinshara-v1-2e-babcom-2053-live.svg",
    "sha": "6c35f78ac555084cf163653131717d42c6a7fc17",
    "size": 372242
  },
  {
    "path": "public/images/minbari-tinshara-v1-2e-babcom-v1-schematic.svg",
    "target": "public/images/minbari-tinshara-v1-2e-babcom-2053-v1-schematic.svg",
    "sha": "711f6fc082d7dc26aabc66fc18b7fcc814509029",
    "size": 685885
  },
  {
    "path": "public/images/mograth-churio-v2-schematic.svg",
    "target": "public/images/mograth-churio-live.svg",
    "sha": "bcfd5e9f57074e4fdff996816ab9e92bfb8bc995",
    "size": 357075
  },
  {
    "path": "public/images/narn-dtarn-escort-live.svg",
    "target": "public/images/narn-dtarn-attack-live.svg",
    "sha": "3ddb17e00a0063c2de48c215aeaa08c77fea7528",
    "size": 305284
  },
  {
    "path": "public/images/narn-dtarn-plasma-live.svg",
    "target": "public/images/narn-dtarn-attack-live.svg",
    "sha": "3ddb17e00a0063c2de48c215aeaa08c77fea7528",
    "size": 305284
  },
  {
    "path": "public/images/narn-dtarn-pulse-live.svg",
    "target": "public/images/narn-dtarn-attack-live.svg",
    "sha": "3ddb17e00a0063c2de48c215aeaa08c77fea7528",
    "size": 305284
  },
  {
    "path": "public/images/narn-dtarn-escort-v4-schematic.svg",
    "target": "public/images/narn-dtarn-attack-v4-schematic.svg",
    "sha": "11c4d1c14d6882e517a9e7c3fef92c85aef7e0ee",
    "size": 621087
  },
  {
    "path": "public/images/narn-dtarn-plasma-v4-schematic.svg",
    "target": "public/images/narn-dtarn-attack-v4-schematic.svg",
    "sha": "11c4d1c14d6882e517a9e7c3fef92c85aef7e0ee",
    "size": 621087
  },
  {
    "path": "public/images/narn-dtarn-pulse-v4-schematic.svg",
    "target": "public/images/narn-dtarn-attack-v4-schematic.svg",
    "sha": "11c4d1c14d6882e517a9e7c3fef92c85aef7e0ee",
    "size": 621087
  },
  {
    "path": "public/images/narn-privateer-lshon-pulse-live.svg",
    "target": "public/images/narn-privateer-lshon-live.svg",
    "sha": "6edfdc752a1e7aeabda7886ae2d79e61ffa42cba",
    "size": 514848
  },
  {
    "path": "public/images/narn-privateer-lshon-v1-schematic.svg",
    "target": "public/images/narn-privateer-lshon-pulse-v1-schematic.svg",
    "sha": "8d662481484538b68188e5815d439a79d446f91a",
    "size": 755300
  },
  {
    "path": "public/images/varla-prido-v2-schematic.svg",
    "target": "public/images/varla-prido-live.svg",
    "sha": "82e19b768465c3507cf3bfa2907b2561ccd8799f",
    "size": 680271
  }
];
export function materialisePublicArtwork(outDir){for(const {path,target,sha} of aliases){const bytes=readFileSync(target);if(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')!==sha)throw Error('Artwork fingerprint changed: '+target);const dest=resolve(outDir,path.slice('public/'.length));mkdirSync(dirname(dest),{recursive:true});try{if(lstatSync(dest).isSymbolicLink())unlinkSync(dest);}catch(e){if(e.code!=='ENOENT')throw e;}writeFileSync(dest,bytes);}}
