// Staged transcription of published SCS (not a playable ship import). Visual inspection of original PDF p1.
export const SHADOW_BATTLE_CRUISER_SOURCE=Object.freeze({
  "name": "Shadow Battle Cruiser",
  "class": "capital",
  "serviceLabel": "Primordial",
  "combatPoints": 4925,
  "rammingFactor": 140,
  "jumpDelay": 8,
  "initiativeBonus": 3,
  "extraPower": 0,
  "engineEfficiency": null,
  "turnCostRatio": {
    "numerator": 3,
    "denominator": 2
  },
  "turnDelayRatio": {
    "numerator": 1,
    "denominator": 2
  },
  "accelerationCost": 4,
  "pivotCost": [
    4,
    4
  ],
  "rollCost": [
    4,
    4
  ],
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
  "defence": {
    "forward": 19,
    "aft": 19,
    "port": 18,
    "starboard": 18
  },
  "limitedDeploymentPercent": 33,
  "hangar": {
    "fighters": 24,
    "shuttles": 0
  },
  "weapons": [
    {
      "id": "heavy-molecular-slicer-beam",
      "mounts": 1
    },
    {
      "id": "vortex-disruptor",
      "mounts": 2
    }
  ],
  "hitChart": [
    [
      1,
      5,
      "structure"
    ],
    [
      6,
      7,
      "energy_diffuser"
    ],
    [
      8,
      9,
      "bio_thruster"
    ],
    [
      10,
      10,
      "self_repair"
    ],
    [
      11,
      12,
      "heavy_slicer"
    ],
    [
      13,
      14,
      "vortex_disruptor"
    ],
    [
      15,
      15,
      "hangar"
    ],
    [
      16,
      16,
      "sensors"
    ],
    [
      17,
      17,
      "reactor"
    ],
    [
      18,
      18,
      "phasing_drive"
    ],
    [
      19,
      20,
      "primary"
    ]
  ],
  "pilotReroll": [
    19,
    20
  ],
  "diffuserPairs": [
    {
      "position": "forward",
      "dischargeRate": 5,
      "capacityPerSide": [
        15,
        15,
        10
      ]
    },
    {
      "position": "middle",
      "dischargeRate": 20,
      "capacityPerSide": [
        45,
        30,
        25,
        15,
        15,
        10
      ]
    },
    {
      "position": "aft",
      "dischargeRate": 10,
      "capacityPerSide": [
        30,
        25,
        20,
        15,
        15
      ]
    }
  ],
  "source": {
    "publication": "Agents of Gaming, Wars of the Ancients",
    "revision": "Version 1: 2E/WA",
    "archiveMember": "Shadows/Wars of the Ancients/shadow battlecruiser.pdf",
    "page": 1,
    "sha256": "da3fd6e96157a08b18e1712ca15e34c6d7a2ab40b88ea9306355842896f1e4aa"
  },
  "selectable": false,
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false,
    "blockedBy": [
      "Physical track mapping, exact arcs and editable SCS",
      "Stage 6 weapon promotion and integrated acceptance"
    ]
  }
});
