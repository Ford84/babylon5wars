import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,lstatSync,realpathSync} from 'node:fs';
import {createHash} from 'node:crypto';
const aliases=[
  {
    "path": "fighter-imports-pending/vorlon-assault-fighter-v2-2e-sf2/vorlon-assault-fighter-live.svg",
    "target": "public/images/vorlon-assault-fighter-live.svg",
    "size": 336583,
    "sha": "72bd993a98dda955cfff16640e9d50a3213235e5"
  },
  {
    "path": "fighter-imports-pending/vorlon-assault-fighter-v2-2e-sf2/vorlon-assault-fighter-v2-schematic.svg",
    "target": "public/images/vorlon-assault-fighter-v2-schematic.svg",
    "size": 725813,
    "sha": "d4547e6913d4d0e4a4072f2d285a3bbc035289ed"
  },
  {
    "path": "ship-imports-pending/centauri-dargan-v2-2e-sf/dargan-live.svg",
    "target": "public/images/centauri-dargan-v2-2e-sf-live.svg",
    "size": 500864,
    "sha": "2958b0a4f8b8fe87a6adf0f5b6d884666ce2d1dc"
  },
  {
    "path": "ship-imports-prepared/centauri-dargan-v2-2e-sf/dargan-live.svg",
    "target": "public/images/centauri-dargan-v2-2e-sf-live.svg",
    "size": 500864,
    "sha": "2958b0a4f8b8fe87a6adf0f5b6d884666ce2d1dc"
  },
  {
    "path": "ship-imports-pending/centauri-dargan-v2-2e-sf/dargan-v2-schematic.svg",
    "target": "public/images/centauri-dargan-v2-2e-sf-v1-schematic.svg",
    "size": 736503,
    "sha": "7fce8de74979747e4e91ec635f9c85b0ee90f6c3"
  },
  {
    "path": "ship-imports-prepared/centauri-dargan-v2-2e-sf/dargan-v2-schematic.svg",
    "target": "public/images/centauri-dargan-v2-2e-sf-v1-schematic.svg",
    "size": 736503,
    "sha": "7fce8de74979747e4e91ec635f9c85b0ee90f6c3"
  },
  {
    "path": "ship-imports/centurion/centurion-live.svg",
    "target": "public/images/centurion-live.svg",
    "size": 509821,
    "sha": "023536f0e9d9dc1c3efa830e890a2cf23d636dd8"
  },
  {
    "path": "ship-imports/centurion/centurion-v2-schematic.svg",
    "target": "public/images/centurion-v2-schematic.svg",
    "size": 733287,
    "sha": "ba67c3ed85ab257a146b4ab65303e72746ba32aa"
  },
  {
    "path": "ship-imports/civilian-freedom-station/civilian-freedom-station-live.svg",
    "target": "public/images/civilian-freedom-station-live.svg",
    "size": 376429,
    "sha": "aa05473ae1d7bfff3716d336854457b06d97e996"
  },
  {
    "path": "ship-imports/civilian-freedom-station/Freedom_2243_corrected.svg",
    "target": "public/images/civilian-freedom-station-v1-schematic.svg",
    "size": 646413,
    "sha": "76c3f22620ee054f1fc8518e02a6eb0d42ad93e3"
  },
  {
    "path": "ship-imports/civilian-freedom-station/civilian-freedom-station-v1-schematic.svg",
    "target": "public/images/civilian-freedom-station-v1-schematic.svg",
    "size": 646413,
    "sha": "76c3f22620ee054f1fc8518e02a6eb0d42ad93e3"
  },
  {
    "path": "ship-imports/covran/covran-live.svg",
    "target": "public/images/covran-live.svg",
    "size": 412763,
    "sha": "7488b37932ba18429696662b8ba56f9947c2e067"
  },
  {
    "path": "ship-imports/covran/covran-v2-schematic.svg",
    "target": "public/images/covran-v2-schematic.svg",
    "size": 626465,
    "sha": "675d7d45c749740d5f3afd0f79b82f1b77121b91"
  },
  {
    "path": "ship-imports-pending/earth-hecate-beta-v1-2e-v3/earth-hecate-beta-live.svg",
    "target": "public/images/earth-hecate-beta-live.svg",
    "size": 480232,
    "sha": "729bb060f53e9d7ceaa9f48d8fcd541e8f2702e7"
  },
  {
    "path": "ship-imports-pending/earth-hecate-beta-v1-2e-v3/earth-hecate-beta-v1-schematic.svg",
    "target": "public/images/earth-hecate-beta-v1-schematic.svg",
    "size": 749487,
    "sha": "58f99b1e6a667abbf2746433b775354a6a9ed691"
  },
  {
    "path": "ship-imports-pending/earth-hyperion-aegis-cruiser-v2-2e-sf/earth-hyperion-aegis-cruiser-live.svg",
    "target": "public/images/earth-hyperion-aegis-cruiser-live.svg",
    "size": 667848,
    "sha": "32af05070513c3ec674afd4761049edecbbab97e"
  },
  {
    "path": "ship-imports-pending/earth-hyperion-aegis-cruiser-v2-2e-sf/earth-hyperion-aegis-cruiser-v2-schematic.svg",
    "target": "public/images/earth-hyperion-aegis-cruiser-v2-schematic.svg",
    "size": 953783,
    "sha": "aa9d56528d997e11bfa36a866093441d34c987de"
  },
  {
    "path": "ship-imports-prepared/centauri-lias-v2-2e-sf/lias-live.svg",
    "target": "public/images/lias-live.svg",
    "size": 433632,
    "sha": "569ae00da2cfb026447bc939d317e33e87cf9446"
  },
  {
    "path": "ship-imports-prepared/centauri-lias-v2-2e-sf/lias-v2-schematic.svg",
    "target": "public/images/lias-v2-schematic.svg",
    "size": 624066,
    "sha": "eabdd056c7802f6da1ae9b27c6f85281662b7032"
  },
  {
    "path": "ship-imports/maximus/maximus-live.svg",
    "target": "public/images/maximus-live.svg",
    "size": 343283,
    "sha": "f1e5f03b3f9b5d8eed43fa8fb19dfc09764ef9a7"
  },
  {
    "path": "ship-imports/maximus/maximus-v2-schematic.svg",
    "target": "public/images/maximus-v2-schematic.svg",
    "size": 542105,
    "sha": "4eed673a41e8b61d5831b66a0469983e20367fb2"
  },
  {
    "path": "ship-imports-pending/narn-jadul-v2-2e-sf/narn-jadul-live.svg",
    "target": "public/images/narn-jadul-live.svg",
    "size": 420392,
    "sha": "5b907afe94b2697c758ab32b18bec3d584654ad3"
  },
  {
    "path": "ship-imports-pending/narn-jadul-v2-2e-sf/narn-jadul-v2-schematic.svg",
    "target": "public/images/narn-jadul-v2-schematic.svg",
    "size": 603581,
    "sha": "8b351a9d924e9bdceb2e2a6a2d111f42de92d1dc"
  },
  {
    "path": "ship-imports-pending/narn-jastat-v2-2e-sf/narn-jastat-live.svg",
    "target": "public/images/narn-jastat-live.svg",
    "size": 686984,
    "sha": "ff2a07b4e6355aecc54270bf664976557e32b4ae"
  },
  {
    "path": "ship-imports-pending/narn-jastat-v2-2e-sf/narn-jastat-v2-schematic.svg",
    "target": "public/images/narn-jastat-v2-schematic.svg",
    "size": 992023,
    "sha": "3fe32a149851384719a49554a54409f569ebde55"
  },
  {
    "path": "ship-imports-pending/shadow-carrier-v2-2e-sf-primordial/shadow-carrier-v2-2e-sf-primordial-live.svg",
    "target": "public/images/shadow-carrier-v2-2e-sf-primordial-live.svg",
    "size": 452594,
    "sha": "ef0eef9205c6f3dbd1033486aab3be71c1481ef7"
  },
  {
    "path": "ship-imports-pending/shadow-carrier-v2-2e-sf-primordial/shadow-carrier-v2-2e-sf-primordial-v1-schematic.svg",
    "target": "public/images/shadow-carrier-v2-2e-sf-primordial-v1-schematic.svg",
    "size": 538368,
    "sha": "da2ca3f18119904862aa05403dbdbfe8d6553ae1"
  },
  {
    "path": "ship-imports-pending/shadow-cruiser-v2-2e-sf-primordial/shadow-cruiser-v2-2e-sf-primordial-live.svg",
    "target": "public/images/shadow-cruiser-v2-2e-sf-primordial-live.svg",
    "size": 466629,
    "sha": "58e69f1a48ac2fc312e69aa42446eb2735b81f41"
  },
  {
    "path": "ship-imports-pending/shadow-cruiser-v2-2e-sf-primordial/shadow-cruiser-v2-2e-sf-primordial-v1-schematic.svg",
    "target": "public/images/shadow-cruiser-v2-2e-sf-primordial-v1-schematic.svg",
    "size": 562226,
    "sha": "28f6e30d6e74f6dff48753620f76f0c064407e14"
  },
  {
    "path": "ship-imports-pending/shadow-dreadnought-v2-2e-sf-primordial/shadow-dreadnought-v2-2e-sf-primordial-live.svg",
    "target": "public/images/shadow-dreadnought-v2-2e-sf-primordial-live.svg",
    "size": 519788,
    "sha": "26b2659e9efbdd45ed14d10778a8931f9670b252"
  },
  {
    "path": "ship-imports-pending/shadow-dreadnought-v2-2e-sf-primordial/shadow-dreadnought-v2-2e-sf-primordial-v1-schematic.svg",
    "target": "public/images/shadow-dreadnought-v2-2e-sf-primordial-v1-schematic.svg",
    "size": 618426,
    "sha": "7c5718597db034c07eb49dadb6dc8ff6b387d23e"
  },
  {
    "path": "ship-imports-pending/shadow-patrol-cruiser-v1-2e-wa/shadow-patrol-cruiser-v1-2e-wa-live.svg",
    "target": "public/images/shadow-patrol-cruiser-v1-2e-wa-live.svg",
    "size": 410221,
    "sha": "92accf6c23211ba165becf52e64bdb78bc892671"
  },
  {
    "path": "ship-imports-pending/shadow-patrol-cruiser-v1-2e-wa-primordial/shadow-patrol-cruiser-v1-2e-wa-primordial-live.svg",
    "target": "public/images/shadow-patrol-cruiser-v1-2e-wa-primordial-live.svg",
    "size": 408871,
    "sha": "96d7d393d265a289be55408b4019023a7fd6c8ed"
  },
  {
    "path": "ship-imports-pending/shadow-patrol-cruiser-v1-2e-wa-primordial/shadow-patrol-cruiser-v1-2e-wa-primordial-v1-schematic.svg",
    "target": "public/images/shadow-patrol-cruiser-v1-2e-wa-primordial-v1-schematic.svg",
    "size": 487397,
    "sha": "48ab40ed38db224e95fb16b9276f8c64cf9dcb5e"
  },
  {
    "path": "ship-imports-pending/shadow-patrol-cruiser-v1-2e-wa/shadow-patrol-cruiser-v1-2e-wa-v1-schematic.svg",
    "target": "public/images/shadow-patrol-cruiser-v1-2e-wa-v1-schematic.svg",
    "size": 489689,
    "sha": "d557b2624e23428b4aa81d553d3b8f178c824dbf"
  },
  {
    "path": "ship-imports/vorlon-stage2/vorlon-battle-destroyer-live.svg",
    "target": "public/images/vorlon-battle-destroyer-live.svg",
    "size": 485512,
    "sha": "7057c9be8bd21e6d223f5a7ba0ad321c4cac4cd5"
  },
  {
    "path": "ship-imports/vorlon-stage2/vorlon-battle-destroyer-v2-schematic.svg",
    "target": "public/images/vorlon-battle-destroyer-v2-schematic.svg",
    "size": 774830,
    "sha": "8036947d31ff3fbb15a0c18ddd27c67be50e2608"
  },
  {
    "path": "ship-imports/vorlon-light-cruiser-review/vorlon-light-cruiser-live.svg",
    "target": "public/images/vorlon-light-cruiser-live.svg",
    "size": 477360,
    "sha": "a7d844f95bd23fc38d796e9d7c81e0fdf279d555"
  },
  {
    "path": "ship-imports/vorlon-light-cruiser-review/vorlon-light-cruiser-v2-schematic.svg",
    "target": "public/images/vorlon-light-cruiser-v2-schematic.svg",
    "size": 806022,
    "sha": "e0dd2a1a81dfcf5cdaf831d6ebf45987918679e9"
  },
  {
    "path": "ship-imports/white-star/white-star-live.svg",
    "target": "public/images/white-star-live.svg",
    "size": 453007,
    "sha": "b1dfb03ac0910e714075432ce15b52a92416c5e8"
  },
  {
    "path": "ship-imports/white-star/white-star-v3-schematic.svg",
    "target": "public/images/white-star-v3-schematic.svg",
    "size": 747397,
    "sha": "2b8613cd995b1a6f8b56e13310054e89b332d312"
  }
];
test('import artwork aliases preserve original Git blob fingerprints',()=>{for(const {path,target,sha} of aliases){assert.ok(lstatSync(path).isSymbolicLink(),path);assert.equal(realpathSync(path),realpathSync(target),path);const bytes=readFileSync(path);assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),sha,path);}});
