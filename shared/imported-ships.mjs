// Generated import records; Centurion and Covran enabled for user manual testing.
export const IMPORTED_SHIPS=Object.freeze([
  {
    "id": "centauri-centurion-v2-2e-sf",
    "name": "Centurion Attack Cruiser",
    "faction": "Centauri Republic",
    "class": "capital",
    "dataRevision": 1,
    "source": {
      "publication": "Centauri Centurion Attack Cruiser SCS — Ships of the Fleet",
      "revision": "Version 2: 2E/SF",
      "page": 1,
      "archiveMember": "Ships of the Fleet/centauri centurion attack cruiser.pdf",
      "sha256": "3aae5b04e5d1ac998306cb200aa033c154a45d8064c4b46ac89f8bbe9d93f783"
    },
    "serviceYear": 2202,
    "combatPoints": 725,
    "rammingFactor": 250,
    "jumpDelay": 16,
    "initiativeBonus": 2,
    "extraPower": 0,
    "sensorStrength": 12,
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
      2,
      2
    ],
    "turnCost": [
      1,
      2,
      2,
      3,
      4,
      4,
      5,
      6,
      6,
      7,
      8,
      8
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
    "turnCostDivisor": 1.5,
    "turnDelayDivisor": 2,
    "defence": {
      "forward": 15,
      "aft": 15,
      "port": 17,
      "starboard": 17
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
    "weapons": [
      {
        "id": "battle-laser",
        "name": "Battle Laser",
        "class": "Laser",
        "powerRequired": 6,
        "modes": [
          "Raking",
          "Piercing"
        ],
        "damage": "4d10+12",
        "rangePenaltyPerHex": -1,
        "rangeHexesPerStep": 4,
        "fireControl": [
          4,
          3,
          -3
        ],
        "intercept": null,
        "armingTurns": 3,
        "firingOptions": [
          {
            "turns": 3,
            "shots": 1,
            "damageDice": {
              "count": 4,
              "sides": 10,
              "bonus": 12,
              "perHex": 0
            }
          }
        ],
        "behaviour": {
          "armourMode": "normal",
          "rakingVolleySize": 10
        },
        "mounts": 3
      },
      {
        "id": "matter-cannon",
        "name": "Matter Cannon",
        "class": "Matter",
        "damage": "2d10+2",
        "rangePenaltyPerHex": -1,
        "rangeHexesPerStep": 2,
        "fireControl": [
          3,
          3,
          -2
        ],
        "powerRequired": 4,
        "armingTurns": 2,
        "intercept": null,
        "modes": [
          "Standard"
        ],
        "firingOptions": [
          {
            "turns": 2,
            "shots": 1,
            "damageDice": {
              "count": 2,
              "sides": 10,
              "bonus": 2,
              "perHex": 0
            }
          }
        ],
        "behaviour": {
          "armourMode": "ignore"
        },
        "mounts": 2
      },
      {
        "id": "twin-array",
        "name": "Twin Array",
        "class": "Particle",
        "modes": [
          "Standard"
        ],
        "powerRequired": 2,
        "maximumRange": null,
        "rangePenaltyPerHex": -2,
        "damageRangePenaltyPerHex": 0,
        "damage": "1d10+4",
        "damageDice": {
          "count": 1,
          "sides": 10,
          "bonus": 4,
          "perHex": 0
        },
        "rangePenalty": "-2 per hex",
        "fireControl": [
          4,
          5,
          6
        ],
        "intercept": -2,
        "rateOfFire": "2 per turn",
        "firingOptions": [
          {
            "shots": 2,
            "turns": 1,
            "damageDice": {
              "count": 1,
              "sides": 10,
              "bonus": 4,
              "perHex": 0
            }
          }
        ],
        "behaviour": {
          "armourMode": "normal"
        },
        "mounts": 4
      }
    ],
    "weaponMounts": [
      {
        "id": "laser_1",
        "mountNumber": 1,
        "weaponId": "battle-laser",
        "section": "forward",
        "armour": 4,
        "damageBoxes": 6,
        "arc": {
          "verified": true,
          "start": 300,
          "end": 60,
          "coverageDegrees": 120,
          "orientation": "forward",
          "source": "Official Centurion v2 numbered firing arc; vector wedge checked"
        }
      },
      {
        "id": "laser_2",
        "mountNumber": 2,
        "weaponId": "battle-laser",
        "section": "port",
        "armour": 4,
        "damageBoxes": 6,
        "arc": {
          "verified": true,
          "start": 240,
          "end": 0,
          "coverageDegrees": 120,
          "orientation": "forward",
          "source": "Official Centurion v2 numbered firing arc; vector wedge checked"
        }
      },
      {
        "id": "laser_3",
        "mountNumber": 3,
        "weaponId": "battle-laser",
        "section": "starboard",
        "armour": 4,
        "damageBoxes": 6,
        "arc": {
          "verified": true,
          "start": 0,
          "end": 120,
          "coverageDegrees": 120,
          "orientation": "forward",
          "source": "Official Centurion v2 numbered firing arc; vector wedge checked"
        }
      },
      {
        "id": "matter_4",
        "mountNumber": 4,
        "weaponId": "matter-cannon",
        "section": "port",
        "armour": 4,
        "damageBoxes": 7,
        "arc": {
          "verified": true,
          "start": 240,
          "end": 0,
          "coverageDegrees": 120,
          "orientation": "forward",
          "source": "Official Centurion v2 numbered firing arc; vector wedge checked"
        }
      },
      {
        "id": "matter_5",
        "mountNumber": 5,
        "weaponId": "matter-cannon",
        "section": "starboard",
        "armour": 4,
        "damageBoxes": 7,
        "arc": {
          "verified": true,
          "start": 0,
          "end": 120,
          "coverageDegrees": 120,
          "orientation": "forward",
          "source": "Official Centurion v2 numbered firing arc; vector wedge checked"
        }
      },
      {
        "id": "twin_6",
        "mountNumber": 6,
        "weaponId": "twin-array",
        "section": "forward",
        "armour": 3,
        "damageBoxes": 6,
        "arc": {
          "verified": true,
          "start": 180,
          "end": 60,
          "coverageDegrees": 240,
          "orientation": "forward",
          "source": "Official Centurion v2 numbered firing arc; vector wedge checked"
        }
      },
      {
        "id": "twin_7",
        "mountNumber": 7,
        "weaponId": "twin-array",
        "section": "forward",
        "armour": 3,
        "damageBoxes": 6,
        "arc": {
          "verified": true,
          "start": 180,
          "end": 60,
          "coverageDegrees": 240,
          "orientation": "forward",
          "source": "Official Centurion v2 numbered firing arc; vector wedge checked"
        }
      },
      {
        "id": "twin_8",
        "mountNumber": 8,
        "weaponId": "twin-array",
        "section": "forward",
        "armour": 3,
        "damageBoxes": 6,
        "arc": {
          "verified": true,
          "start": 300,
          "end": 180,
          "coverageDegrees": 240,
          "orientation": "forward",
          "source": "Official Centurion v2 numbered firing arc; vector wedge checked"
        }
      },
      {
        "id": "twin_9",
        "mountNumber": 9,
        "weaponId": "twin-array",
        "section": "forward",
        "armour": 3,
        "damageBoxes": 6,
        "arc": {
          "verified": true,
          "start": 300,
          "end": 180,
          "coverageDegrees": 240,
          "orientation": "forward",
          "source": "Official Centurion v2 numbered firing arc; vector wedge checked"
        }
      }
    ],
    "scs": {
      "systems": [
        {
          "id": "laser_1",
          "kind": "weapon",
          "section": "forward",
          "armour": 4,
          "verified": true,
          "boxes": 6,
          "rows": [
            1,
            2,
            3
          ],
          "damageBoxes": [
            {
              "id": "laser_1:1",
              "rect": [
                308.25,
                203.5,
                315,
                210.25
              ]
            },
            {
              "id": "laser_1:2",
              "rect": [
                305,
                210.25,
                311.75,
                217
              ]
            },
            {
              "id": "laser_1:3",
              "rect": [
                311.75,
                210.25,
                318.5,
                217
              ]
            },
            {
              "id": "laser_1:4",
              "rect": [
                301.5,
                217,
                308.25,
                223.75
              ]
            },
            {
              "id": "laser_1:5",
              "rect": [
                308.25,
                217,
                315,
                223.75
              ]
            },
            {
              "id": "laser_1:6",
              "rect": [
                315,
                217,
                321.75,
                223.75
              ]
            }
          ],
          "weaponCardId": "battle-laser",
          "mountNumber": 1,
          "displayName": "Battle Laser · Mount 1"
        },
        {
          "id": "forward_port_thrust",
          "kind": "thruster",
          "section": "forward",
          "armour": 6,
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
                261,
                250.75,
                267.75,
                257.5
              ]
            },
            {
              "id": "forward_port_thrust:2",
              "rect": [
                267.75,
                250.75,
                274.5,
                257.5
              ]
            },
            {
              "id": "forward_port_thrust:3",
              "rect": [
                274.5,
                250.75,
                281.25,
                257.5
              ]
            },
            {
              "id": "forward_port_thrust:4",
              "rect": [
                281.25,
                250.75,
                288,
                257.5
              ]
            },
            {
              "id": "forward_port_thrust:5",
              "rect": [
                288,
                250.75,
                294.75,
                257.5
              ]
            },
            {
              "id": "forward_port_thrust:6",
              "rect": [
                261,
                257.5,
                267.75,
                264.25
              ]
            },
            {
              "id": "forward_port_thrust:7",
              "rect": [
                267.75,
                257.5,
                274.5,
                264.25
              ]
            },
            {
              "id": "forward_port_thrust:8",
              "rect": [
                274.5,
                257.5,
                281.25,
                264.25
              ]
            },
            {
              "id": "forward_port_thrust:9",
              "rect": [
                281.25,
                257.5,
                288,
                264.25
              ]
            },
            {
              "id": "forward_port_thrust:10",
              "rect": [
                288,
                257.5,
                294.75,
                264.25
              ]
            }
          ],
          "iconValue": 3
        },
        {
          "id": "forward_starboard_thrust",
          "kind": "thruster",
          "section": "forward",
          "armour": 6,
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
                326.25,
                250.75,
                333,
                257.5
              ]
            },
            {
              "id": "forward_starboard_thrust:2",
              "rect": [
                333,
                250.75,
                339.75,
                257.5
              ]
            },
            {
              "id": "forward_starboard_thrust:3",
              "rect": [
                339.75,
                250.75,
                346.5,
                257.5
              ]
            },
            {
              "id": "forward_starboard_thrust:4",
              "rect": [
                346.5,
                250.75,
                353.25,
                257.5
              ]
            },
            {
              "id": "forward_starboard_thrust:5",
              "rect": [
                353.25,
                250.75,
                360,
                257.5
              ]
            },
            {
              "id": "forward_starboard_thrust:6",
              "rect": [
                326.25,
                257.5,
                333,
                264.25
              ]
            },
            {
              "id": "forward_starboard_thrust:7",
              "rect": [
                333,
                257.5,
                339.75,
                264.25
              ]
            },
            {
              "id": "forward_starboard_thrust:8",
              "rect": [
                339.75,
                257.5,
                346.5,
                264.25
              ]
            },
            {
              "id": "forward_starboard_thrust:9",
              "rect": [
                346.5,
                257.5,
                353.25,
                264.25
              ]
            },
            {
              "id": "forward_starboard_thrust:10",
              "rect": [
                353.25,
                257.5,
                360,
                264.25
              ]
            }
          ],
          "iconValue": 3
        },
        {
          "id": "forward_structure",
          "kind": "structure",
          "section": "forward",
          "armour": 6,
          "verified": true,
          "boxes": 44,
          "rows": [
            4,
            6,
            6,
            6,
            6,
            6,
            6,
            4
          ],
          "damageBoxes": [
            {
              "id": "forward_structure:1",
              "rect": [
                297,
                298,
                303.75,
                304.75
              ]
            },
            {
              "id": "forward_structure:2",
              "rect": [
                303.75,
                298,
                310.5,
                304.75
              ]
            },
            {
              "id": "forward_structure:3",
              "rect": [
                310.5,
                298,
                317.25,
                304.75
              ]
            },
            {
              "id": "forward_structure:4",
              "rect": [
                317.25,
                298,
                324,
                304.75
              ]
            },
            {
              "id": "forward_structure:5",
              "rect": [
                290.25,
                304.75,
                297,
                311.5
              ]
            },
            {
              "id": "forward_structure:6",
              "rect": [
                297,
                304.75,
                303.75,
                311.5
              ]
            },
            {
              "id": "forward_structure:7",
              "rect": [
                303.75,
                304.75,
                310.5,
                311.5
              ]
            },
            {
              "id": "forward_structure:8",
              "rect": [
                310.5,
                304.75,
                317.25,
                311.5
              ]
            },
            {
              "id": "forward_structure:9",
              "rect": [
                317.25,
                304.75,
                324,
                311.5
              ]
            },
            {
              "id": "forward_structure:10",
              "rect": [
                324,
                304.75,
                330.75,
                311.5
              ]
            },
            {
              "id": "forward_structure:11",
              "rect": [
                290.25,
                311.5,
                297,
                318.25
              ]
            },
            {
              "id": "forward_structure:12",
              "rect": [
                297,
                311.5,
                303.75,
                318.25
              ]
            },
            {
              "id": "forward_structure:13",
              "rect": [
                303.75,
                311.5,
                310.5,
                318.25
              ]
            },
            {
              "id": "forward_structure:14",
              "rect": [
                310.5,
                311.5,
                317.25,
                318.25
              ]
            },
            {
              "id": "forward_structure:15",
              "rect": [
                317.25,
                311.5,
                324,
                318.25
              ]
            },
            {
              "id": "forward_structure:16",
              "rect": [
                324,
                311.5,
                330.75,
                318.25
              ]
            },
            {
              "id": "forward_structure:17",
              "rect": [
                290.25,
                318.25,
                297,
                325
              ]
            },
            {
              "id": "forward_structure:18",
              "rect": [
                297,
                318.25,
                303.75,
                325
              ]
            },
            {
              "id": "forward_structure:19",
              "rect": [
                303.75,
                318.25,
                310.5,
                325
              ]
            },
            {
              "id": "forward_structure:20",
              "rect": [
                310.5,
                318.25,
                317.25,
                325
              ]
            },
            {
              "id": "forward_structure:21",
              "rect": [
                317.25,
                318.25,
                324,
                325
              ]
            },
            {
              "id": "forward_structure:22",
              "rect": [
                324,
                318.25,
                330.75,
                325
              ]
            },
            {
              "id": "forward_structure:23",
              "rect": [
                290.25,
                325,
                297,
                331.75
              ]
            },
            {
              "id": "forward_structure:24",
              "rect": [
                297,
                325,
                303.75,
                331.75
              ]
            },
            {
              "id": "forward_structure:25",
              "rect": [
                303.75,
                325,
                310.5,
                331.75
              ]
            },
            {
              "id": "forward_structure:26",
              "rect": [
                310.5,
                325,
                317.25,
                331.75
              ]
            },
            {
              "id": "forward_structure:27",
              "rect": [
                317.25,
                325,
                324,
                331.75
              ]
            },
            {
              "id": "forward_structure:28",
              "rect": [
                324,
                325,
                330.75,
                331.75
              ]
            },
            {
              "id": "forward_structure:29",
              "rect": [
                290.25,
                331.75,
                297,
                338.5
              ]
            },
            {
              "id": "forward_structure:30",
              "rect": [
                297,
                331.75,
                303.75,
                338.5
              ]
            },
            {
              "id": "forward_structure:31",
              "rect": [
                303.75,
                331.75,
                310.5,
                338.5
              ]
            },
            {
              "id": "forward_structure:32",
              "rect": [
                310.5,
                331.75,
                317.25,
                338.5
              ]
            },
            {
              "id": "forward_structure:33",
              "rect": [
                317.25,
                331.75,
                324,
                338.5
              ]
            },
            {
              "id": "forward_structure:34",
              "rect": [
                324,
                331.75,
                330.75,
                338.5
              ]
            },
            {
              "id": "forward_structure:35",
              "rect": [
                290.25,
                338.5,
                297,
                345.25
              ]
            },
            {
              "id": "forward_structure:36",
              "rect": [
                297,
                338.5,
                303.75,
                345.25
              ]
            },
            {
              "id": "forward_structure:37",
              "rect": [
                303.75,
                338.5,
                310.5,
                345.25
              ]
            },
            {
              "id": "forward_structure:38",
              "rect": [
                310.5,
                338.5,
                317.25,
                345.25
              ]
            },
            {
              "id": "forward_structure:39",
              "rect": [
                317.25,
                338.5,
                324,
                345.25
              ]
            },
            {
              "id": "forward_structure:40",
              "rect": [
                324,
                338.5,
                330.75,
                345.25
              ]
            },
            {
              "id": "forward_structure:41",
              "rect": [
                297,
                345.25,
                303.75,
                352
              ]
            },
            {
              "id": "forward_structure:42",
              "rect": [
                303.75,
                345.25,
                310.5,
                352
              ]
            },
            {
              "id": "forward_structure:43",
              "rect": [
                310.5,
                345.25,
                317.25,
                352
              ]
            },
            {
              "id": "forward_structure:44",
              "rect": [
                317.25,
                345.25,
                324,
                352
              ]
            }
          ]
        },
        {
          "id": "twin_6",
          "kind": "weapon",
          "section": "forward",
          "armour": 3,
          "verified": true,
          "boxes": 6,
          "rows": [
            3,
            3
          ],
          "damageBoxes": [
            {
              "id": "twin_6:1",
              "rect": [
                139.5,
                343,
                146.25,
                349.75
              ]
            },
            {
              "id": "twin_6:2",
              "rect": [
                146.25,
                343,
                153,
                349.75
              ]
            },
            {
              "id": "twin_6:3",
              "rect": [
                153,
                343,
                159.75,
                349.75
              ]
            },
            {
              "id": "twin_6:4",
              "rect": [
                139.5,
                349.75,
                146.25,
                356.5
              ]
            },
            {
              "id": "twin_6:5",
              "rect": [
                146.25,
                349.75,
                153,
                356.5
              ]
            },
            {
              "id": "twin_6:6",
              "rect": [
                153,
                349.75,
                159.75,
                356.5
              ]
            }
          ],
          "weaponCardId": "twin-array",
          "mountNumber": 6,
          "displayName": "Twin Array · Mount 6"
        },
        {
          "id": "twin_7",
          "kind": "weapon",
          "section": "forward",
          "armour": 3,
          "verified": true,
          "boxes": 6,
          "rows": [
            3,
            3
          ],
          "damageBoxes": [
            {
              "id": "twin_7:1",
              "rect": [
                173.75,
                342.5,
                180.5,
                349.25
              ]
            },
            {
              "id": "twin_7:2",
              "rect": [
                180.5,
                342.5,
                187.25,
                349.25
              ]
            },
            {
              "id": "twin_7:3",
              "rect": [
                187.25,
                342.5,
                194,
                349.25
              ]
            },
            {
              "id": "twin_7:4",
              "rect": [
                173.75,
                349.25,
                180.5,
                356
              ]
            },
            {
              "id": "twin_7:5",
              "rect": [
                180.5,
                349.25,
                187.25,
                356
              ]
            },
            {
              "id": "twin_7:6",
              "rect": [
                187.25,
                349.25,
                194,
                356
              ]
            }
          ],
          "weaponCardId": "twin-array",
          "mountNumber": 7,
          "displayName": "Twin Array · Mount 7"
        },
        {
          "id": "twin_8",
          "kind": "weapon",
          "section": "forward",
          "armour": 3,
          "verified": true,
          "boxes": 6,
          "rows": [
            3,
            3
          ],
          "damageBoxes": [
            {
              "id": "twin_8:1",
              "rect": [
                425.25,
                343,
                432,
                349.75
              ]
            },
            {
              "id": "twin_8:2",
              "rect": [
                432,
                343,
                438.75,
                349.75
              ]
            },
            {
              "id": "twin_8:3",
              "rect": [
                438.75,
                343,
                445.5,
                349.75
              ]
            },
            {
              "id": "twin_8:4",
              "rect": [
                425.25,
                349.75,
                432,
                356.5
              ]
            },
            {
              "id": "twin_8:5",
              "rect": [
                432,
                349.75,
                438.75,
                356.5
              ]
            },
            {
              "id": "twin_8:6",
              "rect": [
                438.75,
                349.75,
                445.5,
                356.5
              ]
            }
          ],
          "weaponCardId": "twin-array",
          "mountNumber": 8,
          "displayName": "Twin Array · Mount 8"
        },
        {
          "id": "twin_9",
          "kind": "weapon",
          "section": "forward",
          "armour": 3,
          "verified": true,
          "boxes": 6,
          "rows": [
            3,
            3
          ],
          "damageBoxes": [
            {
              "id": "twin_9:1",
              "rect": [
                459.5,
                342.5,
                466.25,
                349.25
              ]
            },
            {
              "id": "twin_9:2",
              "rect": [
                466.25,
                342.5,
                473,
                349.25
              ]
            },
            {
              "id": "twin_9:3",
              "rect": [
                473,
                342.5,
                479.75,
                349.25
              ]
            },
            {
              "id": "twin_9:4",
              "rect": [
                459.5,
                349.25,
                466.25,
                356
              ]
            },
            {
              "id": "twin_9:5",
              "rect": [
                466.25,
                349.25,
                473,
                356
              ]
            },
            {
              "id": "twin_9:6",
              "rect": [
                473,
                349.25,
                479.75,
                356
              ]
            }
          ],
          "weaponCardId": "twin-array",
          "mountNumber": 9,
          "displayName": "Twin Array · Mount 9"
        },
        {
          "id": "primary_structure",
          "kind": "structure",
          "section": "primary",
          "armour": 7,
          "verified": true,
          "boxes": 44,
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
            4
          ],
          "damageBoxes": [
            {
              "id": "primary_structure:1",
              "rect": [
                297,
                399.25,
                303.75,
                406
              ]
            },
            {
              "id": "primary_structure:2",
              "rect": [
                303.75,
                399.25,
                310.5,
                406
              ]
            },
            {
              "id": "primary_structure:3",
              "rect": [
                310.5,
                399.25,
                317.25,
                406
              ]
            },
            {
              "id": "primary_structure:4",
              "rect": [
                317.25,
                399.25,
                324,
                406
              ]
            },
            {
              "id": "primary_structure:5",
              "rect": [
                297,
                406,
                303.75,
                412.75
              ]
            },
            {
              "id": "primary_structure:6",
              "rect": [
                303.75,
                406,
                310.5,
                412.75
              ]
            },
            {
              "id": "primary_structure:7",
              "rect": [
                310.5,
                406,
                317.25,
                412.75
              ]
            },
            {
              "id": "primary_structure:8",
              "rect": [
                317.25,
                406,
                324,
                412.75
              ]
            },
            {
              "id": "primary_structure:9",
              "rect": [
                297,
                412.75,
                303.75,
                419.5
              ]
            },
            {
              "id": "primary_structure:10",
              "rect": [
                303.75,
                412.75,
                310.5,
                419.5
              ]
            },
            {
              "id": "primary_structure:11",
              "rect": [
                310.5,
                412.75,
                317.25,
                419.5
              ]
            },
            {
              "id": "primary_structure:12",
              "rect": [
                317.25,
                412.75,
                324,
                419.5
              ]
            },
            {
              "id": "primary_structure:13",
              "rect": [
                297,
                419.5,
                303.75,
                426.25
              ]
            },
            {
              "id": "primary_structure:14",
              "rect": [
                303.75,
                419.5,
                310.5,
                426.25
              ]
            },
            {
              "id": "primary_structure:15",
              "rect": [
                310.5,
                419.5,
                317.25,
                426.25
              ]
            },
            {
              "id": "primary_structure:16",
              "rect": [
                317.25,
                419.5,
                324,
                426.25
              ]
            },
            {
              "id": "primary_structure:17",
              "rect": [
                297,
                426.25,
                303.75,
                433
              ]
            },
            {
              "id": "primary_structure:18",
              "rect": [
                303.75,
                426.25,
                310.5,
                433
              ]
            },
            {
              "id": "primary_structure:19",
              "rect": [
                310.5,
                426.25,
                317.25,
                433
              ]
            },
            {
              "id": "primary_structure:20",
              "rect": [
                317.25,
                426.25,
                324,
                433
              ]
            },
            {
              "id": "primary_structure:21",
              "rect": [
                297,
                433,
                303.75,
                439.75
              ]
            },
            {
              "id": "primary_structure:22",
              "rect": [
                303.75,
                433,
                310.5,
                439.75
              ]
            },
            {
              "id": "primary_structure:23",
              "rect": [
                310.5,
                433,
                317.25,
                439.75
              ]
            },
            {
              "id": "primary_structure:24",
              "rect": [
                317.25,
                433,
                324,
                439.75
              ]
            },
            {
              "id": "primary_structure:25",
              "rect": [
                297,
                439.75,
                303.75,
                446.5
              ]
            },
            {
              "id": "primary_structure:26",
              "rect": [
                303.75,
                439.75,
                310.5,
                446.5
              ]
            },
            {
              "id": "primary_structure:27",
              "rect": [
                310.5,
                439.75,
                317.25,
                446.5
              ]
            },
            {
              "id": "primary_structure:28",
              "rect": [
                317.25,
                439.75,
                324,
                446.5
              ]
            },
            {
              "id": "primary_structure:29",
              "rect": [
                297,
                446.5,
                303.75,
                453.25
              ]
            },
            {
              "id": "primary_structure:30",
              "rect": [
                303.75,
                446.5,
                310.5,
                453.25
              ]
            },
            {
              "id": "primary_structure:31",
              "rect": [
                310.5,
                446.5,
                317.25,
                453.25
              ]
            },
            {
              "id": "primary_structure:32",
              "rect": [
                317.25,
                446.5,
                324,
                453.25
              ]
            },
            {
              "id": "primary_structure:33",
              "rect": [
                297,
                453.25,
                303.75,
                460
              ]
            },
            {
              "id": "primary_structure:34",
              "rect": [
                303.75,
                453.25,
                310.5,
                460
              ]
            },
            {
              "id": "primary_structure:35",
              "rect": [
                310.5,
                453.25,
                317.25,
                460
              ]
            },
            {
              "id": "primary_structure:36",
              "rect": [
                317.25,
                453.25,
                324,
                460
              ]
            },
            {
              "id": "primary_structure:37",
              "rect": [
                297,
                460,
                303.75,
                466.75
              ]
            },
            {
              "id": "primary_structure:38",
              "rect": [
                303.75,
                460,
                310.5,
                466.75
              ]
            },
            {
              "id": "primary_structure:39",
              "rect": [
                310.5,
                460,
                317.25,
                466.75
              ]
            },
            {
              "id": "primary_structure:40",
              "rect": [
                317.25,
                460,
                324,
                466.75
              ]
            },
            {
              "id": "primary_structure:41",
              "rect": [
                297,
                466.75,
                303.75,
                473.5
              ]
            },
            {
              "id": "primary_structure:42",
              "rect": [
                303.75,
                466.75,
                310.5,
                473.5
              ]
            },
            {
              "id": "primary_structure:43",
              "rect": [
                310.5,
                466.75,
                317.25,
                473.5
              ]
            },
            {
              "id": "primary_structure:44",
              "rect": [
                317.25,
                466.75,
                324,
                473.5
              ]
            }
          ]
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
                166.636,
                414,
                173.386,
                420.75
              ]
            },
            {
              "id": "port_thrust:2",
              "rect": [
                173.386,
                414,
                180.136,
                420.75
              ]
            },
            {
              "id": "port_thrust:3",
              "rect": [
                180,
                414,
                186.75,
                420.75
              ]
            },
            {
              "id": "port_thrust:4",
              "rect": [
                166.636,
                420.75,
                173.386,
                427.5
              ]
            },
            {
              "id": "port_thrust:5",
              "rect": [
                173.386,
                420.75,
                180.136,
                427.5
              ]
            },
            {
              "id": "port_thrust:6",
              "rect": [
                180.136,
                420.75,
                186.886,
                427.5
              ]
            },
            {
              "id": "port_thrust:7",
              "rect": [
                166.636,
                427.5,
                173.386,
                434.25
              ]
            },
            {
              "id": "port_thrust:8",
              "rect": [
                173.386,
                427.5,
                180.136,
                434.25
              ]
            },
            {
              "id": "port_thrust:9",
              "rect": [
                180.136,
                427.5,
                186.886,
                434.25
              ]
            },
            {
              "id": "port_thrust:10",
              "rect": [
                166.636,
                434.25,
                173.386,
                441
              ]
            },
            {
              "id": "port_thrust:11",
              "rect": [
                173.386,
                434.25,
                180.136,
                441
              ]
            },
            {
              "id": "port_thrust:12",
              "rect": [
                180.136,
                434.25,
                186.886,
                441
              ]
            },
            {
              "id": "port_thrust:13",
              "rect": [
                166.636,
                441,
                173.386,
                447.75
              ]
            },
            {
              "id": "port_thrust:14",
              "rect": [
                173.386,
                441,
                180.136,
                447.75
              ]
            },
            {
              "id": "port_thrust:15",
              "rect": [
                180,
                441,
                186.75,
                447.75
              ]
            }
          ],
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
                432,
                414.5,
                438.75,
                421.25
              ]
            },
            {
              "id": "starboard_thrust:2",
              "rect": [
                438.75,
                414.5,
                445.5,
                421.25
              ]
            },
            {
              "id": "starboard_thrust:3",
              "rect": [
                445.5,
                414.5,
                452.25,
                421.25
              ]
            },
            {
              "id": "starboard_thrust:4",
              "rect": [
                432,
                421.25,
                438.75,
                428
              ]
            },
            {
              "id": "starboard_thrust:5",
              "rect": [
                438.75,
                421.25,
                445.5,
                428
              ]
            },
            {
              "id": "starboard_thrust:6",
              "rect": [
                445.5,
                421.25,
                452.25,
                428
              ]
            },
            {
              "id": "starboard_thrust:7",
              "rect": [
                432,
                428,
                438.75,
                434.75
              ]
            },
            {
              "id": "starboard_thrust:8",
              "rect": [
                438.75,
                428,
                445.5,
                434.75
              ]
            },
            {
              "id": "starboard_thrust:9",
              "rect": [
                445.5,
                428,
                452.25,
                434.75
              ]
            },
            {
              "id": "starboard_thrust:10",
              "rect": [
                432,
                434.75,
                438.75,
                441.5
              ]
            },
            {
              "id": "starboard_thrust:11",
              "rect": [
                438.75,
                434.75,
                445.5,
                441.5
              ]
            },
            {
              "id": "starboard_thrust:12",
              "rect": [
                445.5,
                434.75,
                452.25,
                441.5
              ]
            },
            {
              "id": "starboard_thrust:13",
              "rect": [
                432,
                441.5,
                438.75,
                448.25
              ]
            },
            {
              "id": "starboard_thrust:14",
              "rect": [
                438.75,
                441.5,
                445.5,
                448.25
              ]
            },
            {
              "id": "starboard_thrust:15",
              "rect": [
                445.5,
                441.5,
                452.25,
                448.25
              ]
            }
          ],
          "iconValue": 5
        },
        {
          "id": "command",
          "kind": "command",
          "section": "primary",
          "armour": 7,
          "verified": true,
          "boxes": 18,
          "rows": [
            2,
            4,
            4,
            4,
            4
          ],
          "damageBoxes": [
            {
              "id": "command:1",
              "rect": [
                364.5,
                428.5,
                371.25,
                435.25
              ]
            },
            {
              "id": "command:2",
              "rect": [
                371.25,
                428.5,
                378,
                435.25
              ]
            },
            {
              "id": "command:3",
              "rect": [
                357.75,
                435.25,
                364.5,
                442
              ]
            },
            {
              "id": "command:4",
              "rect": [
                364.5,
                435.25,
                371.25,
                442
              ]
            },
            {
              "id": "command:5",
              "rect": [
                371.25,
                435.25,
                378,
                442
              ]
            },
            {
              "id": "command:6",
              "rect": [
                378,
                435.25,
                384.75,
                442
              ]
            },
            {
              "id": "command:7",
              "rect": [
                357.75,
                442,
                364.5,
                448.75
              ]
            },
            {
              "id": "command:8",
              "rect": [
                364.5,
                442,
                371.25,
                448.75
              ]
            },
            {
              "id": "command:9",
              "rect": [
                371.25,
                442,
                378,
                448.75
              ]
            },
            {
              "id": "command:10",
              "rect": [
                378,
                442,
                384.75,
                448.75
              ]
            },
            {
              "id": "command:11",
              "rect": [
                357.75,
                448.75,
                364.5,
                455.5
              ]
            },
            {
              "id": "command:12",
              "rect": [
                364.5,
                448.75,
                371.25,
                455.5
              ]
            },
            {
              "id": "command:13",
              "rect": [
                371.25,
                448.75,
                378,
                455.5
              ]
            },
            {
              "id": "command:14",
              "rect": [
                378,
                448.75,
                384.75,
                455.5
              ]
            },
            {
              "id": "command:15",
              "rect": [
                357.75,
                455.5,
                364.5,
                462.25
              ]
            },
            {
              "id": "command:16",
              "rect": [
                364.5,
                455.5,
                371.25,
                462.25
              ]
            },
            {
              "id": "command:17",
              "rect": [
                371.25,
                455.5,
                378,
                462.25
              ]
            },
            {
              "id": "command:18",
              "rect": [
                378,
                455.5,
                384.75,
                462.25
              ]
            }
          ]
        },
        {
          "id": "sensors",
          "kind": "sensor",
          "section": "primary",
          "armour": 6,
          "verified": true,
          "boxes": 20,
          "rows": [
            5,
            5,
            5,
            5
          ],
          "damageBoxes": [
            {
              "id": "sensors:1",
              "rect": [
                240.75,
                433,
                247.5,
                439.75
              ]
            },
            {
              "id": "sensors:2",
              "rect": [
                247.5,
                433,
                254.25,
                439.75
              ]
            },
            {
              "id": "sensors:3",
              "rect": [
                254.25,
                433,
                261,
                439.75
              ]
            },
            {
              "id": "sensors:4",
              "rect": [
                261,
                433,
                267.75,
                439.75
              ]
            },
            {
              "id": "sensors:5",
              "rect": [
                267.75,
                433,
                274.5,
                439.75
              ]
            },
            {
              "id": "sensors:6",
              "rect": [
                240.75,
                439.75,
                247.5,
                446.5
              ]
            },
            {
              "id": "sensors:7",
              "rect": [
                247.5,
                439.75,
                254.25,
                446.5
              ]
            },
            {
              "id": "sensors:8",
              "rect": [
                254.25,
                439.75,
                261,
                446.5
              ]
            },
            {
              "id": "sensors:9",
              "rect": [
                261,
                439.75,
                267.75,
                446.5
              ]
            },
            {
              "id": "sensors:10",
              "rect": [
                267.75,
                439.75,
                274.5,
                446.5
              ]
            },
            {
              "id": "sensors:11",
              "rect": [
                240.75,
                446.5,
                247.5,
                453.25
              ]
            },
            {
              "id": "sensors:12",
              "rect": [
                247.5,
                446.5,
                254.25,
                453.25
              ]
            },
            {
              "id": "sensors:13",
              "rect": [
                254.25,
                446.5,
                261,
                453.25
              ]
            },
            {
              "id": "sensors:14",
              "rect": [
                261,
                446.5,
                267.75,
                453.25
              ]
            },
            {
              "id": "sensors:15",
              "rect": [
                267.75,
                446.5,
                274.5,
                453.25
              ]
            },
            {
              "id": "sensors:16",
              "rect": [
                240.75,
                453.25,
                247.5,
                460
              ]
            },
            {
              "id": "sensors:17",
              "rect": [
                247.5,
                453.25,
                254.25,
                460
              ]
            },
            {
              "id": "sensors:18",
              "rect": [
                254.25,
                453.25,
                261,
                460
              ]
            },
            {
              "id": "sensors:19",
              "rect": [
                261,
                453.25,
                267.75,
                460
              ]
            },
            {
              "id": "sensors:20",
              "rect": [
                267.75,
                453.25,
                274.5,
                460
              ]
            }
          ],
          "iconValue": 12,
          "sensorStrength": 12,
          "powerRequired": 6
        },
        {
          "id": "laser_2",
          "kind": "weapon",
          "section": "port",
          "armour": 4,
          "verified": true,
          "boxes": 6,
          "rows": [
            1,
            2,
            3
          ],
          "damageBoxes": [
            {
              "id": "laser_2:1",
              "rect": [
                108,
                457.75,
                114.75,
                464.5
              ]
            },
            {
              "id": "laser_2:2",
              "rect": [
                104.75,
                464.5,
                111.5,
                471.25
              ]
            },
            {
              "id": "laser_2:3",
              "rect": [
                111.5,
                464.5,
                118.25,
                471.25
              ]
            },
            {
              "id": "laser_2:4",
              "rect": [
                101.25,
                471.25,
                108,
                478
              ]
            },
            {
              "id": "laser_2:5",
              "rect": [
                108,
                471.25,
                114.75,
                478
              ]
            },
            {
              "id": "laser_2:6",
              "rect": [
                114.75,
                471.25,
                121.5,
                478
              ]
            }
          ],
          "weaponCardId": "battle-laser",
          "mountNumber": 2,
          "displayName": "Battle Laser · Mount 2"
        },
        {
          "id": "laser_3",
          "kind": "weapon",
          "section": "starboard",
          "armour": 4,
          "verified": true,
          "boxes": 6,
          "rows": [
            1,
            2,
            3
          ],
          "damageBoxes": [
            {
              "id": "laser_3:1",
              "rect": [
                501.75,
                457.75,
                508.5,
                464.5
              ]
            },
            {
              "id": "laser_3:2",
              "rect": [
                498.5,
                464.5,
                505.25,
                471.25
              ]
            },
            {
              "id": "laser_3:3",
              "rect": [
                505.25,
                464.5,
                512,
                471.25
              ]
            },
            {
              "id": "laser_3:4",
              "rect": [
                495,
                471.25,
                501.75,
                478
              ]
            },
            {
              "id": "laser_3:5",
              "rect": [
                501.75,
                471.25,
                508.5,
                478
              ]
            },
            {
              "id": "laser_3:6",
              "rect": [
                508.5,
                471.25,
                515.25,
                478
              ]
            }
          ],
          "weaponCardId": "battle-laser",
          "mountNumber": 3,
          "displayName": "Battle Laser · Mount 3"
        },
        {
          "id": "port_structure",
          "kind": "structure",
          "section": "port",
          "armour": 5,
          "verified": true,
          "boxes": 56,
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
            4,
            4,
            4
          ],
          "damageBoxes": [
            {
              "id": "port_structure:1",
              "rect": [
                175,
                479,
                181.75,
                485.75
              ]
            },
            {
              "id": "port_structure:2",
              "rect": [
                181.75,
                479,
                188.5,
                485.75
              ]
            },
            {
              "id": "port_structure:3",
              "rect": [
                188.5,
                479,
                195.25,
                485.75
              ]
            },
            {
              "id": "port_structure:4",
              "rect": [
                195.25,
                479,
                202,
                485.75
              ]
            },
            {
              "id": "port_structure:5",
              "rect": [
                175,
                485.75,
                181.75,
                492.5
              ]
            },
            {
              "id": "port_structure:6",
              "rect": [
                181.75,
                485.75,
                188.5,
                492.5
              ]
            },
            {
              "id": "port_structure:7",
              "rect": [
                188.5,
                485.75,
                195.25,
                492.5
              ]
            },
            {
              "id": "port_structure:8",
              "rect": [
                195.25,
                485.75,
                202,
                492.5
              ]
            },
            {
              "id": "port_structure:9",
              "rect": [
                175,
                492.5,
                181.75,
                499.25
              ]
            },
            {
              "id": "port_structure:10",
              "rect": [
                181.75,
                492.5,
                188.5,
                499.25
              ]
            },
            {
              "id": "port_structure:11",
              "rect": [
                188.5,
                492.5,
                195.25,
                499.25
              ]
            },
            {
              "id": "port_structure:12",
              "rect": [
                195.25,
                492.5,
                202,
                499.25
              ]
            },
            {
              "id": "port_structure:13",
              "rect": [
                175,
                499.25,
                181.75,
                506
              ]
            },
            {
              "id": "port_structure:14",
              "rect": [
                181.75,
                499.25,
                188.5,
                506
              ]
            },
            {
              "id": "port_structure:15",
              "rect": [
                188.5,
                499.25,
                195.25,
                506
              ]
            },
            {
              "id": "port_structure:16",
              "rect": [
                195.25,
                499.25,
                202,
                506
              ]
            },
            {
              "id": "port_structure:17",
              "rect": [
                175,
                506,
                181.75,
                512.75
              ]
            },
            {
              "id": "port_structure:18",
              "rect": [
                181.75,
                506,
                188.5,
                512.75
              ]
            },
            {
              "id": "port_structure:19",
              "rect": [
                188.5,
                506,
                195.25,
                512.75
              ]
            },
            {
              "id": "port_structure:20",
              "rect": [
                195.25,
                506,
                202,
                512.75
              ]
            },
            {
              "id": "port_structure:21",
              "rect": [
                175,
                512.75,
                181.75,
                519.5
              ]
            },
            {
              "id": "port_structure:22",
              "rect": [
                181.75,
                512.75,
                188.5,
                519.5
              ]
            },
            {
              "id": "port_structure:23",
              "rect": [
                188.5,
                512.75,
                195.25,
                519.5
              ]
            },
            {
              "id": "port_structure:24",
              "rect": [
                195.25,
                512.75,
                202,
                519.5
              ]
            },
            {
              "id": "port_structure:25",
              "rect": [
                175,
                519.5,
                181.75,
                526.25
              ]
            },
            {
              "id": "port_structure:26",
              "rect": [
                181.75,
                519.5,
                188.5,
                526.25
              ]
            },
            {
              "id": "port_structure:27",
              "rect": [
                188.5,
                519.5,
                195.25,
                526.25
              ]
            },
            {
              "id": "port_structure:28",
              "rect": [
                195.25,
                519.5,
                202,
                526.25
              ]
            },
            {
              "id": "port_structure:29",
              "rect": [
                175,
                526.25,
                181.75,
                533
              ]
            },
            {
              "id": "port_structure:30",
              "rect": [
                181.75,
                526.25,
                188.5,
                533
              ]
            },
            {
              "id": "port_structure:31",
              "rect": [
                188.5,
                526.25,
                195.25,
                533
              ]
            },
            {
              "id": "port_structure:32",
              "rect": [
                195.25,
                526.25,
                202,
                533
              ]
            },
            {
              "id": "port_structure:33",
              "rect": [
                175,
                533,
                181.75,
                539.75
              ]
            },
            {
              "id": "port_structure:34",
              "rect": [
                181.75,
                533,
                188.5,
                539.75
              ]
            },
            {
              "id": "port_structure:35",
              "rect": [
                188.5,
                533,
                195.25,
                539.75
              ]
            },
            {
              "id": "port_structure:36",
              "rect": [
                195.25,
                533,
                202,
                539.75
              ]
            },
            {
              "id": "port_structure:37",
              "rect": [
                175,
                539.75,
                181.75,
                546.5
              ]
            },
            {
              "id": "port_structure:38",
              "rect": [
                181.75,
                539.75,
                188.5,
                546.5
              ]
            },
            {
              "id": "port_structure:39",
              "rect": [
                188.5,
                539.75,
                195.25,
                546.5
              ]
            },
            {
              "id": "port_structure:40",
              "rect": [
                195.25,
                539.75,
                202,
                546.5
              ]
            },
            {
              "id": "port_structure:41",
              "rect": [
                175,
                546.5,
                181.75,
                553.25
              ]
            },
            {
              "id": "port_structure:42",
              "rect": [
                181.75,
                546.5,
                188.5,
                553.25
              ]
            },
            {
              "id": "port_structure:43",
              "rect": [
                188.5,
                546.5,
                195.25,
                553.25
              ]
            },
            {
              "id": "port_structure:44",
              "rect": [
                195.25,
                546.5,
                202,
                553.25
              ]
            },
            {
              "id": "port_structure:45",
              "rect": [
                175,
                553.25,
                181.75,
                560
              ]
            },
            {
              "id": "port_structure:46",
              "rect": [
                181.75,
                553.25,
                188.5,
                560
              ]
            },
            {
              "id": "port_structure:47",
              "rect": [
                188.5,
                553.25,
                195.25,
                560
              ]
            },
            {
              "id": "port_structure:48",
              "rect": [
                195.25,
                553.25,
                202,
                560
              ]
            },
            {
              "id": "port_structure:49",
              "rect": [
                175,
                560,
                181.75,
                566.75
              ]
            },
            {
              "id": "port_structure:50",
              "rect": [
                181.75,
                560,
                188.5,
                566.75
              ]
            },
            {
              "id": "port_structure:51",
              "rect": [
                188.5,
                560,
                195.25,
                566.75
              ]
            },
            {
              "id": "port_structure:52",
              "rect": [
                195.25,
                560,
                202,
                566.75
              ]
            },
            {
              "id": "port_structure:53",
              "rect": [
                175,
                566.75,
                181.75,
                573.5
              ]
            },
            {
              "id": "port_structure:54",
              "rect": [
                181.75,
                566.75,
                188.5,
                573.5
              ]
            },
            {
              "id": "port_structure:55",
              "rect": [
                188.5,
                566.75,
                195.25,
                573.5
              ]
            },
            {
              "id": "port_structure:56",
              "rect": [
                195.25,
                566.75,
                202,
                573.5
              ]
            }
          ]
        },
        {
          "id": "starboard_structure",
          "kind": "structure",
          "section": "starboard",
          "armour": 5,
          "verified": true,
          "boxes": 56,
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
            4,
            4,
            4
          ],
          "damageBoxes": [
            {
              "id": "starboard_structure:1",
              "rect": [
                420.75,
                480.25,
                427.5,
                487
              ]
            },
            {
              "id": "starboard_structure:2",
              "rect": [
                427.5,
                480.25,
                434.25,
                487
              ]
            },
            {
              "id": "starboard_structure:3",
              "rect": [
                434.25,
                480.25,
                441,
                487
              ]
            },
            {
              "id": "starboard_structure:4",
              "rect": [
                441,
                480.25,
                447.75,
                487
              ]
            },
            {
              "id": "starboard_structure:5",
              "rect": [
                420.75,
                487,
                427.5,
                493.75
              ]
            },
            {
              "id": "starboard_structure:6",
              "rect": [
                427.5,
                487,
                434.25,
                493.75
              ]
            },
            {
              "id": "starboard_structure:7",
              "rect": [
                434.25,
                487,
                441,
                493.75
              ]
            },
            {
              "id": "starboard_structure:8",
              "rect": [
                441,
                487,
                447.75,
                493.75
              ]
            },
            {
              "id": "starboard_structure:9",
              "rect": [
                420.75,
                493.75,
                427.5,
                500.5
              ]
            },
            {
              "id": "starboard_structure:10",
              "rect": [
                427.5,
                493.75,
                434.25,
                500.5
              ]
            },
            {
              "id": "starboard_structure:11",
              "rect": [
                434.25,
                493.75,
                441,
                500.5
              ]
            },
            {
              "id": "starboard_structure:12",
              "rect": [
                441,
                493.75,
                447.75,
                500.5
              ]
            },
            {
              "id": "starboard_structure:13",
              "rect": [
                420.75,
                500.5,
                427.5,
                507.25
              ]
            },
            {
              "id": "starboard_structure:14",
              "rect": [
                427.5,
                500.5,
                434.25,
                507.25
              ]
            },
            {
              "id": "starboard_structure:15",
              "rect": [
                434.25,
                500.5,
                441,
                507.25
              ]
            },
            {
              "id": "starboard_structure:16",
              "rect": [
                441,
                500.5,
                447.75,
                507.25
              ]
            },
            {
              "id": "starboard_structure:17",
              "rect": [
                420.75,
                507.25,
                427.5,
                514
              ]
            },
            {
              "id": "starboard_structure:18",
              "rect": [
                427.5,
                507.25,
                434.25,
                514
              ]
            },
            {
              "id": "starboard_structure:19",
              "rect": [
                434.25,
                507.25,
                441,
                514
              ]
            },
            {
              "id": "starboard_structure:20",
              "rect": [
                441,
                507.25,
                447.75,
                514
              ]
            },
            {
              "id": "starboard_structure:21",
              "rect": [
                420.75,
                514,
                427.5,
                520.75
              ]
            },
            {
              "id": "starboard_structure:22",
              "rect": [
                427.5,
                514,
                434.25,
                520.75
              ]
            },
            {
              "id": "starboard_structure:23",
              "rect": [
                434.25,
                514,
                441,
                520.75
              ]
            },
            {
              "id": "starboard_structure:24",
              "rect": [
                441,
                514,
                447.75,
                520.75
              ]
            },
            {
              "id": "starboard_structure:25",
              "rect": [
                420.75,
                520.75,
                427.5,
                527.5
              ]
            },
            {
              "id": "starboard_structure:26",
              "rect": [
                427.5,
                520.75,
                434.25,
                527.5
              ]
            },
            {
              "id": "starboard_structure:27",
              "rect": [
                434.25,
                520.75,
                441,
                527.5
              ]
            },
            {
              "id": "starboard_structure:28",
              "rect": [
                441,
                520.75,
                447.75,
                527.5
              ]
            },
            {
              "id": "starboard_structure:29",
              "rect": [
                420.75,
                527.5,
                427.5,
                534.25
              ]
            },
            {
              "id": "starboard_structure:30",
              "rect": [
                427.5,
                527.5,
                434.25,
                534.25
              ]
            },
            {
              "id": "starboard_structure:31",
              "rect": [
                434.25,
                527.5,
                441,
                534.25
              ]
            },
            {
              "id": "starboard_structure:32",
              "rect": [
                441,
                527.5,
                447.75,
                534.25
              ]
            },
            {
              "id": "starboard_structure:33",
              "rect": [
                420.75,
                534.25,
                427.5,
                541
              ]
            },
            {
              "id": "starboard_structure:34",
              "rect": [
                427.5,
                534.25,
                434.25,
                541
              ]
            },
            {
              "id": "starboard_structure:35",
              "rect": [
                434.25,
                534.25,
                441,
                541
              ]
            },
            {
              "id": "starboard_structure:36",
              "rect": [
                441,
                534.25,
                447.75,
                541
              ]
            },
            {
              "id": "starboard_structure:37",
              "rect": [
                420.75,
                541,
                427.5,
                547.75
              ]
            },
            {
              "id": "starboard_structure:38",
              "rect": [
                427.5,
                541,
                434.25,
                547.75
              ]
            },
            {
              "id": "starboard_structure:39",
              "rect": [
                434.25,
                541,
                441,
                547.75
              ]
            },
            {
              "id": "starboard_structure:40",
              "rect": [
                441,
                541,
                447.75,
                547.75
              ]
            },
            {
              "id": "starboard_structure:41",
              "rect": [
                420.75,
                547.75,
                427.5,
                554.5
              ]
            },
            {
              "id": "starboard_structure:42",
              "rect": [
                427.5,
                547.75,
                434.25,
                554.5
              ]
            },
            {
              "id": "starboard_structure:43",
              "rect": [
                434.25,
                547.75,
                441,
                554.5
              ]
            },
            {
              "id": "starboard_structure:44",
              "rect": [
                441,
                547.75,
                447.75,
                554.5
              ]
            },
            {
              "id": "starboard_structure:45",
              "rect": [
                420.75,
                554.5,
                427.5,
                561.25
              ]
            },
            {
              "id": "starboard_structure:46",
              "rect": [
                427.5,
                554.5,
                434.25,
                561.25
              ]
            },
            {
              "id": "starboard_structure:47",
              "rect": [
                434.25,
                554.5,
                441,
                561.25
              ]
            },
            {
              "id": "starboard_structure:48",
              "rect": [
                441,
                554.5,
                447.75,
                561.25
              ]
            },
            {
              "id": "starboard_structure:49",
              "rect": [
                420.75,
                561.25,
                427.5,
                568
              ]
            },
            {
              "id": "starboard_structure:50",
              "rect": [
                427.5,
                561.25,
                434.25,
                568
              ]
            },
            {
              "id": "starboard_structure:51",
              "rect": [
                434.25,
                561.25,
                441,
                568
              ]
            },
            {
              "id": "starboard_structure:52",
              "rect": [
                441,
                561.25,
                447.75,
                568
              ]
            },
            {
              "id": "starboard_structure:53",
              "rect": [
                420.75,
                568,
                427.5,
                574.75
              ]
            },
            {
              "id": "starboard_structure:54",
              "rect": [
                427.5,
                568,
                434.25,
                574.75
              ]
            },
            {
              "id": "starboard_structure:55",
              "rect": [
                434.25,
                568,
                441,
                574.75
              ]
            },
            {
              "id": "starboard_structure:56",
              "rect": [
                441,
                568,
                447.75,
                574.75
              ]
            }
          ]
        },
        {
          "id": "reactor",
          "kind": "reactor",
          "section": "primary",
          "armour": 7,
          "verified": true,
          "boxes": 22,
          "rows": [
            2,
            5,
            5,
            5,
            5
          ],
          "damageBoxes": [
            {
              "id": "reactor:1",
              "rect": [
                354.5,
                509.5,
                361.25,
                516.25
              ]
            },
            {
              "id": "reactor:2",
              "rect": [
                374.75,
                509.5,
                381.5,
                516.25
              ]
            },
            {
              "id": "reactor:3",
              "rect": [
                351,
                516.25,
                357.75,
                523
              ]
            },
            {
              "id": "reactor:4",
              "rect": [
                357.75,
                516.25,
                364.5,
                523
              ]
            },
            {
              "id": "reactor:5",
              "rect": [
                364.5,
                516.25,
                371.25,
                523
              ]
            },
            {
              "id": "reactor:6",
              "rect": [
                371.25,
                516.25,
                378,
                523
              ]
            },
            {
              "id": "reactor:7",
              "rect": [
                378,
                516.25,
                384.75,
                523
              ]
            },
            {
              "id": "reactor:8",
              "rect": [
                351,
                523,
                357.75,
                529.75
              ]
            },
            {
              "id": "reactor:9",
              "rect": [
                357.75,
                523,
                364.5,
                529.75
              ]
            },
            {
              "id": "reactor:10",
              "rect": [
                364.5,
                523,
                371.25,
                529.75
              ]
            },
            {
              "id": "reactor:11",
              "rect": [
                371.25,
                523,
                378,
                529.75
              ]
            },
            {
              "id": "reactor:12",
              "rect": [
                378,
                523,
                384.75,
                529.75
              ]
            },
            {
              "id": "reactor:13",
              "rect": [
                351,
                529.75,
                357.75,
                536.5
              ]
            },
            {
              "id": "reactor:14",
              "rect": [
                357.75,
                529.75,
                364.5,
                536.5
              ]
            },
            {
              "id": "reactor:15",
              "rect": [
                364.5,
                529.75,
                371.25,
                536.5
              ]
            },
            {
              "id": "reactor:16",
              "rect": [
                371.25,
                529.75,
                378,
                536.5
              ]
            },
            {
              "id": "reactor:17",
              "rect": [
                378,
                529.75,
                384.75,
                536.5
              ]
            },
            {
              "id": "reactor:18",
              "rect": [
                351,
                536.5,
                357.75,
                543.25
              ]
            },
            {
              "id": "reactor:19",
              "rect": [
                357.75,
                536.5,
                364.5,
                543.25
              ]
            },
            {
              "id": "reactor:20",
              "rect": [
                364.5,
                536.5,
                371.25,
                543.25
              ]
            },
            {
              "id": "reactor:21",
              "rect": [
                371.25,
                536.5,
                378,
                543.25
              ]
            },
            {
              "id": "reactor:22",
              "rect": [
                378,
                536.5,
                384.75,
                543.25
              ]
            }
          ]
        },
        {
          "id": "engine",
          "kind": "engine",
          "section": "primary",
          "armour": 7,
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
              "id": "engine:1",
              "rect": [
                297,
                511.75,
                303.75,
                518.5
              ]
            },
            {
              "id": "engine:2",
              "rect": [
                303.75,
                511.75,
                310.5,
                518.5
              ]
            },
            {
              "id": "engine:3",
              "rect": [
                310.5,
                511.75,
                317.25,
                518.5
              ]
            },
            {
              "id": "engine:4",
              "rect": [
                317.25,
                511.75,
                324,
                518.5
              ]
            },
            {
              "id": "engine:5",
              "rect": [
                297,
                518.5,
                303.75,
                525.25
              ]
            },
            {
              "id": "engine:6",
              "rect": [
                303.75,
                518.5,
                310.5,
                525.25
              ]
            },
            {
              "id": "engine:7",
              "rect": [
                310.5,
                518.5,
                317.25,
                525.25
              ]
            },
            {
              "id": "engine:8",
              "rect": [
                317.25,
                518.5,
                324,
                525.25
              ]
            },
            {
              "id": "engine:9",
              "rect": [
                297,
                525.25,
                303.75,
                532
              ]
            },
            {
              "id": "engine:10",
              "rect": [
                303.75,
                525.25,
                310.5,
                532
              ]
            },
            {
              "id": "engine:11",
              "rect": [
                310.5,
                525.25,
                317.25,
                532
              ]
            },
            {
              "id": "engine:12",
              "rect": [
                317.25,
                525.25,
                324,
                532
              ]
            },
            {
              "id": "engine:13",
              "rect": [
                297,
                532,
                303.75,
                538.75
              ]
            },
            {
              "id": "engine:14",
              "rect": [
                303.75,
                532,
                310.5,
                538.75
              ]
            },
            {
              "id": "engine:15",
              "rect": [
                310.5,
                532,
                317.25,
                538.75
              ]
            },
            {
              "id": "engine:16",
              "rect": [
                317.25,
                532,
                324,
                538.75
              ]
            },
            {
              "id": "engine:17",
              "rect": [
                297,
                538.75,
                303.75,
                545.5
              ]
            },
            {
              "id": "engine:18",
              "rect": [
                303.75,
                538.75,
                310.5,
                545.5
              ]
            },
            {
              "id": "engine:19",
              "rect": [
                310.5,
                538.75,
                317.25,
                545.5
              ]
            },
            {
              "id": "engine:20",
              "rect": [
                317.25,
                538.75,
                324,
                545.5
              ]
            }
          ],
          "iconValue": 10
        },
        {
          "id": "hangar",
          "kind": "hangar",
          "section": "primary",
          "armour": 7,
          "verified": true,
          "boxes": 2,
          "rows": [
            2
          ],
          "damageBoxes": [
            {
              "id": "hangar:1",
              "rect": [
                249.75,
                523,
                256.5,
                529.75
              ]
            },
            {
              "id": "hangar:2",
              "rect": [
                256.5,
                523,
                263.25,
                529.75
              ]
            }
          ],
          "iconValue": 1
        },
        {
          "id": "matter_4",
          "kind": "weapon",
          "section": "port",
          "armour": 4,
          "verified": true,
          "boxes": 7,
          "rows": [
            1,
            3,
            3
          ],
          "damageBoxes": [
            {
              "id": "matter_4:1",
              "rect": [
                108,
                541,
                114.75,
                547.75
              ]
            },
            {
              "id": "matter_4:2",
              "rect": [
                101.25,
                547.75,
                108,
                554.5
              ]
            },
            {
              "id": "matter_4:3",
              "rect": [
                108,
                547.75,
                114.75,
                554.5
              ]
            },
            {
              "id": "matter_4:4",
              "rect": [
                114.75,
                547.75,
                121.5,
                554.5
              ]
            },
            {
              "id": "matter_4:5",
              "rect": [
                101.25,
                554.5,
                108,
                561.25
              ]
            },
            {
              "id": "matter_4:6",
              "rect": [
                108,
                554.5,
                114.75,
                561.25
              ]
            },
            {
              "id": "matter_4:7",
              "rect": [
                114.75,
                554.5,
                121.5,
                561.25
              ]
            }
          ],
          "weaponCardId": "matter-cannon",
          "mountNumber": 4,
          "displayName": "Matter Cannon · Mount 4"
        },
        {
          "id": "matter_5",
          "kind": "weapon",
          "section": "starboard",
          "armour": 4,
          "verified": true,
          "boxes": 7,
          "rows": [
            1,
            3,
            3
          ],
          "damageBoxes": [
            {
              "id": "matter_5:1",
              "rect": [
                504,
                541,
                510.75,
                547.75
              ]
            },
            {
              "id": "matter_5:2",
              "rect": [
                497.25,
                547.75,
                504,
                554.5
              ]
            },
            {
              "id": "matter_5:3",
              "rect": [
                504,
                547.75,
                510.75,
                554.5
              ]
            },
            {
              "id": "matter_5:4",
              "rect": [
                510.75,
                547.75,
                517.5,
                554.5
              ]
            },
            {
              "id": "matter_5:5",
              "rect": [
                497.25,
                554.5,
                504,
                561.25
              ]
            },
            {
              "id": "matter_5:6",
              "rect": [
                504,
                554.5,
                510.75,
                561.25
              ]
            },
            {
              "id": "matter_5:7",
              "rect": [
                510.75,
                554.5,
                517.5,
                561.25
              ]
            }
          ],
          "weaponCardId": "matter-cannon",
          "mountNumber": 5,
          "displayName": "Matter Cannon · Mount 5"
        },
        {
          "id": "aft_structure",
          "kind": "structure",
          "section": "aft",
          "armour": 5,
          "verified": true,
          "boxes": 44,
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
            4
          ],
          "damageBoxes": [
            {
              "id": "aft_structure:1",
              "rect": [
                297,
                613,
                303.75,
                619.75
              ]
            },
            {
              "id": "aft_structure:2",
              "rect": [
                303.75,
                613,
                310.5,
                619.75
              ]
            },
            {
              "id": "aft_structure:3",
              "rect": [
                310.5,
                613,
                317.25,
                619.75
              ]
            },
            {
              "id": "aft_structure:4",
              "rect": [
                317.25,
                613,
                324,
                619.75
              ]
            },
            {
              "id": "aft_structure:5",
              "rect": [
                297,
                619.75,
                303.75,
                626.5
              ]
            },
            {
              "id": "aft_structure:6",
              "rect": [
                303.75,
                619.75,
                310.5,
                626.5
              ]
            },
            {
              "id": "aft_structure:7",
              "rect": [
                310.5,
                619.75,
                317.25,
                626.5
              ]
            },
            {
              "id": "aft_structure:8",
              "rect": [
                317.25,
                619.75,
                324,
                626.5
              ]
            },
            {
              "id": "aft_structure:9",
              "rect": [
                297,
                626.5,
                303.75,
                633.25
              ]
            },
            {
              "id": "aft_structure:10",
              "rect": [
                303.75,
                626.5,
                310.5,
                633.25
              ]
            },
            {
              "id": "aft_structure:11",
              "rect": [
                310.5,
                626.5,
                317.25,
                633.25
              ]
            },
            {
              "id": "aft_structure:12",
              "rect": [
                317.25,
                626.5,
                324,
                633.25
              ]
            },
            {
              "id": "aft_structure:13",
              "rect": [
                297,
                633.25,
                303.75,
                640
              ]
            },
            {
              "id": "aft_structure:14",
              "rect": [
                303.75,
                633.25,
                310.5,
                640
              ]
            },
            {
              "id": "aft_structure:15",
              "rect": [
                310.5,
                633.25,
                317.25,
                640
              ]
            },
            {
              "id": "aft_structure:16",
              "rect": [
                317.25,
                633.25,
                324,
                640
              ]
            },
            {
              "id": "aft_structure:17",
              "rect": [
                297,
                640,
                303.75,
                646.75
              ]
            },
            {
              "id": "aft_structure:18",
              "rect": [
                303.75,
                640,
                310.5,
                646.75
              ]
            },
            {
              "id": "aft_structure:19",
              "rect": [
                310.5,
                640,
                317.25,
                646.75
              ]
            },
            {
              "id": "aft_structure:20",
              "rect": [
                317.25,
                640,
                324,
                646.75
              ]
            },
            {
              "id": "aft_structure:21",
              "rect": [
                297,
                646.75,
                303.75,
                653.5
              ]
            },
            {
              "id": "aft_structure:22",
              "rect": [
                303.75,
                646.75,
                310.5,
                653.5
              ]
            },
            {
              "id": "aft_structure:23",
              "rect": [
                310.5,
                646.75,
                317.25,
                653.5
              ]
            },
            {
              "id": "aft_structure:24",
              "rect": [
                317.25,
                646.75,
                324,
                653.5
              ]
            },
            {
              "id": "aft_structure:25",
              "rect": [
                297,
                653.5,
                303.75,
                660.25
              ]
            },
            {
              "id": "aft_structure:26",
              "rect": [
                303.75,
                653.5,
                310.5,
                660.25
              ]
            },
            {
              "id": "aft_structure:27",
              "rect": [
                310.5,
                653.5,
                317.25,
                660.25
              ]
            },
            {
              "id": "aft_structure:28",
              "rect": [
                317.25,
                653.5,
                324,
                660.25
              ]
            },
            {
              "id": "aft_structure:29",
              "rect": [
                297,
                660.25,
                303.75,
                667
              ]
            },
            {
              "id": "aft_structure:30",
              "rect": [
                303.75,
                660.25,
                310.5,
                667
              ]
            },
            {
              "id": "aft_structure:31",
              "rect": [
                310.5,
                660.25,
                317.25,
                667
              ]
            },
            {
              "id": "aft_structure:32",
              "rect": [
                317.25,
                660.25,
                324,
                667
              ]
            },
            {
              "id": "aft_structure:33",
              "rect": [
                297,
                667,
                303.75,
                673.75
              ]
            },
            {
              "id": "aft_structure:34",
              "rect": [
                303.75,
                667,
                310.5,
                673.75
              ]
            },
            {
              "id": "aft_structure:35",
              "rect": [
                310.5,
                667,
                317.25,
                673.75
              ]
            },
            {
              "id": "aft_structure:36",
              "rect": [
                317.25,
                667,
                324,
                673.75
              ]
            },
            {
              "id": "aft_structure:37",
              "rect": [
                297,
                673.75,
                303.75,
                680.5
              ]
            },
            {
              "id": "aft_structure:38",
              "rect": [
                303.75,
                673.75,
                310.5,
                680.5
              ]
            },
            {
              "id": "aft_structure:39",
              "rect": [
                310.5,
                673.75,
                317.25,
                680.5
              ]
            },
            {
              "id": "aft_structure:40",
              "rect": [
                317.25,
                673.75,
                324,
                680.5
              ]
            },
            {
              "id": "aft_structure:41",
              "rect": [
                297,
                680.5,
                303.75,
                687.25
              ]
            },
            {
              "id": "aft_structure:42",
              "rect": [
                303.75,
                680.5,
                310.5,
                687.25
              ]
            },
            {
              "id": "aft_structure:43",
              "rect": [
                310.5,
                680.5,
                317.25,
                687.25
              ]
            },
            {
              "id": "aft_structure:44",
              "rect": [
                317.25,
                680.5,
                324,
                687.25
              ]
            }
          ]
        },
        {
          "id": "aft_port_thrust",
          "kind": "thruster",
          "section": "aft",
          "armour": 5,
          "verified": true,
          "boxes": 14,
          "rows": [
            4,
            5,
            5
          ],
          "damageBoxes": [
            {
              "id": "aft_port_thrust:1",
              "rect": [
                249.75,
                628.75,
                256.5,
                635.5
              ]
            },
            {
              "id": "aft_port_thrust:2",
              "rect": [
                256.5,
                628.75,
                263.25,
                635.5
              ]
            },
            {
              "id": "aft_port_thrust:3",
              "rect": [
                263.25,
                628.75,
                270,
                635.5
              ]
            },
            {
              "id": "aft_port_thrust:4",
              "rect": [
                270,
                628.75,
                276.75,
                635.5
              ]
            },
            {
              "id": "aft_port_thrust:5",
              "rect": [
                246.5,
                635.499,
                253.25,
                642.249
              ]
            },
            {
              "id": "aft_port_thrust:6",
              "rect": [
                253.25,
                635.499,
                260,
                642.249
              ]
            },
            {
              "id": "aft_port_thrust:7",
              "rect": [
                260,
                635.499,
                266.75,
                642.249
              ]
            },
            {
              "id": "aft_port_thrust:8",
              "rect": [
                266.75,
                635.499,
                273.5,
                642.249
              ]
            },
            {
              "id": "aft_port_thrust:9",
              "rect": [
                273.5,
                635.499,
                280.25,
                642.249
              ]
            },
            {
              "id": "aft_port_thrust:10",
              "rect": [
                246.5,
                642.249,
                253.25,
                648.999
              ]
            },
            {
              "id": "aft_port_thrust:11",
              "rect": [
                253.25,
                642.249,
                260,
                648.999
              ]
            },
            {
              "id": "aft_port_thrust:12",
              "rect": [
                260,
                642.249,
                266.75,
                648.999
              ]
            },
            {
              "id": "aft_port_thrust:13",
              "rect": [
                266.75,
                642.249,
                273.5,
                648.999
              ]
            },
            {
              "id": "aft_port_thrust:14",
              "rect": [
                273.5,
                642.249,
                280.25,
                648.999
              ]
            }
          ],
          "iconValue": 6
        },
        {
          "id": "aft_starboard_thrust",
          "kind": "thruster",
          "section": "aft",
          "armour": 5,
          "verified": true,
          "boxes": 14,
          "rows": [
            4,
            5,
            5
          ],
          "damageBoxes": [
            {
              "id": "aft_starboard_thrust:1",
              "rect": [
                344.25,
                628.75,
                351,
                635.5
              ]
            },
            {
              "id": "aft_starboard_thrust:2",
              "rect": [
                351,
                628.75,
                357.75,
                635.5
              ]
            },
            {
              "id": "aft_starboard_thrust:3",
              "rect": [
                357.75,
                628.75,
                364.5,
                635.5
              ]
            },
            {
              "id": "aft_starboard_thrust:4",
              "rect": [
                364.5,
                628.75,
                371.25,
                635.5
              ]
            },
            {
              "id": "aft_starboard_thrust:5",
              "rect": [
                341,
                635.499,
                347.75,
                642.249
              ]
            },
            {
              "id": "aft_starboard_thrust:6",
              "rect": [
                347.75,
                635.499,
                354.5,
                642.249
              ]
            },
            {
              "id": "aft_starboard_thrust:7",
              "rect": [
                354.5,
                635.499,
                361.25,
                642.249
              ]
            },
            {
              "id": "aft_starboard_thrust:8",
              "rect": [
                361.25,
                635.499,
                368,
                642.249
              ]
            },
            {
              "id": "aft_starboard_thrust:9",
              "rect": [
                368,
                635.499,
                374.75,
                642.249
              ]
            },
            {
              "id": "aft_starboard_thrust:10",
              "rect": [
                341,
                642.249,
                347.75,
                648.999
              ]
            },
            {
              "id": "aft_starboard_thrust:11",
              "rect": [
                347.75,
                642.249,
                354.5,
                648.999
              ]
            },
            {
              "id": "aft_starboard_thrust:12",
              "rect": [
                354.5,
                642.249,
                361.25,
                648.999
              ]
            },
            {
              "id": "aft_starboard_thrust:13",
              "rect": [
                361.25,
                642.249,
                368,
                648.999
              ]
            },
            {
              "id": "aft_starboard_thrust:14",
              "rect": [
                368,
                642.249,
                374.75,
                648.999
              ]
            }
          ],
          "iconValue": 6
        },
        {
          "id": "jump_aft_centre",
          "kind": "jump-engine",
          "section": "aft",
          "armour": 6,
          "verified": true,
          "boxes": 25,
          "rows": [
            5,
            5,
            5,
            5,
            5
          ],
          "damageBoxes": [
            {
              "id": "jump_aft_centre:1",
              "rect": [
                292.5,
                725.5,
                299.25,
                732.25
              ]
            },
            {
              "id": "jump_aft_centre:2",
              "rect": [
                299.25,
                725.5,
                306,
                732.25
              ]
            },
            {
              "id": "jump_aft_centre:3",
              "rect": [
                306,
                725.5,
                312.75,
                732.25
              ]
            },
            {
              "id": "jump_aft_centre:4",
              "rect": [
                312.75,
                725.5,
                319.5,
                732.25
              ]
            },
            {
              "id": "jump_aft_centre:5",
              "rect": [
                319.5,
                725.5,
                326.25,
                732.25
              ]
            },
            {
              "id": "jump_aft_centre:6",
              "rect": [
                292.5,
                732.25,
                299.25,
                739
              ]
            },
            {
              "id": "jump_aft_centre:7",
              "rect": [
                299.25,
                732.25,
                306,
                739
              ]
            },
            {
              "id": "jump_aft_centre:8",
              "rect": [
                306,
                732.25,
                312.75,
                739
              ]
            },
            {
              "id": "jump_aft_centre:9",
              "rect": [
                312.75,
                732.25,
                319.5,
                739
              ]
            },
            {
              "id": "jump_aft_centre:10",
              "rect": [
                319.5,
                732.25,
                326.25,
                739
              ]
            },
            {
              "id": "jump_aft_centre:11",
              "rect": [
                292.5,
                739,
                299.25,
                745.75
              ]
            },
            {
              "id": "jump_aft_centre:12",
              "rect": [
                299.25,
                739,
                306,
                745.75
              ]
            },
            {
              "id": "jump_aft_centre:13",
              "rect": [
                306,
                739,
                312.75,
                745.75
              ]
            },
            {
              "id": "jump_aft_centre:14",
              "rect": [
                312.75,
                739,
                319.5,
                745.75
              ]
            },
            {
              "id": "jump_aft_centre:15",
              "rect": [
                319.5,
                739,
                326.25,
                745.75
              ]
            },
            {
              "id": "jump_aft_centre:16",
              "rect": [
                292.5,
                745.75,
                299.25,
                752.5
              ]
            },
            {
              "id": "jump_aft_centre:17",
              "rect": [
                299.25,
                745.75,
                306,
                752.5
              ]
            },
            {
              "id": "jump_aft_centre:18",
              "rect": [
                306,
                745.75,
                312.75,
                752.5
              ]
            },
            {
              "id": "jump_aft_centre:19",
              "rect": [
                312.75,
                745.75,
                319.5,
                752.5
              ]
            },
            {
              "id": "jump_aft_centre:20",
              "rect": [
                319.5,
                745.75,
                326.25,
                752.5
              ]
            },
            {
              "id": "jump_aft_centre:21",
              "rect": [
                292.5,
                752.5,
                299.25,
                759.25
              ]
            },
            {
              "id": "jump_aft_centre:22",
              "rect": [
                299.25,
                752.5,
                306,
                759.25
              ]
            },
            {
              "id": "jump_aft_centre:23",
              "rect": [
                306,
                752.5,
                312.75,
                759.25
              ]
            },
            {
              "id": "jump_aft_centre:24",
              "rect": [
                312.75,
                752.5,
                319.5,
                759.25
              ]
            },
            {
              "id": "jump_aft_centre:25",
              "rect": [
                319.5,
                752.5,
                326.25,
                759.25
              ]
            }
          ],
          "powerRequired": 3
        }
      ],
      "sections": [
        "forward",
        "port",
        "starboard",
        "aft",
        "primary"
      ],
      "source": {
        "publication": "Centauri Centurion Attack Cruiser SCS — Ships of the Fleet",
        "revision": "Version 2: 2E/SF",
        "page": 1,
        "archiveMember": "Ships of the Fleet/centauri centurion attack cruiser.pdf",
        "sha256": "3aae5b04e5d1ac998306cb200aa033c154a45d8064c4b46ac89f8bbe9d93f783"
      }
    },
    "scsImage": "/images/centurion-v2-schematic.svg",
    "modelUrl": "/models/ships/centauri-centurion-painted.glb.gz",
    "modelFormat": "glb-gzip",
    "modelConfig": {
      "mapSize": 20,
      "mapRotation": [
        0,
        0,
        0
      ],
      "previewSize": 28,
      "previewRotation": [
        0,
        0,
        0
      ]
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
          5,
          "battle_laser"
        ],
        [
          6,
          9,
          "twin_array"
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
      "port": [
        [
          1,
          3,
          "side_thrust"
        ],
        [
          4,
          6,
          "battle_laser"
        ],
        [
          7,
          9,
          "matter_cannon"
        ],
        [
          10,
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
          3,
          "side_thrust"
        ],
        [
          4,
          6,
          "battle_laser"
        ],
        [
          7,
          9,
          "matter_cannon"
        ],
        [
          10,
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
          7,
          "main_thrust"
        ],
        [
          8,
          12,
          "jump_drive"
        ],
        [
          13,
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
          9,
          "primary_structure"
        ],
        [
          10,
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
      "status": "verified",
      "verifiedIndividualBoxes": true,
      "verifiedArmour": true,
      "totalBoxes": 485,
      "sourceSha256": "3aae5b04e5d1ac998306cb200aa033c154a45d8064c4b46ac89f8bbe9d93f783"
    },
    "selectable": true,
    "automaticCombatReady": true,
    "verification": {
      "valid": true,
      "issues": [],
      "warnings": [],
      "systemCount": 26,
      "damageBoxCount": 485,
      "mountCount": 9,
      "sourceReviewed": true,
      "readyForCombat": true,
      "manualTestingPending": true
    },
    "testingStatus": "manual-testing"
  },
  {
    "id": "centauri-covran-v2-2e-sf",
    "name": "Covran Scout",
    "faction": "Centauri Republic",
    "class": "capital",
    "dataRevision": 1,
    "source": {
      "publication": "Centauri Covran Scout SCS — Ships of the Fleet",
      "revision": "Version 2: 2E/SF",
      "page": 1,
      "archiveMember": "Ships of the Fleet/centauri covran scout.pdf",
      "sha256": "16164d2d1c02a49d838c958d134ee172a5e3e4922214e2bb86893994b6421311"
    },
    "serviceYear": 2191,
    "combatPoints": 730,
    "rammingFactor": 190,
    "jumpDelay": 16,
    "initiativeBonus": 3,
    "extraPower": 0,
    "sensorStrength": 14,
    "elint": true,
    "limitedDeploymentPercent": 33,
    "engineEfficiency": {
      "power": 3,
      "thrust": 1
    },
    "accelerationCost": 2,
    "pivotCost": [
      3,
      3
    ],
    "rollCost": [
      2,
      2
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
    "turnCostDivisor": 2,
    "turnDelayDivisor": 2,
    "defence": {
      "forward": 13,
      "aft": 13,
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
    "weapons": [
      {
        "id": "twin-array",
        "name": "Twin Array",
        "class": "Particle",
        "modes": [
          "Standard"
        ],
        "powerRequired": 2,
        "maximumRange": null,
        "rangePenaltyPerHex": -2,
        "damageRangePenaltyPerHex": 0,
        "damage": "1d10+4",
        "damageDice": {
          "count": 1,
          "sides": 10,
          "bonus": 4,
          "perHex": 0
        },
        "rangePenalty": "-2 per hex",
        "fireControl": [
          4,
          5,
          6
        ],
        "intercept": -2,
        "rateOfFire": "2 per turn",
        "firingOptions": [
          {
            "shots": 2,
            "turns": 1,
            "damageDice": {
              "count": 1,
              "sides": 10,
              "bonus": 4,
              "perHex": 0
            }
          }
        ],
        "behaviour": {
          "armourMode": "normal"
        },
        "mounts": 4
      },
      {
        "id": "guardian-array",
        "name": "Guardian Array",
        "class": "Particle",
        "damage": "1d10+5",
        "rangePenaltyPerHex": -3,
        "rangeHexesPerStep": 1,
        "fireControl": [
          null,
          null,
          8
        ],
        "powerRequired": 2,
        "armingTurns": 1,
        "intercept": -3,
        "modes": [
          "Standard"
        ],
        "firingOptions": [
          {
            "turns": 1,
            "shots": 1,
            "damageDice": {
              "count": 1,
              "sides": 10,
              "bonus": 5,
              "perHex": 0
            }
          }
        ],
        "behaviour": {
          "armourMode": "normal",
          "guardianInterception": true
        },
        "mounts": 4
      }
    ],
    "weaponMounts": [
      {
        "id": "weapon_1",
        "weaponId": "twin-array",
        "mountNumber": 1,
        "section": "forward",
        "armour": 3,
        "damageBoxes": 6,
        "arc": {
          "verified": true,
          "start": 180,
          "end": 60,
          "coverageDegrees": 240,
          "orientation": "forward",
          "source": "Official Covran numbered firing arc; shaded sectors checked"
        }
      },
      {
        "id": "weapon_2",
        "weaponId": "twin-array",
        "mountNumber": 2,
        "section": "forward",
        "armour": 3,
        "damageBoxes": 6,
        "arc": {
          "verified": true,
          "start": 300,
          "end": 180,
          "coverageDegrees": 240,
          "orientation": "forward",
          "source": "Official Covran numbered firing arc; shaded sectors checked"
        }
      },
      {
        "id": "weapon_3",
        "weaponId": "twin-array",
        "mountNumber": 3,
        "section": "aft",
        "armour": 3,
        "damageBoxes": 6,
        "arc": {
          "verified": true,
          "start": 120,
          "end": 0,
          "coverageDegrees": 240,
          "orientation": "forward",
          "source": "Official Covran numbered firing arc; shaded sectors checked"
        }
      },
      {
        "id": "weapon_4",
        "weaponId": "twin-array",
        "mountNumber": 4,
        "section": "aft",
        "armour": 3,
        "damageBoxes": 6,
        "arc": {
          "verified": true,
          "start": 0,
          "end": 240,
          "coverageDegrees": 240,
          "orientation": "forward",
          "source": "Official Covran numbered firing arc; shaded sectors checked"
        }
      },
      {
        "id": "weapon_5",
        "weaponId": "guardian-array",
        "mountNumber": 5,
        "section": "forward",
        "armour": 3,
        "damageBoxes": 4,
        "arc": {
          "verified": true,
          "start": 180,
          "end": 60,
          "coverageDegrees": 240,
          "orientation": "forward",
          "source": "Official Covran numbered firing arc; shaded sectors checked"
        }
      },
      {
        "id": "weapon_6",
        "weaponId": "guardian-array",
        "mountNumber": 6,
        "section": "forward",
        "armour": 3,
        "damageBoxes": 4,
        "arc": {
          "verified": true,
          "start": 300,
          "end": 180,
          "coverageDegrees": 240,
          "orientation": "forward",
          "source": "Official Covran numbered firing arc; shaded sectors checked"
        }
      },
      {
        "id": "weapon_7",
        "weaponId": "guardian-array",
        "mountNumber": 7,
        "section": "aft",
        "armour": 3,
        "damageBoxes": 4,
        "arc": {
          "verified": true,
          "start": 120,
          "end": 0,
          "coverageDegrees": 240,
          "orientation": "forward",
          "source": "Official Covran numbered firing arc; shaded sectors checked"
        }
      },
      {
        "id": "weapon_8",
        "weaponId": "guardian-array",
        "mountNumber": 8,
        "section": "aft",
        "armour": 3,
        "damageBoxes": 4,
        "arc": {
          "verified": true,
          "start": 0,
          "end": 240,
          "coverageDegrees": 240,
          "orientation": "forward",
          "source": "Official Covran numbered firing arc; shaded sectors checked"
        }
      }
    ],
    "scs": {
      "systems": [
        {
          "id": "forward_structure",
          "kind": "structure",
          "section": "forward",
          "armour": 5,
          "verified": true,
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
          "damageBoxes": [
            {
              "id": "forward_structure:1",
              "rect": [
                297,
                284.5,
                303.75,
                291.25
              ]
            },
            {
              "id": "forward_structure:2",
              "rect": [
                303.75,
                284.5,
                310.5,
                291.25
              ]
            },
            {
              "id": "forward_structure:3",
              "rect": [
                310.5,
                284.5,
                317.25,
                291.25
              ]
            },
            {
              "id": "forward_structure:4",
              "rect": [
                317.25,
                284.5,
                324,
                291.25
              ]
            },
            {
              "id": "forward_structure:5",
              "rect": [
                297,
                291.25,
                303.75,
                298
              ]
            },
            {
              "id": "forward_structure:6",
              "rect": [
                303.75,
                291.25,
                310.5,
                298
              ]
            },
            {
              "id": "forward_structure:7",
              "rect": [
                310.5,
                291.25,
                317.25,
                298
              ]
            },
            {
              "id": "forward_structure:8",
              "rect": [
                317.25,
                291.25,
                324,
                298
              ]
            },
            {
              "id": "forward_structure:9",
              "rect": [
                297,
                298,
                303.75,
                304.75
              ]
            },
            {
              "id": "forward_structure:10",
              "rect": [
                303.75,
                298,
                310.5,
                304.75
              ]
            },
            {
              "id": "forward_structure:11",
              "rect": [
                310.5,
                298,
                317.25,
                304.75
              ]
            },
            {
              "id": "forward_structure:12",
              "rect": [
                317.25,
                298,
                324,
                304.75
              ]
            },
            {
              "id": "forward_structure:13",
              "rect": [
                297,
                304.75,
                303.75,
                311.5
              ]
            },
            {
              "id": "forward_structure:14",
              "rect": [
                303.75,
                304.75,
                310.5,
                311.5
              ]
            },
            {
              "id": "forward_structure:15",
              "rect": [
                310.5,
                304.75,
                317.25,
                311.5
              ]
            },
            {
              "id": "forward_structure:16",
              "rect": [
                317.25,
                304.75,
                324,
                311.5
              ]
            },
            {
              "id": "forward_structure:17",
              "rect": [
                297,
                311.5,
                303.75,
                318.25
              ]
            },
            {
              "id": "forward_structure:18",
              "rect": [
                303.75,
                311.5,
                310.5,
                318.25
              ]
            },
            {
              "id": "forward_structure:19",
              "rect": [
                310.5,
                311.5,
                317.25,
                318.25
              ]
            },
            {
              "id": "forward_structure:20",
              "rect": [
                317.25,
                311.5,
                324,
                318.25
              ]
            },
            {
              "id": "forward_structure:21",
              "rect": [
                297,
                318.25,
                303.75,
                325
              ]
            },
            {
              "id": "forward_structure:22",
              "rect": [
                303.75,
                318.25,
                310.5,
                325
              ]
            },
            {
              "id": "forward_structure:23",
              "rect": [
                310.5,
                318.25,
                317.25,
                325
              ]
            },
            {
              "id": "forward_structure:24",
              "rect": [
                317.25,
                318.25,
                324,
                325
              ]
            },
            {
              "id": "forward_structure:25",
              "rect": [
                297,
                325,
                303.75,
                331.75
              ]
            },
            {
              "id": "forward_structure:26",
              "rect": [
                303.75,
                325,
                310.5,
                331.75
              ]
            },
            {
              "id": "forward_structure:27",
              "rect": [
                310.5,
                325,
                317.25,
                331.75
              ]
            },
            {
              "id": "forward_structure:28",
              "rect": [
                317.25,
                325,
                324,
                331.75
              ]
            },
            {
              "id": "forward_structure:29",
              "rect": [
                297,
                331.75,
                303.75,
                338.5
              ]
            },
            {
              "id": "forward_structure:30",
              "rect": [
                303.75,
                331.75,
                310.5,
                338.5
              ]
            },
            {
              "id": "forward_structure:31",
              "rect": [
                310.5,
                331.75,
                317.25,
                338.5
              ]
            },
            {
              "id": "forward_structure:32",
              "rect": [
                317.25,
                331.75,
                324,
                338.5
              ]
            },
            {
              "id": "forward_structure:33",
              "rect": [
                297,
                338.5,
                303.75,
                345.25
              ]
            },
            {
              "id": "forward_structure:34",
              "rect": [
                303.75,
                338.5,
                310.5,
                345.25
              ]
            },
            {
              "id": "forward_structure:35",
              "rect": [
                310.5,
                338.5,
                317.25,
                345.25
              ]
            },
            {
              "id": "forward_structure:36",
              "rect": [
                317.25,
                338.5,
                324,
                345.25
              ]
            },
            {
              "id": "forward_structure:37",
              "rect": [
                297,
                345.25,
                303.75,
                352
              ]
            },
            {
              "id": "forward_structure:38",
              "rect": [
                303.75,
                345.25,
                310.5,
                352
              ]
            },
            {
              "id": "forward_structure:39",
              "rect": [
                310.5,
                345.25,
                317.25,
                352
              ]
            },
            {
              "id": "forward_structure:40",
              "rect": [
                317.25,
                345.25,
                324,
                352
              ]
            }
          ]
        },
        {
          "id": "aft_structure",
          "kind": "structure",
          "section": "aft",
          "armour": 5,
          "verified": true,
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
          "damageBoxes": [
            {
              "id": "aft_structure:1",
              "rect": [
                297,
                606.25,
                303.75,
                613
              ]
            },
            {
              "id": "aft_structure:2",
              "rect": [
                303.75,
                606.25,
                310.5,
                613
              ]
            },
            {
              "id": "aft_structure:3",
              "rect": [
                310.5,
                606.25,
                317.25,
                613
              ]
            },
            {
              "id": "aft_structure:4",
              "rect": [
                317.25,
                606.25,
                324,
                613
              ]
            },
            {
              "id": "aft_structure:5",
              "rect": [
                297,
                613,
                303.75,
                619.75
              ]
            },
            {
              "id": "aft_structure:6",
              "rect": [
                303.75,
                613,
                310.5,
                619.75
              ]
            },
            {
              "id": "aft_structure:7",
              "rect": [
                310.5,
                613,
                317.25,
                619.75
              ]
            },
            {
              "id": "aft_structure:8",
              "rect": [
                317.25,
                613,
                324,
                619.75
              ]
            },
            {
              "id": "aft_structure:9",
              "rect": [
                297,
                619.75,
                303.75,
                626.5
              ]
            },
            {
              "id": "aft_structure:10",
              "rect": [
                303.75,
                619.75,
                310.5,
                626.5
              ]
            },
            {
              "id": "aft_structure:11",
              "rect": [
                310.5,
                619.75,
                317.25,
                626.5
              ]
            },
            {
              "id": "aft_structure:12",
              "rect": [
                317.25,
                619.75,
                324,
                626.5
              ]
            },
            {
              "id": "aft_structure:13",
              "rect": [
                297,
                626.5,
                303.75,
                633.25
              ]
            },
            {
              "id": "aft_structure:14",
              "rect": [
                303.75,
                626.5,
                310.5,
                633.25
              ]
            },
            {
              "id": "aft_structure:15",
              "rect": [
                310.5,
                626.5,
                317.25,
                633.25
              ]
            },
            {
              "id": "aft_structure:16",
              "rect": [
                317.25,
                626.5,
                324,
                633.25
              ]
            },
            {
              "id": "aft_structure:17",
              "rect": [
                297,
                633.25,
                303.75,
                640
              ]
            },
            {
              "id": "aft_structure:18",
              "rect": [
                303.75,
                633.25,
                310.5,
                640
              ]
            },
            {
              "id": "aft_structure:19",
              "rect": [
                310.5,
                633.25,
                317.25,
                640
              ]
            },
            {
              "id": "aft_structure:20",
              "rect": [
                317.25,
                633.25,
                324,
                640
              ]
            },
            {
              "id": "aft_structure:21",
              "rect": [
                297,
                640,
                303.75,
                646.75
              ]
            },
            {
              "id": "aft_structure:22",
              "rect": [
                303.75,
                640,
                310.5,
                646.75
              ]
            },
            {
              "id": "aft_structure:23",
              "rect": [
                310.5,
                640,
                317.25,
                646.75
              ]
            },
            {
              "id": "aft_structure:24",
              "rect": [
                317.25,
                640,
                324,
                646.75
              ]
            },
            {
              "id": "aft_structure:25",
              "rect": [
                297,
                646.75,
                303.75,
                653.5
              ]
            },
            {
              "id": "aft_structure:26",
              "rect": [
                303.75,
                646.75,
                310.5,
                653.5
              ]
            },
            {
              "id": "aft_structure:27",
              "rect": [
                310.5,
                646.75,
                317.25,
                653.5
              ]
            },
            {
              "id": "aft_structure:28",
              "rect": [
                317.25,
                646.75,
                324,
                653.5
              ]
            },
            {
              "id": "aft_structure:29",
              "rect": [
                297,
                653.5,
                303.75,
                660.25
              ]
            },
            {
              "id": "aft_structure:30",
              "rect": [
                303.75,
                653.5,
                310.5,
                660.25
              ]
            },
            {
              "id": "aft_structure:31",
              "rect": [
                310.5,
                653.5,
                317.25,
                660.25
              ]
            },
            {
              "id": "aft_structure:32",
              "rect": [
                317.25,
                653.5,
                324,
                660.25
              ]
            },
            {
              "id": "aft_structure:33",
              "rect": [
                297,
                660.25,
                303.75,
                667
              ]
            },
            {
              "id": "aft_structure:34",
              "rect": [
                303.75,
                660.25,
                310.5,
                667
              ]
            },
            {
              "id": "aft_structure:35",
              "rect": [
                310.5,
                660.25,
                317.25,
                667
              ]
            },
            {
              "id": "aft_structure:36",
              "rect": [
                317.25,
                660.25,
                324,
                667
              ]
            },
            {
              "id": "aft_structure:37",
              "rect": [
                297,
                667,
                303.75,
                673.75
              ]
            },
            {
              "id": "aft_structure:38",
              "rect": [
                303.75,
                667,
                310.5,
                673.75
              ]
            },
            {
              "id": "aft_structure:39",
              "rect": [
                310.5,
                667,
                317.25,
                673.75
              ]
            },
            {
              "id": "aft_structure:40",
              "rect": [
                317.25,
                667,
                324,
                673.75
              ]
            }
          ]
        },
        {
          "id": "port_structure",
          "kind": "structure",
          "section": "port",
          "armour": 5,
          "verified": true,
          "boxes": 45,
          "rows": [
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            3
          ],
          "damageBoxes": [
            {
              "id": "port_structure:1",
              "rect": [
                173.292,
                475.75,
                180.042,
                482.5
              ]
            },
            {
              "id": "port_structure:2",
              "rect": [
                180.042,
                475.75,
                186.792,
                482.5
              ]
            },
            {
              "id": "port_structure:3",
              "rect": [
                186.792,
                475.75,
                193.542,
                482.5
              ]
            },
            {
              "id": "port_structure:4",
              "rect": [
                173.25,
                482.5,
                180,
                489.25
              ]
            },
            {
              "id": "port_structure:5",
              "rect": [
                180,
                482.5,
                186.75,
                489.25
              ]
            },
            {
              "id": "port_structure:6",
              "rect": [
                186.75,
                482.5,
                193.5,
                489.25
              ]
            },
            {
              "id": "port_structure:7",
              "rect": [
                173.25,
                489.25,
                180,
                496
              ]
            },
            {
              "id": "port_structure:8",
              "rect": [
                180,
                489.25,
                186.75,
                496
              ]
            },
            {
              "id": "port_structure:9",
              "rect": [
                186.75,
                489.25,
                193.5,
                496
              ]
            },
            {
              "id": "port_structure:10",
              "rect": [
                173.25,
                496,
                180,
                502.75
              ]
            },
            {
              "id": "port_structure:11",
              "rect": [
                180,
                496,
                186.75,
                502.75
              ]
            },
            {
              "id": "port_structure:12",
              "rect": [
                186.75,
                496,
                193.5,
                502.75
              ]
            },
            {
              "id": "port_structure:13",
              "rect": [
                173.25,
                502.75,
                180,
                509.5
              ]
            },
            {
              "id": "port_structure:14",
              "rect": [
                180,
                502.75,
                186.75,
                509.5
              ]
            },
            {
              "id": "port_structure:15",
              "rect": [
                186.75,
                502.75,
                193.5,
                509.5
              ]
            },
            {
              "id": "port_structure:16",
              "rect": [
                173.25,
                509.5,
                180,
                516.25
              ]
            },
            {
              "id": "port_structure:17",
              "rect": [
                180,
                509.5,
                186.75,
                516.25
              ]
            },
            {
              "id": "port_structure:18",
              "rect": [
                186.75,
                509.5,
                193.5,
                516.25
              ]
            },
            {
              "id": "port_structure:19",
              "rect": [
                173.25,
                516.25,
                180,
                523
              ]
            },
            {
              "id": "port_structure:20",
              "rect": [
                180,
                516.25,
                186.75,
                523
              ]
            },
            {
              "id": "port_structure:21",
              "rect": [
                186.75,
                516.25,
                193.5,
                523
              ]
            },
            {
              "id": "port_structure:22",
              "rect": [
                173.25,
                523,
                180,
                529.75
              ]
            },
            {
              "id": "port_structure:23",
              "rect": [
                180,
                523,
                186.75,
                529.75
              ]
            },
            {
              "id": "port_structure:24",
              "rect": [
                186.75,
                523,
                193.5,
                529.75
              ]
            },
            {
              "id": "port_structure:25",
              "rect": [
                173.25,
                529.75,
                180,
                536.5
              ]
            },
            {
              "id": "port_structure:26",
              "rect": [
                180,
                529.75,
                186.75,
                536.5
              ]
            },
            {
              "id": "port_structure:27",
              "rect": [
                186.75,
                529.75,
                193.5,
                536.5
              ]
            },
            {
              "id": "port_structure:28",
              "rect": [
                173.25,
                536.5,
                180,
                543.25
              ]
            },
            {
              "id": "port_structure:29",
              "rect": [
                180,
                536.5,
                186.75,
                543.25
              ]
            },
            {
              "id": "port_structure:30",
              "rect": [
                186.75,
                536.5,
                193.5,
                543.25
              ]
            },
            {
              "id": "port_structure:31",
              "rect": [
                173.25,
                543.25,
                180,
                550
              ]
            },
            {
              "id": "port_structure:32",
              "rect": [
                180,
                543.25,
                186.75,
                550
              ]
            },
            {
              "id": "port_structure:33",
              "rect": [
                186.75,
                543.25,
                193.5,
                550
              ]
            },
            {
              "id": "port_structure:34",
              "rect": [
                173.25,
                550,
                180,
                556.75
              ]
            },
            {
              "id": "port_structure:35",
              "rect": [
                180,
                550,
                186.75,
                556.75
              ]
            },
            {
              "id": "port_structure:36",
              "rect": [
                186.75,
                550,
                193.5,
                556.75
              ]
            },
            {
              "id": "port_structure:37",
              "rect": [
                173.25,
                556.75,
                180,
                563.5
              ]
            },
            {
              "id": "port_structure:38",
              "rect": [
                180,
                556.75,
                186.75,
                563.5
              ]
            },
            {
              "id": "port_structure:39",
              "rect": [
                186.75,
                556.75,
                193.5,
                563.5
              ]
            },
            {
              "id": "port_structure:40",
              "rect": [
                173.25,
                563.5,
                180,
                570.25
              ]
            },
            {
              "id": "port_structure:41",
              "rect": [
                180,
                563.5,
                186.75,
                570.25
              ]
            },
            {
              "id": "port_structure:42",
              "rect": [
                186.75,
                563.5,
                193.5,
                570.25
              ]
            },
            {
              "id": "port_structure:43",
              "rect": [
                173.25,
                570.25,
                180,
                577
              ]
            },
            {
              "id": "port_structure:44",
              "rect": [
                180,
                570.25,
                186.75,
                577
              ]
            },
            {
              "id": "port_structure:45",
              "rect": [
                186.75,
                570.25,
                193.5,
                577
              ]
            }
          ]
        },
        {
          "id": "starboard_structure",
          "kind": "structure",
          "section": "starboard",
          "armour": 5,
          "verified": true,
          "boxes": 45,
          "rows": [
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            3
          ],
          "damageBoxes": [
            {
              "id": "starboard_structure:1",
              "rect": [
                432.042,
                477,
                438.792,
                483.75
              ]
            },
            {
              "id": "starboard_structure:2",
              "rect": [
                438.792,
                477,
                445.542,
                483.75
              ]
            },
            {
              "id": "starboard_structure:3",
              "rect": [
                445.542,
                477,
                452.292,
                483.75
              ]
            },
            {
              "id": "starboard_structure:4",
              "rect": [
                432,
                483.75,
                438.75,
                490.5
              ]
            },
            {
              "id": "starboard_structure:5",
              "rect": [
                438.75,
                483.75,
                445.5,
                490.5
              ]
            },
            {
              "id": "starboard_structure:6",
              "rect": [
                445.5,
                483.75,
                452.25,
                490.5
              ]
            },
            {
              "id": "starboard_structure:7",
              "rect": [
                432,
                490.5,
                438.75,
                497.25
              ]
            },
            {
              "id": "starboard_structure:8",
              "rect": [
                438.75,
                490.5,
                445.5,
                497.25
              ]
            },
            {
              "id": "starboard_structure:9",
              "rect": [
                445.5,
                490.5,
                452.25,
                497.25
              ]
            },
            {
              "id": "starboard_structure:10",
              "rect": [
                432,
                497.25,
                438.75,
                504
              ]
            },
            {
              "id": "starboard_structure:11",
              "rect": [
                438.75,
                497.25,
                445.5,
                504
              ]
            },
            {
              "id": "starboard_structure:12",
              "rect": [
                445.5,
                497.25,
                452.25,
                504
              ]
            },
            {
              "id": "starboard_structure:13",
              "rect": [
                432,
                504,
                438.75,
                510.75
              ]
            },
            {
              "id": "starboard_structure:14",
              "rect": [
                438.75,
                504,
                445.5,
                510.75
              ]
            },
            {
              "id": "starboard_structure:15",
              "rect": [
                445.5,
                504,
                452.25,
                510.75
              ]
            },
            {
              "id": "starboard_structure:16",
              "rect": [
                432,
                510.75,
                438.75,
                517.5
              ]
            },
            {
              "id": "starboard_structure:17",
              "rect": [
                438.75,
                510.75,
                445.5,
                517.5
              ]
            },
            {
              "id": "starboard_structure:18",
              "rect": [
                445.5,
                510.75,
                452.25,
                517.5
              ]
            },
            {
              "id": "starboard_structure:19",
              "rect": [
                432,
                517.5,
                438.75,
                524.25
              ]
            },
            {
              "id": "starboard_structure:20",
              "rect": [
                438.75,
                517.5,
                445.5,
                524.25
              ]
            },
            {
              "id": "starboard_structure:21",
              "rect": [
                445.5,
                517.5,
                452.25,
                524.25
              ]
            },
            {
              "id": "starboard_structure:22",
              "rect": [
                432,
                524.25,
                438.75,
                531
              ]
            },
            {
              "id": "starboard_structure:23",
              "rect": [
                438.75,
                524.25,
                445.5,
                531
              ]
            },
            {
              "id": "starboard_structure:24",
              "rect": [
                445.5,
                524.25,
                452.25,
                531
              ]
            },
            {
              "id": "starboard_structure:25",
              "rect": [
                432,
                531,
                438.75,
                537.75
              ]
            },
            {
              "id": "starboard_structure:26",
              "rect": [
                438.75,
                531,
                445.5,
                537.75
              ]
            },
            {
              "id": "starboard_structure:27",
              "rect": [
                445.5,
                531,
                452.25,
                537.75
              ]
            },
            {
              "id": "starboard_structure:28",
              "rect": [
                432,
                537.75,
                438.75,
                544.5
              ]
            },
            {
              "id": "starboard_structure:29",
              "rect": [
                438.75,
                537.75,
                445.5,
                544.5
              ]
            },
            {
              "id": "starboard_structure:30",
              "rect": [
                445.5,
                537.75,
                452.25,
                544.5
              ]
            },
            {
              "id": "starboard_structure:31",
              "rect": [
                432,
                544.5,
                438.75,
                551.25
              ]
            },
            {
              "id": "starboard_structure:32",
              "rect": [
                438.75,
                544.5,
                445.5,
                551.25
              ]
            },
            {
              "id": "starboard_structure:33",
              "rect": [
                445.5,
                544.5,
                452.25,
                551.25
              ]
            },
            {
              "id": "starboard_structure:34",
              "rect": [
                432,
                551.25,
                438.75,
                558
              ]
            },
            {
              "id": "starboard_structure:35",
              "rect": [
                438.75,
                551.25,
                445.5,
                558
              ]
            },
            {
              "id": "starboard_structure:36",
              "rect": [
                445.5,
                551.25,
                452.25,
                558
              ]
            },
            {
              "id": "starboard_structure:37",
              "rect": [
                432,
                558,
                438.75,
                564.75
              ]
            },
            {
              "id": "starboard_structure:38",
              "rect": [
                438.75,
                558,
                445.5,
                564.75
              ]
            },
            {
              "id": "starboard_structure:39",
              "rect": [
                445.5,
                558,
                452.25,
                564.75
              ]
            },
            {
              "id": "starboard_structure:40",
              "rect": [
                432,
                564.75,
                438.75,
                571.5
              ]
            },
            {
              "id": "starboard_structure:41",
              "rect": [
                438.75,
                564.75,
                445.5,
                571.5
              ]
            },
            {
              "id": "starboard_structure:42",
              "rect": [
                445.5,
                564.75,
                452.25,
                571.5
              ]
            },
            {
              "id": "starboard_structure:43",
              "rect": [
                432,
                571.5,
                438.75,
                578.25
              ]
            },
            {
              "id": "starboard_structure:44",
              "rect": [
                438.75,
                571.5,
                445.5,
                578.25
              ]
            },
            {
              "id": "starboard_structure:45",
              "rect": [
                445.5,
                571.5,
                452.25,
                578.25
              ]
            }
          ]
        },
        {
          "id": "primary_structure",
          "kind": "structure",
          "section": "primary",
          "armour": 6,
          "verified": true,
          "boxes": 36,
          "rows": [
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            3
          ],
          "damageBoxes": [
            {
              "id": "primary_structure:1",
              "rect": [
                300.375,
                392.5,
                307.125,
                399.25
              ]
            },
            {
              "id": "primary_structure:2",
              "rect": [
                307.125,
                392.5,
                313.875,
                399.25
              ]
            },
            {
              "id": "primary_structure:3",
              "rect": [
                313.875,
                392.5,
                320.625,
                399.25
              ]
            },
            {
              "id": "primary_structure:4",
              "rect": [
                300.5,
                399.25,
                307.25,
                406
              ]
            },
            {
              "id": "primary_structure:5",
              "rect": [
                307.25,
                399.25,
                314,
                406
              ]
            },
            {
              "id": "primary_structure:6",
              "rect": [
                314,
                399.25,
                320.75,
                406
              ]
            },
            {
              "id": "primary_structure:7",
              "rect": [
                300.5,
                406,
                307.25,
                412.75
              ]
            },
            {
              "id": "primary_structure:8",
              "rect": [
                307.25,
                406,
                314,
                412.75
              ]
            },
            {
              "id": "primary_structure:9",
              "rect": [
                314,
                406,
                320.75,
                412.75
              ]
            },
            {
              "id": "primary_structure:10",
              "rect": [
                300.5,
                412.75,
                307.25,
                419.5
              ]
            },
            {
              "id": "primary_structure:11",
              "rect": [
                307.25,
                412.75,
                314,
                419.5
              ]
            },
            {
              "id": "primary_structure:12",
              "rect": [
                314,
                412.75,
                320.75,
                419.5
              ]
            },
            {
              "id": "primary_structure:13",
              "rect": [
                300.5,
                419.5,
                307.25,
                426.25
              ]
            },
            {
              "id": "primary_structure:14",
              "rect": [
                307.25,
                419.5,
                314,
                426.25
              ]
            },
            {
              "id": "primary_structure:15",
              "rect": [
                314,
                419.5,
                320.75,
                426.25
              ]
            },
            {
              "id": "primary_structure:16",
              "rect": [
                300.5,
                426.25,
                307.25,
                433
              ]
            },
            {
              "id": "primary_structure:17",
              "rect": [
                307.25,
                426.25,
                314,
                433
              ]
            },
            {
              "id": "primary_structure:18",
              "rect": [
                314,
                426.25,
                320.75,
                433
              ]
            },
            {
              "id": "primary_structure:19",
              "rect": [
                300.5,
                433,
                307.25,
                439.75
              ]
            },
            {
              "id": "primary_structure:20",
              "rect": [
                307.25,
                433,
                314,
                439.75
              ]
            },
            {
              "id": "primary_structure:21",
              "rect": [
                314,
                433,
                320.75,
                439.75
              ]
            },
            {
              "id": "primary_structure:22",
              "rect": [
                300.5,
                439.75,
                307.25,
                446.5
              ]
            },
            {
              "id": "primary_structure:23",
              "rect": [
                307.25,
                439.75,
                314,
                446.5
              ]
            },
            {
              "id": "primary_structure:24",
              "rect": [
                314,
                439.75,
                320.75,
                446.5
              ]
            },
            {
              "id": "primary_structure:25",
              "rect": [
                300.5,
                446.5,
                307.25,
                453.25
              ]
            },
            {
              "id": "primary_structure:26",
              "rect": [
                307.25,
                446.5,
                314,
                453.25
              ]
            },
            {
              "id": "primary_structure:27",
              "rect": [
                314,
                446.5,
                320.75,
                453.25
              ]
            },
            {
              "id": "primary_structure:28",
              "rect": [
                300.5,
                453.25,
                307.25,
                460
              ]
            },
            {
              "id": "primary_structure:29",
              "rect": [
                307.25,
                453.25,
                314,
                460
              ]
            },
            {
              "id": "primary_structure:30",
              "rect": [
                314,
                453.25,
                320.75,
                460
              ]
            },
            {
              "id": "primary_structure:31",
              "rect": [
                300.5,
                460,
                307.25,
                466.75
              ]
            },
            {
              "id": "primary_structure:32",
              "rect": [
                307.25,
                460,
                314,
                466.75
              ]
            },
            {
              "id": "primary_structure:33",
              "rect": [
                314,
                460,
                320.75,
                466.75
              ]
            },
            {
              "id": "primary_structure:34",
              "rect": [
                300.5,
                466.75,
                307.25,
                473.5
              ]
            },
            {
              "id": "primary_structure:35",
              "rect": [
                307.25,
                466.75,
                314,
                473.5
              ]
            },
            {
              "id": "primary_structure:36",
              "rect": [
                314,
                466.75,
                320.75,
                473.5
              ]
            }
          ]
        },
        {
          "id": "retro_thrust",
          "kind": "thruster",
          "section": "forward",
          "armour": 5,
          "verified": true,
          "boxes": 15,
          "rows": [
            5,
            5,
            5
          ],
          "damageBoxes": [
            {
              "id": "retro_thrust:1",
              "rect": [
                292.5,
                212.5,
                299.25,
                219.25
              ]
            },
            {
              "id": "retro_thrust:2",
              "rect": [
                299.25,
                212.5,
                306,
                219.25
              ]
            },
            {
              "id": "retro_thrust:3",
              "rect": [
                306,
                212.5,
                312.75,
                219.25
              ]
            },
            {
              "id": "retro_thrust:4",
              "rect": [
                312.75,
                212.5,
                319.5,
                219.25
              ]
            },
            {
              "id": "retro_thrust:5",
              "rect": [
                319.5,
                212.5,
                326.25,
                219.25
              ]
            },
            {
              "id": "retro_thrust:6",
              "rect": [
                292.5,
                219.25,
                299.25,
                226
              ]
            },
            {
              "id": "retro_thrust:7",
              "rect": [
                299.25,
                219.25,
                306,
                226
              ]
            },
            {
              "id": "retro_thrust:8",
              "rect": [
                306,
                219.25,
                312.75,
                226
              ]
            },
            {
              "id": "retro_thrust:9",
              "rect": [
                312.75,
                219.25,
                319.5,
                226
              ]
            },
            {
              "id": "retro_thrust:10",
              "rect": [
                319.5,
                219.25,
                326.25,
                226
              ]
            },
            {
              "id": "retro_thrust:11",
              "rect": [
                292.5,
                226,
                299.25,
                232.75
              ]
            },
            {
              "id": "retro_thrust:12",
              "rect": [
                299.25,
                226,
                306,
                232.75
              ]
            },
            {
              "id": "retro_thrust:13",
              "rect": [
                306,
                226,
                312.75,
                232.75
              ]
            },
            {
              "id": "retro_thrust:14",
              "rect": [
                312.75,
                226,
                319.5,
                232.75
              ]
            },
            {
              "id": "retro_thrust:15",
              "rect": [
                319.5,
                226,
                326.25,
                232.75
              ]
            }
          ],
          "iconValue": 6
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
                166.636,
                414,
                173.386,
                420.75
              ]
            },
            {
              "id": "port_thrust:2",
              "rect": [
                173.386,
                414,
                180.136,
                420.75
              ]
            },
            {
              "id": "port_thrust:3",
              "rect": [
                180,
                414,
                186.75,
                420.75
              ]
            },
            {
              "id": "port_thrust:4",
              "rect": [
                166.636,
                420.75,
                173.386,
                427.5
              ]
            },
            {
              "id": "port_thrust:5",
              "rect": [
                173.386,
                420.75,
                180.136,
                427.5
              ]
            },
            {
              "id": "port_thrust:6",
              "rect": [
                180.136,
                420.75,
                186.886,
                427.5
              ]
            },
            {
              "id": "port_thrust:7",
              "rect": [
                166.636,
                427.5,
                173.386,
                434.25
              ]
            },
            {
              "id": "port_thrust:8",
              "rect": [
                173.386,
                427.5,
                180.136,
                434.25
              ]
            },
            {
              "id": "port_thrust:9",
              "rect": [
                180.136,
                427.5,
                186.886,
                434.25
              ]
            },
            {
              "id": "port_thrust:10",
              "rect": [
                166.636,
                434.25,
                173.386,
                441
              ]
            },
            {
              "id": "port_thrust:11",
              "rect": [
                173.386,
                434.25,
                180.136,
                441
              ]
            },
            {
              "id": "port_thrust:12",
              "rect": [
                180.136,
                434.25,
                186.886,
                441
              ]
            },
            {
              "id": "port_thrust:13",
              "rect": [
                166.636,
                441,
                173.386,
                447.75
              ]
            },
            {
              "id": "port_thrust:14",
              "rect": [
                173.386,
                441,
                180.136,
                447.75
              ]
            },
            {
              "id": "port_thrust:15",
              "rect": [
                180,
                441,
                186.75,
                447.75
              ]
            }
          ],
          "iconValue": 4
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
                432,
                414.5,
                438.75,
                421.25
              ]
            },
            {
              "id": "starboard_thrust:2",
              "rect": [
                438.75,
                414.5,
                445.5,
                421.25
              ]
            },
            {
              "id": "starboard_thrust:3",
              "rect": [
                445.5,
                414.5,
                452.25,
                421.25
              ]
            },
            {
              "id": "starboard_thrust:4",
              "rect": [
                432,
                421.25,
                438.75,
                428
              ]
            },
            {
              "id": "starboard_thrust:5",
              "rect": [
                438.75,
                421.25,
                445.5,
                428
              ]
            },
            {
              "id": "starboard_thrust:6",
              "rect": [
                445.5,
                421.25,
                452.25,
                428
              ]
            },
            {
              "id": "starboard_thrust:7",
              "rect": [
                432,
                428,
                438.75,
                434.75
              ]
            },
            {
              "id": "starboard_thrust:8",
              "rect": [
                438.75,
                428,
                445.5,
                434.75
              ]
            },
            {
              "id": "starboard_thrust:9",
              "rect": [
                445.5,
                428,
                452.25,
                434.75
              ]
            },
            {
              "id": "starboard_thrust:10",
              "rect": [
                432,
                434.75,
                438.75,
                441.5
              ]
            },
            {
              "id": "starboard_thrust:11",
              "rect": [
                438.75,
                434.75,
                445.5,
                441.5
              ]
            },
            {
              "id": "starboard_thrust:12",
              "rect": [
                445.5,
                434.75,
                452.25,
                441.5
              ]
            },
            {
              "id": "starboard_thrust:13",
              "rect": [
                432,
                441.5,
                438.75,
                448.25
              ]
            },
            {
              "id": "starboard_thrust:14",
              "rect": [
                438.75,
                441.5,
                445.5,
                448.25
              ]
            },
            {
              "id": "starboard_thrust:15",
              "rect": [
                445.5,
                441.5,
                452.25,
                448.25
              ]
            }
          ],
          "iconValue": 4
        },
        {
          "id": "aft_port_thrust",
          "kind": "thruster",
          "section": "aft",
          "armour": 5,
          "verified": true,
          "boxes": 10,
          "rows": [
            5,
            5
          ],
          "damageBoxes": [
            {
              "id": "aft_port_thrust:1",
              "rect": [
                246.5,
                635.499,
                253.25,
                642.249
              ]
            },
            {
              "id": "aft_port_thrust:2",
              "rect": [
                253.25,
                635.499,
                260,
                642.249
              ]
            },
            {
              "id": "aft_port_thrust:3",
              "rect": [
                260,
                635.499,
                266.75,
                642.249
              ]
            },
            {
              "id": "aft_port_thrust:4",
              "rect": [
                266.75,
                635.499,
                273.5,
                642.249
              ]
            },
            {
              "id": "aft_port_thrust:5",
              "rect": [
                273.5,
                635.499,
                280.25,
                642.249
              ]
            },
            {
              "id": "aft_port_thrust:6",
              "rect": [
                246.5,
                642.249,
                253.25,
                648.999
              ]
            },
            {
              "id": "aft_port_thrust:7",
              "rect": [
                253.25,
                642.249,
                260,
                648.999
              ]
            },
            {
              "id": "aft_port_thrust:8",
              "rect": [
                260,
                642.249,
                266.75,
                648.999
              ]
            },
            {
              "id": "aft_port_thrust:9",
              "rect": [
                266.75,
                642.249,
                273.5,
                648.999
              ]
            },
            {
              "id": "aft_port_thrust:10",
              "rect": [
                273.5,
                642.249,
                280.25,
                648.999
              ]
            }
          ],
          "iconValue": 4
        },
        {
          "id": "aft_starboard_thrust",
          "kind": "thruster",
          "section": "aft",
          "armour": 5,
          "verified": true,
          "boxes": 10,
          "rows": [
            5,
            5
          ],
          "damageBoxes": [
            {
              "id": "aft_starboard_thrust:1",
              "rect": [
                341,
                635.499,
                347.75,
                642.249
              ]
            },
            {
              "id": "aft_starboard_thrust:2",
              "rect": [
                347.75,
                635.499,
                354.5,
                642.249
              ]
            },
            {
              "id": "aft_starboard_thrust:3",
              "rect": [
                354.5,
                635.499,
                361.25,
                642.249
              ]
            },
            {
              "id": "aft_starboard_thrust:4",
              "rect": [
                361.25,
                635.499,
                368,
                642.249
              ]
            },
            {
              "id": "aft_starboard_thrust:5",
              "rect": [
                368,
                635.499,
                374.75,
                642.249
              ]
            },
            {
              "id": "aft_starboard_thrust:6",
              "rect": [
                341,
                642.249,
                347.75,
                648.999
              ]
            },
            {
              "id": "aft_starboard_thrust:7",
              "rect": [
                347.75,
                642.249,
                354.5,
                648.999
              ]
            },
            {
              "id": "aft_starboard_thrust:8",
              "rect": [
                354.5,
                642.249,
                361.25,
                648.999
              ]
            },
            {
              "id": "aft_starboard_thrust:9",
              "rect": [
                361.25,
                642.249,
                368,
                648.999
              ]
            },
            {
              "id": "aft_starboard_thrust:10",
              "rect": [
                368,
                642.249,
                374.75,
                648.999
              ]
            }
          ],
          "iconValue": 4
        },
        {
          "id": "engine",
          "kind": "engine",
          "section": "primary",
          "armour": 6,
          "verified": true,
          "boxes": 16,
          "rows": [
            3,
            5,
            5,
            3
          ],
          "damageBoxes": [
            {
              "id": "engine:1",
              "rect": [
                247.5,
                433,
                254.25,
                439.75
              ]
            },
            {
              "id": "engine:2",
              "rect": [
                254.25,
                433,
                261,
                439.75
              ]
            },
            {
              "id": "engine:3",
              "rect": [
                261,
                433,
                267.75,
                439.75
              ]
            },
            {
              "id": "engine:4",
              "rect": [
                240.75,
                439.75,
                247.5,
                446.5
              ]
            },
            {
              "id": "engine:5",
              "rect": [
                247.5,
                439.75,
                254.25,
                446.5
              ]
            },
            {
              "id": "engine:6",
              "rect": [
                254.25,
                439.75,
                261,
                446.5
              ]
            },
            {
              "id": "engine:7",
              "rect": [
                261,
                439.75,
                267.75,
                446.5
              ]
            },
            {
              "id": "engine:8",
              "rect": [
                267.75,
                439.75,
                274.5,
                446.5
              ]
            },
            {
              "id": "engine:9",
              "rect": [
                240.75,
                446.5,
                247.5,
                453.25
              ]
            },
            {
              "id": "engine:10",
              "rect": [
                247.5,
                446.5,
                254.25,
                453.25
              ]
            },
            {
              "id": "engine:11",
              "rect": [
                254.25,
                446.5,
                261,
                453.25
              ]
            },
            {
              "id": "engine:12",
              "rect": [
                261,
                446.5,
                267.75,
                453.25
              ]
            },
            {
              "id": "engine:13",
              "rect": [
                267.75,
                446.5,
                274.5,
                453.25
              ]
            },
            {
              "id": "engine:14",
              "rect": [
                247.5,
                453.25,
                254.25,
                460
              ]
            },
            {
              "id": "engine:15",
              "rect": [
                254.25,
                453.25,
                261,
                460
              ]
            },
            {
              "id": "engine:16",
              "rect": [
                261,
                453.25,
                267.75,
                460
              ]
            }
          ],
          "iconValue": 8
        },
        {
          "id": "command",
          "kind": "command",
          "section": "primary",
          "armour": 6,
          "verified": true,
          "boxes": 16,
          "rows": [
            2,
            4,
            4,
            4,
            2
          ],
          "damageBoxes": [
            {
              "id": "command:1",
              "rect": [
                364.5,
                428.5,
                371.25,
                435.25
              ]
            },
            {
              "id": "command:2",
              "rect": [
                371.25,
                428.5,
                378,
                435.25
              ]
            },
            {
              "id": "command:3",
              "rect": [
                357.75,
                435.25,
                364.5,
                442
              ]
            },
            {
              "id": "command:4",
              "rect": [
                364.5,
                435.25,
                371.25,
                442
              ]
            },
            {
              "id": "command:5",
              "rect": [
                371.25,
                435.25,
                378,
                442
              ]
            },
            {
              "id": "command:6",
              "rect": [
                378,
                435.25,
                384.75,
                442
              ]
            },
            {
              "id": "command:7",
              "rect": [
                357.75,
                442,
                364.5,
                448.75
              ]
            },
            {
              "id": "command:8",
              "rect": [
                364.5,
                442,
                371.25,
                448.75
              ]
            },
            {
              "id": "command:9",
              "rect": [
                371.25,
                442,
                378,
                448.75
              ]
            },
            {
              "id": "command:10",
              "rect": [
                378,
                442,
                384.75,
                448.75
              ]
            },
            {
              "id": "command:11",
              "rect": [
                357.75,
                448.75,
                364.5,
                455.5
              ]
            },
            {
              "id": "command:12",
              "rect": [
                364.5,
                448.75,
                371.25,
                455.5
              ]
            },
            {
              "id": "command:13",
              "rect": [
                371.25,
                448.75,
                378,
                455.5
              ]
            },
            {
              "id": "command:14",
              "rect": [
                378,
                448.75,
                384.75,
                455.5
              ]
            },
            {
              "id": "command:15",
              "rect": [
                364.5,
                455.5,
                371.25,
                462.25
              ]
            },
            {
              "id": "command:16",
              "rect": [
                371.25,
                455.5,
                378,
                462.25
              ]
            }
          ]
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
                249.75,
                523,
                256.5,
                529.75
              ]
            },
            {
              "id": "hangar:2",
              "rect": [
                256.5,
                523,
                263.25,
                529.75
              ]
            }
          ],
          "iconValue": 1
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
                297,
                511.75,
                303.75,
                518.5
              ]
            },
            {
              "id": "sensors:2",
              "rect": [
                303.75,
                511.75,
                310.5,
                518.5
              ]
            },
            {
              "id": "sensors:3",
              "rect": [
                310.5,
                511.75,
                317.25,
                518.5
              ]
            },
            {
              "id": "sensors:4",
              "rect": [
                317.25,
                511.75,
                324,
                518.5
              ]
            },
            {
              "id": "sensors:5",
              "rect": [
                297,
                518.5,
                303.75,
                525.25
              ]
            },
            {
              "id": "sensors:6",
              "rect": [
                303.75,
                518.5,
                310.5,
                525.25
              ]
            },
            {
              "id": "sensors:7",
              "rect": [
                310.5,
                518.5,
                317.25,
                525.25
              ]
            },
            {
              "id": "sensors:8",
              "rect": [
                317.25,
                518.5,
                324,
                525.25
              ]
            },
            {
              "id": "sensors:9",
              "rect": [
                297,
                525.25,
                303.75,
                532
              ]
            },
            {
              "id": "sensors:10",
              "rect": [
                303.75,
                525.25,
                310.5,
                532
              ]
            },
            {
              "id": "sensors:11",
              "rect": [
                310.5,
                525.25,
                317.25,
                532
              ]
            },
            {
              "id": "sensors:12",
              "rect": [
                317.25,
                525.25,
                324,
                532
              ]
            },
            {
              "id": "sensors:13",
              "rect": [
                297,
                532,
                303.75,
                538.75
              ]
            },
            {
              "id": "sensors:14",
              "rect": [
                303.75,
                532,
                310.5,
                538.75
              ]
            },
            {
              "id": "sensors:15",
              "rect": [
                310.5,
                532,
                317.25,
                538.75
              ]
            },
            {
              "id": "sensors:16",
              "rect": [
                317.25,
                532,
                324,
                538.75
              ]
            },
            {
              "id": "sensors:17",
              "rect": [
                297,
                538.75,
                303.75,
                545.5
              ]
            },
            {
              "id": "sensors:18",
              "rect": [
                303.75,
                538.75,
                310.5,
                545.5
              ]
            },
            {
              "id": "sensors:19",
              "rect": [
                310.5,
                538.75,
                317.25,
                545.5
              ]
            },
            {
              "id": "sensors:20",
              "rect": [
                317.25,
                538.75,
                324,
                545.5
              ]
            }
          ],
          "iconValue": 14,
          "sensorStrength": 14,
          "powerRequired": 7
        },
        {
          "id": "reactor",
          "kind": "reactor",
          "section": "primary",
          "armour": 6,
          "verified": true,
          "boxes": 16,
          "rows": [
            3,
            5,
            5,
            3
          ],
          "damageBoxes": [
            {
              "id": "reactor:1",
              "rect": [
                357.75,
                516.25,
                364.5,
                523
              ]
            },
            {
              "id": "reactor:2",
              "rect": [
                364.5,
                516.25,
                371.25,
                523
              ]
            },
            {
              "id": "reactor:3",
              "rect": [
                371.25,
                516.25,
                378,
                523
              ]
            },
            {
              "id": "reactor:4",
              "rect": [
                351,
                523,
                357.75,
                529.75
              ]
            },
            {
              "id": "reactor:5",
              "rect": [
                357.75,
                523,
                364.5,
                529.75
              ]
            },
            {
              "id": "reactor:6",
              "rect": [
                364.5,
                523,
                371.25,
                529.75
              ]
            },
            {
              "id": "reactor:7",
              "rect": [
                371.25,
                523,
                378,
                529.75
              ]
            },
            {
              "id": "reactor:8",
              "rect": [
                378,
                523,
                384.75,
                529.75
              ]
            },
            {
              "id": "reactor:9",
              "rect": [
                351,
                529.75,
                357.75,
                536.5
              ]
            },
            {
              "id": "reactor:10",
              "rect": [
                357.75,
                529.75,
                364.5,
                536.5
              ]
            },
            {
              "id": "reactor:11",
              "rect": [
                364.5,
                529.75,
                371.25,
                536.5
              ]
            },
            {
              "id": "reactor:12",
              "rect": [
                371.25,
                529.75,
                378,
                536.5
              ]
            },
            {
              "id": "reactor:13",
              "rect": [
                378,
                529.75,
                384.75,
                536.5
              ]
            },
            {
              "id": "reactor:14",
              "rect": [
                357.75,
                536.5,
                364.5,
                543.25
              ]
            },
            {
              "id": "reactor:15",
              "rect": [
                364.5,
                536.5,
                371.25,
                543.25
              ]
            },
            {
              "id": "reactor:16",
              "rect": [
                371.25,
                536.5,
                378,
                543.25
              ]
            }
          ]
        },
        {
          "id": "jump_aft_centre",
          "kind": "jump-engine",
          "section": "aft",
          "armour": 5,
          "verified": true,
          "boxes": 18,
          "rows": [
            4,
            5,
            5,
            4
          ],
          "damageBoxes": [
            {
              "id": "jump_aft_centre:1",
              "rect": [
                295.75,
                718.75,
                302.5,
                725.5
              ]
            },
            {
              "id": "jump_aft_centre:2",
              "rect": [
                302.5,
                718.75,
                309.25,
                725.5
              ]
            },
            {
              "id": "jump_aft_centre:3",
              "rect": [
                309.25,
                718.75,
                316,
                725.5
              ]
            },
            {
              "id": "jump_aft_centre:4",
              "rect": [
                316,
                718.75,
                322.75,
                725.5
              ]
            },
            {
              "id": "jump_aft_centre:5",
              "rect": [
                292.5,
                725.5,
                299.25,
                732.25
              ]
            },
            {
              "id": "jump_aft_centre:6",
              "rect": [
                299.25,
                725.5,
                306,
                732.25
              ]
            },
            {
              "id": "jump_aft_centre:7",
              "rect": [
                306,
                725.5,
                312.75,
                732.25
              ]
            },
            {
              "id": "jump_aft_centre:8",
              "rect": [
                312.75,
                725.5,
                319.5,
                732.25
              ]
            },
            {
              "id": "jump_aft_centre:9",
              "rect": [
                319.5,
                725.5,
                326.25,
                732.25
              ]
            },
            {
              "id": "jump_aft_centre:10",
              "rect": [
                292.5,
                732.25,
                299.25,
                739
              ]
            },
            {
              "id": "jump_aft_centre:11",
              "rect": [
                299.25,
                732.25,
                306,
                739
              ]
            },
            {
              "id": "jump_aft_centre:12",
              "rect": [
                306,
                732.25,
                312.75,
                739
              ]
            },
            {
              "id": "jump_aft_centre:13",
              "rect": [
                312.75,
                732.25,
                319.5,
                739
              ]
            },
            {
              "id": "jump_aft_centre:14",
              "rect": [
                319.5,
                732.25,
                326.25,
                739
              ]
            },
            {
              "id": "jump_aft_centre:15",
              "rect": [
                295.75,
                739,
                302.5,
                745.75
              ]
            },
            {
              "id": "jump_aft_centre:16",
              "rect": [
                302.5,
                739,
                309.25,
                745.75
              ]
            },
            {
              "id": "jump_aft_centre:17",
              "rect": [
                309.25,
                739,
                316,
                745.75
              ]
            },
            {
              "id": "jump_aft_centre:18",
              "rect": [
                316,
                739,
                322.75,
                745.75
              ]
            }
          ],
          "powerRequired": 3
        },
        {
          "id": "weapon_1",
          "kind": "weapon",
          "section": "forward",
          "armour": 3,
          "verified": true,
          "boxes": 6,
          "rows": [
            3,
            3
          ],
          "damageBoxes": [
            {
              "id": "weapon_1:1",
              "rect": [
                252,
                271,
                258.75,
                277.75
              ]
            },
            {
              "id": "weapon_1:2",
              "rect": [
                258.75,
                271,
                265.5,
                277.75
              ]
            },
            {
              "id": "weapon_1:3",
              "rect": [
                265.5,
                271,
                272.25,
                277.75
              ]
            },
            {
              "id": "weapon_1:4",
              "rect": [
                252,
                277.75,
                258.75,
                284.5
              ]
            },
            {
              "id": "weapon_1:5",
              "rect": [
                258.75,
                277.75,
                265.5,
                284.5
              ]
            },
            {
              "id": "weapon_1:6",
              "rect": [
                265.5,
                277.75,
                272.25,
                284.5
              ]
            }
          ],
          "weaponCardId": "twin-array",
          "mountNumber": 1,
          "displayName": "Twin Array · Mount 1"
        },
        {
          "id": "weapon_2",
          "kind": "weapon",
          "section": "forward",
          "armour": 3,
          "verified": true,
          "boxes": 6,
          "rows": [
            3,
            3
          ],
          "damageBoxes": [
            {
              "id": "weapon_2:1",
              "rect": [
                348.75,
                271,
                355.5,
                277.75
              ]
            },
            {
              "id": "weapon_2:2",
              "rect": [
                355.5,
                271,
                362.25,
                277.75
              ]
            },
            {
              "id": "weapon_2:3",
              "rect": [
                362.25,
                271,
                369,
                277.75
              ]
            },
            {
              "id": "weapon_2:4",
              "rect": [
                348.75,
                277.75,
                355.5,
                284.5
              ]
            },
            {
              "id": "weapon_2:5",
              "rect": [
                355.5,
                277.75,
                362.25,
                284.5
              ]
            },
            {
              "id": "weapon_2:6",
              "rect": [
                362.25,
                277.75,
                369,
                284.5
              ]
            }
          ],
          "weaponCardId": "twin-array",
          "mountNumber": 2,
          "displayName": "Twin Array · Mount 2"
        },
        {
          "id": "weapon_3",
          "kind": "weapon",
          "section": "aft",
          "armour": 3,
          "verified": true,
          "boxes": 6,
          "rows": [
            3,
            3
          ],
          "damageBoxes": [
            {
              "id": "weapon_3:1",
              "rect": [
                216,
                712,
                222.75,
                718.75
              ]
            },
            {
              "id": "weapon_3:2",
              "rect": [
                222.75,
                712,
                229.5,
                718.75
              ]
            },
            {
              "id": "weapon_3:3",
              "rect": [
                229.5,
                712,
                236.25,
                718.75
              ]
            },
            {
              "id": "weapon_3:4",
              "rect": [
                216,
                718.75,
                222.75,
                725.5
              ]
            },
            {
              "id": "weapon_3:5",
              "rect": [
                222.75,
                718.75,
                229.5,
                725.5
              ]
            },
            {
              "id": "weapon_3:6",
              "rect": [
                229.5,
                718.75,
                236.25,
                725.5
              ]
            }
          ],
          "weaponCardId": "twin-array",
          "mountNumber": 3,
          "displayName": "Twin Array · Mount 3"
        },
        {
          "id": "weapon_4",
          "kind": "weapon",
          "section": "aft",
          "armour": 3,
          "verified": true,
          "boxes": 6,
          "rows": [
            3,
            3
          ],
          "damageBoxes": [
            {
              "id": "weapon_4:1",
              "rect": [
                384.75,
                711.5,
                391.5,
                718.25
              ]
            },
            {
              "id": "weapon_4:2",
              "rect": [
                391.5,
                711.5,
                398.25,
                718.25
              ]
            },
            {
              "id": "weapon_4:3",
              "rect": [
                398.25,
                711.5,
                405,
                718.25
              ]
            },
            {
              "id": "weapon_4:4",
              "rect": [
                384.75,
                718.25,
                391.5,
                725
              ]
            },
            {
              "id": "weapon_4:5",
              "rect": [
                391.5,
                718.25,
                398.25,
                725
              ]
            },
            {
              "id": "weapon_4:6",
              "rect": [
                398.25,
                718.25,
                405,
                725
              ]
            }
          ],
          "weaponCardId": "twin-array",
          "mountNumber": 4,
          "displayName": "Twin Array · Mount 4"
        },
        {
          "id": "weapon_5",
          "kind": "weapon",
          "section": "forward",
          "armour": 3,
          "verified": true,
          "boxes": 4,
          "rows": [
            2,
            2
          ],
          "damageBoxes": [
            {
              "id": "weapon_5:1",
              "rect": [
                241.25,
                352,
                248,
                358.75
              ]
            },
            {
              "id": "weapon_5:2",
              "rect": [
                248,
                352,
                254.75,
                358.75
              ]
            },
            {
              "id": "weapon_5:3",
              "rect": [
                241.25,
                358.75,
                248,
                365.5
              ]
            },
            {
              "id": "weapon_5:4",
              "rect": [
                248,
                358.75,
                254.75,
                365.5
              ]
            }
          ],
          "weaponCardId": "guardian-array",
          "mountNumber": 5,
          "displayName": "Guardian Array · Mount 5"
        },
        {
          "id": "weapon_6",
          "kind": "weapon",
          "section": "forward",
          "armour": 3,
          "verified": true,
          "boxes": 4,
          "rows": [
            2,
            2
          ],
          "damageBoxes": [
            {
              "id": "weapon_6:1",
              "rect": [
                366.25,
                352,
                373,
                358.75
              ]
            },
            {
              "id": "weapon_6:2",
              "rect": [
                373,
                352,
                379.75,
                358.75
              ]
            },
            {
              "id": "weapon_6:3",
              "rect": [
                366.25,
                358.75,
                373,
                365.5
              ]
            },
            {
              "id": "weapon_6:4",
              "rect": [
                373,
                358.75,
                379.75,
                365.5
              ]
            }
          ],
          "weaponCardId": "guardian-array",
          "mountNumber": 6,
          "displayName": "Guardian Array · Mount 6"
        },
        {
          "id": "weapon_7",
          "kind": "weapon",
          "section": "aft",
          "armour": 3,
          "verified": true,
          "boxes": 4,
          "rows": [
            2,
            2
          ],
          "damageBoxes": [
            {
              "id": "weapon_7:1",
              "rect": [
                195.75,
                649.5,
                202.5,
                656.25
              ]
            },
            {
              "id": "weapon_7:2",
              "rect": [
                202.5,
                649.5,
                209.25,
                656.25
              ]
            },
            {
              "id": "weapon_7:3",
              "rect": [
                195.75,
                656.25,
                202.5,
                663
              ]
            },
            {
              "id": "weapon_7:4",
              "rect": [
                202.5,
                656.25,
                209.25,
                663
              ]
            }
          ],
          "weaponCardId": "guardian-array",
          "mountNumber": 7,
          "displayName": "Guardian Array · Mount 7"
        },
        {
          "id": "weapon_8",
          "kind": "weapon",
          "section": "aft",
          "armour": 3,
          "verified": true,
          "boxes": 4,
          "rows": [
            2,
            2
          ],
          "damageBoxes": [
            {
              "id": "weapon_8:1",
              "rect": [
                411.75,
                649,
                418.5,
                655.75
              ]
            },
            {
              "id": "weapon_8:2",
              "rect": [
                418.5,
                649,
                425.25,
                655.75
              ]
            },
            {
              "id": "weapon_8:3",
              "rect": [
                411.75,
                655.75,
                418.5,
                662.5
              ]
            },
            {
              "id": "weapon_8:4",
              "rect": [
                418.5,
                655.75,
                425.25,
                662.5
              ]
            }
          ],
          "weaponCardId": "guardian-array",
          "mountNumber": 8,
          "displayName": "Guardian Array · Mount 8"
        }
      ],
      "sections": [
        "forward",
        "aft",
        "port",
        "starboard",
        "primary"
      ],
      "source": {
        "sha256": "16164d2d1c02a49d838c958d134ee172a5e3e4922214e2bb86893994b6421311"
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
          5,
          "guardian_array"
        ],
        [
          6,
          9,
          "twin_array"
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
          4,
          "main_thrust"
        ],
        [
          5,
          6,
          "guardian_array"
        ],
        [
          7,
          9,
          "twin_array"
        ],
        [
          10,
          12,
          "jump_drive"
        ],
        [
          13,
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
          8,
          "primary_structure"
        ],
        [
          9,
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
      ],
      "port": [
        [
          1,
          5,
          "side_thrust"
        ],
        [
          6,
          16,
          "side_structure"
        ],
        [
          17,
          20,
          "primary"
        ]
      ],
      "starboard": [
        [
          1,
          5,
          "side_thrust"
        ],
        [
          6,
          16,
          "side_structure"
        ],
        [
          17,
          20,
          "primary"
        ]
      ]
    },
    "damageDiagram": {
      "status": "verified",
      "verifiedIndividualBoxes": true,
      "verifiedArmour": true,
      "totalBoxes": 399
    },
    "scsImage": "/images/covran-v2-schematic.svg",
    "modelUrl": "/models/ships/centauri-covran-painted.glb.gz",
    "modelFormat": "glb-gzip",
    "modelConfig": {
      "mapSize": 18,
      "previewSize": 28,
      "mapRotation": [
        0,
        0,
        0
      ],
      "previewRotation": [
        0,
        0,
        0
      ]
    },
    "selectable": true,
    "automaticCombatReady": true,
    "verification": {
      "valid": true,
      "issues": [],
      "warnings": [],
      "systemCount": 24,
      "damageBoxCount": 399,
      "mountCount": 8,
      "sourceReviewed": true,
      "readyForCombat": true,
      "manualTestingPending": true,
      "browserVerified": false
    },
    "testingStatus": "manual-testing"
  }
]);
