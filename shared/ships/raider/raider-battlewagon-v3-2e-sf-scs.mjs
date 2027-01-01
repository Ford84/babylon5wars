// Compact installations in the migrated sheet coordinate system.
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
          274.3125,
          250.0
        ],
        "size": [
          5.0625,
          5.0625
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
          262.5,
          359.6875
        ],
        "size": [
          5.0625,
          5.0625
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
          296.25,
          408.625
        ],
        "size": [
          5.0625,
          5.0625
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
          243.969,
          413.15575
        ],
        "size": [
          5.0625,
          5.0625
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
          281.0625,
          439.0
        ],
        "size": [
          5.0625,
          5.0625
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
          174.75,
          477.8125
        ],
        "size": [
          5.0625,
          5.0625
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
          389.0625,
          477.8125
        ],
        "size": [
          5.0625,
          5.0625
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
          124.125,
          478.5625
        ],
        "size": [
          5.0625,
          5.0625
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
          451.5,
          481.9375
        ],
        "size": [
          5.0625,
          5.0625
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
          313.125,
          488.875
        ],
        "size": [
          5.0625,
          5.0625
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
          259.125,
          490.5625
        ],
        "size": [
          5.0625,
          5.0625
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
          269.25,
          525.0625
        ],
        "size": [
          5.0625,
          5.0625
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
          257.4375,
          569.3125
        ],
        "size": [
          5.0625,
          5.0625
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
          313.125,
          574.0
        ],
        "size": [
          5.0625,
          5.0625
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
          252.375,
          622.9375
        ],
        "size": [
          5.0625,
          5.0625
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
          224.4375,
          663.4375
        ],
        "size": [
          5.0625,
          5.0625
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
          263.25,
          663.4375
        ],
        "size": [
          5.0625,
          5.0625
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
          303.0,
          663.4375
        ],
        "size": [
          5.0625,
          5.0625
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
          341.8125,
          663.4375
        ],
        "size": [
          5.0625,
          5.0625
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
          287.8125,
          319.1875
        ],
        "size": [
          5.0625,
          5.0625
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
            238.875,
            304.00075,
            243.9375,
            309.06325
          ],
          [
            236.4375,
            309.06325,
            241.5,
            314.12575
          ],
          [
            241.5,
            309.06325,
            246.5625,
            314.12575
          ],
          [
            233.8125,
            314.12575,
            238.875,
            319.18825
          ],
          [
            238.875,
            314.12575,
            243.9375,
            319.18825
          ],
          [
            243.9375,
            314.12575,
            249.0,
            319.18825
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
            341.8125,
            304.00075,
            346.875,
            309.06325
          ],
          [
            339.375,
            309.06325,
            344.4375,
            314.12575
          ],
          [
            344.4375,
            309.06325,
            349.5,
            314.12575
          ],
          [
            336.75,
            314.12575,
            341.8125,
            319.18825
          ],
          [
            341.8125,
            314.12575,
            346.875,
            319.18825
          ],
          [
            346.875,
            314.12575,
            351.9375,
            319.18825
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
          203.4375,
          352.9375
        ],
        "size": [
          5.0625,
          5.0625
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
          238.5,
          366.4375
        ],
        "size": [
          5.0625,
          5.0625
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
          343.5,
          366.4375
        ],
        "size": [
          5.0625,
          5.0625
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
          377.25,
          352.9375
        ],
        "size": [
          5.0625,
          5.0625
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
          173.0625,
          446.9935
        ],
        "size": [
          5.0625,
          5.0625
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
          387.375,
          446.9935
        ],
        "size": [
          5.0625,
          5.0625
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
          173.0625,
          563.431
        ],
        "size": [
          5.0625,
          5.0625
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
          392.71875,
          561.7435
        ],
        "size": [
          5.0625,
          5.0625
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
          188.25,
          655.0
        ],
        "size": [
          5.0625,
          5.0625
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
          379.78125,
          654.15625
        ],
        "size": [
          5.0625,
          5.0625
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
