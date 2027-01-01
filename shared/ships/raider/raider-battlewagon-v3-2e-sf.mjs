// Source-backed hull record; component types are shared and installations remain hull-specific.
import {expandCompactHull} from "../../compact-scs.mjs";
import scs from "./raider-battlewagon-v3-2e-sf-scs.mjs";
export default expandCompactHull({...{
  "schemaVersion": 2,
  "id": "raider-battlewagon-v3-2e-sf",
  "name": "Raider Battlewagon",
  "faction": "Raiders",
  "class": "capital",
  "dataRevision": 1,
  "source": {
    "publication": "Raider Battlewagon SCS",
    "revision": "Version 3: 2E/SF",
    "page": 1,
    "archiveMember": "raider battlewagon v3.pdf",
    "sha256": "5aff058121a4d6ab365db7cc42fcb48f9ae65d2adbd94c283b632df31f8c0749"
  },
  "serviceYear": 2242,
  "combatPoints": 540,
  "rammingFactor": 260,
  "jumpDelay": 24,
  "initiativeBonus": 0,
  "extraPower": 0,
  "engineEfficiency": {
    "power": 3,
    "thrust": 1
  },
  "accelerationCost": 3,
  "pivotCost": [
    3,
    3
  ],
  "rollCost": [
    1,
    1
  ],
  "turnCost": [
    2,
    3,
    4,
    6,
    7,
    8,
    10,
    11,
    12,
    14,
    15,
    16
  ],
  "turnDelay": [
    2,
    3,
    4,
    6,
    7,
    8,
    10,
    11,
    12,
    14,
    15,
    16
  ],
  "turnCostRatio": {
    "numerator": 4,
    "denominator": 3
  },
  "turnDelayRatio": {
    "numerator": 4,
    "denominator": 3
  },
  "defence": {
    "forward": 14,
    "aft": 14,
    "port": 16,
    "starboard": 16
  },
  "sensorStrength": 6,
  "shuttles": 2,
  "hangarRate": 12,
  "hangar": {
    "fighters": 24,
    "shuttles": 2,
    "shuttleThrust": 3,
    "shuttleArmour": 1,
    "shuttleDefence": [
      8,
      10
    ],
    "shuttleDamageBoxes": 10
  },
  "fighterComplement": [],
  "weapons": [
    {
      "id": "medium-laser-cannon",
      "mounts": 1
    },
    {
      "id": "medium-pulse-cannon",
      "mounts": 2
    },
    {
      "id": "standard-particle-beam",
      "mounts": 8
    },
    {
      "id": "twin-array",
      "mounts": 2
    }
  ],
  "weaponMounts": [
    {
      "id": "w_01",
      "mountNumber": 1,
      "weaponId": "medium-laser-cannon",
      "section": "forward",
      "armour": 3,
      "damageBoxes": 6,
      "arc": {
        "start": 300,
        "end": 60,
        "coverageDegrees": 120,
        "verified": true,
        "source": "Raider Battlewagon Version 3: 2E/SF p.1 mount 1 diagram"
      }
    },
    {
      "id": "w_02",
      "mountNumber": 2,
      "weaponId": "medium-pulse-cannon",
      "section": "forward",
      "armour": 3,
      "damageBoxes": 6,
      "arc": {
        "start": 300,
        "end": 60,
        "coverageDegrees": 120,
        "verified": true,
        "source": "Raider Battlewagon Version 3: 2E/SF p.1 mount 2 diagram"
      }
    },
    {
      "id": "w_03",
      "mountNumber": 3,
      "weaponId": "medium-pulse-cannon",
      "section": "forward",
      "armour": 3,
      "damageBoxes": 6,
      "arc": {
        "start": 300,
        "end": 60,
        "coverageDegrees": 120,
        "verified": true,
        "source": "Raider Battlewagon Version 3: 2E/SF p.1 mount 3 diagram"
      }
    },
    {
      "id": "w_04",
      "mountNumber": 4,
      "weaponId": "standard-particle-beam",
      "section": "forward",
      "armour": 2,
      "damageBoxes": 4,
      "arc": {
        "start": 240,
        "end": 0,
        "coverageDegrees": 120,
        "verified": true,
        "source": "Raider Battlewagon Version 3: 2E/SF p.1 mount 4 diagram"
      }
    },
    {
      "id": "w_05",
      "mountNumber": 5,
      "weaponId": "standard-particle-beam",
      "section": "forward",
      "armour": 2,
      "damageBoxes": 4,
      "arc": {
        "start": 240,
        "end": 0,
        "coverageDegrees": 120,
        "verified": true,
        "source": "Raider Battlewagon Version 3: 2E/SF p.1 mount 5 diagram"
      }
    },
    {
      "id": "w_06",
      "mountNumber": 6,
      "weaponId": "standard-particle-beam",
      "section": "forward",
      "armour": 2,
      "damageBoxes": 4,
      "arc": {
        "start": 0,
        "end": 120,
        "coverageDegrees": 120,
        "verified": true,
        "source": "Raider Battlewagon Version 3: 2E/SF p.1 mount 6 diagram"
      }
    },
    {
      "id": "w_07",
      "mountNumber": 7,
      "weaponId": "standard-particle-beam",
      "section": "forward",
      "armour": 2,
      "damageBoxes": 4,
      "arc": {
        "start": 0,
        "end": 120,
        "coverageDegrees": 120,
        "verified": true,
        "source": "Raider Battlewagon Version 3: 2E/SF p.1 mount 7 diagram"
      }
    },
    {
      "id": "w_08",
      "mountNumber": 8,
      "weaponId": "standard-particle-beam",
      "section": "port",
      "armour": 2,
      "damageBoxes": 4,
      "arc": {
        "start": 180,
        "end": 0,
        "coverageDegrees": 180,
        "verified": true,
        "source": "Raider Battlewagon Version 3: 2E/SF p.1 mount 8 diagram"
      }
    },
    {
      "id": "w_09",
      "mountNumber": 9,
      "weaponId": "standard-particle-beam",
      "section": "starboard",
      "armour": 2,
      "damageBoxes": 4,
      "arc": {
        "start": 0,
        "end": 180,
        "coverageDegrees": 180,
        "verified": true,
        "source": "Raider Battlewagon Version 3: 2E/SF p.1 mount 9 diagram"
      }
    },
    {
      "id": "w_10",
      "mountNumber": 10,
      "weaponId": "standard-particle-beam",
      "section": "port",
      "armour": 2,
      "damageBoxes": 4,
      "arc": {
        "start": 180,
        "end": 0,
        "coverageDegrees": 180,
        "verified": true,
        "source": "Raider Battlewagon Version 3: 2E/SF p.1 mount 10 diagram"
      }
    },
    {
      "id": "w_11",
      "mountNumber": 11,
      "weaponId": "standard-particle-beam",
      "section": "starboard",
      "armour": 2,
      "damageBoxes": 4,
      "arc": {
        "start": 0,
        "end": 180,
        "coverageDegrees": 180,
        "verified": true,
        "source": "Raider Battlewagon Version 3: 2E/SF p.1 mount 11 diagram"
      }
    },
    {
      "id": "w_12",
      "mountNumber": 12,
      "weaponId": "twin-array",
      "section": "aft",
      "armour": 2,
      "damageBoxes": 6,
      "arc": {
        "start": 120,
        "end": 300,
        "coverageDegrees": 180,
        "verified": true,
        "source": "Raider Battlewagon Version 3: 2E/SF p.1 mount 12 diagram"
      }
    },
    {
      "id": "w_13",
      "mountNumber": 13,
      "weaponId": "twin-array",
      "section": "aft",
      "armour": 2,
      "damageBoxes": 6,
      "arc": {
        "start": 60,
        "end": 240,
        "coverageDegrees": 180,
        "verified": true,
        "source": "Raider Battlewagon Version 3: 2E/SF p.1 mount 13 diagram"
      }
    }
  ],
  "hitCharts": {
    "forward": [
      [
        1,
        4,
        "retro_thrust"
      ],
      [
        5,
        6,
        "pulse_cannon"
      ],
      [
        7,
        7,
        "medium_laser"
      ],
      [
        8,
        10,
        "particle_beam"
      ],
      [
        11,
        18,
        "forward_structure"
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
        4,
        "side_thrust"
      ],
      [
        5,
        7,
        "particle_beam"
      ],
      [
        8,
        18,
        "side_structure"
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
        4,
        "side_thrust"
      ],
      [
        5,
        7,
        "particle_beam"
      ],
      [
        8,
        18,
        "side_structure"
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
        6,
        "main_thrust"
      ],
      [
        7,
        8,
        "twin_array"
      ],
      [
        9,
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
        8,
        "cargo"
      ],
      [
        9,
        10,
        "jump_engine"
      ],
      [
        11,
        13,
        "sensors"
      ],
      [
        14,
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
    "totalBoxes": 522,
    "verifiedIndividualBoxes": true,
    "verifiedArmour": true,
    "smallCraftBoxes": 20,
    "sourceSha256": "5aff058121a4d6ab365db7cc42fcb48f9ae65d2adbd94c283b632df31f8c0749"
  },
  "scsImage": "/images/raider-battlewagon-v3-2e-sf-migrated.svg",
  "selectable": false,
  "automaticCombatReady": false,
  "hitLocationOverrides": {
    "primary": {
      "primary_structure": [
        "primary_structure"
      ],
      "cargo": [
        "cargo"
      ],
      "jump_engine": [
        "jump"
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
    },
    "forward": {
      "retro_thrust": [
        "retro_thrust"
      ],
      "forward_structure": [
        "forward_structure"
      ],
      "pulse_cannon": [
        "w_02",
        "w_03"
      ],
      "medium_laser": [
        "w_01"
      ],
      "particle_beam": [
        "w_04",
        "w_05",
        "w_06",
        "w_07"
      ]
    },
    "port": {
      "side_thrust": [
        "port_thrust"
      ],
      "side_structure": [
        "port_structure"
      ],
      "particle_beam": [
        "w_08",
        "w_10"
      ]
    },
    "starboard": {
      "side_thrust": [
        "starboard_thrust"
      ],
      "side_structure": [
        "starboard_structure"
      ],
      "particle_beam": [
        "w_09",
        "w_11"
      ]
    },
    "aft": {
      "main_thrust": [
        "main_thrust_1",
        "main_thrust_2",
        "main_thrust_3",
        "main_thrust_4"
      ],
      "aft_structure": [
        "aft_structure"
      ],
      "twin_array": [
        "w_12",
        "w_13"
      ]
    }
  },
  "smallCraftDamageTracks": {
    "ordinaryShuttles": [
      [
        {
          "id": "shuttle_1:1",
          "rect": [
            363.75,
            260.125,
            368.8125,
            265.1875
          ]
        },
        {
          "id": "shuttle_1:2",
          "rect": [
            368.8125,
            260.125,
            373.875,
            265.1875
          ]
        },
        {
          "id": "shuttle_1:3",
          "rect": [
            373.875,
            260.125,
            378.9375,
            265.1875
          ]
        },
        {
          "id": "shuttle_1:4",
          "rect": [
            378.9375,
            260.125,
            384.0,
            265.1875
          ]
        },
        {
          "id": "shuttle_1:5",
          "rect": [
            384.0,
            260.125,
            389.0625,
            265.1875
          ]
        },
        {
          "id": "shuttle_1:6",
          "rect": [
            389.0625,
            260.125,
            394.125,
            265.1875
          ]
        },
        {
          "id": "shuttle_1:7",
          "rect": [
            394.125,
            260.125,
            399.1875,
            265.1875
          ]
        },
        {
          "id": "shuttle_1:8",
          "rect": [
            399.1875,
            260.125,
            404.25,
            265.1875
          ]
        },
        {
          "id": "shuttle_1:9",
          "rect": [
            404.25,
            260.125,
            409.3125,
            265.1875
          ]
        },
        {
          "id": "shuttle_1:10",
          "rect": [
            409.3125,
            260.125,
            414.375,
            265.1875
          ]
        }
      ],
      [
        {
          "id": "shuttle_2:1",
          "rect": [
            363.75,
            266.875,
            368.8125,
            271.9375
          ]
        },
        {
          "id": "shuttle_2:2",
          "rect": [
            368.8125,
            266.875,
            373.875,
            271.9375
          ]
        },
        {
          "id": "shuttle_2:3",
          "rect": [
            373.875,
            266.875,
            378.9375,
            271.9375
          ]
        },
        {
          "id": "shuttle_2:4",
          "rect": [
            378.9375,
            266.875,
            384.0,
            271.9375
          ]
        },
        {
          "id": "shuttle_2:5",
          "rect": [
            384.0,
            266.875,
            389.0625,
            271.9375
          ]
        },
        {
          "id": "shuttle_2:6",
          "rect": [
            389.0625,
            266.875,
            394.125,
            271.9375
          ]
        },
        {
          "id": "shuttle_2:7",
          "rect": [
            394.125,
            266.875,
            399.1875,
            271.9375
          ]
        },
        {
          "id": "shuttle_2:8",
          "rect": [
            399.1875,
            266.875,
            404.25,
            271.9375
          ]
        },
        {
          "id": "shuttle_2:9",
          "rect": [
            404.25,
            266.875,
            409.3125,
            271.9375
          ]
        },
        {
          "id": "shuttle_2:10",
          "rect": [
            409.3125,
            266.875,
            414.375,
            271.9375
          ]
        }
      ]
    ]
  },
  "importContractVersion": 2,
  "verification": {
    "valid": true,
    "issues": [],
    "warnings": [],
    "systemCount": 32,
    "damageBoxCount": 522,
    "mountCount": 13,
    "sourceReviewed": false,
    "readyForCombat": false
  }
},scs});
