// Compact source-coordinate systems, expanded for the reviewed hull record.
export default {
  "sections": [
    "forward",
    "port",
    "starboard",
    "aft",
    "primary"
  ],
  "compactSystems": [
    {
      "id": "retro_thrust",
      "typeId": "thruster",
      "section": "forward",
      "armour": 4,
      "grid": {
        "rows": [
          7,
          7,
          7,
          7
        ],
        "origin": [
          285.75,
          190
        ]
      },
      "properties": {
        "verified": true,
        "iconValue": 6
      }
    },
    {
      "id": "forward_structure",
      "typeId": "structure",
      "section": "forward",
      "armour": 4,
      "grid": {
        "rows": [
          12,
          12,
          12,
          12
        ],
        "origin": [
          270,
          336.25
        ]
      },
      "properties": {
        "verified": true
      }
    },
    {
      "id": "cargo",
      "typeId": "cargo",
      "section": "primary",
      "armour": 4,
      "grid": {
        "rows": [
          6,
          6,
          6
        ],
        "origin": [
          315,
          401.5
        ]
      },
      "properties": {
        "verified": true,
        "iconValue": 6,
        "transferRate": 6
      }
    },
    {
      "id": "sensors",
      "typeId": "sensor",
      "section": "primary",
      "armour": 5,
      "grid": {
        "rows": [
          4,
          4,
          4,
          4
        ],
        "origin": [
          245.292,
          407.541
        ]
      },
      "properties": {
        "verified": true,
        "powerRequired": 4,
        "iconValue": 6,
        "sensorStrength": 6
      }
    },
    {
      "id": "hangar",
      "typeId": "hangar",
      "section": "primary",
      "armour": 4,
      "grid": {
        "rows": [
          4,
          4,
          4,
          4,
          4,
          4,
          2
        ],
        "origin": [
          294.75,
          442
        ]
      },
      "properties": {
        "verified": true,
        "iconValue": 12
      }
    },
    {
      "id": "port_structure",
      "typeId": "structure",
      "section": "port",
      "armour": 4,
      "grid": {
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
          4,
          4,
          4
        ],
        "origin": [
          153,
          493.75
        ]
      },
      "properties": {
        "verified": true
      }
    },
    {
      "id": "starboard_structure",
      "typeId": "structure",
      "section": "starboard",
      "armour": 4,
      "grid": {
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
          4,
          4,
          4
        ],
        "origin": [
          438.75,
          493.75
        ]
      },
      "properties": {
        "verified": true
      }
    },
    {
      "id": "port_thrust",
      "typeId": "thruster",
      "section": "port",
      "armour": 3,
      "grid": {
        "rows": [
          3,
          3,
          3,
          3,
          3
        ],
        "origin": [
          85.5,
          494.75
        ]
      },
      "properties": {
        "verified": true,
        "iconValue": 5
      }
    },
    {
      "id": "starboard_thrust",
      "typeId": "thruster",
      "section": "starboard",
      "armour": 3,
      "grid": {
        "rows": [
          3,
          3,
          3,
          3,
          3
        ],
        "origin": [
          522,
          499.25
        ]
      },
      "properties": {
        "verified": true,
        "iconValue": 5
      }
    },
    {
      "id": "reactor",
      "typeId": "reactor",
      "section": "primary",
      "armour": 5,
      "grid": {
        "rows": [
          5,
          5,
          5,
          5,
          5
        ],
        "origin": [
          337.5,
          508.5
        ]
      },
      "properties": {
        "verified": true
      }
    },
    {
      "id": "command",
      "typeId": "command",
      "section": "primary",
      "armour": 5,
      "grid": {
        "rows": [
          2,
          4,
          4,
          2
        ],
        "origin": [
          265.5,
          510.75
        ]
      },
      "properties": {
        "verified": true
      }
    },
    {
      "id": "primary_structure",
      "typeId": "structure",
      "section": "primary",
      "armour": 5,
      "grid": {
        "rows": [
          10,
          10,
          10,
          10,
          10
        ],
        "origin": [
          279,
          556.75
        ]
      },
      "properties": {
        "verified": true
      }
    },
    {
      "id": "engine",
      "typeId": "engine",
      "section": "primary",
      "armour": 5,
      "grid": {
        "rows": [
          3,
          5,
          5,
          3
        ],
        "origin": [
          263.25,
          615.75
        ]
      },
      "properties": {
        "verified": true,
        "iconValue": 8
      }
    },
    {
      "id": "jump",
      "typeId": "jump-engine",
      "section": "primary",
      "armour": 5,
      "grid": {
        "rows": [
          5,
          5,
          5
        ],
        "origin": [
          337.5,
          622
        ]
      },
      "properties": {
        "verified": true,
        "powerRequired": 4
      }
    },
    {
      "id": "aft_structure",
      "typeId": "structure",
      "section": "aft",
      "armour": 4,
      "grid": {
        "rows": [
          16,
          16,
          16
        ],
        "origin": [
          256.5,
          687.25
        ]
      },
      "properties": {
        "verified": true
      }
    },
    {
      "id": "main_thrust_1",
      "typeId": "thruster",
      "section": "aft",
      "armour": 4,
      "grid": {
        "rows": [
          4,
          4
        ],
        "origin": [
          219.25,
          741.25
        ]
      },
      "properties": {
        "verified": true,
        "iconValue": 2
      }
    },
    {
      "id": "main_thrust_2",
      "typeId": "thruster",
      "section": "aft",
      "armour": 4,
      "grid": {
        "rows": [
          4,
          4
        ],
        "origin": [
          271,
          741.25
        ]
      },
      "properties": {
        "verified": true,
        "iconValue": 2
      }
    },
    {
      "id": "main_thrust_3",
      "typeId": "thruster",
      "section": "aft",
      "armour": 4,
      "grid": {
        "rows": [
          4,
          4
        ],
        "origin": [
          324,
          741.25
        ]
      },
      "properties": {
        "verified": true,
        "iconValue": 2
      }
    },
    {
      "id": "main_thrust_4",
      "typeId": "thruster",
      "section": "aft",
      "armour": 4,
      "grid": {
        "rows": [
          4,
          4
        ],
        "origin": [
          375.75,
          741.25
        ]
      },
      "properties": {
        "verified": true,
        "iconValue": 2
      }
    },
    {
      "id": "w_01",
      "typeId": "weapon:medium-laser-cannon",
      "section": "forward",
      "armour": 3,
      "grid": {
        "rows": [
          2,
          2,
          2
        ],
        "origin": [
          303.75,
          282.25
        ]
      },
      "properties": {
        "verified": true,
        "weaponCardId": "medium-laser-cannon",
        "mountNumber": 1
      }
    },
    {
      "id": "w_02",
      "typeId": "weapon:medium-pulse-cannon",
      "section": "forward",
      "armour": 3,
      "grid": {
        "rows": [
          1,
          2,
          3
        ],
        "rects": [
          [
            238.5,
            262.001,
            245.25,
            268.751
          ],
          [
            235.25,
            268.751,
            242,
            275.501
          ],
          [
            242,
            268.751,
            248.75,
            275.501
          ],
          [
            231.75,
            275.501,
            238.5,
            282.251
          ],
          [
            238.5,
            275.501,
            245.25,
            282.251
          ],
          [
            245.25,
            275.501,
            252,
            282.251
          ]
        ]
      },
      "properties": {
        "verified": true,
        "weaponCardId": "medium-pulse-cannon",
        "mountNumber": 2
      }
    },
    {
      "id": "w_03",
      "typeId": "weapon:medium-pulse-cannon",
      "section": "forward",
      "armour": 3,
      "grid": {
        "rows": [
          1,
          2,
          3
        ],
        "rects": [
          [
            375.75,
            262.001,
            382.5,
            268.751
          ],
          [
            372.5,
            268.751,
            379.25,
            275.501
          ],
          [
            379.25,
            268.751,
            386,
            275.501
          ],
          [
            369,
            275.501,
            375.75,
            282.251
          ],
          [
            375.75,
            275.501,
            382.5,
            282.251
          ],
          [
            382.5,
            275.501,
            389.25,
            282.251
          ]
        ]
      },
      "properties": {
        "verified": true,
        "weaponCardId": "medium-pulse-cannon",
        "mountNumber": 3
      }
    },
    {
      "id": "w_04",
      "typeId": "weapon:standard-particle-beam",
      "section": "forward",
      "armour": 2,
      "grid": {
        "rows": [
          1,
          1,
          1,
          1
        ],
        "origin": [
          191.25,
          327.25
        ]
      },
      "properties": {
        "verified": true,
        "weaponCardId": "standard-particle-beam",
        "mountNumber": 4
      }
    },
    {
      "id": "w_05",
      "typeId": "weapon:standard-particle-beam",
      "section": "forward",
      "armour": 2,
      "grid": {
        "rows": [
          1,
          1,
          1,
          1
        ],
        "origin": [
          238,
          345.25
        ]
      },
      "properties": {
        "verified": true,
        "weaponCardId": "standard-particle-beam",
        "mountNumber": 5
      }
    },
    {
      "id": "w_06",
      "typeId": "weapon:standard-particle-beam",
      "section": "forward",
      "armour": 2,
      "grid": {
        "rows": [
          1,
          1,
          1,
          1
        ],
        "origin": [
          378,
          345.25
        ]
      },
      "properties": {
        "verified": true,
        "weaponCardId": "standard-particle-beam",
        "mountNumber": 6
      }
    },
    {
      "id": "w_07",
      "typeId": "weapon:standard-particle-beam",
      "section": "forward",
      "armour": 2,
      "grid": {
        "rows": [
          1,
          1,
          1,
          1
        ],
        "origin": [
          423,
          327.25
        ]
      },
      "properties": {
        "verified": true,
        "weaponCardId": "standard-particle-beam",
        "mountNumber": 7
      }
    },
    {
      "id": "w_08",
      "typeId": "weapon:standard-particle-beam",
      "section": "port",
      "armour": 2,
      "grid": {
        "rows": [
          4
        ],
        "origin": [
          150.75,
          452.658
        ]
      },
      "properties": {
        "verified": true,
        "weaponCardId": "standard-particle-beam",
        "mountNumber": 8
      }
    },
    {
      "id": "w_09",
      "typeId": "weapon:standard-particle-beam",
      "section": "starboard",
      "armour": 2,
      "grid": {
        "rows": [
          4
        ],
        "origin": [
          436.5,
          452.658
        ]
      },
      "properties": {
        "verified": true,
        "weaponCardId": "standard-particle-beam",
        "mountNumber": 9
      }
    },
    {
      "id": "w_10",
      "typeId": "weapon:standard-particle-beam",
      "section": "port",
      "armour": 2,
      "grid": {
        "rows": [
          4
        ],
        "origin": [
          150.75,
          607.908
        ]
      },
      "properties": {
        "verified": true,
        "weaponCardId": "standard-particle-beam",
        "mountNumber": 10
      }
    },
    {
      "id": "w_11",
      "typeId": "weapon:standard-particle-beam",
      "section": "starboard",
      "armour": 2,
      "grid": {
        "rows": [
          4
        ],
        "origin": [
          443.625,
          605.658
        ]
      },
      "properties": {
        "verified": true,
        "weaponCardId": "standard-particle-beam",
        "mountNumber": 11
      }
    },
    {
      "id": "w_12",
      "typeId": "weapon:twin-array",
      "section": "aft",
      "armour": 2,
      "grid": {
        "rows": [
          3,
          3
        ],
        "origin": [
          171,
          730
        ]
      },
      "properties": {
        "verified": true,
        "weaponCardId": "twin-array",
        "mountNumber": 12
      }
    },
    {
      "id": "w_13",
      "typeId": "weapon:twin-array",
      "section": "aft",
      "armour": 2,
      "grid": {
        "rows": [
          3,
          3
        ],
        "origin": [
          426.375,
          728.875
        ]
      },
      "properties": {
        "verified": true,
        "weaponCardId": "twin-array",
        "mountNumber": 13
      }
    }
  ]
};
