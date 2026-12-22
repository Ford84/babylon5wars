import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,lstatSync,realpathSync} from 'node:fs';
import {createHash} from 'node:crypto';
const aliases=[
  {
    "path": "artwork-review/centauri-phase9e/centauri-centaurum-upgraded-v1-2e-s5/centauri-centaurum-upgraded-v1-2e-s5-live.svg",
    "target": "public/images/centauri-centaurum-upgraded-v1-2e-s5-live.svg",
    "sha": "3b5efd06e35ab1e9d3d303582c2813c00647a68e"
  },
  {
    "path": "artwork-review/centauri-phase9e/centauri-centaurum-upgraded-v1-2e-s5/centauri-centaurum-upgraded-v1-2e-s5-v1-schematic.svg",
    "target": "public/images/centauri-centaurum-upgraded-v1-2e-s5-v1-schematic.svg",
    "sha": "6b08ed5d4db1a24774ed3928b9625233f9441aca"
  },
  {
    "path": "artwork-review/centauri-phase9e/centauri-optine-upgraded-v1-2e-s5/centauri-optine-upgraded-v1-2e-s5-live.svg",
    "target": "public/images/centauri-optine-upgraded-v1-2e-s5-live.svg",
    "sha": "5f3182ff34fd030f4028a1cd6098f0e51ff21e3c"
  },
  {
    "path": "artwork-review/centauri-phase9e/centauri-optine-upgraded-v1-2e-s5/centauri-optine-upgraded-v1-2e-s5-v1-schematic.svg",
    "target": "public/images/centauri-optine-upgraded-v1-2e-s5-v1-schematic.svg",
    "sha": "7be4114c68929feec5cff0e1dfb7b49fb2353dcb"
  },
  {
    "path": "artwork-review/centauri-phase9e/centauri-talvan-upgraded-v1-2e-s5/centauri-talvan-upgraded-v1-2e-s5-live.svg",
    "target": "public/images/centauri-talvan-upgraded-v1-2e-s5-live.svg",
    "sha": "d4e4863c6aab0776c0ce9082a5384ace33c3ed09"
  },
  {
    "path": "artwork-review/centauri-phase9e/centauri-talvan-upgraded-v1-2e-s5/centauri-talvan-upgraded-v1-2e-s5-v1-schematic.svg",
    "target": "public/images/centauri-talvan-upgraded-v1-2e-s5-v1-schematic.svg",
    "sha": "32025c1009c538190921efc0d7999f1058331808"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-aurillia-v1-2e-v6-1985/draft-live.svg",
    "target": "public/images/centauri-aurillia-v1-2e-v6-1985-live.svg",
    "sha": "a5243cdf1863c94c574603f3c39950332cdf9324"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-aurillia-v1-2e-v6-1985/draft-schematic.svg",
    "target": "public/images/centauri-aurillia-v1-2e-v6-1985-v1-schematic.svg",
    "sha": "a7ebd9c3e11215206e15468da2f5c50bfb93126e"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-aurillia-v1-2e-v6-2010/draft-live.svg",
    "target": "public/images/centauri-aurillia-v1-2e-v6-2010-live.svg",
    "sha": "7f972cf7d9e0c26c10fd14ec6161d39b4b479e52"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-aurillia-v1-2e-v6-2010/draft-schematic.svg",
    "target": "public/images/centauri-aurillia-v1-2e-v6-2010-v1-schematic.svg",
    "sha": "97a91446515fa4d89c9fdf463abd68165c5cefb5"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-aurillia-v1-2e-v6/draft-live.svg",
    "target": "public/images/centauri-aurillia-v1-2e-v6-live.svg",
    "sha": "0dd72e8951ef9fe6fa84632cf9408300aafe7c0e"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-aurillia-v1-2e-v6/draft-schematic.svg",
    "target": "public/images/centauri-aurillia-v1-2e-v6-v1-schematic.svg",
    "sha": "d92c05199346f4826c59b2a12220bf15475fb25c"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-celerian-v4-2e-wcr-1975/draft-live.svg",
    "target": "public/images/centauri-celerian-v4-2e-wcr-1975-live.svg",
    "sha": "d9da365d32132066b95c830f884e60b7c23ea7e3"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-celerian-v4-2e-wcr-1975/draft-schematic.svg",
    "target": "public/images/centauri-celerian-v4-2e-wcr-1975-v1-schematic.svg",
    "sha": "da3c2507b1700a3b0f70298cd7922147d7878566"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-celerian-v4-2e-wcr-2007/draft-live.svg",
    "target": "public/images/centauri-celerian-v4-2e-wcr-2007-live.svg",
    "sha": "b3f0476fa22574b76cea0844170b30aeb49abf4d"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-celerian-v4-2e-wcr-2007/draft-schematic.svg",
    "target": "public/images/centauri-celerian-v4-2e-wcr-2007-v1-schematic.svg",
    "sha": "6d964d15a618a8978458006629c6800903cd7c91"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-celerian-v4-2e-wcr/draft-live.svg",
    "target": "public/images/centauri-celerian-v4-2e-wcr-live.svg",
    "sha": "f359e251290e5b06f77b21d947373f3fc83f8478"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-celerian-v4-2e-wcr/draft-schematic.svg",
    "target": "public/images/centauri-celerian-v4-2e-wcr-v1-schematic.svg",
    "sha": "2de49de052fb4913846dcac8af14982cac76aaa9"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-centaurum-v2-2e-wcr-2005/draft-live.svg",
    "target": "public/images/centauri-centaurum-v2-2e-wcr-2005-live.svg",
    "sha": "85efe1e34e3d54c001812d7de37f82b9ce6c03aa"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-centaurum-v2-2e-wcr-2005/draft-schematic.svg",
    "target": "public/images/centauri-centaurum-v2-2e-wcr-2005-v1-schematic.svg",
    "sha": "9f42d0c0549e5e6d804ce776dce6dca3ebd726c4"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-centaurum-v2-2e-wcr/draft-live.svg",
    "target": "public/images/centauri-centaurum-v2-2e-wcr-live.svg",
    "sha": "fcb4da8c18d7ed03d6acd5ba1757ed38c23d3486"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-centaurum-v2-2e-wcr/draft-schematic.svg",
    "target": "public/images/centauri-centaurum-v2-2e-wcr-v1-schematic.svg",
    "sha": "5047f41f3767870d3e7025aeae122f9fb1ec7b08"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-kasta-v3-2e-wcr-2007/draft-live.svg",
    "target": "public/images/centauri-kasta-v3-2e-wcr-2007-live.svg",
    "sha": "2e9931deb514a45895626b35a126d400d4a398da"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-kasta-v3-2e-wcr-2007/draft-schematic.svg",
    "target": "public/images/centauri-kasta-v3-2e-wcr-2007-v1-schematic.svg",
    "sha": "57f95fa9e09cd3e581d0007e8844ecbc208974b4"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-kasta-v3-2e-wcr/draft-live.svg",
    "target": "public/images/centauri-kasta-v3-2e-wcr-live.svg",
    "sha": "3f6efbb9025b4b702a5cbfbb31f4511133945b42"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-kasta-v3-2e-wcr/draft-schematic.svg",
    "target": "public/images/centauri-kasta-v3-2e-wcr-v1-schematic.svg",
    "sha": "d875572b102d93cae6920e77a2bbb1d1eee09186"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-nalor-v3-2e-wcr-1975/draft-live.svg",
    "target": "public/images/centauri-nalor-v3-2e-wcr-1975-live.svg",
    "sha": "a5ca84bdd470e9af50727620491abae6b67669d0"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-nalor-v3-2e-wcr-1975/draft-schematic.svg",
    "target": "public/images/centauri-nalor-v3-2e-wcr-1975-v1-schematic.svg",
    "sha": "7a03c32f450e24d1f0feb270414c659632600c1b"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-nalor-v3-2e-wcr/draft-live.svg",
    "target": "public/images/centauri-nalor-v3-2e-wcr-live.svg",
    "sha": "a2ae8c94c6ae1eb542d28012c300531e8217a9db"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-nalor-v3-2e-wcr/draft-schematic.svg",
    "target": "public/images/centauri-nalor-v3-2e-wcr-v1-schematic.svg",
    "sha": "b693296700238a72591031d0cb94613107724c8f"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-optine-v3-2e-wcr-1966/draft-live.svg",
    "target": "public/images/centauri-optine-v3-2e-wcr-1966-live.svg",
    "sha": "f8c85211ca239819ca35ad575cebd39bad979059"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-optine-v3-2e-wcr-1966/draft-schematic.svg",
    "target": "public/images/centauri-optine-v3-2e-wcr-1966-v1-schematic.svg",
    "sha": "38c3b585e68ddaedca813ec4f675fdef56a79aed"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-optine-v3-2e-wcr-2005/draft-live.svg",
    "target": "public/images/centauri-optine-v3-2e-wcr-2005-live.svg",
    "sha": "fdc82969410ac89f18b595a716660f7bf74b4979"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-optine-v3-2e-wcr-2005/draft-schematic.svg",
    "target": "public/images/centauri-optine-v3-2e-wcr-2005-v1-schematic.svg",
    "sha": "5c68d7793c9dcb6835049342745cec1b4dac4c45"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-optine-v3-2e-wcr/draft-live.svg",
    "target": "public/images/centauri-optine-v3-2e-wcr-live.svg",
    "sha": "476ba6a8f7ee20bbceda93473525ca5bf6725c41"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-optine-v3-2e-wcr/draft-schematic.svg",
    "target": "public/images/centauri-optine-v3-2e-wcr-v1-schematic.svg",
    "sha": "a5c30a6498e7d7a427f05c06659b4c3f888f3983"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-sakar-v3-2e-wcr-1980/draft-live.svg",
    "target": "public/images/centauri-sakar-v3-2e-wcr-1980-live.svg",
    "sha": "d5a0c89dcbf7bf2d2606e5be9c60512e1a8d91ec"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-sakar-v3-2e-wcr-1980/draft-schematic.svg",
    "target": "public/images/centauri-sakar-v3-2e-wcr-1980-v1-schematic.svg",
    "sha": "89d2cb3f162402ed1a09b9efa59664df7701478b"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-sakar-v3-2e-wcr/draft-live.svg",
    "target": "public/images/centauri-sakar-v3-2e-wcr-live.svg",
    "sha": "b71da75056bfe0de0b719310757dace71b6156b8"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-sakar-v3-2e-wcr/draft-schematic.svg",
    "target": "public/images/centauri-sakar-v3-2e-wcr-v1-schematic.svg",
    "sha": "36b0710ea7b29d1e84f6da6886fc8ca686339dc9"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-tacit-v3-2e-wcr-1990/draft-live.svg",
    "target": "public/images/centauri-tacit-v3-2e-wcr-1990-live.svg",
    "sha": "c0a8c2118bc26b474b509d2ed63618cc506e137b"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-tacit-v3-2e-wcr-1990/draft-schematic.svg",
    "target": "public/images/centauri-tacit-v3-2e-wcr-1990-v1-schematic.svg",
    "sha": "595264fbba20d245656a8a036a9e62f4ab2610e2"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-tacit-v3-2e-wcr/draft-live.svg",
    "target": "public/images/centauri-tacit-v3-2e-wcr-live.svg",
    "sha": "d9e691275658b9fe13ec17e2627f4be0ca167b06"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-tacit-v3-2e-wcr/draft-schematic.svg",
    "target": "public/images/centauri-tacit-v3-2e-wcr-v1-schematic.svg",
    "sha": "3d7fb1f46f60b9616939e33ee444524f4487b1df"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-talvan-v2-2e-wcr-1990/draft-live.svg",
    "target": "public/images/centauri-talvan-v2-2e-wcr-1990-live.svg",
    "sha": "ec0a14bc357cf73786526406846fb3a538f3789a"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-talvan-v2-2e-wcr-1990/draft-schematic.svg",
    "target": "public/images/centauri-talvan-v2-2e-wcr-1990-v1-schematic.svg",
    "sha": "3b24d57998fe6c1b7a3935805a54ae783bba6fcd"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-talvan-v2-2e-wcr-2006/draft-live.svg",
    "target": "public/images/centauri-talvan-v2-2e-wcr-2006-live.svg",
    "sha": "85cd7f40c0d783452140ca054e3d969e7cffd9b2"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-talvan-v2-2e-wcr-2006/draft-schematic.svg",
    "target": "public/images/centauri-talvan-v2-2e-wcr-2006-v1-schematic.svg",
    "sha": "c7286bb2bec52d2525774e378d71da9dd7e2a013"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-talvan-v2-2e-wcr/draft-live.svg",
    "target": "public/images/centauri-talvan-v2-2e-wcr-live.svg",
    "sha": "623c25a3253b9fe53fe49e8294daf5208e236008"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-talvan-v2-2e-wcr/draft-schematic.svg",
    "target": "public/images/centauri-talvan-v2-2e-wcr-v1-schematic.svg",
    "sha": "15c6ea272d4a83ebca8da5c7e3a479d601dfa181"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-valtor-v3-2e-wcr-1966/draft-live.svg",
    "target": "public/images/centauri-valtor-v3-2e-wcr-1966-live.svg",
    "sha": "19fd2feac2a5ab087d74066a36c067dbe28c4cfd"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-valtor-v3-2e-wcr-1966/draft-schematic.svg",
    "target": "public/images/centauri-valtor-v3-2e-wcr-1966-v1-schematic.svg",
    "sha": "7a3f9cd9d745ac9545f2536a83aecf93e6a603a1"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-valtor-v3-2e-wcr/draft-live.svg",
    "target": "public/images/centauri-valtor-v3-2e-wcr-live.svg",
    "sha": "5230a5ff4cde4ade5852d63247951d7fcb3d3916"
  },
  {
    "path": "docs/historical-scs/review-pack/artwork/centauri-valtor-v3-2e-wcr/draft-schematic.svg",
    "target": "public/images/centauri-valtor-v3-2e-wcr-v1-schematic.svg",
    "sha": "2dea732fc68469463f1da4cf7fbd2b41418da27d"
  },
  {
    "path": "docs/import-drafts/centauri-core/bundles/centauri-dargan-v2-2e-sf/centauri-dargan-v2-2e-sf-live.svg",
    "target": "public/images/centauri-dargan-v2-2e-sf-live.svg",
    "sha": "2958b0a4f8b8fe87a6adf0f5b6d884666ce2d1dc"
  },
  {
    "path": "docs/import-drafts/centauri-core/bundles/centauri-dargan-v2-2e-sf/centauri-dargan-v2-2e-sf-v1-schematic.svg",
    "target": "public/images/centauri-dargan-v2-2e-sf-v1-schematic.svg",
    "sha": "7fce8de74979747e4e91ec635f9c85b0ee90f6c3"
  },
  {
    "path": "docs/import-drafts/centauri-core/bundles/centauri-kraken-v2-2e-sf/centauri-kraken-v2-2e-sf-live.svg",
    "target": "public/images/centauri-kraken-v2-2e-sf-live.svg",
    "sha": "d2fd36902a6f79b2fb6f868353d24a40217c530a"
  },
  {
    "path": "docs/import-drafts/centauri-core/bundles/centauri-kraken-v2-2e-sf/centauri-kraken-v2-2e-sf-v1-schematic.svg",
    "target": "public/images/centauri-kraken-v2-2e-sf-v1-schematic.svg",
    "sha": "7878079e6a3d38160794e1b77088aff8750c58b6"
  },
  {
    "path": "docs/import-drafts/centauri-core/bundles/centauri-marcanos-v2-2e-sf/centauri-marcanos-v2-2e-sf-live.svg",
    "target": "public/images/centauri-marcanos-v2-2e-sf-live.svg",
    "sha": "ba3f24f65005a7254c71cc86668f1d6bc494d5c1"
  },
  {
    "path": "docs/import-drafts/centauri-core/bundles/centauri-marcanos-v2-2e-sf/centauri-marcanos-v2-2e-sf-v1-schematic.svg",
    "target": "public/images/centauri-marcanos-v2-2e-sf-v1-schematic.svg",
    "sha": "9f6a990c7a6680883b84283bd58582040a634ed0"
  }
];
test('historical artwork aliases preserve original Git blob fingerprints',()=>{for(const {path,target,sha} of aliases){assert.ok(lstatSync(path).isSymbolicLink(),path);assert.equal(realpathSync(path),realpathSync(target),path);const bytes=readFileSync(path);assert.equal(createHash('sha1').update('blob '+bytes.length+'\\0'.replace('\\0','\0')).update(bytes).digest('hex'),sha,path);}});
