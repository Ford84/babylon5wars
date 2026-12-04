// Official Demos v3 2E/SF SCS; exact source rectangles rounded to 0.01 PDF pt.
// Weapon mount 4 is an internal identifier for the unnumbered torpedo.
import {shipWeapon} from './weapon-catalog.mjs';
const record={
  "id": "centauri-demos-v3-2e-sf",
  "name": "Demos Heavy Warship",
  "faction": "Centauri Republic",
  "class": "heavy_combat",
  "dataRevision": 1,
  "source": {
    "publication": "Centauri Demos Heavy Warship SCS — Ships of the Fleet",
    "revision": "Version 3: 2E/SF",
    "page": 1,
    "archiveMember": "Ships of the Fleet/centauri demos heavy warship.pdf",
    "sha256": "adff4d1974ce53aeb2565bc83eea33c81539e80c349fb84d88d3f8e2af7c4fd2"
  },
  "serviceYear": 2241,
  "combatPoints": 575,
  "rammingFactor": 140,
  "jumpDelay": 16,
  "initiativeBonus": 6,
  "extraPower": 2,
  "sensorStrength": 9,
  "engineEfficiency": {
    "power": 2,
    "thrust": 1
  },
  "accelerationCost": 2,
  "pivotCost": [
    2,
    2
  ],
  "rollCost": [
    1,
    1
  ],
  "turnCost": [
    1,
    1,
    2,
    2,
    3,
    3,
    4,
    4,
    5,
    5,
    6,
    6
  ],
  "turnDelay": [
    1,
    1,
    1,
    2,
    2,
    2,
    3,
    3,
    3,
    4,
    4,
    4
  ],
  "turnCostDivisor": 2,
  "turnDelayDivisor": 3,
  "defence": {
    "forward": 12,
    "aft": 12,
    "port": 14,
    "starboard": 14
  },
  "shuttles": 2,
  "hangarRate": 1,
  "hangar": {
    "fighters": 0,
    "shuttles": 2,
    "shuttleThrust": 4,
    "shuttleArmour": 0,
    "shuttleDamageBoxes": 10,
    "shuttleDefence": [
      8,
      10
    ]
  },
  "fighterComplement": [],
  "weaponMounts": [
    {
      "id": "plasma_accelerator",
      "mountNumber": 1,
      "weaponId": "plasma-accelerator",
      "section": "forward",
      "armour": 4,
      "damageBoxes": 10,
      "arc": {
        "verified": true,
        "start": 300,
        "end": 60,
        "coverageDegrees": 120,
        "orientation": "forward",
        "source": "Demos shaded firing-arc vector is identical to player-confirmed Vorchan v3 symbol; reviewed canonical hex-lane sector"
      }
    },
    {
      "id": "heavy_port",
      "mountNumber": 2,
      "weaponId": "heavy-array",
      "section": "forward",
      "armour": 3,
      "damageBoxes": 8,
      "arc": {
        "verified": true,
        "start": 240,
        "end": 120,
        "coverageDegrees": 240,
        "orientation": "forward",
        "source": "Demos shaded firing-arc vector is identical to player-confirmed Vorchan v3 symbol; reviewed canonical hex-lane sector"
      }
    },
    {
      "id": "heavy_starboard",
      "mountNumber": 3,
      "weaponId": "heavy-array",
      "section": "forward",
      "armour": 3,
      "damageBoxes": 8,
      "arc": {
        "verified": true,
        "start": 240,
        "end": 120,
        "coverageDegrees": 240,
        "orientation": "forward",
        "source": "Demos shaded firing-arc vector is identical to player-confirmed Vorchan v3 symbol; reviewed canonical hex-lane sector"
      }
    },
    {
      "id": "ballistic_torpedo",
      "mountNumber": 4,
      "weaponId": "ballistic-torpedo",
      "section": "forward",
      "armour": 4,
      "damageBoxes": 5,
      "arc": {
        "verified": true,
        "start": 300,
        "end": 60,
        "coverageDegrees": 120,
        "orientation": "forward",
        "source": "Demos shaded firing-arc vector is identical to player-confirmed Vorchan v3 symbol; reviewed canonical hex-lane sector"
      },
      "mountNumberInferred": true
    }
  ],
  "scs": {
    "systems": [
      {
        "id": "plasma_accelerator",
        "kind": "weapon",
        "section": "forward",
        "armour": 4,
        "verified": true,
        "boxes": 10,
        "rows": [
          5,
          5
        ],
        "damageBoxes": [
          {
            "id": "plasma_accelerator:1",
            "rect": [
              294.25,
              250.75,
              301,
              257.5
            ]
          },
          {
            "id": "plasma_accelerator:2",
            "rect": [
              301,
              250.75,
              307.75,
              257.5
            ]
          },
          {
            "id": "plasma_accelerator:3",
            "rect": [
              307.75,
              250.75,
              314.5,
              257.5
            ]
          },
          {
            "id": "plasma_accelerator:4",
            "rect": [
              314.5,
              250.75,
              321.25,
              257.5
            ]
          },
          {
            "id": "plasma_accelerator:5",
            "rect": [
              321.25,
              250.75,
              328,
              257.5
            ]
          },
          {
            "id": "plasma_accelerator:6",
            "rect": [
              294.25,
              257.5,
              301,
              264.25
            ]
          },
          {
            "id": "plasma_accelerator:7",
            "rect": [
              301,
              257.5,
              307.75,
              264.25
            ]
          },
          {
            "id": "plasma_accelerator:8",
            "rect": [
              307.75,
              257.5,
              314.5,
              264.25
            ]
          },
          {
            "id": "plasma_accelerator:9",
            "rect": [
              314.5,
              257.5,
              321.25,
              264.25
            ]
          },
          {
            "id": "plasma_accelerator:10",
            "rect": [
              321.25,
              257.5,
              328,
              264.25
            ]
          }
        ],
        "displayName": "Plasma Accelerator",
        "weaponCardId": "plasma-accelerator",
        "mountNumber": 1
      },
      {
        "id": "heavy_port",
        "kind": "weapon",
        "section": "forward",
        "armour": 3,
        "verified": true,
        "boxes": 8,
        "rows": [
          4,
          4
        ],
        "damageBoxes": [
          {
            "id": "heavy_port:1",
            "rect": [
              270,
              291.75,
              276.75,
              298.5
            ]
          },
          {
            "id": "heavy_port:2",
            "rect": [
              276.75,
              291.75,
              283.5,
              298.5
            ]
          },
          {
            "id": "heavy_port:3",
            "rect": [
              283.5,
              291.75,
              290.25,
              298.5
            ]
          },
          {
            "id": "heavy_port:4",
            "rect": [
              290.25,
              291.75,
              297,
              298.5
            ]
          },
          {
            "id": "heavy_port:5",
            "rect": [
              270,
              298.5,
              276.75,
              305.25
            ]
          },
          {
            "id": "heavy_port:6",
            "rect": [
              276.75,
              298.5,
              283.5,
              305.25
            ]
          },
          {
            "id": "heavy_port:7",
            "rect": [
              283.5,
              298.5,
              290.25,
              305.25
            ]
          },
          {
            "id": "heavy_port:8",
            "rect": [
              290.25,
              298.5,
              297,
              305.25
            ]
          }
        ],
        "displayName": "Heavy Array (Port)",
        "weaponCardId": "heavy-array",
        "mountNumber": 2
      },
      {
        "id": "heavy_starboard",
        "kind": "weapon",
        "section": "forward",
        "armour": 3,
        "verified": true,
        "boxes": 8,
        "rows": [
          4,
          4
        ],
        "damageBoxes": [
          {
            "id": "heavy_starboard:1",
            "rect": [
              324,
              291.75,
              330.75,
              298.5
            ]
          },
          {
            "id": "heavy_starboard:2",
            "rect": [
              330.75,
              291.75,
              337.5,
              298.5
            ]
          },
          {
            "id": "heavy_starboard:3",
            "rect": [
              337.5,
              291.75,
              344.25,
              298.5
            ]
          },
          {
            "id": "heavy_starboard:4",
            "rect": [
              344.25,
              291.75,
              351,
              298.5
            ]
          },
          {
            "id": "heavy_starboard:5",
            "rect": [
              324,
              298.5,
              330.75,
              305.25
            ]
          },
          {
            "id": "heavy_starboard:6",
            "rect": [
              330.75,
              298.5,
              337.5,
              305.25
            ]
          },
          {
            "id": "heavy_starboard:7",
            "rect": [
              337.5,
              298.5,
              344.25,
              305.25
            ]
          },
          {
            "id": "heavy_starboard:8",
            "rect": [
              344.25,
              298.5,
              351,
              305.25
            ]
          }
        ],
        "displayName": "Heavy Array (Starboard)",
        "weaponCardId": "heavy-array",
        "mountNumber": 3
      },
      {
        "id": "ballistic_torpedo",
        "kind": "weapon",
        "section": "forward",
        "armour": 4,
        "verified": true,
        "boxes": 5,
        "rows": [
          1,
          3,
          1
        ],
        "damageBoxes": [
          {
            "id": "ballistic_torpedo:1",
            "rect": [
              307.25,
              345.25,
              314,
              352
            ]
          },
          {
            "id": "ballistic_torpedo:2",
            "rect": [
              300.5,
              352,
              307.25,
              358.75
            ]
          },
          {
            "id": "ballistic_torpedo:3",
            "rect": [
              307.25,
              352,
              314,
              358.75
            ]
          },
          {
            "id": "ballistic_torpedo:4",
            "rect": [
              314,
              352,
              320.75,
              358.75
            ]
          },
          {
            "id": "ballistic_torpedo:5",
            "rect": [
              307.25,
              358.75,
              314,
              365.5
            ]
          }
        ],
        "displayName": "Ballistic Torpedo",
        "weaponCardId": "ballistic-torpedo",
        "mountNumber": 4
      },
      {
        "id": "forward_structure",
        "kind": "structure",
        "section": "forward",
        "armour": 5,
        "verified": true,
        "boxes": 50,
        "rows": [
          4,
          6,
          8,
          8,
          8,
          8,
          4,
          4
        ],
        "damageBoxes": [
          {
            "id": "forward_structure:1",
            "rect": [
              297,
              390.25,
              303.75,
              397
            ]
          },
          {
            "id": "forward_structure:2",
            "rect": [
              303.75,
              390.25,
              310.5,
              397
            ]
          },
          {
            "id": "forward_structure:3",
            "rect": [
              310.5,
              390.25,
              317.25,
              397
            ]
          },
          {
            "id": "forward_structure:4",
            "rect": [
              317.25,
              390.25,
              324,
              397
            ]
          },
          {
            "id": "forward_structure:5",
            "rect": [
              290.25,
              397,
              297,
              403.75
            ]
          },
          {
            "id": "forward_structure:6",
            "rect": [
              297,
              397,
              303.75,
              403.75
            ]
          },
          {
            "id": "forward_structure:7",
            "rect": [
              303.75,
              397,
              310.5,
              403.75
            ]
          },
          {
            "id": "forward_structure:8",
            "rect": [
              310.5,
              397,
              317.25,
              403.75
            ]
          },
          {
            "id": "forward_structure:9",
            "rect": [
              317.25,
              397,
              324,
              403.75
            ]
          },
          {
            "id": "forward_structure:10",
            "rect": [
              324,
              397,
              330.75,
              403.75
            ]
          },
          {
            "id": "forward_structure:11",
            "rect": [
              283.5,
              403.75,
              290.25,
              410.5
            ]
          },
          {
            "id": "forward_structure:12",
            "rect": [
              290.25,
              403.75,
              297,
              410.5
            ]
          },
          {
            "id": "forward_structure:13",
            "rect": [
              297,
              403.75,
              303.75,
              410.5
            ]
          },
          {
            "id": "forward_structure:14",
            "rect": [
              303.75,
              403.75,
              310.5,
              410.5
            ]
          },
          {
            "id": "forward_structure:15",
            "rect": [
              310.5,
              403.75,
              317.25,
              410.5
            ]
          },
          {
            "id": "forward_structure:16",
            "rect": [
              317.25,
              403.75,
              324,
              410.5
            ]
          },
          {
            "id": "forward_structure:17",
            "rect": [
              324,
              403.75,
              330.75,
              410.5
            ]
          },
          {
            "id": "forward_structure:18",
            "rect": [
              330.75,
              403.75,
              337.5,
              410.5
            ]
          },
          {
            "id": "forward_structure:19",
            "rect": [
              283.5,
              410.5,
              290.25,
              417.25
            ]
          },
          {
            "id": "forward_structure:20",
            "rect": [
              290.25,
              410.5,
              297,
              417.25
            ]
          },
          {
            "id": "forward_structure:21",
            "rect": [
              297,
              410.5,
              303.75,
              417.25
            ]
          },
          {
            "id": "forward_structure:22",
            "rect": [
              303.75,
              410.5,
              310.5,
              417.25
            ]
          },
          {
            "id": "forward_structure:23",
            "rect": [
              310.5,
              410.5,
              317.25,
              417.25
            ]
          },
          {
            "id": "forward_structure:24",
            "rect": [
              317.25,
              410.5,
              324,
              417.25
            ]
          },
          {
            "id": "forward_structure:25",
            "rect": [
              324,
              410.5,
              330.75,
              417.25
            ]
          },
          {
            "id": "forward_structure:26",
            "rect": [
              330.75,
              410.5,
              337.5,
              417.25
            ]
          },
          {
            "id": "forward_structure:27",
            "rect": [
              283.5,
              417.25,
              290.25,
              424
            ]
          },
          {
            "id": "forward_structure:28",
            "rect": [
              290.25,
              417.25,
              297,
              424
            ]
          },
          {
            "id": "forward_structure:29",
            "rect": [
              297,
              417.25,
              303.75,
              424
            ]
          },
          {
            "id": "forward_structure:30",
            "rect": [
              303.75,
              417.25,
              310.5,
              424
            ]
          },
          {
            "id": "forward_structure:31",
            "rect": [
              310.5,
              417.25,
              317.25,
              424
            ]
          },
          {
            "id": "forward_structure:32",
            "rect": [
              317.25,
              417.25,
              324,
              424
            ]
          },
          {
            "id": "forward_structure:33",
            "rect": [
              324,
              417.25,
              330.75,
              424
            ]
          },
          {
            "id": "forward_structure:34",
            "rect": [
              330.75,
              417.25,
              337.5,
              424
            ]
          },
          {
            "id": "forward_structure:35",
            "rect": [
              283.5,
              424,
              290.25,
              430.75
            ]
          },
          {
            "id": "forward_structure:36",
            "rect": [
              290.25,
              424,
              297,
              430.75
            ]
          },
          {
            "id": "forward_structure:37",
            "rect": [
              297,
              424,
              303.75,
              430.75
            ]
          },
          {
            "id": "forward_structure:38",
            "rect": [
              303.75,
              424,
              310.5,
              430.75
            ]
          },
          {
            "id": "forward_structure:39",
            "rect": [
              310.5,
              424,
              317.25,
              430.75
            ]
          },
          {
            "id": "forward_structure:40",
            "rect": [
              317.25,
              424,
              324,
              430.75
            ]
          },
          {
            "id": "forward_structure:41",
            "rect": [
              324,
              424,
              330.75,
              430.75
            ]
          },
          {
            "id": "forward_structure:42",
            "rect": [
              330.75,
              424,
              337.5,
              430.75
            ]
          },
          {
            "id": "forward_structure:43",
            "rect": [
              283.5,
              430.75,
              290.25,
              437.5
            ]
          },
          {
            "id": "forward_structure:44",
            "rect": [
              290.25,
              430.75,
              297,
              437.5
            ]
          },
          {
            "id": "forward_structure:45",
            "rect": [
              324,
              430.75,
              330.75,
              437.5
            ]
          },
          {
            "id": "forward_structure:46",
            "rect": [
              330.75,
              430.75,
              337.5,
              437.5
            ]
          },
          {
            "id": "forward_structure:47",
            "rect": [
              283.5,
              437.5,
              290.25,
              444.25
            ]
          },
          {
            "id": "forward_structure:48",
            "rect": [
              290.25,
              437.5,
              297,
              444.25
            ]
          },
          {
            "id": "forward_structure:49",
            "rect": [
              324,
              437.5,
              330.75,
              444.25
            ]
          },
          {
            "id": "forward_structure:50",
            "rect": [
              330.75,
              437.5,
              337.5,
              444.25
            ]
          }
        ],
        "displayName": "Forward Structure"
      },
      {
        "id": "forward_port_thrust",
        "kind": "thruster",
        "section": "forward",
        "armour": 5,
        "verified": true,
        "boxes": 10,
        "rows": [
          5,
          5
        ],
        "damageBoxes": [
          {
            "id": "forward_port_thrust:1",
            "rect": [
              221.5,
              428.5,
              228.25,
              435.25
            ]
          },
          {
            "id": "forward_port_thrust:2",
            "rect": [
              228.25,
              428.5,
              235,
              435.25
            ]
          },
          {
            "id": "forward_port_thrust:3",
            "rect": [
              235,
              428.5,
              241.75,
              435.25
            ]
          },
          {
            "id": "forward_port_thrust:4",
            "rect": [
              241.75,
              428.5,
              248.5,
              435.25
            ]
          },
          {
            "id": "forward_port_thrust:5",
            "rect": [
              248.5,
              428.5,
              255.25,
              435.25
            ]
          },
          {
            "id": "forward_port_thrust:6",
            "rect": [
              221.5,
              435.25,
              228.25,
              442
            ]
          },
          {
            "id": "forward_port_thrust:7",
            "rect": [
              228.25,
              435.25,
              235,
              442
            ]
          },
          {
            "id": "forward_port_thrust:8",
            "rect": [
              235,
              435.25,
              241.75,
              442
            ]
          },
          {
            "id": "forward_port_thrust:9",
            "rect": [
              241.75,
              435.25,
              248.5,
              442
            ]
          },
          {
            "id": "forward_port_thrust:10",
            "rect": [
              248.5,
              435.25,
              255.25,
              442
            ]
          }
        ],
        "displayName": "Forward Port Thruster",
        "iconValue": 3
      },
      {
        "id": "forward_starboard_thrust",
        "kind": "thruster",
        "section": "forward",
        "armour": 5,
        "verified": true,
        "boxes": 10,
        "rows": [
          5,
          5
        ],
        "damageBoxes": [
          {
            "id": "forward_starboard_thrust:1",
            "rect": [
              365.5,
              428.5,
              372.25,
              435.25
            ]
          },
          {
            "id": "forward_starboard_thrust:2",
            "rect": [
              372.25,
              428.5,
              379,
              435.25
            ]
          },
          {
            "id": "forward_starboard_thrust:3",
            "rect": [
              379,
              428.5,
              385.75,
              435.25
            ]
          },
          {
            "id": "forward_starboard_thrust:4",
            "rect": [
              385.75,
              428.5,
              392.5,
              435.25
            ]
          },
          {
            "id": "forward_starboard_thrust:5",
            "rect": [
              392.5,
              428.5,
              399.25,
              435.25
            ]
          },
          {
            "id": "forward_starboard_thrust:6",
            "rect": [
              365.5,
              435.25,
              372.25,
              442
            ]
          },
          {
            "id": "forward_starboard_thrust:7",
            "rect": [
              372.25,
              435.25,
              379,
              442
            ]
          },
          {
            "id": "forward_starboard_thrust:8",
            "rect": [
              379,
              435.25,
              385.75,
              442
            ]
          },
          {
            "id": "forward_starboard_thrust:9",
            "rect": [
              385.75,
              435.25,
              392.5,
              442
            ]
          },
          {
            "id": "forward_starboard_thrust:10",
            "rect": [
              392.5,
              435.25,
              399.25,
              442
            ]
          }
        ],
        "displayName": "Forward Starboard Thruster",
        "iconValue": 3
      },
      {
        "id": "command",
        "kind": "command",
        "section": "primary",
        "armour": 6,
        "verified": true,
        "boxes": 14,
        "rows": [
          2,
          5,
          5,
          2
        ],
        "damageBoxes": [
          {
            "id": "command:1",
            "rect": [
              234,
              491.5,
              240.75,
              498.25
            ]
          },
          {
            "id": "command:2",
            "rect": [
              240.75,
              491.5,
              247.5,
              498.25
            ]
          },
          {
            "id": "command:3",
            "rect": [
              224,
              498.25,
              230.75,
              505
            ]
          },
          {
            "id": "command:4",
            "rect": [
              230.75,
              498.25,
              237.5,
              505
            ]
          },
          {
            "id": "command:5",
            "rect": [
              237.5,
              498.25,
              244.25,
              505
            ]
          },
          {
            "id": "command:6",
            "rect": [
              244.25,
              498.25,
              251,
              505
            ]
          },
          {
            "id": "command:7",
            "rect": [
              251,
              498.25,
              257.75,
              505
            ]
          },
          {
            "id": "command:8",
            "rect": [
              224,
              505,
              230.75,
              511.75
            ]
          },
          {
            "id": "command:9",
            "rect": [
              230.75,
              505,
              237.5,
              511.75
            ]
          },
          {
            "id": "command:10",
            "rect": [
              237.5,
              505,
              244.25,
              511.75
            ]
          },
          {
            "id": "command:11",
            "rect": [
              244.25,
              505,
              251,
              511.75
            ]
          },
          {
            "id": "command:12",
            "rect": [
              251,
              505,
              257.75,
              511.75
            ]
          },
          {
            "id": "command:13",
            "rect": [
              234,
              511.75,
              240.75,
              518.5
            ]
          },
          {
            "id": "command:14",
            "rect": [
              240.75,
              511.75,
              247.5,
              518.5
            ]
          }
        ],
        "displayName": "Command"
      },
      {
        "id": "sensors",
        "kind": "sensor",
        "section": "primary",
        "armour": 6,
        "verified": true,
        "boxes": 20,
        "rows": [
          4,
          4,
          4,
          4,
          4
        ],
        "damageBoxes": [
          {
            "id": "sensors:1",
            "rect": [
              299.25,
              493.75,
              306,
              500.5
            ]
          },
          {
            "id": "sensors:2",
            "rect": [
              306,
              493.75,
              312.75,
              500.5
            ]
          },
          {
            "id": "sensors:3",
            "rect": [
              312.75,
              493.75,
              319.5,
              500.5
            ]
          },
          {
            "id": "sensors:4",
            "rect": [
              319.5,
              493.75,
              326.25,
              500.5
            ]
          },
          {
            "id": "sensors:5",
            "rect": [
              299.25,
              500.5,
              306,
              507.25
            ]
          },
          {
            "id": "sensors:6",
            "rect": [
              306,
              500.5,
              312.75,
              507.25
            ]
          },
          {
            "id": "sensors:7",
            "rect": [
              312.75,
              500.5,
              319.5,
              507.25
            ]
          },
          {
            "id": "sensors:8",
            "rect": [
              319.5,
              500.5,
              326.25,
              507.25
            ]
          },
          {
            "id": "sensors:9",
            "rect": [
              299.25,
              507.25,
              306,
              514
            ]
          },
          {
            "id": "sensors:10",
            "rect": [
              306,
              507.25,
              312.75,
              514
            ]
          },
          {
            "id": "sensors:11",
            "rect": [
              312.75,
              507.25,
              319.5,
              514
            ]
          },
          {
            "id": "sensors:12",
            "rect": [
              319.5,
              507.25,
              326.25,
              514
            ]
          },
          {
            "id": "sensors:13",
            "rect": [
              299.25,
              514,
              306,
              520.75
            ]
          },
          {
            "id": "sensors:14",
            "rect": [
              306,
              514,
              312.75,
              520.75
            ]
          },
          {
            "id": "sensors:15",
            "rect": [
              312.75,
              514,
              319.5,
              520.75
            ]
          },
          {
            "id": "sensors:16",
            "rect": [
              319.5,
              514,
              326.25,
              520.75
            ]
          },
          {
            "id": "sensors:17",
            "rect": [
              299.25,
              520.75,
              306,
              527.5
            ]
          },
          {
            "id": "sensors:18",
            "rect": [
              306,
              520.75,
              312.75,
              527.5
            ]
          },
          {
            "id": "sensors:19",
            "rect": [
              312.75,
              520.75,
              319.5,
              527.5
            ]
          },
          {
            "id": "sensors:20",
            "rect": [
              319.5,
              520.75,
              326.25,
              527.5
            ]
          }
        ],
        "displayName": "Sensors",
        "iconValue": 9,
        "powerRequired": 4
      },
      {
        "id": "hangar",
        "kind": "hangar",
        "section": "primary",
        "armour": 6,
        "verified": true,
        "boxes": 2,
        "rows": [
          2
        ],
        "damageBoxes": [
          {
            "id": "hangar:1",
            "rect": [
              380.25,
              498.25,
              387,
              505
            ]
          },
          {
            "id": "hangar:2",
            "rect": [
              387,
              498.25,
              393.75,
              505
            ]
          }
        ],
        "displayName": "Hangar",
        "iconValue": 2
      },
      {
        "id": "port_thrust",
        "kind": "thruster",
        "section": "port",
        "armour": 5,
        "verified": true,
        "boxes": 15,
        "rows": [
          3,
          3,
          3,
          3,
          3
        ],
        "damageBoxes": [
          {
            "id": "port_thrust:1",
            "rect": [
              96.75,
              541.41,
              103.5,
              548.16
            ]
          },
          {
            "id": "port_thrust:2",
            "rect": [
              103.5,
              541.41,
              110.25,
              548.16
            ]
          },
          {
            "id": "port_thrust:3",
            "rect": [
              110.25,
              541.41,
              117,
              548.16
            ]
          },
          {
            "id": "port_thrust:4",
            "rect": [
              96.75,
              548.16,
              103.5,
              554.91
            ]
          },
          {
            "id": "port_thrust:5",
            "rect": [
              103.5,
              548.16,
              110.25,
              554.91
            ]
          },
          {
            "id": "port_thrust:6",
            "rect": [
              110.25,
              548.16,
              117,
              554.91
            ]
          },
          {
            "id": "port_thrust:7",
            "rect": [
              96.75,
              554.91,
              103.5,
              561.66
            ]
          },
          {
            "id": "port_thrust:8",
            "rect": [
              103.5,
              554.91,
              110.25,
              561.66
            ]
          },
          {
            "id": "port_thrust:9",
            "rect": [
              110.25,
              554.91,
              117,
              561.66
            ]
          },
          {
            "id": "port_thrust:10",
            "rect": [
              96.75,
              561.66,
              103.5,
              568.41
            ]
          },
          {
            "id": "port_thrust:11",
            "rect": [
              103.5,
              561.66,
              110.25,
              568.41
            ]
          },
          {
            "id": "port_thrust:12",
            "rect": [
              110.25,
              561.66,
              117,
              568.41
            ]
          },
          {
            "id": "port_thrust:13",
            "rect": [
              96.75,
              568.41,
              103.5,
              575.16
            ]
          },
          {
            "id": "port_thrust:14",
            "rect": [
              103.5,
              568.41,
              110.25,
              575.16
            ]
          },
          {
            "id": "port_thrust:15",
            "rect": [
              110.25,
              568.41,
              117,
              575.16
            ]
          }
        ],
        "displayName": "Port Thruster",
        "iconValue": 5
      },
      {
        "id": "starboard_thrust",
        "kind": "thruster",
        "section": "starboard",
        "armour": 5,
        "verified": true,
        "boxes": 15,
        "rows": [
          3,
          3,
          3,
          3,
          3
        ],
        "damageBoxes": [
          {
            "id": "starboard_thrust:1",
            "rect": [
              497.25,
              544.5,
              504,
              551.25
            ]
          },
          {
            "id": "starboard_thrust:2",
            "rect": [
              504,
              544.5,
              510.75,
              551.25
            ]
          },
          {
            "id": "starboard_thrust:3",
            "rect": [
              510.75,
              544.5,
              517.5,
              551.25
            ]
          },
          {
            "id": "starboard_thrust:4",
            "rect": [
              497.25,
              551.25,
              504,
              558
            ]
          },
          {
            "id": "starboard_thrust:5",
            "rect": [
              504,
              551.25,
              510.75,
              558
            ]
          },
          {
            "id": "starboard_thrust:6",
            "rect": [
              510.75,
              551.25,
              517.5,
              558
            ]
          },
          {
            "id": "starboard_thrust:7",
            "rect": [
              497.25,
              558,
              504,
              564.75
            ]
          },
          {
            "id": "starboard_thrust:8",
            "rect": [
              504,
              558,
              510.75,
              564.75
            ]
          },
          {
            "id": "starboard_thrust:9",
            "rect": [
              510.75,
              558,
              517.5,
              564.75
            ]
          },
          {
            "id": "starboard_thrust:10",
            "rect": [
              497.25,
              564.75,
              504,
              571.5
            ]
          },
          {
            "id": "starboard_thrust:11",
            "rect": [
              504,
              564.75,
              510.75,
              571.5
            ]
          },
          {
            "id": "starboard_thrust:12",
            "rect": [
              510.75,
              564.75,
              517.5,
              571.5
            ]
          },
          {
            "id": "starboard_thrust:13",
            "rect": [
              497.25,
              571.5,
              504,
              578.25
            ]
          },
          {
            "id": "starboard_thrust:14",
            "rect": [
              504,
              571.5,
              510.75,
              578.25
            ]
          },
          {
            "id": "starboard_thrust:15",
            "rect": [
              510.75,
              571.5,
              517.5,
              578.25
            ]
          }
        ],
        "displayName": "Starboard Thruster",
        "iconValue": 5
      },
      {
        "id": "engine",
        "kind": "engine",
        "section": "primary",
        "armour": 7,
        "verified": true,
        "boxes": 13,
        "rows": [
          3,
          5,
          5
        ],
        "damageBoxes": [
          {
            "id": "engine:1",
            "rect": [
              195.75,
              552.75,
              202.5,
              559.5
            ]
          },
          {
            "id": "engine:2",
            "rect": [
              202.5,
              552.75,
              209.25,
              559.5
            ]
          },
          {
            "id": "engine:3",
            "rect": [
              209.25,
              552.75,
              216,
              559.5
            ]
          },
          {
            "id": "engine:4",
            "rect": [
              189,
              559.5,
              195.75,
              566.25
            ]
          },
          {
            "id": "engine:5",
            "rect": [
              195.75,
              559.5,
              202.5,
              566.25
            ]
          },
          {
            "id": "engine:6",
            "rect": [
              202.5,
              559.5,
              209.25,
              566.25
            ]
          },
          {
            "id": "engine:7",
            "rect": [
              209.25,
              559.5,
              216,
              566.25
            ]
          },
          {
            "id": "engine:8",
            "rect": [
              216,
              559.5,
              222.75,
              566.25
            ]
          },
          {
            "id": "engine:9",
            "rect": [
              189,
              566.25,
              195.75,
              573
            ]
          },
          {
            "id": "engine:10",
            "rect": [
              195.75,
              566.25,
              202.5,
              573
            ]
          },
          {
            "id": "engine:11",
            "rect": [
              202.5,
              566.25,
              209.25,
              573
            ]
          },
          {
            "id": "engine:12",
            "rect": [
              209.25,
              566.25,
              216,
              573
            ]
          },
          {
            "id": "engine:13",
            "rect": [
              216,
              566.25,
              222.75,
              573
            ]
          }
        ],
        "displayName": "Engine",
        "iconValue": 10
      },
      {
        "id": "reactor",
        "kind": "reactor",
        "section": "primary",
        "armour": 7,
        "verified": true,
        "boxes": 15,
        "rows": [
          5,
          5,
          5
        ],
        "damageBoxes": [
          {
            "id": "reactor:1",
            "rect": [
              391.5,
              554.5,
              398.25,
              561.25
            ]
          },
          {
            "id": "reactor:2",
            "rect": [
              398.25,
              554.5,
              405,
              561.25
            ]
          },
          {
            "id": "reactor:3",
            "rect": [
              405,
              554.5,
              411.75,
              561.25
            ]
          },
          {
            "id": "reactor:4",
            "rect": [
              411.75,
              554.5,
              418.5,
              561.25
            ]
          },
          {
            "id": "reactor:5",
            "rect": [
              418.5,
              554.5,
              425.25,
              561.25
            ]
          },
          {
            "id": "reactor:6",
            "rect": [
              391.5,
              561.25,
              398.25,
              568
            ]
          },
          {
            "id": "reactor:7",
            "rect": [
              398.25,
              561.25,
              405,
              568
            ]
          },
          {
            "id": "reactor:8",
            "rect": [
              405,
              561.25,
              411.75,
              568
            ]
          },
          {
            "id": "reactor:9",
            "rect": [
              411.75,
              561.25,
              418.5,
              568
            ]
          },
          {
            "id": "reactor:10",
            "rect": [
              418.5,
              561.25,
              425.25,
              568
            ]
          },
          {
            "id": "reactor:11",
            "rect": [
              391.5,
              568,
              398.25,
              574.75
            ]
          },
          {
            "id": "reactor:12",
            "rect": [
              398.25,
              568,
              405,
              574.75
            ]
          },
          {
            "id": "reactor:13",
            "rect": [
              405,
              568,
              411.75,
              574.75
            ]
          },
          {
            "id": "reactor:14",
            "rect": [
              411.75,
              568,
              418.5,
              574.75
            ]
          },
          {
            "id": "reactor:15",
            "rect": [
              418.5,
              568,
              425.25,
              574.75
            ]
          }
        ],
        "displayName": "Reactor"
      },
      {
        "id": "primary_structure",
        "kind": "structure",
        "section": "primary",
        "armour": 6,
        "verified": true,
        "boxes": 30,
        "rows": [
          10,
          10,
          10
        ],
        "damageBoxes": [
          {
            "id": "primary_structure:1",
            "rect": [
              276.75,
              543.25,
              283.5,
              550
            ]
          },
          {
            "id": "primary_structure:2",
            "rect": [
              283.5,
              543.25,
              290.25,
              550
            ]
          },
          {
            "id": "primary_structure:3",
            "rect": [
              290.25,
              543.25,
              297,
              550
            ]
          },
          {
            "id": "primary_structure:4",
            "rect": [
              297,
              543.25,
              303.75,
              550
            ]
          },
          {
            "id": "primary_structure:5",
            "rect": [
              303.75,
              543.25,
              310.5,
              550
            ]
          },
          {
            "id": "primary_structure:6",
            "rect": [
              310.5,
              543.25,
              317.25,
              550
            ]
          },
          {
            "id": "primary_structure:7",
            "rect": [
              317.25,
              543.25,
              324,
              550
            ]
          },
          {
            "id": "primary_structure:8",
            "rect": [
              324,
              543.25,
              330.75,
              550
            ]
          },
          {
            "id": "primary_structure:9",
            "rect": [
              330.75,
              543.25,
              337.5,
              550
            ]
          },
          {
            "id": "primary_structure:10",
            "rect": [
              337.5,
              543.25,
              344.25,
              550
            ]
          },
          {
            "id": "primary_structure:11",
            "rect": [
              276.75,
              550,
              283.5,
              556.75
            ]
          },
          {
            "id": "primary_structure:12",
            "rect": [
              283.5,
              550,
              290.25,
              556.75
            ]
          },
          {
            "id": "primary_structure:13",
            "rect": [
              290.25,
              550,
              297,
              556.75
            ]
          },
          {
            "id": "primary_structure:14",
            "rect": [
              297,
              550,
              303.75,
              556.75
            ]
          },
          {
            "id": "primary_structure:15",
            "rect": [
              303.75,
              550,
              310.5,
              556.75
            ]
          },
          {
            "id": "primary_structure:16",
            "rect": [
              310.5,
              550,
              317.25,
              556.75
            ]
          },
          {
            "id": "primary_structure:17",
            "rect": [
              317.25,
              550,
              324,
              556.75
            ]
          },
          {
            "id": "primary_structure:18",
            "rect": [
              324,
              550,
              330.75,
              556.75
            ]
          },
          {
            "id": "primary_structure:19",
            "rect": [
              330.75,
              550,
              337.5,
              556.75
            ]
          },
          {
            "id": "primary_structure:20",
            "rect": [
              337.5,
              550,
              344.25,
              556.75
            ]
          },
          {
            "id": "primary_structure:21",
            "rect": [
              276.75,
              556.75,
              283.5,
              563.5
            ]
          },
          {
            "id": "primary_structure:22",
            "rect": [
              283.5,
              556.75,
              290.25,
              563.5
            ]
          },
          {
            "id": "primary_structure:23",
            "rect": [
              290.25,
              556.75,
              297,
              563.5
            ]
          },
          {
            "id": "primary_structure:24",
            "rect": [
              297,
              556.75,
              303.75,
              563.5
            ]
          },
          {
            "id": "primary_structure:25",
            "rect": [
              303.75,
              556.75,
              310.5,
              563.5
            ]
          },
          {
            "id": "primary_structure:26",
            "rect": [
              310.5,
              556.75,
              317.25,
              563.5
            ]
          },
          {
            "id": "primary_structure:27",
            "rect": [
              317.25,
              556.75,
              324,
              563.5
            ]
          },
          {
            "id": "primary_structure:28",
            "rect": [
              324,
              556.75,
              330.75,
              563.5
            ]
          },
          {
            "id": "primary_structure:29",
            "rect": [
              330.75,
              556.75,
              337.5,
              563.5
            ]
          },
          {
            "id": "primary_structure:30",
            "rect": [
              337.5,
              556.75,
              344.25,
              563.5
            ]
          }
        ],
        "displayName": "Primary Structure"
      },
      {
        "id": "aft_structure",
        "kind": "structure",
        "section": "aft",
        "armour": 4,
        "verified": true,
        "boxes": 46,
        "rows": [
          46
        ],
        "damageBoxes": [
          {
            "id": "aft_structure:1",
            "rect": [
              155.25,
              604,
              162,
              610.75
            ]
          },
          {
            "id": "aft_structure:2",
            "rect": [
              162,
              604,
              168.75,
              610.75
            ]
          },
          {
            "id": "aft_structure:3",
            "rect": [
              168.75,
              604,
              175.5,
              610.75
            ]
          },
          {
            "id": "aft_structure:4",
            "rect": [
              175.5,
              604,
              182.25,
              610.75
            ]
          },
          {
            "id": "aft_structure:5",
            "rect": [
              182.25,
              604,
              189,
              610.75
            ]
          },
          {
            "id": "aft_structure:6",
            "rect": [
              189,
              604,
              195.75,
              610.75
            ]
          },
          {
            "id": "aft_structure:7",
            "rect": [
              195.75,
              604,
              202.5,
              610.75
            ]
          },
          {
            "id": "aft_structure:8",
            "rect": [
              202.5,
              604,
              209.25,
              610.75
            ]
          },
          {
            "id": "aft_structure:9",
            "rect": [
              209.25,
              604,
              216,
              610.75
            ]
          },
          {
            "id": "aft_structure:10",
            "rect": [
              216,
              604,
              222.75,
              610.75
            ]
          },
          {
            "id": "aft_structure:11",
            "rect": [
              222.75,
              604,
              229.5,
              610.75
            ]
          },
          {
            "id": "aft_structure:12",
            "rect": [
              229.5,
              604,
              236.25,
              610.75
            ]
          },
          {
            "id": "aft_structure:13",
            "rect": [
              236.25,
              604,
              243,
              610.75
            ]
          },
          {
            "id": "aft_structure:14",
            "rect": [
              243,
              604,
              249.75,
              610.75
            ]
          },
          {
            "id": "aft_structure:15",
            "rect": [
              249.75,
              604,
              256.5,
              610.75
            ]
          },
          {
            "id": "aft_structure:16",
            "rect": [
              256.5,
              604,
              263.25,
              610.75
            ]
          },
          {
            "id": "aft_structure:17",
            "rect": [
              263.25,
              604,
              270,
              610.75
            ]
          },
          {
            "id": "aft_structure:18",
            "rect": [
              270,
              604,
              276.75,
              610.75
            ]
          },
          {
            "id": "aft_structure:19",
            "rect": [
              276.75,
              604,
              283.5,
              610.75
            ]
          },
          {
            "id": "aft_structure:20",
            "rect": [
              283.5,
              604,
              290.25,
              610.75
            ]
          },
          {
            "id": "aft_structure:21",
            "rect": [
              290.25,
              604,
              297,
              610.75
            ]
          },
          {
            "id": "aft_structure:22",
            "rect": [
              297,
              604,
              303.75,
              610.75
            ]
          },
          {
            "id": "aft_structure:23",
            "rect": [
              303.75,
              604,
              310.5,
              610.75
            ]
          },
          {
            "id": "aft_structure:24",
            "rect": [
              310.5,
              604,
              317.25,
              610.75
            ]
          },
          {
            "id": "aft_structure:25",
            "rect": [
              317.25,
              604,
              324,
              610.75
            ]
          },
          {
            "id": "aft_structure:26",
            "rect": [
              324,
              604,
              330.75,
              610.75
            ]
          },
          {
            "id": "aft_structure:27",
            "rect": [
              330.75,
              604,
              337.5,
              610.75
            ]
          },
          {
            "id": "aft_structure:28",
            "rect": [
              337.5,
              604,
              344.25,
              610.75
            ]
          },
          {
            "id": "aft_structure:29",
            "rect": [
              344.25,
              604,
              351,
              610.75
            ]
          },
          {
            "id": "aft_structure:30",
            "rect": [
              351,
              604,
              357.75,
              610.75
            ]
          },
          {
            "id": "aft_structure:31",
            "rect": [
              357.75,
              604,
              364.5,
              610.75
            ]
          },
          {
            "id": "aft_structure:32",
            "rect": [
              364.5,
              604,
              371.25,
              610.75
            ]
          },
          {
            "id": "aft_structure:33",
            "rect": [
              371.25,
              604,
              378,
              610.75
            ]
          },
          {
            "id": "aft_structure:34",
            "rect": [
              378,
              604,
              384.75,
              610.75
            ]
          },
          {
            "id": "aft_structure:35",
            "rect": [
              384.75,
              604,
              391.5,
              610.75
            ]
          },
          {
            "id": "aft_structure:36",
            "rect": [
              391.5,
              604,
              398.25,
              610.75
            ]
          },
          {
            "id": "aft_structure:37",
            "rect": [
              398.25,
              604,
              405,
              610.75
            ]
          },
          {
            "id": "aft_structure:38",
            "rect": [
              405,
              604,
              411.75,
              610.75
            ]
          },
          {
            "id": "aft_structure:39",
            "rect": [
              411.75,
              604,
              418.5,
              610.75
            ]
          },
          {
            "id": "aft_structure:40",
            "rect": [
              418.5,
              604,
              425.25,
              610.75
            ]
          },
          {
            "id": "aft_structure:41",
            "rect": [
              425.25,
              604,
              432,
              610.75
            ]
          },
          {
            "id": "aft_structure:42",
            "rect": [
              432,
              604,
              438.75,
              610.75
            ]
          },
          {
            "id": "aft_structure:43",
            "rect": [
              438.75,
              604,
              445.5,
              610.75
            ]
          },
          {
            "id": "aft_structure:44",
            "rect": [
              445.5,
              604,
              452.25,
              610.75
            ]
          },
          {
            "id": "aft_structure:45",
            "rect": [
              452.25,
              604,
              459,
              610.75
            ]
          },
          {
            "id": "aft_structure:46",
            "rect": [
              459,
              604,
              465.75,
              610.75
            ]
          }
        ],
        "displayName": "Aft Structure"
      },
      {
        "id": "aft_port_thrust",
        "kind": "thruster",
        "section": "aft",
        "armour": 4,
        "verified": true,
        "boxes": 8,
        "rows": [
          4,
          4
        ],
        "damageBoxes": [
          {
            "id": "aft_port_thrust:1",
            "rect": [
              209.75,
              644.5,
              216.5,
              651.25
            ]
          },
          {
            "id": "aft_port_thrust:2",
            "rect": [
              216.5,
              644.5,
              223.25,
              651.25
            ]
          },
          {
            "id": "aft_port_thrust:3",
            "rect": [
              223.25,
              644.5,
              230,
              651.25
            ]
          },
          {
            "id": "aft_port_thrust:4",
            "rect": [
              230,
              644.5,
              236.75,
              651.25
            ]
          },
          {
            "id": "aft_port_thrust:5",
            "rect": [
              209.75,
              651.25,
              216.5,
              658
            ]
          },
          {
            "id": "aft_port_thrust:6",
            "rect": [
              216.5,
              651.25,
              223.25,
              658
            ]
          },
          {
            "id": "aft_port_thrust:7",
            "rect": [
              223.25,
              651.25,
              230,
              658
            ]
          },
          {
            "id": "aft_port_thrust:8",
            "rect": [
              230,
              651.25,
              236.75,
              658
            ]
          }
        ],
        "displayName": "Aft Port Thruster",
        "iconValue": 5
      },
      {
        "id": "aft_starboard_thrust",
        "kind": "thruster",
        "section": "aft",
        "armour": 4,
        "verified": true,
        "boxes": 8,
        "rows": [
          4,
          4
        ],
        "damageBoxes": [
          {
            "id": "aft_starboard_thrust:1",
            "rect": [
              383,
              644.5,
              389.75,
              651.25
            ]
          },
          {
            "id": "aft_starboard_thrust:2",
            "rect": [
              389.75,
              644.5,
              396.5,
              651.25
            ]
          },
          {
            "id": "aft_starboard_thrust:3",
            "rect": [
              396.5,
              644.5,
              403.25,
              651.25
            ]
          },
          {
            "id": "aft_starboard_thrust:4",
            "rect": [
              403.25,
              644.5,
              410,
              651.25
            ]
          },
          {
            "id": "aft_starboard_thrust:5",
            "rect": [
              383,
              651.25,
              389.75,
              658
            ]
          },
          {
            "id": "aft_starboard_thrust:6",
            "rect": [
              389.75,
              651.25,
              396.5,
              658
            ]
          },
          {
            "id": "aft_starboard_thrust:7",
            "rect": [
              396.5,
              651.25,
              403.25,
              658
            ]
          },
          {
            "id": "aft_starboard_thrust:8",
            "rect": [
              403.25,
              651.25,
              410,
              658
            ]
          }
        ],
        "displayName": "Aft Starboard Thruster",
        "iconValue": 5
      },
      {
        "id": "jump_aft_centre",
        "kind": "jump-engine",
        "section": "aft",
        "armour": 6,
        "verified": true,
        "boxes": 16,
        "rows": [
          4,
          4,
          4,
          4
        ],
        "damageBoxes": [
          {
            "id": "jump_aft_centre:1",
            "rect": [
              297.12,
              635.5,
              303.88,
              642.25
            ]
          },
          {
            "id": "jump_aft_centre:2",
            "rect": [
              303.88,
              635.5,
              310.62,
              642.25
            ]
          },
          {
            "id": "jump_aft_centre:3",
            "rect": [
              310.62,
              635.5,
              317.38,
              642.25
            ]
          },
          {
            "id": "jump_aft_centre:4",
            "rect": [
              317.38,
              635.5,
              324.12,
              642.25
            ]
          },
          {
            "id": "jump_aft_centre:5",
            "rect": [
              297.12,
              642.25,
              303.88,
              649
            ]
          },
          {
            "id": "jump_aft_centre:6",
            "rect": [
              303.88,
              642.25,
              310.62,
              649
            ]
          },
          {
            "id": "jump_aft_centre:7",
            "rect": [
              310.62,
              642.25,
              317.38,
              649
            ]
          },
          {
            "id": "jump_aft_centre:8",
            "rect": [
              317.38,
              642.25,
              324.12,
              649
            ]
          },
          {
            "id": "jump_aft_centre:9",
            "rect": [
              297.12,
              649,
              303.88,
              655.75
            ]
          },
          {
            "id": "jump_aft_centre:10",
            "rect": [
              303.88,
              649,
              310.62,
              655.75
            ]
          },
          {
            "id": "jump_aft_centre:11",
            "rect": [
              310.62,
              649,
              317.38,
              655.75
            ]
          },
          {
            "id": "jump_aft_centre:12",
            "rect": [
              317.38,
              649,
              324.12,
              655.75
            ]
          },
          {
            "id": "jump_aft_centre:13",
            "rect": [
              297.12,
              655.75,
              303.88,
              662.5
            ]
          },
          {
            "id": "jump_aft_centre:14",
            "rect": [
              303.88,
              655.75,
              310.62,
              662.5
            ]
          },
          {
            "id": "jump_aft_centre:15",
            "rect": [
              310.62,
              655.75,
              317.38,
              662.5
            ]
          },
          {
            "id": "jump_aft_centre:16",
            "rect": [
              317.38,
              655.75,
              324.12,
              662.5
            ]
          }
        ],
        "displayName": "Jump Engine",
        "powerRequired": 3
      }
    ],
    "sections": [
      "forward",
      "primary",
      "aft",
      "port",
      "starboard"
    ],
    "source": {
      "publication": "Centauri Demos Heavy Warship SCS — Ships of the Fleet",
      "revision": "Version 3: 2E/SF",
      "page": 1,
      "archiveMember": "Ships of the Fleet/centauri demos heavy warship.pdf",
      "sha256": "adff4d1974ce53aeb2565bc83eea33c81539e80c349fb84d88d3f8e2af7c4fd2"
    }
  },
  "hitCharts": {
    "forward": [
      [
        1,
        3,
        "retro_thrust"
      ],
      [
        4,
        4,
        "plasma_accelerator"
      ],
      [
        5,
        5,
        "ballistic_torpedo"
      ],
      [
        6,
        9,
        "heavy_array"
      ],
      [
        10,
        18,
        "forward_structure"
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
        "main_thrust"
      ],
      [
        6,
        9,
        "jump_drive"
      ],
      [
        10,
        18,
        "aft_structure"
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
        7,
        "primary_structure"
      ],
      [
        8,
        10,
        "side_thrust"
      ],
      [
        11,
        12,
        "sensors"
      ],
      [
        13,
        15,
        "engine"
      ],
      [
        16,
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
  "damageDiagram": {
    "status": "source-transcribed",
    "verifiedIndividualBoxes": true,
    "verifiedArmour": true,
    "totalBoxes": 303,
    "sourceSha256": "adff4d1974ce53aeb2565bc83eea33c81539e80c349fb84d88d3f8e2af7c4fd2"
  },
  "scsImage": "/images/demos-v3-schematic.svg",
  "modelUrl": "/models/vorchan/centauri-vorchan-textured.glb.gz",
  "modelFormat": "glb-gzip",
  "modelConfig": {"mapSize":14,"previewSize":28,"mapRotation":[0,0,0],"previewRotation":[0,0,0]},
  "selectable": true,
  "automaticCombatReady": true,
  "supportedScenarios": [
    "vorchan-clear-space-duel"
  ]
};
// Test-branch activation only; production promotion requires completed regression and a reviewed merge.
export const DEMOS=Object.freeze({...record,verification:{sourceReviewed:true,manualTestCandidate:true,productionApproved:false},weapons:[shipWeapon('plasma-accelerator',1),shipWeapon('heavy-array',2),shipWeapon('ballistic-torpedo',1)]});
