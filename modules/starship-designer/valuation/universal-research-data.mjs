// Stage 6 source-corrected fixed-form refit of Phase 5 export (v1.0.1 research). Do not recalibrate in the UI. Values from quote-model.json and phase3 weapon-scenarios.csv. 
// The per-reference signature hashes sorted feature values quantised to 1e-5; it detects drift, not source approval or cryptographic authenticity.
export const FEATURE_KEYS=["advancedDefence","cargoFraction","closeMean","closePeak","elintCapacity","fighterMean","fighters","gravitic","intercept","jammerDurability","jammerLongReduction","launchCapacity","longMean","longPeak","manoeuvreInitiative","militaryInternal","mobilityFire","power","powerReserve","poweredCloseMean","poweredClosePeak","poweredFighterMean","poweredInterceptMean","poweredLongMean","poweredLongPeak","profile","sensor","structure","structureArmour","weaponReach","weightedDurability"];
export const FORMS={
  "baseline": {
    "intercept": 5.415273391652145,
    "coefficients": [
      0.02581230865831584,
      null,
      0.0060511188767904695,
      0.003375714091745814,
      0.007315431778640556,
      -0.0012152342666438692,
      0.00010496039211798752,
      -0.03122431111167586,
      0.002428594818062296,
      null,
      0.2915371563340411,
      null,
      0.017106012686906726,
      -0.0021925550287336623,
      0.020412502293312873,
      0.0003943434783908956,
      null,
      -0.011099551898135792,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      -0.02049975836857474,
      0.06038811319092563,
      0.0004226615745795846,
      0.00011179426127466759,
      null,
      null
    ],
    "range": [
      0.8491009723976689,
      1.2193370452287038
    ]
  },
  "candidate": {
    "intercept": 5.742548884101344,
    "coefficients": [
      0.0555524405639839,
      -1.2093932599288157,
      null,
      null,
      0.013458534213329884,
      null,
      null,
      null,
      null,
      0.0004517518400973273,
      0.14462712059779465,
      0.0013308022837350065,
      null,
      null,
      -0.005312998686706818,
      null,
      0.0009754957960421658,
      null,
      -0.004918030143755326,
      0.003988437046483352,
      0.0025550988310042914,
      0.001996591086391234,
      0.004671675199445453,
      0.011061605549261666,
      null,
      -0.024268443833644578,
      0.04072058595567029,
      null,
      null,
      0.2996680242318679,
      0.0002002082259984931
    ],
    "range": [
      0.8653175228904563,
      1.2068937944513256
    ]
  },
  "refit": {
    "intercept": 0,
    "coefficients": [
      0,
      null,
      null,
      null,
      9.854428143087075,
      null,
      -1.5756692634497678,
      0,
      null,
      null,
      0,
      null,
      null,
      null,
      70.9082311103575,
      1.7387049468641609,
      null,
      null,
      -0.16917918372972046,
      3.8370867291783934,
      2.0335779935580622,
      0.13758328193140074,
      -5.087043027571897,
      5.474461980760183,
      1.761020845823683,
      0,
      23.818338426272263,
      0.16099623030352322,
      0.1796321445606065,
      null,
      null
    ],
    "absoluteError": 113.4905285772665
  }
};
export const SUPPORT=[[0,3,1,0],[0,0.396039603960396,2,1],[2.920555555555556,62.53663708658855,34,25],[4.380833333333334,85.199663062066,34,25],[0,7,7,6],[1.6711111111111114,41.56833333333334,34,25],[0,48,17,7],[0,1,12,0],[0,15.333333333333334,34,24],[0,542.4451621446583,11,8],[0,0.6945520642057085,11,0],[0,50,24,7],[0,20.15545804398149,32,25],[0,32.03777192749023,32,25],[1.423728813559322,7.418181818181817,34,10],[88,346,34,16],[0,115.17501680413504,32,24],[-7,12,18,15],[0,12,13,11],[2.920555555555556,62.53663708658855,34,25],[4.380833333333334,85.199663062066,34,25],[1.6711111111111114,41.56833333333335,34,25],[0,15.333333333333334,34,24],[0,18.29495422453704,32,25],[0,29.90321631944445,32,25],[2,8.5,34,0],[5,15,34,11],[33,472,34,4],[132,2928,34,5],[0,0.5889628476769484,32,25],[171.9,1749.9694915254238,34,23]];
export const WEAPON_EFFECTS={
  "antimatter-converter": [
    5.7236111111111105,
    0.2875,
    0.09012345679012344,
    0,
    5
  ],
  "assault-laser": [
    4.749173958333334,
    3.301848177083334,
    1.0796500000000002,
    0,
    4
  ],
  "ballistic-torpedo": [
    2.962055555555556,
    2.962055555555556,
    2.0348333333333333,
    0,
    6
  ],
  "battle-laser": [
    6.228457250162763,
    4.880325387369793,
    1.0666666666666669,
    0,
    6
  ],
  "electro-pulse-gun": [
    0,
    0,
    0,
    0,
    3
  ],
  "fusion-cannon": [
    6.295833333333333,
    0.8166666666666667,
    4.935000000000001,
    2,
    1
  ],
  "gravity-net": [
    0,
    0,
    0,
    0,
    5
  ],
  "guardian-array": [
    0,
    0,
    2.4170370370370375,
    3,
    2
  ],
  "heavy-array": [
    16.258333333333336,
    2.35,
    7.99166666666667,
    2,
    4
  ],
  "improved-neutron-laser": [
    8.000265513509115,
    6.390008013509116,
    1.8666666666666674,
    0,
    7
  ],
  "light-particle-beam": [
    1.8266666666666669,
    0,
    1.6592592592592594,
    2,
    1
  ],
  "matter-cannon": [
    4.072500000000001,
    2.07,
    1.4400000000000002,
    0,
    4
  ],
  "medium-plasma-cannon": [
    3.0555555555555562,
    0.2483495370370371,
    0.2618222222222223,
    0,
    3
  ],
  "molecular-disruptor": [
    4.396842692057292,
    0.5985256754557292,
    0.30000000000000004,
    0,
    6
  ],
  "molecular-pulsar": [
    8.416666666666664,
    1.0083333333333333,
    5.853333333333332,
    2,
    2
  ],
  "neutron-laser": [
    7.134290765516496,
    5.638304079861113,
    1.8666666666666674,
    0,
    6
  ],
  "particle-projector": [
    1.460277777777778,
    0.1515277777777778,
    1.12,
    2,
    1
  ],
  "plasma-accelerator": [
    5.256944444444446,
    0.40139439814814826,
    0.6311851851851853,
    0,
    5
  ],
  "plasma-stream": [
    2.563309027777778,
    0.09482291666666667,
    0.5745981481481481,
    0,
    7
  ],
  "sentinel-point-defence": [
    0,
    0,
    0,
    3,
    1
  ],
  "shock-cannon": [
    1.5869444444444445,
    0.20333333333333334,
    1.4933333333333334,
    0,
    4
  ],
  "tactical-laser": [
    3.6577552083333345,
    1.6515703125000003,
    0.7528240740740741,
    0,
    4
  ],
  "twin-array": [
    4.344444444444444,
    0,
    5.06074074074074,
    2,
    2
  ],
  "pulsar-mine": [
    0,
    0,
    1.3666666666666667,
    0,
    4
  ],
  "medium-pulse-cannon": [
    7.337083333333335,
    0.8395833333333333,
    4.24,
    2,
    3
  ],
  "light-pulse-cannon": [
    4.83,
    0,
    5.673333333333334,
    2,
    2
  ],
  "medium-laser-cannon": [
    4.340485074869793,
    2.1133098632812506,
    0.8666666666666667,
    0,
    5
  ],
  "mag-gun": [
    11.627777777777785,
    2.022222222222224,
    0,
    0,
    8
  ],
  "heavy-laser-cannon": [
    5.607388462320966,
    3.8459239758300785,
    0.5500000000000003,
    0,
    6
  ],
  "energy-mine": [
    10.25,
    10.25,
    5.5,
    0,
    4
  ],
  "ion-torpedo": [
    4.35,
    4.35,
    1.7,
    0,
    4
  ],
  "heavy-pulse-cannon": [
    11.654444444444444,
    5.282222222222222,
    4.7666666666666675,
    1,
    4
  ],
  "heavy-plasma-cannon": [
    5.483333333333334,
    1.3194675000000002,
    0.3110548148148149,
    0,
    5
  ],
  "light-plasma-cannon": [
    2.4021527777777782,
    0.12690972222222224,
    0.326,
    0,
    2
  ],
  "burst-beam": [
    0,
    0,
    0,
    0,
    3
  ],
  "standard-particle-beam": [
    4.718749999999999,
    0.7104166666666667,
    4.125000000000001,
    2,
    1
  ]
};
export const RESEARCH_REFERENCES=[
  {
    "id": "centauri-accelerator-primus-v1-2e-s5",
    "name": "accelerator-primus",
    "race": "C",
    "cp": 725,
    "family": "primus",
    "signature": "5855c5a8"
  },
  {
    "id": "centauri-altarian-v2-2e-sf",
    "name": "altarian",
    "race": "C",
    "cp": 510,
    "family": "altarian",
    "signature": "687f0e60"
  },
  {
    "id": "centauri-altarian-magnus-v2-2e-sf",
    "name": "altarian-magnus",
    "race": "C",
    "cp": 600,
    "family": "altarian",
    "signature": "10b1cc4a"
  },
  {
    "id": "centauri-altaron-v2-2e-v4",
    "name": "altaron",
    "race": "C",
    "cp": 540,
    "family": "altarian",
    "signature": "e185e821"
  },
  {
    "id": "centauri-amar-v2-2e-sf",
    "name": "amar",
    "race": "C",
    "cp": 450,
    "family": "darkner",
    "signature": "41bc8f4a"
  },
  {
    "id": "minbari-ashinta-v2-2e-sf",
    "name": "ashinta",
    "race": "M",
    "cp": 850,
    "family": "tinashi",
    "signature": "210065cf"
  },
  {
    "id": "centauri-balvarin-v2-2e-sf",
    "name": "balvarin",
    "race": "C",
    "cp": 560,
    "family": "balvarin",
    "signature": "73afbdb8"
  },
  {
    "id": "centauri-balvarix-v2-2e-sf",
    "name": "balvarix",
    "race": "C",
    "cp": 650,
    "family": "balvarin",
    "signature": "924387a2"
  },
  {
    "id": "centauri-centurion-v2-2e-sf",
    "name": "centurion",
    "race": "C",
    "cp": 725,
    "family": "centurion",
    "signature": "fbb07f55"
  },
  {
    "id": "centauri-covran-v2-2e-sf",
    "name": "covran",
    "race": "C",
    "cp": 730,
    "family": "covran",
    "signature": "3bb567bd"
  },
  {
    "id": "centauri-darkner-v2-2e-sf",
    "name": "darkner",
    "race": "C",
    "cp": 525,
    "family": "darkner",
    "signature": "4185a7bc"
  },
  {
    "id": "centauri-darmoti-v2-2e-sf",
    "name": "darmoti",
    "race": "C",
    "cp": 575,
    "family": "vorchan",
    "signature": "a3d4ea3b"
  },
  {
    "id": "centauri-decurion-v2-2e-sf",
    "name": "decurion",
    "race": "C",
    "cp": 700,
    "family": "centurion",
    "signature": "7fb7c7df"
  },
  {
    "id": "centauri-demos-v3-2e-sf",
    "name": "demos",
    "race": "C",
    "cp": 575,
    "family": "vorchan",
    "signature": "3b417e7a"
  },
  {
    "id": "centauri-elutarian-v2-2e-sf",
    "name": "elutarian",
    "race": "C",
    "cp": 650,
    "family": "altarian",
    "signature": "0b4559e0"
  },
  {
    "id": "centauri-emperors-transport-v2-2e-sf",
    "name": "emperors-transport",
    "race": "C",
    "cp": 550,
    "family": "primus",
    "signature": "aeac893c"
  },
  {
    "id": "minbari-esharan-v2-2e-sf",
    "name": "esharan",
    "race": "M",
    "cp": 800,
    "family": "tinashi",
    "signature": "efcc9aad"
  },
  {
    "id": "minbari-grey-sharlin-v2-2e-sf",
    "name": "grey-sharlin",
    "race": "M",
    "cp": 2100,
    "family": "sharlin",
    "signature": "3872a0d6"
  },
  {
    "id": "centauri-haven-v2-2e-sf",
    "name": "haven",
    "race": "C",
    "cp": 325,
    "family": "haven",
    "signature": "a084347c"
  },
  {
    "id": "centauri-kendari-v3-2e-wcr",
    "name": "kendari",
    "race": "C",
    "cp": 500,
    "family": "kendari",
    "signature": "e52e5f69"
  },
  {
    "id": "centauri-kendari-v3-2e-wcr-1966",
    "name": "kendari-1966",
    "race": "C",
    "cp": 540,
    "family": "kendari",
    "signature": "0a89e2b6"
  },
  {
    "id": "centauri-kendari-upgraded-v2-2e-sf2",
    "name": "kendari-upgraded",
    "race": "C",
    "cp": 625,
    "family": "kendari",
    "signature": "a513e6ae"
  },
  {
    "id": "centauri-kutai-v2-2e-sf",
    "name": "kutai",
    "race": "C",
    "cp": 535,
    "family": "kutai",
    "signature": "670b67a2"
  },
  {
    "id": "minbari-leshath-v2-2e-sf",
    "name": "leshath",
    "race": "M",
    "cp": 1500,
    "family": "tigara",
    "signature": "e32893d3"
  },
  {
    "id": "minbari-letann-v2-2e-sf2",
    "name": "letann",
    "race": "M",
    "cp": 900,
    "family": "tinashi",
    "signature": "cf0d2a44"
  },
  {
    "id": "centauri-maximus-v2-2e-sf",
    "name": "maximus",
    "race": "C",
    "cp": 475,
    "family": "maximus",
    "signature": "0491fca5"
  },
  {
    "id": "centauri-mograth-v2-2e-sf",
    "name": "mograth",
    "race": "C",
    "cp": 450,
    "family": "mograth",
    "signature": "87fb4445"
  },
  {
    "id": "centauri-mogratti-v2-2e-sf",
    "name": "mogratti",
    "race": "C",
    "cp": 575,
    "family": "mograth",
    "signature": "829529eb"
  },
  {
    "id": "minbari-morshin-v2-2e-sf",
    "name": "morshin",
    "race": "M",
    "cp": 650,
    "family": "morshin",
    "signature": "8ab6acf2"
  },
  {
    "id": "narn-gkarith-v2-2e-sf",
    "name": "narn-gkarith",
    "race": "N",
    "cp": 500,
    "family": "gkarith",
    "signature": "3002a445"
  },
  {
    "id": "narn-glan-v2-2e-sf",
    "name": "narn-glan",
    "race": "N",
    "cp": 820,
    "family": "gquan",
    "signature": "3cfa5cfe"
  },
  {
    "id": "narn-gquan-v3-2e-sf",
    "name": "narn-gquan",
    "race": "N",
    "cp": 625,
    "family": "gquan",
    "signature": "6aefffd1"
  },
  {
    "id": "narn-gquonth-v2-2e-sf",
    "name": "narn-gquonth",
    "race": "N",
    "cp": 800,
    "family": "gquan",
    "signature": "d3e5c1ac"
  },
  {
    "id": "narn-gsten-v2-2e-sf",
    "name": "narn-gsten",
    "race": "N",
    "cp": 575,
    "family": "gkarith",
    "signature": "0e7800b4"
  },
  {
    "id": "narn-gstor-v2-2e-sf2",
    "name": "narn-gstor",
    "race": "N",
    "cp": 700,
    "family": "gquan",
    "signature": "98032030"
  },
  {
    "id": "narn-gtal-v2-2e-sf",
    "name": "narn-gtal",
    "race": "N",
    "cp": 900,
    "family": "gquan",
    "signature": "9680f914"
  },
  {
    "id": "narn-heavy-thentus-v2-2e-sf2",
    "name": "narn-heavy-thentus",
    "race": "N",
    "cp": 500,
    "family": "thentus",
    "signature": "59e09b18"
  },
  {
    "id": "narn-katan-v2-2e-v4",
    "name": "narn-katan",
    "race": "N",
    "cp": 600,
    "family": "katoc",
    "signature": "0c1bb9a5"
  },
  {
    "id": "narn-katoc-v2-2e-sf",
    "name": "narn-katoc",
    "race": "N",
    "cp": 575,
    "family": "katoc",
    "signature": "7700c984"
  },
  {
    "id": "narn-rongoth-v2-2e-sf",
    "name": "narn-rongoth",
    "race": "N",
    "cp": 485,
    "family": "rongoth",
    "signature": "f3c3ddfe"
  },
  {
    "id": "narn-rothan-v2-2e-sf",
    "name": "narn-rothan",
    "race": "N",
    "cp": 460,
    "family": "rongoth",
    "signature": "b60eeaaa"
  },
  {
    "id": "narn-thentus-v2-2e-sf",
    "name": "narn-thentus",
    "race": "N",
    "cp": 425,
    "family": "thentus",
    "signature": "8a70d5c3"
  },
  {
    "id": "narn-tloth-v3-2e-sf",
    "name": "narn-tloth",
    "race": "N",
    "cp": 500,
    "family": "tloth",
    "signature": "d4bb8200"
  },
  {
    "id": "narn-tnarr-v2-2e-sf2",
    "name": "narn-tnarr",
    "race": "N",
    "cp": 500,
    "family": "tloth",
    "signature": "216db7f4"
  },
  {
    "id": "narn-tnorr-v2-2e-sf2",
    "name": "narn-tnorr",
    "race": "N",
    "cp": 425,
    "family": "trakk",
    "signature": "095f6b3f"
  },
  {
    "id": "narn-trakk-v2-2e-sf",
    "name": "narn-trakk",
    "race": "N",
    "cp": 350,
    "family": "trakk",
    "signature": "60236c32"
  },
  {
    "id": "narn-trann-v2-2e-sf",
    "name": "narn-trann",
    "race": "N",
    "cp": 575,
    "family": "tloth",
    "signature": "67695799"
  },
  {
    "id": "narn-vakar-v2-2e-v4",
    "name": "narn-vakar",
    "race": "N",
    "cp": 650,
    "family": "varnic",
    "signature": "9e269828"
  },
  {
    "id": "narn-varloth-v2-2e-sf",
    "name": "narn-varloth",
    "race": "N",
    "cp": 520,
    "family": "varnic",
    "signature": "bbb91e55"
  },
  {
    "id": "narn-varnic-v2-2e-sf",
    "name": "narn-varnic",
    "race": "N",
    "cp": 580,
    "family": "varnic",
    "signature": "715f1338"
  },
  {
    "id": "minbari-neshatan-v2-2e-sf",
    "name": "neshatan",
    "race": "M",
    "cp": 2300,
    "family": "neshatan",
    "signature": "9565a362"
  },
  {
    "id": "centauri-octurion-v2-2e-sf",
    "name": "octurion",
    "race": "C",
    "cp": 1350,
    "family": "octurion",
    "signature": "1cf774e9"
  },
  {
    "id": "centauri-primus-v3-2e-sf",
    "name": "primus",
    "race": "C",
    "cp": 830,
    "family": "primus",
    "signature": "19c90261"
  },
  {
    "id": "centauri-primus-maximus-v2-2e-v4",
    "name": "primus-maximus",
    "race": "C",
    "cp": 1000,
    "family": "primus",
    "signature": "204369bc"
  },
  {
    "id": "minbari-retlata-v2-2e-sf2",
    "name": "retlata",
    "race": "M",
    "cp": 600,
    "family": "rogata",
    "signature": "16b907ac"
  },
  {
    "id": "minbari-rogata-v2-2e-sf",
    "name": "rogata",
    "race": "M",
    "cp": 650,
    "family": "rogata",
    "signature": "f688ab04"
  },
  {
    "id": "minbari-rolatha-v1-2e-rp2",
    "name": "rolatha",
    "race": "M",
    "cp": 180,
    "family": "rolatha",
    "signature": "47c314da"
  },
  {
    "id": "minbari-rolentha-v2-2e-sf2",
    "name": "rolentha",
    "race": "M",
    "cp": 800,
    "family": "rogata",
    "signature": "04188255"
  },
  {
    "id": "centauri-secundus-v2-2e-sf",
    "name": "secundus",
    "race": "C",
    "cp": 975,
    "family": "primus",
    "signature": "ba72867f"
  },
  {
    "id": "minbari-shantavi-v2-2e-sf",
    "name": "shantavi",
    "race": "M",
    "cp": 950,
    "family": "tinashi",
    "signature": "48cbd1d8"
  },
  {
    "id": "minbari-sharaal-v2-2e-sf",
    "name": "sharaal",
    "race": "M",
    "cp": 1600,
    "family": "sharlin",
    "signature": "b378ad7a"
  },
  {
    "id": "minbari-shargoti-v2-2e-sf",
    "name": "shargoti",
    "race": "M",
    "cp": 2500,
    "family": "shargoti",
    "signature": "a0577718"
  },
  {
    "id": "minbari-sharlin-v3-2e-sf",
    "name": "sharlin",
    "race": "M",
    "cp": 1825,
    "family": "sharlin",
    "signature": "46f4f922"
  },
  {
    "id": "minbari-shaveen-v1-2e-rpp",
    "name": "shaveen",
    "race": "M",
    "cp": 525,
    "family": "shaveen",
    "signature": "7af5768b"
  },
  {
    "id": "minbari-shaveen-police-leader-v3-2e-v4",
    "name": "shaveen-police-leader",
    "race": "M",
    "cp": 600,
    "family": "shaveen",
    "signature": "54500503"
  },
  {
    "id": "centauri-sulust-v2-2e-sf",
    "name": "sulust",
    "race": "C",
    "cp": 535,
    "family": "sulust",
    "signature": "b575028f"
  },
  {
    "id": "minbari-tigara-v2-2e-sf",
    "name": "tigara",
    "race": "M",
    "cp": 1100,
    "family": "tigara",
    "signature": "c7dbeb61"
  },
  {
    "id": "minbari-tigarin-v4-2e-v4",
    "name": "tigarin",
    "race": "M",
    "cp": 1500,
    "family": "tigara",
    "signature": "ac8b5082"
  },
  {
    "id": "minbari-tinashi-v3-2e-sf",
    "name": "tinashi",
    "race": "M",
    "cp": 850,
    "family": "tinashi",
    "signature": "676e5ea4"
  },
  {
    "id": "minbari-torotha-v2-2e-sf",
    "name": "torotha",
    "race": "M",
    "cp": 550,
    "family": "torotha",
    "signature": "71d01e19"
  },
  {
    "id": "minbari-tradana-v1-2e-s3",
    "name": "tradana",
    "race": "M",
    "cp": 575,
    "family": "torotha",
    "signature": "f45daa45"
  },
  {
    "id": "minbari-trolata-v4-2e-v4",
    "name": "trolata",
    "race": "M",
    "cp": 1100,
    "family": "troligan",
    "signature": "462dd5dd"
  },
  {
    "id": "minbari-troligan-v2-2e-sf",
    "name": "troligan",
    "race": "M",
    "cp": 950,
    "family": "troligan",
    "signature": "5eaa225d"
  },
  {
    "id": "centauri-vasachi-v2-2e-sf",
    "name": "vasachi",
    "race": "C",
    "cp": 650,
    "family": "sulust",
    "signature": "7079301e"
  },
  {
    "id": "centauri-ventrus-v1-2e-v6",
    "name": "ventrus",
    "race": "C",
    "cp": 520,
    "family": "kendari",
    "signature": "f9618475"
  },
  {
    "id": "centauri-ventrus-v1-2e-v6-2007",
    "name": "ventrus-2007",
    "race": "C",
    "cp": 560,
    "family": "kendari",
    "signature": "01c568c0"
  },
  {
    "id": "centauri-vorchan-v3-2e-sf",
    "name": "vorchan",
    "race": "C",
    "cp": 360,
    "family": "vorchan",
    "signature": "30df18f9"
  },
  {
    "id": "centauri-vorchar-v2-2e-sf",
    "name": "vorchar",
    "race": "C",
    "cp": 500,
    "family": "vorchan",
    "signature": "265fcd76"
  },
  {
    "id": "minbari-white-star-v3-2e-sf",
    "name": "white-star",
    "race": "M",
    "cp": 750,
    "family": "white-star",
    "signature": "1f29d80c"
  },
  {
    "id": "minbari-white-star-command-v2-2e-sf",
    "name": "white-star-command",
    "race": "M",
    "cp": 825,
    "family": "white-star",
    "signature": "cec34fc4"
  },
  {
    "id": "minbari-white-star-scout-v15-r1",
    "name": "white-star-scout",
    "race": "M",
    "cp": 775,
    "family": "white-star",
    "signature": "9003142f"
  }
];
