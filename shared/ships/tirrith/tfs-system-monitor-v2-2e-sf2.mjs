// Permanent inactive System Monitor source profile.
export default {
  "id": "tfs-system-monitor-v2-2e-sf2",
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet 2",
    "revision": "2E/SF2",
    "page": 1,
    "sha256": "bbcca36064783b0207adb8a6790b6b03eb9a1c205c6c5568d01d1c830816e14b",
    "classification": "official-aog",
    "printedClass": "Capital Ship",
    "reviewNotes": [
      "V2 source sheet; V1 RPP printed p88 corroborates statistics; user accepted proposed artwork."
    ]
  },
  "name": "System Monitor",
  "faction": "Tirrith Free State",
  "class": "capital",
  "serviceYear": 2249,
  "combatPoints": 800,
  "rammingFactor": 230,
  "jumpDelay": null,
  "initiativeBonus": 0,
  "extraPower": -4,
  "sensorStrength": 8,
  "engineEfficiency": {
    "power": 2,
    "thrust": 1
  },
  "accelerationCost": 8,
  "pivotCost": [
    4,
    4
  ],
  "rollCost": [
    4,
    4
  ],
  "turnCostRatio": {
    "numerator": 3,
    "denominator": 2
  },
  "turnDelayRatio": {
    "numerator": 3,
    "denominator": 2
  },
  "turnCost": [
    2,
    3,
    5,
    6,
    8,
    9,
    11,
    12,
    14,
    15,
    17,
    18
  ],
  "turnDelay": [
    2,
    3,
    5,
    6,
    8,
    9,
    11,
    12,
    14,
    15,
    17,
    18
  ],
  "defence": {
    "forward": 13,
    "aft": 13,
    "port": 15,
    "starboard": 15
  },
  "hangar": {
    "fighters": 6,
    "shuttles": 2,
    "shuttleThrust": 4,
    "shuttleArmour": 0,
    "shuttleDefence": [
      8,
      9
    ],
    "shuttleDamageBoxes": 9
  },
  "weapons": [
    {
      "id": "particle-cannon",
      "mounts": 10
    },
    {
      "id": "standard-particle-beam",
      "mounts": 8
    }
  ],
  "selectable": false,
  "automaticCombatReady": false,
  "schemaVersion": 2,
  "importContractVersion": 2,
  "dataRevision": 1,
  "shuttles": 2,
  "hangarRate": 6,
  "fighterComplement": [],
  "limitedDeploymentPercent": 33,
  "limitedDeploymentFamily": "tfs-system-monitor-v2-2e-sf2",
  "weaponMounts": [
    {
      "id": "w_01",
      "mountNumber": 1,
      "weaponId": "particle-cannon",
      "section": "forward",
      "armour": 4,
      "damageBoxes": 8,
      "arc": {
        "start": 300,
        "end": 60,
        "verified": true,
        "coverageDegrees": 120,
        "source": "V2 graphical sector interpretation"
      }
    },
    {
      "id": "w_02",
      "mountNumber": 2,
      "weaponId": "particle-cannon",
      "section": "port",
      "armour": 4,
      "damageBoxes": 8,
      "arc": {
        "start": 240,
        "end": 0,
        "verified": true,
        "coverageDegrees": 120,
        "source": "V2 graphical sector interpretation"
      }
    },
    {
      "id": "w_03",
      "mountNumber": 3,
      "weaponId": "particle-cannon",
      "section": "port",
      "armour": 4,
      "damageBoxes": 8,
      "arc": {
        "start": 240,
        "end": 0,
        "verified": true,
        "coverageDegrees": 120,
        "source": "V2 graphical sector interpretation"
      }
    },
    {
      "id": "w_04",
      "mountNumber": 4,
      "weaponId": "particle-cannon",
      "section": "starboard",
      "armour": 4,
      "damageBoxes": 8,
      "arc": {
        "start": 0,
        "end": 120,
        "verified": true,
        "coverageDegrees": 120,
        "source": "V2 graphical sector interpretation"
      }
    },
    {
      "id": "w_05",
      "mountNumber": 5,
      "weaponId": "particle-cannon",
      "section": "starboard",
      "armour": 4,
      "damageBoxes": 8,
      "arc": {
        "start": 0,
        "end": 120,
        "verified": true,
        "coverageDegrees": 120,
        "source": "V2 graphical sector interpretation"
      }
    },
    {
      "id": "w_06",
      "mountNumber": 6,
      "weaponId": "particle-cannon",
      "section": "port",
      "armour": 4,
      "damageBoxes": 8,
      "arc": {
        "start": 180,
        "end": 300,
        "verified": true,
        "coverageDegrees": 120,
        "source": "V2 graphical sector interpretation"
      }
    },
    {
      "id": "w_07",
      "mountNumber": 7,
      "weaponId": "particle-cannon",
      "section": "port",
      "armour": 4,
      "damageBoxes": 8,
      "arc": {
        "start": 180,
        "end": 300,
        "verified": true,
        "coverageDegrees": 120,
        "source": "V2 graphical sector interpretation"
      }
    },
    {
      "id": "w_08",
      "mountNumber": 8,
      "weaponId": "particle-cannon",
      "section": "starboard",
      "armour": 4,
      "damageBoxes": 8,
      "arc": {
        "start": 60,
        "end": 180,
        "verified": true,
        "coverageDegrees": 120,
        "source": "V2 graphical sector interpretation"
      }
    },
    {
      "id": "w_09",
      "mountNumber": 9,
      "weaponId": "particle-cannon",
      "section": "starboard",
      "armour": 4,
      "damageBoxes": 8,
      "arc": {
        "start": 60,
        "end": 180,
        "verified": true,
        "coverageDegrees": 120,
        "source": "V2 graphical sector interpretation"
      }
    },
    {
      "id": "w_10",
      "mountNumber": 10,
      "weaponId": "particle-cannon",
      "section": "aft",
      "armour": 4,
      "damageBoxes": 8,
      "arc": {
        "start": 120,
        "end": 240,
        "verified": true,
        "coverageDegrees": 120,
        "source": "V2 graphical sector interpretation"
      }
    },
    {
      "id": "w_11",
      "mountNumber": 11,
      "weaponId": "standard-particle-beam",
      "section": "forward",
      "armour": 3,
      "damageBoxes": 4,
      "arc": {
        "start": 240,
        "end": 60,
        "verified": true,
        "coverageDegrees": 180,
        "source": "V2 graphical sector interpretation"
      }
    },
    {
      "id": "w_12",
      "mountNumber": 12,
      "weaponId": "standard-particle-beam",
      "section": "forward",
      "armour": 3,
      "damageBoxes": 4,
      "arc": {
        "start": 300,
        "end": 120,
        "verified": true,
        "coverageDegrees": 180,
        "source": "V2 graphical sector interpretation"
      }
    },
    {
      "id": "w_13",
      "mountNumber": 13,
      "weaponId": "standard-particle-beam",
      "section": "forward",
      "armour": 3,
      "damageBoxes": 4,
      "arc": {
        "start": 240,
        "end": 60,
        "verified": true,
        "coverageDegrees": 180,
        "source": "V2 graphical sector interpretation"
      }
    },
    {
      "id": "w_14",
      "mountNumber": 14,
      "weaponId": "standard-particle-beam",
      "section": "forward",
      "armour": 3,
      "damageBoxes": 4,
      "arc": {
        "start": 300,
        "end": 120,
        "verified": true,
        "coverageDegrees": 180,
        "source": "V2 graphical sector interpretation"
      }
    },
    {
      "id": "w_15",
      "mountNumber": 15,
      "weaponId": "standard-particle-beam",
      "section": "aft",
      "armour": 3,
      "damageBoxes": 4,
      "arc": {
        "start": 120,
        "end": 300,
        "verified": true,
        "coverageDegrees": 180,
        "source": "V2 graphical sector interpretation"
      }
    },
    {
      "id": "w_16",
      "mountNumber": 16,
      "weaponId": "standard-particle-beam",
      "section": "aft",
      "armour": 3,
      "damageBoxes": 4,
      "arc": {
        "start": 60,
        "end": 240,
        "verified": true,
        "coverageDegrees": 180,
        "source": "V2 graphical sector interpretation"
      }
    },
    {
      "id": "w_17",
      "mountNumber": 17,
      "weaponId": "standard-particle-beam",
      "section": "aft",
      "armour": 3,
      "damageBoxes": 4,
      "arc": {
        "start": 120,
        "end": 300,
        "verified": true,
        "coverageDegrees": 180,
        "source": "V2 graphical sector interpretation"
      }
    },
    {
      "id": "w_18",
      "mountNumber": 18,
      "weaponId": "standard-particle-beam",
      "section": "aft",
      "armour": 3,
      "damageBoxes": 4,
      "arc": {
        "start": 60,
        "end": 240,
        "verified": true,
        "coverageDegrees": 180,
        "source": "V2 graphical sector interpretation"
      }
    }
  ],
  "scs": {
    "sections": [
      "forward",
      "port",
      "starboard",
      "aft",
      "primary"
    ],
    "systems": [
      {
        "id": "command",
        "kind": "command",
        "section": "primary",
        "armour": 5,
        "boxes": 16,
        "rows": [
          4,
          4,
          4,
          4
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "command:1",
            "rect": [
              319.5829,
              399.875,
              326.3329,
              406.625
            ]
          },
          {
            "id": "command:2",
            "rect": [
              326.3329,
              399.875,
              333.0829,
              406.625
            ]
          },
          {
            "id": "command:3",
            "rect": [
              333.0829,
              399.875,
              339.8329,
              406.625
            ]
          },
          {
            "id": "command:4",
            "rect": [
              339.8329,
              399.875,
              346.5829,
              406.625
            ]
          },
          {
            "id": "command:5",
            "rect": [
              319.5415,
              406,
              326.2915,
              412.75
            ]
          },
          {
            "id": "command:6",
            "rect": [
              326.2915,
              406,
              333.0415,
              412.75
            ]
          },
          {
            "id": "command:7",
            "rect": [
              333.0415,
              406,
              339.7915,
              412.75
            ]
          },
          {
            "id": "command:8",
            "rect": [
              339.7915,
              406,
              346.5415,
              412.75
            ]
          },
          {
            "id": "command:9",
            "rect": [
              319.5,
              412.75,
              326.25,
              419.5
            ]
          },
          {
            "id": "command:10",
            "rect": [
              326.25,
              412.75,
              333,
              419.5
            ]
          },
          {
            "id": "command:11",
            "rect": [
              333,
              412.75,
              339.75,
              419.5
            ]
          },
          {
            "id": "command:12",
            "rect": [
              339.75,
              412.75,
              346.5,
              419.5
            ]
          },
          {
            "id": "command:13",
            "rect": [
              319.5,
              419.5,
              326.25,
              426.25
            ]
          },
          {
            "id": "command:14",
            "rect": [
              326.25,
              419.5,
              333,
              426.25
            ]
          },
          {
            "id": "command:15",
            "rect": [
              333,
              419.5,
              339.75,
              426.25
            ]
          },
          {
            "id": "command:16",
            "rect": [
              339.75,
              419.5,
              346.5,
              426.25
            ]
          }
        ]
      },
      {
        "id": "reactor",
        "kind": "reactor",
        "section": "primary",
        "armour": 5,
        "boxes": 25,
        "rows": [
          5,
          5,
          5,
          5,
          5
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "reactor:1",
            "rect": [
              294.75,
              545.521,
              301.5,
              552.271
            ]
          },
          {
            "id": "reactor:2",
            "rect": [
              301.5,
              545.5,
              308.25,
              552.25
            ]
          },
          {
            "id": "reactor:3",
            "rect": [
              308.25,
              545.521,
              315,
              552.271
            ]
          },
          {
            "id": "reactor:4",
            "rect": [
              315,
              545.5,
              321.75,
              552.25
            ]
          },
          {
            "id": "reactor:5",
            "rect": [
              321.75,
              545.521,
              328.5,
              552.271
            ]
          },
          {
            "id": "reactor:6",
            "rect": [
              294.75,
              552.25,
              301.5,
              559
            ]
          },
          {
            "id": "reactor:7",
            "rect": [
              301.5,
              552.25,
              308.25,
              559
            ]
          },
          {
            "id": "reactor:8",
            "rect": [
              308.25,
              552.25,
              315,
              559
            ]
          },
          {
            "id": "reactor:9",
            "rect": [
              315,
              552.25,
              321.75,
              559
            ]
          },
          {
            "id": "reactor:10",
            "rect": [
              321.75,
              552.25,
              328.5,
              559
            ]
          },
          {
            "id": "reactor:11",
            "rect": [
              294.75,
              559,
              301.5,
              565.75
            ]
          },
          {
            "id": "reactor:12",
            "rect": [
              301.5,
              559,
              308.25,
              565.75
            ]
          },
          {
            "id": "reactor:13",
            "rect": [
              308.25,
              559,
              315,
              565.75
            ]
          },
          {
            "id": "reactor:14",
            "rect": [
              315,
              559,
              321.75,
              565.75
            ]
          },
          {
            "id": "reactor:15",
            "rect": [
              321.75,
              559,
              328.5,
              565.75
            ]
          },
          {
            "id": "reactor:16",
            "rect": [
              294.75,
              565.75,
              301.5,
              572.5
            ]
          },
          {
            "id": "reactor:17",
            "rect": [
              301.5,
              565.75,
              308.25,
              572.5
            ]
          },
          {
            "id": "reactor:18",
            "rect": [
              308.25,
              565.75,
              315,
              572.5
            ]
          },
          {
            "id": "reactor:19",
            "rect": [
              315,
              565.75,
              321.75,
              572.5
            ]
          },
          {
            "id": "reactor:20",
            "rect": [
              321.75,
              565.75,
              328.5,
              572.5
            ]
          },
          {
            "id": "reactor:21",
            "rect": [
              294.75,
              572.5,
              301.5,
              579.25
            ]
          },
          {
            "id": "reactor:22",
            "rect": [
              301.5,
              572.5,
              308.25,
              579.25
            ]
          },
          {
            "id": "reactor:23",
            "rect": [
              308.25,
              572.5,
              315,
              579.25
            ]
          },
          {
            "id": "reactor:24",
            "rect": [
              315,
              572.5,
              321.75,
              579.25
            ]
          },
          {
            "id": "reactor:25",
            "rect": [
              321.75,
              572.5,
              328.5,
              579.25
            ]
          }
        ]
      },
      {
        "id": "primary_structure",
        "kind": "structure",
        "section": "primary",
        "armour": 5,
        "boxes": 64,
        "rows": [
          8,
          8,
          8,
          8,
          8,
          8,
          8,
          8
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "primary_structure:1",
            "rect": [
              283.5,
              439.75,
              290.25,
              446.5
            ]
          },
          {
            "id": "primary_structure:2",
            "rect": [
              290.25,
              439.75,
              297,
              446.5
            ]
          },
          {
            "id": "primary_structure:3",
            "rect": [
              297,
              439.75,
              303.75,
              446.5
            ]
          },
          {
            "id": "primary_structure:4",
            "rect": [
              303.75,
              439.75,
              310.5,
              446.5
            ]
          },
          {
            "id": "primary_structure:5",
            "rect": [
              310.5,
              439.75,
              317.25,
              446.5
            ]
          },
          {
            "id": "primary_structure:6",
            "rect": [
              317.25,
              439.75,
              324,
              446.5
            ]
          },
          {
            "id": "primary_structure:7",
            "rect": [
              324,
              439.75,
              330.75,
              446.5
            ]
          },
          {
            "id": "primary_structure:8",
            "rect": [
              330.75,
              439.75,
              337.5,
              446.5
            ]
          },
          {
            "id": "primary_structure:9",
            "rect": [
              283.5,
              446.5,
              290.25,
              453.25
            ]
          },
          {
            "id": "primary_structure:10",
            "rect": [
              290.25,
              446.5,
              297,
              453.25
            ]
          },
          {
            "id": "primary_structure:11",
            "rect": [
              297,
              446.5,
              303.75,
              453.25
            ]
          },
          {
            "id": "primary_structure:12",
            "rect": [
              303.75,
              446.5,
              310.5,
              453.25
            ]
          },
          {
            "id": "primary_structure:13",
            "rect": [
              310.5,
              446.5,
              317.25,
              453.25
            ]
          },
          {
            "id": "primary_structure:14",
            "rect": [
              317.25,
              446.5,
              324,
              453.25
            ]
          },
          {
            "id": "primary_structure:15",
            "rect": [
              324,
              446.5,
              330.75,
              453.25
            ]
          },
          {
            "id": "primary_structure:16",
            "rect": [
              330.75,
              446.5,
              337.5,
              453.25
            ]
          },
          {
            "id": "primary_structure:17",
            "rect": [
              283.5,
              453.25,
              290.25,
              460
            ]
          },
          {
            "id": "primary_structure:18",
            "rect": [
              290.25,
              453.25,
              297,
              460
            ]
          },
          {
            "id": "primary_structure:19",
            "rect": [
              297,
              453.25,
              303.75,
              460
            ]
          },
          {
            "id": "primary_structure:20",
            "rect": [
              303.75,
              453.25,
              310.5,
              460
            ]
          },
          {
            "id": "primary_structure:21",
            "rect": [
              310.5,
              453.25,
              317.25,
              460
            ]
          },
          {
            "id": "primary_structure:22",
            "rect": [
              317.25,
              453.25,
              324,
              460
            ]
          },
          {
            "id": "primary_structure:23",
            "rect": [
              324,
              453.25,
              330.75,
              460
            ]
          },
          {
            "id": "primary_structure:24",
            "rect": [
              330.75,
              453.25,
              337.5,
              460
            ]
          },
          {
            "id": "primary_structure:25",
            "rect": [
              283.5,
              460,
              290.25,
              466.75
            ]
          },
          {
            "id": "primary_structure:26",
            "rect": [
              290.25,
              460,
              297,
              466.75
            ]
          },
          {
            "id": "primary_structure:27",
            "rect": [
              297,
              460,
              303.75,
              466.75
            ]
          },
          {
            "id": "primary_structure:28",
            "rect": [
              303.75,
              460,
              310.5,
              466.75
            ]
          },
          {
            "id": "primary_structure:29",
            "rect": [
              310.5,
              460,
              317.25,
              466.75
            ]
          },
          {
            "id": "primary_structure:30",
            "rect": [
              317.25,
              460,
              324,
              466.75
            ]
          },
          {
            "id": "primary_structure:31",
            "rect": [
              324,
              460,
              330.75,
              466.75
            ]
          },
          {
            "id": "primary_structure:32",
            "rect": [
              330.75,
              460,
              337.5,
              466.75
            ]
          },
          {
            "id": "primary_structure:33",
            "rect": [
              283.5,
              466.75,
              290.25,
              473.5
            ]
          },
          {
            "id": "primary_structure:34",
            "rect": [
              290.25,
              466.75,
              297,
              473.5
            ]
          },
          {
            "id": "primary_structure:35",
            "rect": [
              297,
              466.75,
              303.75,
              473.5
            ]
          },
          {
            "id": "primary_structure:36",
            "rect": [
              303.75,
              466.75,
              310.5,
              473.5
            ]
          },
          {
            "id": "primary_structure:37",
            "rect": [
              310.5,
              466.75,
              317.25,
              473.5
            ]
          },
          {
            "id": "primary_structure:38",
            "rect": [
              317.25,
              466.75,
              324,
              473.5
            ]
          },
          {
            "id": "primary_structure:39",
            "rect": [
              324,
              466.75,
              330.75,
              473.5
            ]
          },
          {
            "id": "primary_structure:40",
            "rect": [
              330.75,
              466.75,
              337.5,
              473.5
            ]
          },
          {
            "id": "primary_structure:41",
            "rect": [
              283.5,
              473.5,
              290.25,
              480.25
            ]
          },
          {
            "id": "primary_structure:42",
            "rect": [
              290.25,
              473.5,
              297,
              480.25
            ]
          },
          {
            "id": "primary_structure:43",
            "rect": [
              297,
              473.5,
              303.75,
              480.25
            ]
          },
          {
            "id": "primary_structure:44",
            "rect": [
              303.75,
              473.5,
              310.5,
              480.25
            ]
          },
          {
            "id": "primary_structure:45",
            "rect": [
              310.5,
              473.5,
              317.25,
              480.25
            ]
          },
          {
            "id": "primary_structure:46",
            "rect": [
              317.25,
              473.5,
              324,
              480.25
            ]
          },
          {
            "id": "primary_structure:47",
            "rect": [
              324,
              473.5,
              330.75,
              480.25
            ]
          },
          {
            "id": "primary_structure:48",
            "rect": [
              330.75,
              473.5,
              337.5,
              480.25
            ]
          },
          {
            "id": "primary_structure:49",
            "rect": [
              283.5,
              480.25,
              290.25,
              487
            ]
          },
          {
            "id": "primary_structure:50",
            "rect": [
              290.25,
              480.25,
              297,
              487
            ]
          },
          {
            "id": "primary_structure:51",
            "rect": [
              297,
              480.25,
              303.75,
              487
            ]
          },
          {
            "id": "primary_structure:52",
            "rect": [
              303.75,
              480.25,
              310.5,
              487
            ]
          },
          {
            "id": "primary_structure:53",
            "rect": [
              310.5,
              480.25,
              317.25,
              487
            ]
          },
          {
            "id": "primary_structure:54",
            "rect": [
              317.25,
              480.25,
              324,
              487
            ]
          },
          {
            "id": "primary_structure:55",
            "rect": [
              324,
              480.25,
              330.75,
              487
            ]
          },
          {
            "id": "primary_structure:56",
            "rect": [
              330.75,
              480.25,
              337.5,
              487
            ]
          },
          {
            "id": "primary_structure:57",
            "rect": [
              283.5,
              487,
              290.25,
              493.75
            ]
          },
          {
            "id": "primary_structure:58",
            "rect": [
              290.25,
              487,
              297,
              493.75
            ]
          },
          {
            "id": "primary_structure:59",
            "rect": [
              297,
              487,
              303.75,
              493.75
            ]
          },
          {
            "id": "primary_structure:60",
            "rect": [
              303.75,
              487,
              310.5,
              493.75
            ]
          },
          {
            "id": "primary_structure:61",
            "rect": [
              310.5,
              487,
              317.25,
              493.75
            ]
          },
          {
            "id": "primary_structure:62",
            "rect": [
              317.25,
              487,
              324,
              493.75
            ]
          },
          {
            "id": "primary_structure:63",
            "rect": [
              324,
              487,
              330.75,
              493.75
            ]
          },
          {
            "id": "primary_structure:64",
            "rect": [
              330.75,
              487,
              337.5,
              493.75
            ]
          }
        ]
      },
      {
        "id": "forward_structure",
        "kind": "structure",
        "section": "forward",
        "armour": 4,
        "boxes": 40,
        "rows": [
          8,
          8,
          8,
          8,
          8
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "forward_structure:1",
            "rect": [
              282.625,
              300.2916,
              289.375,
              307.0416
            ]
          },
          {
            "id": "forward_structure:2",
            "rect": [
              289.375,
              300.2916,
              296.125,
              307.0416
            ]
          },
          {
            "id": "forward_structure:3",
            "rect": [
              296.125,
              300.2916,
              302.875,
              307.0416
            ]
          },
          {
            "id": "forward_structure:4",
            "rect": [
              302.875,
              300.2916,
              309.625,
              307.0416
            ]
          },
          {
            "id": "forward_structure:5",
            "rect": [
              309.625,
              300.2916,
              316.375,
              307.0416
            ]
          },
          {
            "id": "forward_structure:6",
            "rect": [
              316.375,
              300.2916,
              323.125,
              307.0416
            ]
          },
          {
            "id": "forward_structure:7",
            "rect": [
              323.125,
              300.2916,
              329.875,
              307.0416
            ]
          },
          {
            "id": "forward_structure:8",
            "rect": [
              329.875,
              300.2916,
              336.625,
              307.0416
            ]
          },
          {
            "id": "forward_structure:9",
            "rect": [
              282.625,
              307.0416,
              289.375,
              313.7916
            ]
          },
          {
            "id": "forward_structure:10",
            "rect": [
              289.375,
              307.0416,
              296.125,
              313.7916
            ]
          },
          {
            "id": "forward_structure:11",
            "rect": [
              296.125,
              307.0416,
              302.875,
              313.7916
            ]
          },
          {
            "id": "forward_structure:12",
            "rect": [
              302.875,
              307.0416,
              309.625,
              313.7916
            ]
          },
          {
            "id": "forward_structure:13",
            "rect": [
              309.625,
              307.0416,
              316.375,
              313.7916
            ]
          },
          {
            "id": "forward_structure:14",
            "rect": [
              316.375,
              307.0416,
              323.125,
              313.7916
            ]
          },
          {
            "id": "forward_structure:15",
            "rect": [
              323.125,
              307.0416,
              329.875,
              313.7916
            ]
          },
          {
            "id": "forward_structure:16",
            "rect": [
              329.875,
              307.0416,
              336.625,
              313.7916
            ]
          },
          {
            "id": "forward_structure:17",
            "rect": [
              282.625,
              313.7916,
              289.375,
              320.5416
            ]
          },
          {
            "id": "forward_structure:18",
            "rect": [
              289.375,
              313.7916,
              296.125,
              320.5416
            ]
          },
          {
            "id": "forward_structure:19",
            "rect": [
              296.125,
              313.7916,
              302.875,
              320.5416
            ]
          },
          {
            "id": "forward_structure:20",
            "rect": [
              302.875,
              313.7916,
              309.625,
              320.5416
            ]
          },
          {
            "id": "forward_structure:21",
            "rect": [
              309.625,
              313.7916,
              316.375,
              320.5416
            ]
          },
          {
            "id": "forward_structure:22",
            "rect": [
              316.375,
              313.7916,
              323.125,
              320.5416
            ]
          },
          {
            "id": "forward_structure:23",
            "rect": [
              323.125,
              313.7916,
              329.875,
              320.5416
            ]
          },
          {
            "id": "forward_structure:24",
            "rect": [
              329.875,
              313.7916,
              336.625,
              320.5416
            ]
          },
          {
            "id": "forward_structure:25",
            "rect": [
              282.625,
              320.5416,
              289.375,
              327.2916
            ]
          },
          {
            "id": "forward_structure:26",
            "rect": [
              289.375,
              320.5416,
              296.125,
              327.2916
            ]
          },
          {
            "id": "forward_structure:27",
            "rect": [
              296.125,
              320.5416,
              302.875,
              327.2916
            ]
          },
          {
            "id": "forward_structure:28",
            "rect": [
              302.875,
              320.5416,
              309.625,
              327.2916
            ]
          },
          {
            "id": "forward_structure:29",
            "rect": [
              309.625,
              320.5416,
              316.375,
              327.2916
            ]
          },
          {
            "id": "forward_structure:30",
            "rect": [
              316.375,
              320.5416,
              323.125,
              327.2916
            ]
          },
          {
            "id": "forward_structure:31",
            "rect": [
              323.125,
              320.5416,
              329.875,
              327.2916
            ]
          },
          {
            "id": "forward_structure:32",
            "rect": [
              329.875,
              320.5416,
              336.625,
              327.2916
            ]
          },
          {
            "id": "forward_structure:33",
            "rect": [
              282.625,
              327.2916,
              289.375,
              334.0416
            ]
          },
          {
            "id": "forward_structure:34",
            "rect": [
              289.375,
              327.2916,
              296.125,
              334.0416
            ]
          },
          {
            "id": "forward_structure:35",
            "rect": [
              296.125,
              327.2916,
              302.875,
              334.0416
            ]
          },
          {
            "id": "forward_structure:36",
            "rect": [
              302.875,
              327.2916,
              309.625,
              334.0416
            ]
          },
          {
            "id": "forward_structure:37",
            "rect": [
              309.625,
              327.2916,
              316.375,
              334.0416
            ]
          },
          {
            "id": "forward_structure:38",
            "rect": [
              316.375,
              327.2916,
              323.125,
              334.0416
            ]
          },
          {
            "id": "forward_structure:39",
            "rect": [
              323.125,
              327.2916,
              329.875,
              334.0416
            ]
          },
          {
            "id": "forward_structure:40",
            "rect": [
              329.875,
              327.2916,
              336.625,
              334.0416
            ]
          }
        ]
      },
      {
        "id": "engine",
        "kind": "engine",
        "section": "primary",
        "armour": 5,
        "boxes": 11,
        "rows": [
          5,
          5,
          1
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "engine:1",
            "rect": [
              231.6875,
              462.0815,
              238.4375,
              468.8315
            ]
          },
          {
            "id": "engine:2",
            "rect": [
              238.4375,
              462.0815,
              245.1875,
              468.8315
            ]
          },
          {
            "id": "engine:3",
            "rect": [
              245.1875,
              462.0815,
              251.9375,
              468.8315
            ]
          },
          {
            "id": "engine:4",
            "rect": [
              251.9375,
              462.0815,
              258.6875,
              468.8315
            ]
          },
          {
            "id": "engine:5",
            "rect": [
              258.6875,
              462.0815,
              265.4375,
              468.8315
            ]
          },
          {
            "id": "engine:6",
            "rect": [
              231.6875,
              468.8315,
              238.4375,
              475.5815
            ]
          },
          {
            "id": "engine:7",
            "rect": [
              238.4375,
              468.8315,
              245.1875,
              475.5815
            ]
          },
          {
            "id": "engine:8",
            "rect": [
              245.1875,
              468.8315,
              251.9375,
              475.5815
            ]
          },
          {
            "id": "engine:9",
            "rect": [
              251.9375,
              468.8315,
              258.6875,
              475.5815
            ]
          },
          {
            "id": "engine:10",
            "rect": [
              258.6875,
              468.8315,
              265.4375,
              475.5815
            ]
          },
          {
            "id": "engine:11",
            "rect": [
              245.1875,
              475.5815,
              251.9375,
              482.3315
            ]
          }
        ],
        "iconValue": 8
      },
      {
        "id": "sensors",
        "kind": "sensor",
        "section": "primary",
        "armour": 4,
        "boxes": 13,
        "rows": [
          1,
          4,
          4,
          4
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "sensors:1",
            "rect": [
              373.792,
              462.271,
              380.542,
              469.021
            ]
          },
          {
            "id": "sensors:2",
            "rect": [
              363.9584,
              469.021,
              370.7084,
              475.771
            ]
          },
          {
            "id": "sensors:3",
            "rect": [
              370.7084,
              469.021,
              377.4584,
              475.771
            ]
          },
          {
            "id": "sensors:4",
            "rect": [
              377.4584,
              469.021,
              384.2084,
              475.771
            ]
          },
          {
            "id": "sensors:5",
            "rect": [
              384.2084,
              469.021,
              390.9584,
              475.771
            ]
          },
          {
            "id": "sensors:6",
            "rect": [
              363.9584,
              475.771,
              370.7084,
              482.521
            ]
          },
          {
            "id": "sensors:7",
            "rect": [
              370.7084,
              475.771,
              377.4584,
              482.521
            ]
          },
          {
            "id": "sensors:8",
            "rect": [
              377.4584,
              475.771,
              384.2084,
              482.521
            ]
          },
          {
            "id": "sensors:9",
            "rect": [
              384.2084,
              475.771,
              390.9584,
              482.521
            ]
          },
          {
            "id": "sensors:10",
            "rect": [
              363.9584,
              482.521,
              370.7084,
              489.271
            ]
          },
          {
            "id": "sensors:11",
            "rect": [
              370.7084,
              482.521,
              377.4584,
              489.271
            ]
          },
          {
            "id": "sensors:12",
            "rect": [
              377.4584,
              482.521,
              384.2084,
              489.271
            ]
          },
          {
            "id": "sensors:13",
            "rect": [
              384.2084,
              482.521,
              390.9584,
              489.271
            ]
          }
        ],
        "iconValue": 8,
        "powerRequired": 4
      },
      {
        "id": "forward_thrust_1",
        "kind": "thruster",
        "section": "forward",
        "armour": 4,
        "boxes": 13,
        "rows": [
          5,
          5,
          3
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "forward_thrust_1:1",
            "rect": [
              234,
              304.75,
              240.75,
              311.5
            ]
          },
          {
            "id": "forward_thrust_1:2",
            "rect": [
              240.75,
              304.75,
              247.5,
              311.5
            ]
          },
          {
            "id": "forward_thrust_1:3",
            "rect": [
              247.5,
              304.75,
              254.25,
              311.5
            ]
          },
          {
            "id": "forward_thrust_1:4",
            "rect": [
              254.25,
              304.75,
              261,
              311.5
            ]
          },
          {
            "id": "forward_thrust_1:5",
            "rect": [
              261,
              304.75,
              267.75,
              311.5
            ]
          },
          {
            "id": "forward_thrust_1:6",
            "rect": [
              234,
              311.5,
              240.75,
              318.25
            ]
          },
          {
            "id": "forward_thrust_1:7",
            "rect": [
              240.75,
              311.5,
              247.5,
              318.25
            ]
          },
          {
            "id": "forward_thrust_1:8",
            "rect": [
              247.5,
              311.5,
              254.25,
              318.25
            ]
          },
          {
            "id": "forward_thrust_1:9",
            "rect": [
              254.25,
              311.5,
              261,
              318.25
            ]
          },
          {
            "id": "forward_thrust_1:10",
            "rect": [
              261,
              311.5,
              267.75,
              318.25
            ]
          },
          {
            "id": "forward_thrust_1:11",
            "rect": [
              240.75,
              318.25,
              247.5,
              325
            ]
          },
          {
            "id": "forward_thrust_1:12",
            "rect": [
              247.5,
              318.25,
              254.25,
              325
            ]
          },
          {
            "id": "forward_thrust_1:13",
            "rect": [
              254.25,
              318.25,
              261,
              325
            ]
          }
        ],
        "iconValue": 4
      },
      {
        "id": "forward_thrust_2",
        "kind": "thruster",
        "section": "forward",
        "armour": 4,
        "boxes": 13,
        "rows": [
          5,
          5,
          3
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "forward_thrust_2:1",
            "rect": [
              353.25,
              304.75,
              360,
              311.5
            ]
          },
          {
            "id": "forward_thrust_2:2",
            "rect": [
              360,
              304.75,
              366.75,
              311.5
            ]
          },
          {
            "id": "forward_thrust_2:3",
            "rect": [
              366.75,
              304.75,
              373.5,
              311.5
            ]
          },
          {
            "id": "forward_thrust_2:4",
            "rect": [
              373.5,
              304.75,
              380.25,
              311.5
            ]
          },
          {
            "id": "forward_thrust_2:5",
            "rect": [
              380.25,
              304.75,
              387,
              311.5
            ]
          },
          {
            "id": "forward_thrust_2:6",
            "rect": [
              353.25,
              311.5,
              360,
              318.25
            ]
          },
          {
            "id": "forward_thrust_2:7",
            "rect": [
              360,
              311.5,
              366.75,
              318.25
            ]
          },
          {
            "id": "forward_thrust_2:8",
            "rect": [
              366.75,
              311.5,
              373.5,
              318.25
            ]
          },
          {
            "id": "forward_thrust_2:9",
            "rect": [
              373.5,
              311.5,
              380.25,
              318.25
            ]
          },
          {
            "id": "forward_thrust_2:10",
            "rect": [
              380.25,
              311.5,
              387,
              318.25
            ]
          },
          {
            "id": "forward_thrust_2:11",
            "rect": [
              360,
              318.25,
              366.75,
              325
            ]
          },
          {
            "id": "forward_thrust_2:12",
            "rect": [
              366.75,
              318.25,
              373.5,
              325
            ]
          },
          {
            "id": "forward_thrust_2:13",
            "rect": [
              373.5,
              318.25,
              380.25,
              325
            ]
          }
        ],
        "iconValue": 4
      },
      {
        "id": "port_structure",
        "kind": "structure",
        "section": "port",
        "armour": 4,
        "boxes": 40,
        "rows": [
          4,
          4,
          4,
          4,
          4,
          4,
          4,
          4,
          4,
          4
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "port_structure:1",
            "rect": [
              166.5,
              439.75,
              173.25,
              446.5
            ]
          },
          {
            "id": "port_structure:2",
            "rect": [
              173.25,
              439.75,
              180,
              446.5
            ]
          },
          {
            "id": "port_structure:3",
            "rect": [
              180,
              439.75,
              186.75,
              446.5
            ]
          },
          {
            "id": "port_structure:4",
            "rect": [
              186.75,
              439.75,
              193.5,
              446.5
            ]
          },
          {
            "id": "port_structure:5",
            "rect": [
              166.5,
              446.5,
              173.25,
              453.25
            ]
          },
          {
            "id": "port_structure:6",
            "rect": [
              173.25,
              446.5,
              180,
              453.25
            ]
          },
          {
            "id": "port_structure:7",
            "rect": [
              180,
              446.5,
              186.75,
              453.25
            ]
          },
          {
            "id": "port_structure:8",
            "rect": [
              186.75,
              446.5,
              193.5,
              453.25
            ]
          },
          {
            "id": "port_structure:9",
            "rect": [
              166.5,
              453.25,
              173.25,
              460
            ]
          },
          {
            "id": "port_structure:10",
            "rect": [
              173.25,
              453.25,
              180,
              460
            ]
          },
          {
            "id": "port_structure:11",
            "rect": [
              180,
              453.25,
              186.75,
              460
            ]
          },
          {
            "id": "port_structure:12",
            "rect": [
              186.75,
              453.25,
              193.5,
              460
            ]
          },
          {
            "id": "port_structure:13",
            "rect": [
              166.5,
              460,
              173.25,
              466.75
            ]
          },
          {
            "id": "port_structure:14",
            "rect": [
              173.25,
              460,
              180,
              466.75
            ]
          },
          {
            "id": "port_structure:15",
            "rect": [
              180,
              460,
              186.75,
              466.75
            ]
          },
          {
            "id": "port_structure:16",
            "rect": [
              186.75,
              460,
              193.5,
              466.75
            ]
          },
          {
            "id": "port_structure:17",
            "rect": [
              166.5,
              466.75,
              173.25,
              473.5
            ]
          },
          {
            "id": "port_structure:18",
            "rect": [
              173.25,
              466.75,
              180,
              473.5
            ]
          },
          {
            "id": "port_structure:19",
            "rect": [
              180,
              466.75,
              186.75,
              473.5
            ]
          },
          {
            "id": "port_structure:20",
            "rect": [
              186.75,
              466.75,
              193.5,
              473.5
            ]
          },
          {
            "id": "port_structure:21",
            "rect": [
              166.5,
              473.5,
              173.25,
              480.25
            ]
          },
          {
            "id": "port_structure:22",
            "rect": [
              173.25,
              473.5,
              180,
              480.25
            ]
          },
          {
            "id": "port_structure:23",
            "rect": [
              180,
              473.5,
              186.75,
              480.25
            ]
          },
          {
            "id": "port_structure:24",
            "rect": [
              186.75,
              473.5,
              193.5,
              480.25
            ]
          },
          {
            "id": "port_structure:25",
            "rect": [
              166.5,
              480.25,
              173.25,
              487
            ]
          },
          {
            "id": "port_structure:26",
            "rect": [
              173.25,
              480.25,
              180,
              487
            ]
          },
          {
            "id": "port_structure:27",
            "rect": [
              180,
              480.25,
              186.75,
              487
            ]
          },
          {
            "id": "port_structure:28",
            "rect": [
              186.75,
              480.25,
              193.5,
              487
            ]
          },
          {
            "id": "port_structure:29",
            "rect": [
              166.5,
              487,
              173.25,
              493.75
            ]
          },
          {
            "id": "port_structure:30",
            "rect": [
              173.25,
              487,
              180,
              493.75
            ]
          },
          {
            "id": "port_structure:31",
            "rect": [
              180,
              487,
              186.75,
              493.75
            ]
          },
          {
            "id": "port_structure:32",
            "rect": [
              186.75,
              487,
              193.5,
              493.75
            ]
          },
          {
            "id": "port_structure:33",
            "rect": [
              166.5,
              493.75,
              173.25,
              500.5
            ]
          },
          {
            "id": "port_structure:34",
            "rect": [
              173.25,
              493.75,
              180,
              500.5
            ]
          },
          {
            "id": "port_structure:35",
            "rect": [
              180,
              493.75,
              186.75,
              500.5
            ]
          },
          {
            "id": "port_structure:36",
            "rect": [
              186.75,
              493.75,
              193.5,
              500.5
            ]
          },
          {
            "id": "port_structure:37",
            "rect": [
              166.5,
              500.5,
              173.25,
              507.25
            ]
          },
          {
            "id": "port_structure:38",
            "rect": [
              173.25,
              500.5,
              180,
              507.25
            ]
          },
          {
            "id": "port_structure:39",
            "rect": [
              180,
              500.5,
              186.75,
              507.25
            ]
          },
          {
            "id": "port_structure:40",
            "rect": [
              186.75,
              500.5,
              193.5,
              507.25
            ]
          }
        ]
      },
      {
        "id": "port_thrust",
        "kind": "thruster",
        "section": "port",
        "armour": 4,
        "boxes": 13,
        "rows": [
          2,
          3,
          3,
          3,
          2
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "port_thrust:1",
            "rect": [
              72,
              453.25,
              78.75,
              460
            ]
          },
          {
            "id": "port_thrust:2",
            "rect": [
              78.75,
              453.25,
              85.5,
              460
            ]
          },
          {
            "id": "port_thrust:3",
            "rect": [
              72,
              460,
              78.75,
              466.75
            ]
          },
          {
            "id": "port_thrust:4",
            "rect": [
              78.75,
              460,
              85.5,
              466.75
            ]
          },
          {
            "id": "port_thrust:5",
            "rect": [
              85.5,
              460,
              92.25,
              466.75
            ]
          },
          {
            "id": "port_thrust:6",
            "rect": [
              72,
              466.75,
              78.75,
              473.5
            ]
          },
          {
            "id": "port_thrust:7",
            "rect": [
              78.75,
              466.75,
              85.5,
              473.5
            ]
          },
          {
            "id": "port_thrust:8",
            "rect": [
              85.5,
              466.75,
              92.25,
              473.5
            ]
          },
          {
            "id": "port_thrust:9",
            "rect": [
              72,
              473.5,
              78.75,
              480.25
            ]
          },
          {
            "id": "port_thrust:10",
            "rect": [
              78.75,
              473.5,
              85.5,
              480.25
            ]
          },
          {
            "id": "port_thrust:11",
            "rect": [
              85.5,
              473.5,
              92.25,
              480.25
            ]
          },
          {
            "id": "port_thrust:12",
            "rect": [
              72,
              480.25,
              78.75,
              487
            ]
          },
          {
            "id": "port_thrust:13",
            "rect": [
              78.75,
              480.25,
              85.5,
              487
            ]
          }
        ],
        "iconValue": 4
      },
      {
        "id": "starboard_thrust",
        "kind": "thruster",
        "section": "starboard",
        "armour": 4,
        "boxes": 13,
        "rows": [
          2,
          3,
          3,
          3,
          2
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "starboard_thrust:1",
            "rect": [
              524.25,
              456.75,
              531,
              463.5
            ]
          },
          {
            "id": "starboard_thrust:2",
            "rect": [
              531,
              456.75,
              537.75,
              463.5
            ]
          },
          {
            "id": "starboard_thrust:3",
            "rect": [
              517.5,
              463.5,
              524.25,
              470.25
            ]
          },
          {
            "id": "starboard_thrust:4",
            "rect": [
              524.25,
              463.5,
              531,
              470.25
            ]
          },
          {
            "id": "starboard_thrust:5",
            "rect": [
              531,
              463.5,
              537.75,
              470.25
            ]
          },
          {
            "id": "starboard_thrust:6",
            "rect": [
              517.5,
              470.25,
              524.25,
              477
            ]
          },
          {
            "id": "starboard_thrust:7",
            "rect": [
              524.25,
              470.25,
              531,
              477
            ]
          },
          {
            "id": "starboard_thrust:8",
            "rect": [
              531,
              470.25,
              537.75,
              477
            ]
          },
          {
            "id": "starboard_thrust:9",
            "rect": [
              517.5,
              477,
              524.25,
              483.75
            ]
          },
          {
            "id": "starboard_thrust:10",
            "rect": [
              524.25,
              477,
              531,
              483.75
            ]
          },
          {
            "id": "starboard_thrust:11",
            "rect": [
              531,
              477,
              537.75,
              483.75
            ]
          },
          {
            "id": "starboard_thrust:12",
            "rect": [
              524.25,
              483.75,
              531,
              490.5
            ]
          },
          {
            "id": "starboard_thrust:13",
            "rect": [
              531,
              483.75,
              537.75,
              490.5
            ]
          }
        ],
        "iconValue": 4
      },
      {
        "id": "starboard_structure",
        "kind": "structure",
        "section": "starboard",
        "armour": 4,
        "boxes": 40,
        "rows": [
          4,
          4,
          4,
          4,
          4,
          4,
          4,
          4,
          4,
          4
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "starboard_structure:1",
            "rect": [
              427.5,
              439.75,
              434.25,
              446.5
            ]
          },
          {
            "id": "starboard_structure:2",
            "rect": [
              434.25,
              439.75,
              441,
              446.5
            ]
          },
          {
            "id": "starboard_structure:3",
            "rect": [
              441,
              439.75,
              447.75,
              446.5
            ]
          },
          {
            "id": "starboard_structure:4",
            "rect": [
              447.75,
              439.75,
              454.5,
              446.5
            ]
          },
          {
            "id": "starboard_structure:5",
            "rect": [
              427.5,
              446.5,
              434.25,
              453.25
            ]
          },
          {
            "id": "starboard_structure:6",
            "rect": [
              434.25,
              446.5,
              441,
              453.25
            ]
          },
          {
            "id": "starboard_structure:7",
            "rect": [
              441,
              446.5,
              447.75,
              453.25
            ]
          },
          {
            "id": "starboard_structure:8",
            "rect": [
              447.75,
              446.5,
              454.5,
              453.25
            ]
          },
          {
            "id": "starboard_structure:9",
            "rect": [
              427.5,
              453.25,
              434.25,
              460
            ]
          },
          {
            "id": "starboard_structure:10",
            "rect": [
              434.25,
              453.25,
              441,
              460
            ]
          },
          {
            "id": "starboard_structure:11",
            "rect": [
              441,
              453.25,
              447.75,
              460
            ]
          },
          {
            "id": "starboard_structure:12",
            "rect": [
              447.75,
              453.25,
              454.5,
              460
            ]
          },
          {
            "id": "starboard_structure:13",
            "rect": [
              427.5,
              460,
              434.25,
              466.75
            ]
          },
          {
            "id": "starboard_structure:14",
            "rect": [
              434.25,
              460,
              441,
              466.75
            ]
          },
          {
            "id": "starboard_structure:15",
            "rect": [
              441,
              460,
              447.75,
              466.75
            ]
          },
          {
            "id": "starboard_structure:16",
            "rect": [
              447.75,
              460,
              454.5,
              466.75
            ]
          },
          {
            "id": "starboard_structure:17",
            "rect": [
              427.5,
              466.75,
              434.25,
              473.5
            ]
          },
          {
            "id": "starboard_structure:18",
            "rect": [
              434.25,
              466.75,
              441,
              473.5
            ]
          },
          {
            "id": "starboard_structure:19",
            "rect": [
              441,
              466.75,
              447.75,
              473.5
            ]
          },
          {
            "id": "starboard_structure:20",
            "rect": [
              447.75,
              466.75,
              454.5,
              473.5
            ]
          },
          {
            "id": "starboard_structure:21",
            "rect": [
              427.5,
              473.5,
              434.25,
              480.25
            ]
          },
          {
            "id": "starboard_structure:22",
            "rect": [
              434.25,
              473.5,
              441,
              480.25
            ]
          },
          {
            "id": "starboard_structure:23",
            "rect": [
              441,
              473.5,
              447.75,
              480.25
            ]
          },
          {
            "id": "starboard_structure:24",
            "rect": [
              447.75,
              473.5,
              454.5,
              480.25
            ]
          },
          {
            "id": "starboard_structure:25",
            "rect": [
              427.5,
              480.25,
              434.25,
              487
            ]
          },
          {
            "id": "starboard_structure:26",
            "rect": [
              434.25,
              480.25,
              441,
              487
            ]
          },
          {
            "id": "starboard_structure:27",
            "rect": [
              441,
              480.25,
              447.75,
              487
            ]
          },
          {
            "id": "starboard_structure:28",
            "rect": [
              447.75,
              480.25,
              454.5,
              487
            ]
          },
          {
            "id": "starboard_structure:29",
            "rect": [
              427.5,
              487,
              434.25,
              493.75
            ]
          },
          {
            "id": "starboard_structure:30",
            "rect": [
              434.25,
              487,
              441,
              493.75
            ]
          },
          {
            "id": "starboard_structure:31",
            "rect": [
              441,
              487,
              447.75,
              493.75
            ]
          },
          {
            "id": "starboard_structure:32",
            "rect": [
              447.75,
              487,
              454.5,
              493.75
            ]
          },
          {
            "id": "starboard_structure:33",
            "rect": [
              427.5,
              493.75,
              434.25,
              500.5
            ]
          },
          {
            "id": "starboard_structure:34",
            "rect": [
              434.25,
              493.75,
              441,
              500.5
            ]
          },
          {
            "id": "starboard_structure:35",
            "rect": [
              441,
              493.75,
              447.75,
              500.5
            ]
          },
          {
            "id": "starboard_structure:36",
            "rect": [
              447.75,
              493.75,
              454.5,
              500.5
            ]
          },
          {
            "id": "starboard_structure:37",
            "rect": [
              427.5,
              500.5,
              434.25,
              507.25
            ]
          },
          {
            "id": "starboard_structure:38",
            "rect": [
              434.25,
              500.5,
              441,
              507.25
            ]
          },
          {
            "id": "starboard_structure:39",
            "rect": [
              441,
              500.5,
              447.75,
              507.25
            ]
          },
          {
            "id": "starboard_structure:40",
            "rect": [
              447.75,
              500.5,
              454.5,
              507.25
            ]
          }
        ]
      },
      {
        "id": "hangar",
        "kind": "hangar",
        "section": "primary",
        "armour": 4,
        "boxes": 8,
        "rows": [
          2,
          2,
          2,
          2
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "hangar:1",
            "rect": [
              274.6,
              388,
              281.35,
              394.75
            ]
          },
          {
            "id": "hangar:2",
            "rect": [
              281.35,
              388,
              288.1,
              394.75
            ]
          },
          {
            "id": "hangar:3",
            "rect": [
              274.6,
              394.75,
              281.35,
              401.5
            ]
          },
          {
            "id": "hangar:4",
            "rect": [
              281.35,
              394.75,
              288.1,
              401.5
            ]
          },
          {
            "id": "hangar:5",
            "rect": [
              274.6,
              401.5,
              281.35,
              408.25
            ]
          },
          {
            "id": "hangar:6",
            "rect": [
              281.35,
              401.5,
              288.1,
              408.25
            ]
          },
          {
            "id": "hangar:7",
            "rect": [
              274.6,
              408.25,
              281.35,
              415
            ]
          },
          {
            "id": "hangar:8",
            "rect": [
              281.35,
              408.25,
              288.1,
              415
            ]
          }
        ],
        "iconValue": 6
      },
      {
        "id": "w_13",
        "kind": "weapon",
        "section": "forward",
        "armour": 3,
        "boxes": 4,
        "rows": [
          1,
          1,
          1,
          1
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "w_13:1",
            "rect": [
              203.75,
              302.5,
              210.5,
              309.25
            ]
          },
          {
            "id": "w_13:2",
            "rect": [
              203.75,
              309.25,
              210.5,
              316
            ]
          },
          {
            "id": "w_13:3",
            "rect": [
              203.75,
              316,
              210.5,
              322.75
            ]
          },
          {
            "id": "w_13:4",
            "rect": [
              203.75,
              322.75,
              210.5,
              329.5
            ]
          }
        ],
        "weaponCardId": "standard-particle-beam",
        "mountNumber": 13,
        "powerRequired": 1
      },
      {
        "id": "w_15",
        "kind": "weapon",
        "section": "aft",
        "armour": 3,
        "boxes": 4,
        "rows": [
          1,
          1,
          1,
          1
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "w_15:1",
            "rect": [
              203.25,
              617.5,
              210,
              624.25
            ]
          },
          {
            "id": "w_15:2",
            "rect": [
              203.25,
              624.25,
              210,
              631
            ]
          },
          {
            "id": "w_15:3",
            "rect": [
              203.25,
              631,
              210,
              637.75
            ]
          },
          {
            "id": "w_15:4",
            "rect": [
              203.25,
              637.75,
              210,
              644.5
            ]
          }
        ],
        "weaponCardId": "standard-particle-beam",
        "mountNumber": 15,
        "powerRequired": 1
      },
      {
        "id": "w_16",
        "kind": "weapon",
        "section": "aft",
        "armour": 3,
        "boxes": 4,
        "rows": [
          1,
          1,
          1,
          1
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "w_16:1",
            "rect": [
              411.2915,
              617.5,
              418.0415,
              624.25
            ]
          },
          {
            "id": "w_16:2",
            "rect": [
              411.2915,
              624.25,
              418.0415,
              631
            ]
          },
          {
            "id": "w_16:3",
            "rect": [
              411.2915,
              631,
              418.0415,
              637.75
            ]
          },
          {
            "id": "w_16:4",
            "rect": [
              411.2915,
              637.75,
              418.0415,
              644.5
            ]
          }
        ],
        "weaponCardId": "standard-particle-beam",
        "mountNumber": 16,
        "powerRequired": 1
      },
      {
        "id": "w_11",
        "kind": "weapon",
        "section": "forward",
        "armour": 3,
        "boxes": 4,
        "rows": [
          1,
          1,
          1,
          1
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "w_11:1",
            "rect": [
              274.5,
              237.25,
              281.25,
              244
            ]
          },
          {
            "id": "w_11:2",
            "rect": [
              274.5,
              244,
              281.25,
              250.75
            ]
          },
          {
            "id": "w_11:3",
            "rect": [
              274.5,
              250.75,
              281.25,
              257.5
            ]
          },
          {
            "id": "w_11:4",
            "rect": [
              274.5,
              257.5,
              281.25,
              264.25
            ]
          }
        ],
        "weaponCardId": "standard-particle-beam",
        "mountNumber": 11,
        "powerRequired": 1
      },
      {
        "id": "w_14",
        "kind": "weapon",
        "section": "forward",
        "armour": 3,
        "boxes": 4,
        "rows": [
          1,
          1,
          1,
          1
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "w_14:1",
            "rect": [
              411.75,
              302.5,
              418.5,
              309.25
            ]
          },
          {
            "id": "w_14:2",
            "rect": [
              411.75,
              309.25,
              418.5,
              316
            ]
          },
          {
            "id": "w_14:3",
            "rect": [
              411.75,
              316,
              418.5,
              322.75
            ]
          },
          {
            "id": "w_14:4",
            "rect": [
              411.75,
              322.75,
              418.5,
              329.5
            ]
          }
        ],
        "weaponCardId": "standard-particle-beam",
        "mountNumber": 14,
        "powerRequired": 1
      },
      {
        "id": "w_12",
        "kind": "weapon",
        "section": "forward",
        "armour": 3,
        "boxes": 4,
        "rows": [
          1,
          1,
          1,
          1
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "w_12:1",
            "rect": [
              339.75,
              237.25,
              346.5,
              244
            ]
          },
          {
            "id": "w_12:2",
            "rect": [
              339.75,
              244,
              346.5,
              250.75
            ]
          },
          {
            "id": "w_12:3",
            "rect": [
              339.75,
              250.75,
              346.5,
              257.5
            ]
          },
          {
            "id": "w_12:4",
            "rect": [
              339.75,
              257.5,
              346.5,
              264.25
            ]
          }
        ],
        "weaponCardId": "standard-particle-beam",
        "mountNumber": 12,
        "powerRequired": 1
      },
      {
        "id": "w_02",
        "kind": "weapon",
        "section": "port",
        "armour": 4,
        "boxes": 8,
        "rows": [
          2,
          2,
          2,
          2
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "w_02:1",
            "rect": [
              142.25,
              320,
              149,
              326.75
            ]
          },
          {
            "id": "w_02:2",
            "rect": [
              149,
              320,
              155.75,
              326.75
            ]
          },
          {
            "id": "w_02:3",
            "rect": [
              142.25,
              326.75,
              149,
              333.5
            ]
          },
          {
            "id": "w_02:4",
            "rect": [
              149,
              326.75,
              155.75,
              333.5
            ]
          },
          {
            "id": "w_02:5",
            "rect": [
              142.25,
              333.5,
              149,
              340.25
            ]
          },
          {
            "id": "w_02:6",
            "rect": [
              149,
              333.5,
              155.75,
              340.25
            ]
          },
          {
            "id": "w_02:7",
            "rect": [
              142.25,
              340.25,
              149,
              347
            ]
          },
          {
            "id": "w_02:8",
            "rect": [
              149,
              340.25,
              155.75,
              347
            ]
          }
        ],
        "weaponCardId": "particle-cannon",
        "mountNumber": 2,
        "powerRequired": 7
      },
      {
        "id": "w_01",
        "kind": "weapon",
        "section": "forward",
        "armour": 4,
        "boxes": 8,
        "rows": [
          2,
          2,
          2,
          2
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "w_01:1",
            "rect": [
              303.75,
              200.7495,
              310.5,
              207.4995
            ]
          },
          {
            "id": "w_01:2",
            "rect": [
              310.5,
              200.7495,
              317.25,
              207.4995
            ]
          },
          {
            "id": "w_01:3",
            "rect": [
              303.75,
              207.4995,
              310.5,
              214.2495
            ]
          },
          {
            "id": "w_01:4",
            "rect": [
              310.5,
              207.4995,
              317.25,
              214.2495
            ]
          },
          {
            "id": "w_01:5",
            "rect": [
              303.75,
              214.2495,
              310.5,
              220.9995
            ]
          },
          {
            "id": "w_01:6",
            "rect": [
              310.5,
              214.2495,
              317.25,
              220.9995
            ]
          },
          {
            "id": "w_01:7",
            "rect": [
              303.75,
              220.9995,
              310.5,
              227.7495
            ]
          },
          {
            "id": "w_01:8",
            "rect": [
              310.5,
              220.9995,
              317.25,
              227.7495
            ]
          }
        ],
        "weaponCardId": "particle-cannon",
        "mountNumber": 1,
        "powerRequired": 7
      },
      {
        "id": "w_03",
        "kind": "weapon",
        "section": "port",
        "armour": 4,
        "boxes": 8,
        "rows": [
          2,
          2,
          2,
          2
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "w_03:1",
            "rect": [
              141.75,
              410.5,
              148.5,
              417.25
            ]
          },
          {
            "id": "w_03:2",
            "rect": [
              148.5,
              410.5,
              155.25,
              417.25
            ]
          },
          {
            "id": "w_03:3",
            "rect": [
              141.75,
              417.25,
              148.5,
              424
            ]
          },
          {
            "id": "w_03:4",
            "rect": [
              148.5,
              417.25,
              155.25,
              424
            ]
          },
          {
            "id": "w_03:5",
            "rect": [
              141.75,
              424,
              148.5,
              430.75
            ]
          },
          {
            "id": "w_03:6",
            "rect": [
              148.5,
              424,
              155.25,
              430.75
            ]
          },
          {
            "id": "w_03:7",
            "rect": [
              141.75,
              430.75,
              148.5,
              437.5
            ]
          },
          {
            "id": "w_03:8",
            "rect": [
              148.5,
              430.75,
              155.25,
              437.5
            ]
          }
        ],
        "weaponCardId": "particle-cannon",
        "mountNumber": 3,
        "powerRequired": 7
      },
      {
        "id": "w_07",
        "kind": "weapon",
        "section": "port",
        "armour": 4,
        "boxes": 8,
        "rows": [
          2,
          2,
          2,
          2
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "w_07:1",
            "rect": [
              141.75,
              602.25,
              148.5,
              609
            ]
          },
          {
            "id": "w_07:2",
            "rect": [
              148.5,
              602.25,
              155.25,
              609
            ]
          },
          {
            "id": "w_07:3",
            "rect": [
              141.75,
              609,
              148.5,
              615.75
            ]
          },
          {
            "id": "w_07:4",
            "rect": [
              148.5,
              609,
              155.25,
              615.75
            ]
          },
          {
            "id": "w_07:5",
            "rect": [
              141.75,
              615.75,
              148.5,
              622.5
            ]
          },
          {
            "id": "w_07:6",
            "rect": [
              148.5,
              615.75,
              155.25,
              622.5
            ]
          },
          {
            "id": "w_07:7",
            "rect": [
              141.75,
              622.5,
              148.5,
              629.25
            ]
          },
          {
            "id": "w_07:8",
            "rect": [
              148.5,
              622.5,
              155.25,
              629.25
            ]
          }
        ],
        "weaponCardId": "particle-cannon",
        "mountNumber": 7,
        "powerRequired": 7
      },
      {
        "id": "w_09",
        "kind": "weapon",
        "section": "starboard",
        "armour": 4,
        "boxes": 8,
        "rows": [
          2,
          2,
          2,
          2
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "w_09:1",
            "rect": [
              465.75,
              599.5,
              472.5,
              606.25
            ]
          },
          {
            "id": "w_09:2",
            "rect": [
              472.5,
              599.5,
              479.25,
              606.25
            ]
          },
          {
            "id": "w_09:3",
            "rect": [
              465.75,
              606.25,
              472.5,
              613
            ]
          },
          {
            "id": "w_09:4",
            "rect": [
              472.5,
              606.25,
              479.25,
              613
            ]
          },
          {
            "id": "w_09:5",
            "rect": [
              465.75,
              613,
              472.5,
              619.75
            ]
          },
          {
            "id": "w_09:6",
            "rect": [
              472.5,
              613,
              479.25,
              619.75
            ]
          },
          {
            "id": "w_09:7",
            "rect": [
              465.75,
              619.75,
              472.5,
              626.5
            ]
          },
          {
            "id": "w_09:8",
            "rect": [
              472.5,
              619.75,
              479.25,
              626.5
            ]
          }
        ],
        "weaponCardId": "particle-cannon",
        "mountNumber": 9,
        "powerRequired": 7
      },
      {
        "id": "w_08",
        "kind": "weapon",
        "section": "starboard",
        "armour": 4,
        "boxes": 8,
        "rows": [
          2,
          2,
          2,
          2
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "w_08:1",
            "rect": [
              465.75,
              511.75,
              472.5,
              518.5
            ]
          },
          {
            "id": "w_08:2",
            "rect": [
              472.5,
              511.75,
              479.25,
              518.5
            ]
          },
          {
            "id": "w_08:3",
            "rect": [
              465.75,
              518.5,
              472.5,
              525.25
            ]
          },
          {
            "id": "w_08:4",
            "rect": [
              472.5,
              518.5,
              479.25,
              525.25
            ]
          },
          {
            "id": "w_08:5",
            "rect": [
              465.75,
              525.25,
              472.5,
              532
            ]
          },
          {
            "id": "w_08:6",
            "rect": [
              472.5,
              525.25,
              479.25,
              532
            ]
          },
          {
            "id": "w_08:7",
            "rect": [
              465.75,
              532,
              472.5,
              538.75
            ]
          },
          {
            "id": "w_08:8",
            "rect": [
              472.5,
              532,
              479.25,
              538.75
            ]
          }
        ],
        "weaponCardId": "particle-cannon",
        "mountNumber": 8,
        "powerRequired": 7
      },
      {
        "id": "w_06",
        "kind": "weapon",
        "section": "port",
        "armour": 4,
        "boxes": 8,
        "rows": [
          2,
          2,
          2,
          2
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "w_06:1",
            "rect": [
              141.25,
              511.75,
              148,
              518.5
            ]
          },
          {
            "id": "w_06:2",
            "rect": [
              148,
              511.75,
              154.75,
              518.5
            ]
          },
          {
            "id": "w_06:3",
            "rect": [
              141.25,
              518.5,
              148,
              525.25
            ]
          },
          {
            "id": "w_06:4",
            "rect": [
              148,
              518.5,
              154.75,
              525.25
            ]
          },
          {
            "id": "w_06:5",
            "rect": [
              141.25,
              525.25,
              148,
              532
            ]
          },
          {
            "id": "w_06:6",
            "rect": [
              148,
              525.25,
              154.75,
              532
            ]
          },
          {
            "id": "w_06:7",
            "rect": [
              141.25,
              532,
              148,
              538.75
            ]
          },
          {
            "id": "w_06:8",
            "rect": [
              148,
              532,
              154.75,
              538.75
            ]
          }
        ],
        "weaponCardId": "particle-cannon",
        "mountNumber": 6,
        "powerRequired": 7
      },
      {
        "id": "w_04",
        "kind": "weapon",
        "section": "starboard",
        "armour": 4,
        "boxes": 8,
        "rows": [
          2,
          2,
          2,
          2
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "w_04:1",
            "rect": [
              465.75,
              318.25,
              472.5,
              325
            ]
          },
          {
            "id": "w_04:2",
            "rect": [
              472.5,
              318.25,
              479.25,
              325
            ]
          },
          {
            "id": "w_04:3",
            "rect": [
              465.75,
              325,
              472.5,
              331.75
            ]
          },
          {
            "id": "w_04:4",
            "rect": [
              472.5,
              325,
              479.25,
              331.75
            ]
          },
          {
            "id": "w_04:5",
            "rect": [
              465.75,
              331.75,
              472.5,
              338.5
            ]
          },
          {
            "id": "w_04:6",
            "rect": [
              472.5,
              331.75,
              479.25,
              338.5
            ]
          },
          {
            "id": "w_04:7",
            "rect": [
              465.75,
              338.5,
              472.5,
              345.25
            ]
          },
          {
            "id": "w_04:8",
            "rect": [
              472.5,
              338.5,
              479.25,
              345.25
            ]
          }
        ],
        "weaponCardId": "particle-cannon",
        "mountNumber": 4,
        "powerRequired": 7
      },
      {
        "id": "w_05",
        "kind": "weapon",
        "section": "starboard",
        "armour": 4,
        "boxes": 8,
        "rows": [
          2,
          2,
          2,
          2
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "w_05:1",
            "rect": [
              467.5,
              412.75,
              474.25,
              419.5
            ]
          },
          {
            "id": "w_05:2",
            "rect": [
              474.25,
              412.75,
              481,
              419.5
            ]
          },
          {
            "id": "w_05:3",
            "rect": [
              467.5,
              419.5,
              474.25,
              426.25
            ]
          },
          {
            "id": "w_05:4",
            "rect": [
              474.25,
              419.5,
              481,
              426.25
            ]
          },
          {
            "id": "w_05:5",
            "rect": [
              467.5,
              426.25,
              474.25,
              433
            ]
          },
          {
            "id": "w_05:6",
            "rect": [
              474.25,
              426.25,
              481,
              433
            ]
          },
          {
            "id": "w_05:7",
            "rect": [
              467.5,
              433,
              474.25,
              439.75
            ]
          },
          {
            "id": "w_05:8",
            "rect": [
              474.25,
              433,
              481,
              439.75
            ]
          }
        ],
        "weaponCardId": "particle-cannon",
        "mountNumber": 5,
        "powerRequired": 7
      },
      {
        "id": "aft_structure",
        "kind": "structure",
        "section": "aft",
        "armour": 4,
        "boxes": 40,
        "rows": [
          8,
          8,
          8,
          8,
          8
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "aft_structure:1",
            "rect": [
              283.0702,
              606.25,
              289.8202,
              613
            ]
          },
          {
            "id": "aft_structure:2",
            "rect": [
              289.8202,
              606.25,
              296.5702,
              613
            ]
          },
          {
            "id": "aft_structure:3",
            "rect": [
              296.5702,
              606.25,
              303.3202,
              613
            ]
          },
          {
            "id": "aft_structure:4",
            "rect": [
              303.3202,
              606.25,
              310.0702,
              613
            ]
          },
          {
            "id": "aft_structure:5",
            "rect": [
              310.0702,
              606.25,
              316.8202,
              613
            ]
          },
          {
            "id": "aft_structure:6",
            "rect": [
              316.8202,
              606.25,
              323.5702,
              613
            ]
          },
          {
            "id": "aft_structure:7",
            "rect": [
              323.5702,
              606.25,
              330.3202,
              613
            ]
          },
          {
            "id": "aft_structure:8",
            "rect": [
              330.3202,
              606.25,
              337.0702,
              613
            ]
          },
          {
            "id": "aft_structure:9",
            "rect": [
              283.0702,
              613,
              289.8202,
              619.75
            ]
          },
          {
            "id": "aft_structure:10",
            "rect": [
              289.8202,
              613,
              296.5702,
              619.75
            ]
          },
          {
            "id": "aft_structure:11",
            "rect": [
              296.5702,
              613,
              303.3202,
              619.75
            ]
          },
          {
            "id": "aft_structure:12",
            "rect": [
              303.3202,
              613,
              310.0702,
              619.75
            ]
          },
          {
            "id": "aft_structure:13",
            "rect": [
              310.0702,
              613,
              316.8202,
              619.75
            ]
          },
          {
            "id": "aft_structure:14",
            "rect": [
              316.8202,
              613,
              323.5702,
              619.75
            ]
          },
          {
            "id": "aft_structure:15",
            "rect": [
              323.5702,
              613,
              330.3202,
              619.75
            ]
          },
          {
            "id": "aft_structure:16",
            "rect": [
              330.3202,
              613,
              337.0702,
              619.75
            ]
          },
          {
            "id": "aft_structure:17",
            "rect": [
              283.0702,
              619.75,
              289.8202,
              626.5
            ]
          },
          {
            "id": "aft_structure:18",
            "rect": [
              289.8202,
              619.75,
              296.5702,
              626.5
            ]
          },
          {
            "id": "aft_structure:19",
            "rect": [
              296.5702,
              619.75,
              303.3202,
              626.5
            ]
          },
          {
            "id": "aft_structure:20",
            "rect": [
              303.3202,
              619.75,
              310.0702,
              626.5
            ]
          },
          {
            "id": "aft_structure:21",
            "rect": [
              310.0702,
              619.75,
              316.8202,
              626.5
            ]
          },
          {
            "id": "aft_structure:22",
            "rect": [
              316.8202,
              619.75,
              323.5702,
              626.5
            ]
          },
          {
            "id": "aft_structure:23",
            "rect": [
              323.5702,
              619.75,
              330.3202,
              626.5
            ]
          },
          {
            "id": "aft_structure:24",
            "rect": [
              330.3202,
              619.75,
              337.0702,
              626.5
            ]
          },
          {
            "id": "aft_structure:25",
            "rect": [
              283.0702,
              626.5,
              289.8202,
              633.25
            ]
          },
          {
            "id": "aft_structure:26",
            "rect": [
              289.8202,
              626.5,
              296.5702,
              633.25
            ]
          },
          {
            "id": "aft_structure:27",
            "rect": [
              296.5702,
              626.5,
              303.3202,
              633.25
            ]
          },
          {
            "id": "aft_structure:28",
            "rect": [
              303.3202,
              626.5,
              310.0702,
              633.25
            ]
          },
          {
            "id": "aft_structure:29",
            "rect": [
              310.0702,
              626.5,
              316.8202,
              633.25
            ]
          },
          {
            "id": "aft_structure:30",
            "rect": [
              316.8202,
              626.5,
              323.5702,
              633.25
            ]
          },
          {
            "id": "aft_structure:31",
            "rect": [
              323.5702,
              626.5,
              330.3202,
              633.25
            ]
          },
          {
            "id": "aft_structure:32",
            "rect": [
              330.3202,
              626.5,
              337.0702,
              633.25
            ]
          },
          {
            "id": "aft_structure:33",
            "rect": [
              283.0702,
              633.25,
              289.8202,
              640
            ]
          },
          {
            "id": "aft_structure:34",
            "rect": [
              289.8202,
              633.25,
              296.5702,
              640
            ]
          },
          {
            "id": "aft_structure:35",
            "rect": [
              296.5702,
              633.25,
              303.3202,
              640
            ]
          },
          {
            "id": "aft_structure:36",
            "rect": [
              303.3202,
              633.25,
              310.0702,
              640
            ]
          },
          {
            "id": "aft_structure:37",
            "rect": [
              310.0702,
              633.25,
              316.8202,
              640
            ]
          },
          {
            "id": "aft_structure:38",
            "rect": [
              316.8202,
              633.25,
              323.5702,
              640
            ]
          },
          {
            "id": "aft_structure:39",
            "rect": [
              323.5702,
              633.25,
              330.3202,
              640
            ]
          },
          {
            "id": "aft_structure:40",
            "rect": [
              330.3202,
              633.25,
              337.0702,
              640
            ]
          }
        ]
      },
      {
        "id": "aft_thrust_1",
        "kind": "thruster",
        "section": "aft",
        "armour": 4,
        "boxes": 13,
        "rows": [
          3,
          5,
          5
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "aft_thrust_1:1",
            "rect": [
              213.7915,
              712.7916,
              220.5415,
              719.5416
            ]
          },
          {
            "id": "aft_thrust_1:2",
            "rect": [
              220.5415,
              712.7916,
              227.2915,
              719.5416
            ]
          },
          {
            "id": "aft_thrust_1:3",
            "rect": [
              227.2915,
              712.7916,
              234.0415,
              719.5416
            ]
          },
          {
            "id": "aft_thrust_1:4",
            "rect": [
              207.0415,
              719.5416,
              213.7915,
              726.2916
            ]
          },
          {
            "id": "aft_thrust_1:5",
            "rect": [
              213.7915,
              719.5416,
              220.5415,
              726.2916
            ]
          },
          {
            "id": "aft_thrust_1:6",
            "rect": [
              220.5415,
              719.5416,
              227.2915,
              726.2916
            ]
          },
          {
            "id": "aft_thrust_1:7",
            "rect": [
              227.2915,
              719.5416,
              234.0415,
              726.2916
            ]
          },
          {
            "id": "aft_thrust_1:8",
            "rect": [
              234.0415,
              719.5416,
              240.7915,
              726.2916
            ]
          },
          {
            "id": "aft_thrust_1:9",
            "rect": [
              207.0415,
              726.2916,
              213.7915,
              733.0416
            ]
          },
          {
            "id": "aft_thrust_1:10",
            "rect": [
              213.7915,
              726.2916,
              220.5415,
              733.0416
            ]
          },
          {
            "id": "aft_thrust_1:11",
            "rect": [
              220.5415,
              726.2916,
              227.2915,
              733.0416
            ]
          },
          {
            "id": "aft_thrust_1:12",
            "rect": [
              227.2915,
              726.2916,
              234.0415,
              733.0416
            ]
          },
          {
            "id": "aft_thrust_1:13",
            "rect": [
              234.0415,
              726.2916,
              240.7915,
              733.0416
            ]
          }
        ],
        "iconValue": 4
      },
      {
        "id": "aft_thrust_2",
        "kind": "thruster",
        "section": "aft",
        "armour": 4,
        "boxes": 13,
        "rows": [
          3,
          5,
          5
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "aft_thrust_2:1",
            "rect": [
              384.75,
              712,
              391.5,
              718.75
            ]
          },
          {
            "id": "aft_thrust_2:2",
            "rect": [
              391.5,
              712,
              398.25,
              718.75
            ]
          },
          {
            "id": "aft_thrust_2:3",
            "rect": [
              398.25,
              712,
              405,
              718.75
            ]
          },
          {
            "id": "aft_thrust_2:4",
            "rect": [
              378,
              718.75,
              384.75,
              725.5
            ]
          },
          {
            "id": "aft_thrust_2:5",
            "rect": [
              384.75,
              718.75,
              391.5,
              725.5
            ]
          },
          {
            "id": "aft_thrust_2:6",
            "rect": [
              391.5,
              718.75,
              398.25,
              725.5
            ]
          },
          {
            "id": "aft_thrust_2:7",
            "rect": [
              398.25,
              718.75,
              405,
              725.5
            ]
          },
          {
            "id": "aft_thrust_2:8",
            "rect": [
              405,
              718.75,
              411.75,
              725.5
            ]
          },
          {
            "id": "aft_thrust_2:9",
            "rect": [
              378,
              725.5,
              384.75,
              732.25
            ]
          },
          {
            "id": "aft_thrust_2:10",
            "rect": [
              384.75,
              725.5,
              391.5,
              732.25
            ]
          },
          {
            "id": "aft_thrust_2:11",
            "rect": [
              391.5,
              725.5,
              398.25,
              732.25
            ]
          },
          {
            "id": "aft_thrust_2:12",
            "rect": [
              398.25,
              725.5,
              405,
              732.25
            ]
          },
          {
            "id": "aft_thrust_2:13",
            "rect": [
              405,
              725.5,
              411.75,
              732.25
            ]
          }
        ],
        "iconValue": 4
      },
      {
        "id": "w_17",
        "kind": "weapon",
        "section": "aft",
        "armour": 3,
        "boxes": 4,
        "rows": [
          1,
          1,
          1,
          1
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "w_17:1",
            "rect": [
              274.5,
              676.0416,
              281.25,
              682.7916
            ]
          },
          {
            "id": "w_17:2",
            "rect": [
              274.5,
              682.7916,
              281.25,
              689.5416
            ]
          },
          {
            "id": "w_17:3",
            "rect": [
              274.5,
              689.5416,
              281.25,
              696.2916
            ]
          },
          {
            "id": "w_17:4",
            "rect": [
              274.5,
              696.2916,
              281.25,
              703.0416
            ]
          }
        ],
        "weaponCardId": "standard-particle-beam",
        "mountNumber": 17,
        "powerRequired": 1
      },
      {
        "id": "w_18",
        "kind": "weapon",
        "section": "aft",
        "armour": 3,
        "boxes": 4,
        "rows": [
          1,
          1,
          1,
          1
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "w_18:1",
            "rect": [
              337.5,
              676.0416,
              344.25,
              682.7916
            ]
          },
          {
            "id": "w_18:2",
            "rect": [
              337.5,
              682.7916,
              344.25,
              689.5416
            ]
          },
          {
            "id": "w_18:3",
            "rect": [
              337.5,
              689.5416,
              344.25,
              696.2916
            ]
          },
          {
            "id": "w_18:4",
            "rect": [
              337.5,
              696.2916,
              344.25,
              703.0416
            ]
          }
        ],
        "weaponCardId": "standard-particle-beam",
        "mountNumber": 18,
        "powerRequired": 1
      },
      {
        "id": "w_10",
        "kind": "weapon",
        "section": "aft",
        "armour": 4,
        "boxes": 8,
        "rows": [
          2,
          2,
          2,
          2
        ],
        "verified": true,
        "damageBoxes": [
          {
            "id": "w_10:1",
            "rect": [
              303.75,
              727.6881,
              310.5,
              734.4381
            ]
          },
          {
            "id": "w_10:2",
            "rect": [
              310.5,
              727.6881,
              317.25,
              734.4381
            ]
          },
          {
            "id": "w_10:3",
            "rect": [
              303.75,
              734.4381,
              310.5,
              741.1881
            ]
          },
          {
            "id": "w_10:4",
            "rect": [
              310.5,
              734.4381,
              317.25,
              741.1881
            ]
          },
          {
            "id": "w_10:5",
            "rect": [
              303.75,
              741.1881,
              310.5,
              747.9381
            ]
          },
          {
            "id": "w_10:6",
            "rect": [
              310.5,
              741.1881,
              317.25,
              747.9381
            ]
          },
          {
            "id": "w_10:7",
            "rect": [
              303.75,
              747.9381,
              310.5,
              754.6881
            ]
          },
          {
            "id": "w_10:8",
            "rect": [
              310.5,
              747.9381,
              317.25,
              754.6881
            ]
          }
        ],
        "weaponCardId": "particle-cannon",
        "mountNumber": 10,
        "powerRequired": 7
      }
    ]
  },
  "hitCharts": {
    "forward": [
      [
        1,
        5,
        "thrust"
      ],
      [
        6,
        8,
        "particle_cannon"
      ],
      [
        9,
        12,
        "standard_particle_beam"
      ],
      [
        13,
        18,
        "section_structure"
      ],
      [
        19,
        20,
        "primary"
      ]
    ],
    "aft": [
      [
        1,
        5,
        "thrust"
      ],
      [
        6,
        8,
        "particle_cannon"
      ],
      [
        9,
        12,
        "standard_particle_beam"
      ],
      [
        13,
        18,
        "section_structure"
      ],
      [
        19,
        20,
        "primary"
      ]
    ],
    "port": [
      [
        1,
        6,
        "thrust"
      ],
      [
        7,
        10,
        "particle_cannon"
      ],
      [
        11,
        18,
        "section_structure"
      ],
      [
        19,
        20,
        "primary"
      ]
    ],
    "starboard": [
      [
        1,
        6,
        "thrust"
      ],
      [
        7,
        10,
        "particle_cannon"
      ],
      [
        11,
        18,
        "section_structure"
      ],
      [
        19,
        20,
        "primary"
      ]
    ],
    "primary": [
      [
        1,
        11,
        "primary_structure"
      ],
      [
        12,
        13,
        "sensors"
      ],
      [
        14,
        16,
        "engine"
      ],
      [
        17,
        17,
        "hangar"
      ],
      [
        18,
        19,
        "reactor"
      ],
      [
        20,
        20,
        "command"
      ]
    ]
  },
  "hitLocationOverrides": {
    "forward": {
      "thrust": [
        "forward_thrust_1",
        "forward_thrust_2"
      ],
      "particle_cannon": [
        "w_01"
      ],
      "section_structure": [
        "forward_structure"
      ],
      "standard_particle_beam": [
        "w_11",
        "w_12",
        "w_13",
        "w_14"
      ]
    },
    "aft": {
      "thrust": [
        "aft_thrust_1",
        "aft_thrust_2"
      ],
      "particle_cannon": [
        "w_10"
      ],
      "section_structure": [
        "aft_structure"
      ],
      "standard_particle_beam": [
        "w_15",
        "w_16",
        "w_17",
        "w_18"
      ]
    },
    "port": {
      "thrust": [
        "port_thrust"
      ],
      "particle_cannon": [
        "w_02",
        "w_03",
        "w_06",
        "w_07"
      ],
      "section_structure": [
        "port_structure"
      ]
    },
    "starboard": {
      "thrust": [
        "starboard_thrust"
      ],
      "particle_cannon": [
        "w_04",
        "w_05",
        "w_08",
        "w_09"
      ],
      "section_structure": [
        "starboard_structure"
      ]
    },
    "primary": {
      "primary_structure": [
        "primary_structure"
      ],
      "sensors": [
        "sensors"
      ],
      "engine": [
        "engine"
      ],
      "hangar": [
        "hangar"
      ],
      "reactor": [
        "reactor"
      ],
      "command": [
        "command"
      ]
    }
  },
  "smallCraftDamageTracks": {
    "ordinaryShuttles": [
      [
        {
          "id": "shuttle_1:1",
          "rect": [
            405,
            203.5,
            411.75,
            210.25
          ]
        },
        {
          "id": "shuttle_1:2",
          "rect": [
            411.75,
            203.5,
            418.5,
            210.25
          ]
        },
        {
          "id": "shuttle_1:3",
          "rect": [
            418.5,
            203.5,
            425.25,
            210.25
          ]
        },
        {
          "id": "shuttle_1:4",
          "rect": [
            425.25,
            203.5,
            432,
            210.25
          ]
        },
        {
          "id": "shuttle_1:5",
          "rect": [
            432,
            203.5,
            438.75,
            210.25
          ]
        },
        {
          "id": "shuttle_1:6",
          "rect": [
            438.75,
            203.5,
            445.5,
            210.25
          ]
        },
        {
          "id": "shuttle_1:7",
          "rect": [
            445.5,
            203.5,
            452.25,
            210.25
          ]
        },
        {
          "id": "shuttle_1:8",
          "rect": [
            452.25,
            203.5,
            459,
            210.25
          ]
        },
        {
          "id": "shuttle_1:9",
          "rect": [
            459,
            203.5,
            465.75,
            210.25
          ]
        }
      ],
      [
        {
          "id": "shuttle_2:1",
          "rect": [
            405,
            212.5,
            411.75,
            219.25
          ]
        },
        {
          "id": "shuttle_2:2",
          "rect": [
            411.75,
            212.5,
            418.5,
            219.25
          ]
        },
        {
          "id": "shuttle_2:3",
          "rect": [
            418.5,
            212.5,
            425.25,
            219.25
          ]
        },
        {
          "id": "shuttle_2:4",
          "rect": [
            425.25,
            212.5,
            432,
            219.25
          ]
        },
        {
          "id": "shuttle_2:5",
          "rect": [
            432,
            212.5,
            438.75,
            219.25
          ]
        },
        {
          "id": "shuttle_2:6",
          "rect": [
            438.75,
            212.5,
            445.5,
            219.25
          ]
        },
        {
          "id": "shuttle_2:7",
          "rect": [
            445.5,
            212.5,
            452.25,
            219.25
          ]
        },
        {
          "id": "shuttle_2:8",
          "rect": [
            452.25,
            212.5,
            459,
            219.25
          ]
        },
        {
          "id": "shuttle_2:9",
          "rect": [
            459,
            212.5,
            465.75,
            219.25
          ]
        }
      ]
    ]
  },
  "modelDeferred": true,
  "completeForAutomaticCombat": false,
  "verification": {
    "valid": false,
    "issues": [
      "Production artwork, Particle Cannon combat and fleet acceptance pending"
    ],
    "warnings": [],
    "systemCount": 34,
    "damageBoxCount": 487,
    "mountCount": 18,
    "sourceReviewed": false,
    "readyForCombat": false
  },
  "scsImage": "/images/tfs-system-monitor-v2-schematic.svg",
  "damageDiagram": {
    "status": "original-vector-pending-production-review",
    "totalBoxes": 487,
    "smallCraftBoxes": 18,
    "verifiedIndividualBoxes": true,
    "verifiedArmour": true
  }
};
