// Custom RPG conversion; see geometry-provenance-review.json.
export default {
 "schemaVersion": 2,
 "id": "death-four-horsemen-v1-2e-custom",
 "name": "Death",
 "faction": "Raiders",
 "class": "capital",
 "dataRevision": 2,
 "source": {
  "publication": "The Lurker's Guide to Freedom Station \u2014 Death (modified Battlewagon)",
  "revision": "Death custom B5 Wars conversion v1",
  "classification": "custom",
  "customRevision": "Death custom conversion v1",
  "page": "65\u201366 (printed)",
  "archiveMember": "The Lurker's Guide to Freedom Station.pdf",
  "sha256": "f7c950ed75a5e318131b2b98bf9ba569259e9b73a7ee0e549b09e0f0aa047f4d",
  "title": "Death (modified Battlewagon)",
  "authority": "RPG design entry governs the conversion. The Raider Battlewagon SCS is the parent artwork and geometry reference only."
 },
 "serviceYear": 2258,
 "combatPoints": 0,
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
 "shuttles": 3,
 "hangarRate": 12,
 "hangar": {
  "fighters": 18,
  "shuttles": 3,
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
   "id": "medium-blast-cannon",
   "mounts": 1
  },
  {
   "id": "medium-pulse-cannon",
   "mounts": 2
  },
  {
   "id": "light-blast-cannon",
   "mounts": 5
  },
  {
   "id": "standard-particle-beam",
   "mounts": 10
  },
  {
   "id": "interceptor-mk-i",
   "mounts": 2
  }
 ],
 "weaponMounts": [
  {
   "id": "w_01",
   "mountNumber": 1,
   "weaponId": "medium-blast-cannon",
   "section": "forward",
   "armour": 5,
   "damageBoxes": 5,
   "arc": {
    "start": 300,
    "end": 60,
    "coverageDegrees": 120,
    "verified": false,
    "source": "Catalogue arc-300-060; bow-clockwise. Provisional mount assignment pending source confirmation."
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
    "verified": false,
    "source": "Catalogue arc-300-060; bow-clockwise. Provisional mount assignment pending source confirmation."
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
    "verified": false,
    "source": "Catalogue arc-300-060; bow-clockwise. Provisional mount assignment pending source confirmation."
   }
  },
  {
   "id": "w_04",
   "mountNumber": 4,
   "weaponId": "light-blast-cannon",
   "section": "forward",
   "armour": 2,
   "damageBoxes": 4,
   "arc": {
    "start": 300,
    "end": 60,
    "coverageDegrees": 120,
    "verified": false,
    "source": "Catalogue arc-300-060; bow-clockwise. Provisional mount assignment pending source confirmation."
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
    "start": 300,
    "end": 60,
    "coverageDegrees": 120,
    "verified": false,
    "source": "Catalogue arc-300-060; bow-clockwise. Provisional mount assignment pending source confirmation."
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
    "start": 300,
    "end": 60,
    "coverageDegrees": 120,
    "verified": false,
    "source": "Catalogue arc-300-060; bow-clockwise. Provisional mount assignment pending source confirmation."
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
    "start": 300,
    "end": 60,
    "coverageDegrees": 120,
    "verified": false,
    "source": "Catalogue arc-300-060; bow-clockwise. Provisional mount assignment pending source confirmation."
   }
  },
  {
   "id": "w_08",
   "mountNumber": 8,
   "weaponId": "interceptor-mk-i",
   "section": "forward",
   "armour": 2,
   "damageBoxes": 4,
   "arc": {
    "start": 300,
    "end": 60,
    "coverageDegrees": 120,
    "verified": false,
    "source": "Catalogue arc-300-060; bow-clockwise. Provisional mount assignment pending source confirmation."
   }
  },
  {
   "id": "w_09",
   "mountNumber": 9,
   "weaponId": "light-blast-cannon",
   "section": "port",
   "armour": 2,
   "damageBoxes": 4,
   "arc": {
    "start": 180,
    "end": 0,
    "coverageDegrees": 180,
    "verified": false,
    "source": "Catalogue arc-180-000; bow-clockwise. Provisional mount assignment pending source confirmation."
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
    "verified": false,
    "source": "Catalogue arc-180-000; bow-clockwise. Provisional mount assignment pending source confirmation."
   }
  },
  {
   "id": "w_11",
   "mountNumber": 11,
   "weaponId": "standard-particle-beam",
   "section": "port",
   "armour": 2,
   "damageBoxes": 4,
   "arc": {
    "start": 180,
    "end": 0,
    "coverageDegrees": 180,
    "verified": false,
    "source": "Catalogue arc-180-000; bow-clockwise. Provisional mount assignment pending source confirmation."
   }
  },
  {
   "id": "w_12",
   "mountNumber": 12,
   "weaponId": "light-blast-cannon",
   "section": "starboard",
   "armour": 2,
   "damageBoxes": 4,
   "arc": {
    "start": 0,
    "end": 180,
    "coverageDegrees": 180,
    "verified": false,
    "source": "Catalogue arc-000-180; bow-clockwise. Provisional mount assignment pending source confirmation."
   }
  },
  {
   "id": "w_13",
   "mountNumber": 13,
   "weaponId": "standard-particle-beam",
   "section": "starboard",
   "armour": 2,
   "damageBoxes": 4,
   "arc": {
    "start": 0,
    "end": 180,
    "coverageDegrees": 180,
    "verified": false,
    "source": "Catalogue arc-000-180; bow-clockwise. Provisional mount assignment pending source confirmation."
   }
  },
  {
   "id": "w_14",
   "mountNumber": 14,
   "weaponId": "standard-particle-beam",
   "section": "starboard",
   "armour": 2,
   "damageBoxes": 4,
   "arc": {
    "start": 0,
    "end": 180,
    "coverageDegrees": 180,
    "verified": false,
    "source": "Catalogue arc-000-180; bow-clockwise. Provisional mount assignment pending source confirmation."
   }
  },
  {
   "id": "w_15",
   "mountNumber": 15,
   "weaponId": "light-blast-cannon",
   "section": "aft",
   "armour": 2,
   "damageBoxes": 4,
   "arc": {
    "start": 90,
    "end": 270,
    "coverageDegrees": 180,
    "verified": false,
    "source": "Catalogue arc-090-270; bow-clockwise. Provisional mount assignment pending source confirmation."
   }
  },
  {
   "id": "w_16",
   "mountNumber": 16,
   "weaponId": "light-blast-cannon",
   "section": "aft",
   "armour": 2,
   "damageBoxes": 4,
   "arc": {
    "start": 90,
    "end": 270,
    "coverageDegrees": 180,
    "verified": false,
    "source": "Catalogue arc-090-270; bow-clockwise. Provisional mount assignment pending source confirmation."
   }
  },
  {
   "id": "w_17",
   "mountNumber": 17,
   "weaponId": "standard-particle-beam",
   "section": "aft",
   "armour": 2,
   "damageBoxes": 4,
   "arc": {
    "start": 90,
    "end": 270,
    "coverageDegrees": 180,
    "verified": false,
    "source": "Catalogue arc-090-270; bow-clockwise. Provisional mount assignment pending source confirmation."
   }
  },
  {
   "id": "w_18",
   "mountNumber": 18,
   "weaponId": "standard-particle-beam",
   "section": "aft",
   "armour": 2,
   "damageBoxes": 4,
   "arc": {
    "start": 90,
    "end": 270,
    "coverageDegrees": 180,
    "verified": false,
    "source": "Catalogue arc-090-270; bow-clockwise. Provisional mount assignment pending source confirmation."
   }
  },
  {
   "id": "w_19",
   "mountNumber": 19,
   "weaponId": "standard-particle-beam",
   "section": "aft",
   "armour": 2,
   "damageBoxes": 4,
   "arc": {
    "start": 90,
    "end": 270,
    "coverageDegrees": 180,
    "verified": false,
    "source": "Catalogue arc-090-270; bow-clockwise. Provisional mount assignment pending source confirmation."
   }
  },
  {
   "id": "w_20",
   "mountNumber": 20,
   "weaponId": "interceptor-mk-i",
   "section": "aft",
   "armour": 2,
   "damageBoxes": 4,
   "arc": {
    "start": 90,
    "end": 270,
    "coverageDegrees": 180,
    "verified": false,
    "source": "Catalogue arc-090-270; bow-clockwise. Provisional mount assignment pending source confirmation."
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
    "id": "retro_thrust",
    "kind": "thruster",
    "section": "forward",
    "armour": 4,
    "verified": false,
    "boxes": 28,
    "rows": [
     7,
     7,
     7,
     7
    ],
    "damageBoxes": [
     {
      "id": "retro_thrust:1",
      "rect": [
       285.75,
       190,
       292.5,
       196.75
      ]
     },
     {
      "id": "retro_thrust:2",
      "rect": [
       292.5,
       190,
       299.25,
       196.75
      ]
     },
     {
      "id": "retro_thrust:3",
      "rect": [
       299.25,
       190,
       306,
       196.75
      ]
     },
     {
      "id": "retro_thrust:4",
      "rect": [
       306,
       190,
       312.75,
       196.75
      ]
     },
     {
      "id": "retro_thrust:5",
      "rect": [
       312.75,
       190,
       319.5,
       196.75
      ]
     },
     {
      "id": "retro_thrust:6",
      "rect": [
       319.5,
       190,
       326.25,
       196.75
      ]
     },
     {
      "id": "retro_thrust:7",
      "rect": [
       326.25,
       190,
       333,
       196.75
      ]
     },
     {
      "id": "retro_thrust:8",
      "rect": [
       285.75,
       196.75,
       292.5,
       203.5
      ]
     },
     {
      "id": "retro_thrust:9",
      "rect": [
       292.5,
       196.75,
       299.25,
       203.5
      ]
     },
     {
      "id": "retro_thrust:10",
      "rect": [
       299.25,
       196.75,
       306,
       203.5
      ]
     },
     {
      "id": "retro_thrust:11",
      "rect": [
       306,
       196.75,
       312.75,
       203.5
      ]
     },
     {
      "id": "retro_thrust:12",
      "rect": [
       312.75,
       196.75,
       319.5,
       203.5
      ]
     },
     {
      "id": "retro_thrust:13",
      "rect": [
       319.5,
       196.75,
       326.25,
       203.5
      ]
     },
     {
      "id": "retro_thrust:14",
      "rect": [
       326.25,
       196.75,
       333,
       203.5
      ]
     },
     {
      "id": "retro_thrust:15",
      "rect": [
       285.75,
       203.5,
       292.5,
       210.25
      ]
     },
     {
      "id": "retro_thrust:16",
      "rect": [
       292.5,
       203.5,
       299.25,
       210.25
      ]
     },
     {
      "id": "retro_thrust:17",
      "rect": [
       299.25,
       203.5,
       306,
       210.25
      ]
     },
     {
      "id": "retro_thrust:18",
      "rect": [
       306,
       203.5,
       312.75,
       210.25
      ]
     },
     {
      "id": "retro_thrust:19",
      "rect": [
       312.75,
       203.5,
       319.5,
       210.25
      ]
     },
     {
      "id": "retro_thrust:20",
      "rect": [
       319.5,
       203.5,
       326.25,
       210.25
      ]
     },
     {
      "id": "retro_thrust:21",
      "rect": [
       326.25,
       203.5,
       333,
       210.25
      ]
     },
     {
      "id": "retro_thrust:22",
      "rect": [
       285.75,
       210.25,
       292.5,
       217
      ]
     },
     {
      "id": "retro_thrust:23",
      "rect": [
       292.5,
       210.25,
       299.25,
       217
      ]
     },
     {
      "id": "retro_thrust:24",
      "rect": [
       299.25,
       210.25,
       306,
       217
      ]
     },
     {
      "id": "retro_thrust:25",
      "rect": [
       306,
       210.25,
       312.75,
       217
      ]
     },
     {
      "id": "retro_thrust:26",
      "rect": [
       312.75,
       210.25,
       319.5,
       217
      ]
     },
     {
      "id": "retro_thrust:27",
      "rect": [
       319.5,
       210.25,
       326.25,
       217
      ]
     },
     {
      "id": "retro_thrust:28",
      "rect": [
       326.25,
       210.25,
       333,
       217
      ]
     }
    ],
    "iconValue": 6
   },
   {
    "id": "forward_structure",
    "kind": "structure",
    "section": "forward",
    "armour": 4,
    "verified": false,
    "boxes": 48,
    "rows": [
     12,
     12,
     12,
     12
    ],
    "damageBoxes": [
     {
      "id": "forward_structure:1",
      "rect": [
       270,
       336.25,
       276.75,
       343
      ]
     },
     {
      "id": "forward_structure:2",
      "rect": [
       276.75,
       336.25,
       283.5,
       343
      ]
     },
     {
      "id": "forward_structure:3",
      "rect": [
       283.5,
       336.25,
       290.25,
       343
      ]
     },
     {
      "id": "forward_structure:4",
      "rect": [
       290.25,
       336.25,
       297,
       343
      ]
     },
     {
      "id": "forward_structure:5",
      "rect": [
       297,
       336.25,
       303.75,
       343
      ]
     },
     {
      "id": "forward_structure:6",
      "rect": [
       303.75,
       336.25,
       310.5,
       343
      ]
     },
     {
      "id": "forward_structure:7",
      "rect": [
       310.5,
       336.25,
       317.25,
       343
      ]
     },
     {
      "id": "forward_structure:8",
      "rect": [
       317.25,
       336.25,
       324,
       343
      ]
     },
     {
      "id": "forward_structure:9",
      "rect": [
       324,
       336.25,
       330.75,
       343
      ]
     },
     {
      "id": "forward_structure:10",
      "rect": [
       330.75,
       336.25,
       337.5,
       343
      ]
     },
     {
      "id": "forward_structure:11",
      "rect": [
       337.5,
       336.25,
       344.25,
       343
      ]
     },
     {
      "id": "forward_structure:12",
      "rect": [
       344.25,
       336.25,
       351,
       343
      ]
     },
     {
      "id": "forward_structure:13",
      "rect": [
       270,
       343,
       276.75,
       349.75
      ]
     },
     {
      "id": "forward_structure:14",
      "rect": [
       276.75,
       343,
       283.5,
       349.75
      ]
     },
     {
      "id": "forward_structure:15",
      "rect": [
       283.5,
       343,
       290.25,
       349.75
      ]
     },
     {
      "id": "forward_structure:16",
      "rect": [
       290.25,
       343,
       297,
       349.75
      ]
     },
     {
      "id": "forward_structure:17",
      "rect": [
       297,
       343,
       303.75,
       349.75
      ]
     },
     {
      "id": "forward_structure:18",
      "rect": [
       303.75,
       343,
       310.5,
       349.75
      ]
     },
     {
      "id": "forward_structure:19",
      "rect": [
       310.5,
       343,
       317.25,
       349.75
      ]
     },
     {
      "id": "forward_structure:20",
      "rect": [
       317.25,
       343,
       324,
       349.75
      ]
     },
     {
      "id": "forward_structure:21",
      "rect": [
       324,
       343,
       330.75,
       349.75
      ]
     },
     {
      "id": "forward_structure:22",
      "rect": [
       330.75,
       343,
       337.5,
       349.75
      ]
     },
     {
      "id": "forward_structure:23",
      "rect": [
       337.5,
       343,
       344.25,
       349.75
      ]
     },
     {
      "id": "forward_structure:24",
      "rect": [
       344.25,
       343,
       351,
       349.75
      ]
     },
     {
      "id": "forward_structure:25",
      "rect": [
       270,
       349.75,
       276.75,
       356.5
      ]
     },
     {
      "id": "forward_structure:26",
      "rect": [
       276.75,
       349.75,
       283.5,
       356.5
      ]
     },
     {
      "id": "forward_structure:27",
      "rect": [
       283.5,
       349.75,
       290.25,
       356.5
      ]
     },
     {
      "id": "forward_structure:28",
      "rect": [
       290.25,
       349.75,
       297,
       356.5
      ]
     },
     {
      "id": "forward_structure:29",
      "rect": [
       297,
       349.75,
       303.75,
       356.5
      ]
     },
     {
      "id": "forward_structure:30",
      "rect": [
       303.75,
       349.75,
       310.5,
       356.5
      ]
     },
     {
      "id": "forward_structure:31",
      "rect": [
       310.5,
       349.75,
       317.25,
       356.5
      ]
     },
     {
      "id": "forward_structure:32",
      "rect": [
       317.25,
       349.75,
       324,
       356.5
      ]
     },
     {
      "id": "forward_structure:33",
      "rect": [
       324,
       349.75,
       330.75,
       356.5
      ]
     },
     {
      "id": "forward_structure:34",
      "rect": [
       330.75,
       349.75,
       337.5,
       356.5
      ]
     },
     {
      "id": "forward_structure:35",
      "rect": [
       337.5,
       349.75,
       344.25,
       356.5
      ]
     },
     {
      "id": "forward_structure:36",
      "rect": [
       344.25,
       349.75,
       351,
       356.5
      ]
     },
     {
      "id": "forward_structure:37",
      "rect": [
       270,
       356.5,
       276.75,
       363.25
      ]
     },
     {
      "id": "forward_structure:38",
      "rect": [
       276.75,
       356.5,
       283.5,
       363.25
      ]
     },
     {
      "id": "forward_structure:39",
      "rect": [
       283.5,
       356.5,
       290.25,
       363.25
      ]
     },
     {
      "id": "forward_structure:40",
      "rect": [
       290.25,
       356.5,
       297,
       363.25
      ]
     },
     {
      "id": "forward_structure:41",
      "rect": [
       297,
       356.5,
       303.75,
       363.25
      ]
     },
     {
      "id": "forward_structure:42",
      "rect": [
       303.75,
       356.5,
       310.5,
       363.25
      ]
     },
     {
      "id": "forward_structure:43",
      "rect": [
       310.5,
       356.5,
       317.25,
       363.25
      ]
     },
     {
      "id": "forward_structure:44",
      "rect": [
       317.25,
       356.5,
       324,
       363.25
      ]
     },
     {
      "id": "forward_structure:45",
      "rect": [
       324,
       356.5,
       330.75,
       363.25
      ]
     },
     {
      "id": "forward_structure:46",
      "rect": [
       330.75,
       356.5,
       337.5,
       363.25
      ]
     },
     {
      "id": "forward_structure:47",
      "rect": [
       337.5,
       356.5,
       344.25,
       363.25
      ]
     },
     {
      "id": "forward_structure:48",
      "rect": [
       344.25,
       356.5,
       351,
       363.25
      ]
     }
    ]
   },
   {
    "id": "cargo",
    "kind": "cargo",
    "section": "primary",
    "armour": 4,
    "verified": false,
    "boxes": 18,
    "rows": [
     6,
     6,
     6
    ],
    "damageBoxes": [
     {
      "id": "cargo:1",
      "rect": [
       315,
       401.5,
       321.75,
       408.25
      ]
     },
     {
      "id": "cargo:2",
      "rect": [
       321.75,
       401.5,
       328.5,
       408.25
      ]
     },
     {
      "id": "cargo:3",
      "rect": [
       328.5,
       401.5,
       335.25,
       408.25
      ]
     },
     {
      "id": "cargo:4",
      "rect": [
       335.25,
       401.5,
       342,
       408.25
      ]
     },
     {
      "id": "cargo:5",
      "rect": [
       342,
       401.5,
       348.75,
       408.25
      ]
     },
     {
      "id": "cargo:6",
      "rect": [
       348.75,
       401.5,
       355.5,
       408.25
      ]
     },
     {
      "id": "cargo:7",
      "rect": [
       315,
       408.25,
       321.75,
       415
      ]
     },
     {
      "id": "cargo:8",
      "rect": [
       321.75,
       408.25,
       328.5,
       415
      ]
     },
     {
      "id": "cargo:9",
      "rect": [
       328.5,
       408.25,
       335.25,
       415
      ]
     },
     {
      "id": "cargo:10",
      "rect": [
       335.25,
       408.25,
       342,
       415
      ]
     },
     {
      "id": "cargo:11",
      "rect": [
       342,
       408.25,
       348.75,
       415
      ]
     },
     {
      "id": "cargo:12",
      "rect": [
       348.75,
       408.25,
       355.5,
       415
      ]
     },
     {
      "id": "cargo:13",
      "rect": [
       315,
       415,
       321.75,
       421.75
      ]
     },
     {
      "id": "cargo:14",
      "rect": [
       321.75,
       415,
       328.5,
       421.75
      ]
     },
     {
      "id": "cargo:15",
      "rect": [
       328.5,
       415,
       335.25,
       421.75
      ]
     },
     {
      "id": "cargo:16",
      "rect": [
       335.25,
       415,
       342,
       421.75
      ]
     },
     {
      "id": "cargo:17",
      "rect": [
       342,
       415,
       348.75,
       421.75
      ]
     },
     {
      "id": "cargo:18",
      "rect": [
       348.75,
       415,
       355.5,
       421.75
      ]
     }
    ],
    "iconValue": 6,
    "transferRate": 6
   },
   {
    "id": "sensors",
    "kind": "sensor",
    "section": "primary",
    "armour": 5,
    "verified": false,
    "boxes": 16,
    "rows": [
     4,
     4,
     4,
     4
    ],
    "damageBoxes": [
     {
      "id": "sensors:1",
      "rect": [
       245.292,
       407.541,
       252.042,
       414.291
      ]
     },
     {
      "id": "sensors:2",
      "rect": [
       252.042,
       407.541,
       258.792,
       414.291
      ]
     },
     {
      "id": "sensors:3",
      "rect": [
       258.792,
       407.541,
       265.542,
       414.291
      ]
     },
     {
      "id": "sensors:4",
      "rect": [
       265.542,
       407.541,
       272.292,
       414.291
      ]
     },
     {
      "id": "sensors:5",
      "rect": [
       245.292,
       414.291,
       252.042,
       421.041
      ]
     },
     {
      "id": "sensors:6",
      "rect": [
       252.042,
       414.291,
       258.792,
       421.041
      ]
     },
     {
      "id": "sensors:7",
      "rect": [
       258.792,
       414.291,
       265.542,
       421.041
      ]
     },
     {
      "id": "sensors:8",
      "rect": [
       265.542,
       414.291,
       272.292,
       421.041
      ]
     },
     {
      "id": "sensors:9",
      "rect": [
       245.292,
       421.041,
       252.042,
       427.791
      ]
     },
     {
      "id": "sensors:10",
      "rect": [
       252.042,
       421.041,
       258.792,
       427.791
      ]
     },
     {
      "id": "sensors:11",
      "rect": [
       258.792,
       421.041,
       265.542,
       427.791
      ]
     },
     {
      "id": "sensors:12",
      "rect": [
       265.542,
       421.041,
       272.292,
       427.791
      ]
     },
     {
      "id": "sensors:13",
      "rect": [
       245.292,
       427.791,
       252.042,
       434.541
      ]
     },
     {
      "id": "sensors:14",
      "rect": [
       252.042,
       427.791,
       258.792,
       434.541
      ]
     },
     {
      "id": "sensors:15",
      "rect": [
       258.792,
       427.791,
       265.542,
       434.541
      ]
     },
     {
      "id": "sensors:16",
      "rect": [
       265.542,
       427.791,
       272.292,
       434.541
      ]
     }
    ],
    "powerRequired": 4,
    "iconValue": 6,
    "sensorStrength": 6
   },
   {
    "id": "hangar",
    "kind": "hangar",
    "section": "primary",
    "armour": 4,
    "verified": false,
    "boxes": 21,
    "rows": [
     4,
     4,
     4,
     4,
     4,
     1
    ],
    "damageBoxes": [
     {
      "id": "hangar:1",
      "rect": [
       294.75,
       442,
       301.5,
       448.75
      ]
     },
     {
      "id": "hangar:2",
      "rect": [
       301.5,
       442,
       308.25,
       448.75
      ]
     },
     {
      "id": "hangar:3",
      "rect": [
       308.25,
       442,
       315,
       448.75
      ]
     },
     {
      "id": "hangar:4",
      "rect": [
       315,
       442,
       321.75,
       448.75
      ]
     },
     {
      "id": "hangar:5",
      "rect": [
       294.75,
       448.75,
       301.5,
       455.5
      ]
     },
     {
      "id": "hangar:6",
      "rect": [
       301.5,
       448.75,
       308.25,
       455.5
      ]
     },
     {
      "id": "hangar:7",
      "rect": [
       308.25,
       448.75,
       315,
       455.5
      ]
     },
     {
      "id": "hangar:8",
      "rect": [
       315,
       448.75,
       321.75,
       455.5
      ]
     },
     {
      "id": "hangar:9",
      "rect": [
       294.75,
       455.5,
       301.5,
       462.25
      ]
     },
     {
      "id": "hangar:10",
      "rect": [
       301.5,
       455.5,
       308.25,
       462.25
      ]
     },
     {
      "id": "hangar:11",
      "rect": [
       308.25,
       455.5,
       315,
       462.25
      ]
     },
     {
      "id": "hangar:12",
      "rect": [
       315,
       455.5,
       321.75,
       462.25
      ]
     },
     {
      "id": "hangar:13",
      "rect": [
       294.75,
       462.25,
       301.5,
       469
      ]
     },
     {
      "id": "hangar:14",
      "rect": [
       301.5,
       462.25,
       308.25,
       469
      ]
     },
     {
      "id": "hangar:15",
      "rect": [
       308.25,
       462.25,
       315,
       469
      ]
     },
     {
      "id": "hangar:16",
      "rect": [
       315,
       462.25,
       321.75,
       469
      ]
     },
     {
      "id": "hangar:17",
      "rect": [
       294.75,
       469,
       301.5,
       475.75
      ]
     },
     {
      "id": "hangar:18",
      "rect": [
       301.5,
       469,
       308.25,
       475.75
      ]
     },
     {
      "id": "hangar:19",
      "rect": [
       308.25,
       469,
       315,
       475.75
      ]
     },
     {
      "id": "hangar:20",
      "rect": [
       315,
       469,
       321.75,
       475.75
      ]
     },
     {
      "id": "hangar:21",
      "rect": [
       304.875,
       475.75,
       311.625,
       482.5
      ]
     }
    ],
    "iconValue": 12
   },
   {
    "id": "port_structure",
    "kind": "structure",
    "section": "port",
    "armour": 4,
    "verified": false,
    "boxes": 48,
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
    "damageBoxes": [
     {
      "id": "port_structure:1",
      "rect": [
       153,
       493.75,
       159.75,
       500.5
      ]
     },
     {
      "id": "port_structure:2",
      "rect": [
       159.75,
       493.75,
       166.5,
       500.5
      ]
     },
     {
      "id": "port_structure:3",
      "rect": [
       166.5,
       493.75,
       173.25,
       500.5
      ]
     },
     {
      "id": "port_structure:4",
      "rect": [
       173.25,
       493.75,
       180,
       500.5
      ]
     },
     {
      "id": "port_structure:5",
      "rect": [
       153,
       500.5,
       159.75,
       507.25
      ]
     },
     {
      "id": "port_structure:6",
      "rect": [
       159.75,
       500.5,
       166.5,
       507.25
      ]
     },
     {
      "id": "port_structure:7",
      "rect": [
       166.5,
       500.5,
       173.25,
       507.25
      ]
     },
     {
      "id": "port_structure:8",
      "rect": [
       173.25,
       500.5,
       180,
       507.25
      ]
     },
     {
      "id": "port_structure:9",
      "rect": [
       153,
       507.25,
       159.75,
       514
      ]
     },
     {
      "id": "port_structure:10",
      "rect": [
       159.75,
       507.25,
       166.5,
       514
      ]
     },
     {
      "id": "port_structure:11",
      "rect": [
       166.5,
       507.25,
       173.25,
       514
      ]
     },
     {
      "id": "port_structure:12",
      "rect": [
       173.25,
       507.25,
       180,
       514
      ]
     },
     {
      "id": "port_structure:13",
      "rect": [
       153,
       514,
       159.75,
       520.75
      ]
     },
     {
      "id": "port_structure:14",
      "rect": [
       159.75,
       514,
       166.5,
       520.75
      ]
     },
     {
      "id": "port_structure:15",
      "rect": [
       166.5,
       514,
       173.25,
       520.75
      ]
     },
     {
      "id": "port_structure:16",
      "rect": [
       173.25,
       514,
       180,
       520.75
      ]
     },
     {
      "id": "port_structure:17",
      "rect": [
       153,
       520.75,
       159.75,
       527.5
      ]
     },
     {
      "id": "port_structure:18",
      "rect": [
       159.75,
       520.75,
       166.5,
       527.5
      ]
     },
     {
      "id": "port_structure:19",
      "rect": [
       166.5,
       520.75,
       173.25,
       527.5
      ]
     },
     {
      "id": "port_structure:20",
      "rect": [
       173.25,
       520.75,
       180,
       527.5
      ]
     },
     {
      "id": "port_structure:21",
      "rect": [
       153,
       527.5,
       159.75,
       534.25
      ]
     },
     {
      "id": "port_structure:22",
      "rect": [
       159.75,
       527.5,
       166.5,
       534.25
      ]
     },
     {
      "id": "port_structure:23",
      "rect": [
       166.5,
       527.5,
       173.25,
       534.25
      ]
     },
     {
      "id": "port_structure:24",
      "rect": [
       173.25,
       527.5,
       180,
       534.25
      ]
     },
     {
      "id": "port_structure:25",
      "rect": [
       153,
       534.25,
       159.75,
       541
      ]
     },
     {
      "id": "port_structure:26",
      "rect": [
       159.75,
       534.25,
       166.5,
       541
      ]
     },
     {
      "id": "port_structure:27",
      "rect": [
       166.5,
       534.25,
       173.25,
       541
      ]
     },
     {
      "id": "port_structure:28",
      "rect": [
       173.25,
       534.25,
       180,
       541
      ]
     },
     {
      "id": "port_structure:29",
      "rect": [
       153,
       541,
       159.75,
       547.75
      ]
     },
     {
      "id": "port_structure:30",
      "rect": [
       159.75,
       541,
       166.5,
       547.75
      ]
     },
     {
      "id": "port_structure:31",
      "rect": [
       166.5,
       541,
       173.25,
       547.75
      ]
     },
     {
      "id": "port_structure:32",
      "rect": [
       173.25,
       541,
       180,
       547.75
      ]
     },
     {
      "id": "port_structure:33",
      "rect": [
       153,
       547.75,
       159.75,
       554.5
      ]
     },
     {
      "id": "port_structure:34",
      "rect": [
       159.75,
       547.75,
       166.5,
       554.5
      ]
     },
     {
      "id": "port_structure:35",
      "rect": [
       166.5,
       547.75,
       173.25,
       554.5
      ]
     },
     {
      "id": "port_structure:36",
      "rect": [
       173.25,
       547.75,
       180,
       554.5
      ]
     },
     {
      "id": "port_structure:37",
      "rect": [
       153,
       554.5,
       159.75,
       561.25
      ]
     },
     {
      "id": "port_structure:38",
      "rect": [
       159.75,
       554.5,
       166.5,
       561.25
      ]
     },
     {
      "id": "port_structure:39",
      "rect": [
       166.5,
       554.5,
       173.25,
       561.25
      ]
     },
     {
      "id": "port_structure:40",
      "rect": [
       173.25,
       554.5,
       180,
       561.25
      ]
     },
     {
      "id": "port_structure:41",
      "rect": [
       153,
       561.25,
       159.75,
       568
      ]
     },
     {
      "id": "port_structure:42",
      "rect": [
       159.75,
       561.25,
       166.5,
       568
      ]
     },
     {
      "id": "port_structure:43",
      "rect": [
       166.5,
       561.25,
       173.25,
       568
      ]
     },
     {
      "id": "port_structure:44",
      "rect": [
       173.25,
       561.25,
       180,
       568
      ]
     },
     {
      "id": "port_structure:45",
      "rect": [
       153,
       568,
       159.75,
       574.75
      ]
     },
     {
      "id": "port_structure:46",
      "rect": [
       159.75,
       568,
       166.5,
       574.75
      ]
     },
     {
      "id": "port_structure:47",
      "rect": [
       166.5,
       568,
       173.25,
       574.75
      ]
     },
     {
      "id": "port_structure:48",
      "rect": [
       173.25,
       568,
       180,
       574.75
      ]
     }
    ]
   },
   {
    "id": "starboard_structure",
    "kind": "structure",
    "section": "starboard",
    "armour": 4,
    "verified": false,
    "boxes": 48,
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
    "damageBoxes": [
     {
      "id": "starboard_structure:1",
      "rect": [
       438.75,
       493.75,
       445.5,
       500.5
      ]
     },
     {
      "id": "starboard_structure:2",
      "rect": [
       445.5,
       493.75,
       452.25,
       500.5
      ]
     },
     {
      "id": "starboard_structure:3",
      "rect": [
       452.25,
       493.75,
       459,
       500.5
      ]
     },
     {
      "id": "starboard_structure:4",
      "rect": [
       459,
       493.75,
       465.75,
       500.5
      ]
     },
     {
      "id": "starboard_structure:5",
      "rect": [
       438.75,
       500.5,
       445.5,
       507.25
      ]
     },
     {
      "id": "starboard_structure:6",
      "rect": [
       445.5,
       500.5,
       452.25,
       507.25
      ]
     },
     {
      "id": "starboard_structure:7",
      "rect": [
       452.25,
       500.5,
       459,
       507.25
      ]
     },
     {
      "id": "starboard_structure:8",
      "rect": [
       459,
       500.5,
       465.75,
       507.25
      ]
     },
     {
      "id": "starboard_structure:9",
      "rect": [
       438.75,
       507.25,
       445.5,
       514
      ]
     },
     {
      "id": "starboard_structure:10",
      "rect": [
       445.5,
       507.25,
       452.25,
       514
      ]
     },
     {
      "id": "starboard_structure:11",
      "rect": [
       452.25,
       507.25,
       459,
       514
      ]
     },
     {
      "id": "starboard_structure:12",
      "rect": [
       459,
       507.25,
       465.75,
       514
      ]
     },
     {
      "id": "starboard_structure:13",
      "rect": [
       438.75,
       514,
       445.5,
       520.75
      ]
     },
     {
      "id": "starboard_structure:14",
      "rect": [
       445.5,
       514,
       452.25,
       520.75
      ]
     },
     {
      "id": "starboard_structure:15",
      "rect": [
       452.25,
       514,
       459,
       520.75
      ]
     },
     {
      "id": "starboard_structure:16",
      "rect": [
       459,
       514,
       465.75,
       520.75
      ]
     },
     {
      "id": "starboard_structure:17",
      "rect": [
       438.75,
       520.75,
       445.5,
       527.5
      ]
     },
     {
      "id": "starboard_structure:18",
      "rect": [
       445.5,
       520.75,
       452.25,
       527.5
      ]
     },
     {
      "id": "starboard_structure:19",
      "rect": [
       452.25,
       520.75,
       459,
       527.5
      ]
     },
     {
      "id": "starboard_structure:20",
      "rect": [
       459,
       520.75,
       465.75,
       527.5
      ]
     },
     {
      "id": "starboard_structure:21",
      "rect": [
       438.75,
       527.5,
       445.5,
       534.25
      ]
     },
     {
      "id": "starboard_structure:22",
      "rect": [
       445.5,
       527.5,
       452.25,
       534.25
      ]
     },
     {
      "id": "starboard_structure:23",
      "rect": [
       452.25,
       527.5,
       459,
       534.25
      ]
     },
     {
      "id": "starboard_structure:24",
      "rect": [
       459,
       527.5,
       465.75,
       534.25
      ]
     },
     {
      "id": "starboard_structure:25",
      "rect": [
       438.75,
       534.25,
       445.5,
       541
      ]
     },
     {
      "id": "starboard_structure:26",
      "rect": [
       445.5,
       534.25,
       452.25,
       541
      ]
     },
     {
      "id": "starboard_structure:27",
      "rect": [
       452.25,
       534.25,
       459,
       541
      ]
     },
     {
      "id": "starboard_structure:28",
      "rect": [
       459,
       534.25,
       465.75,
       541
      ]
     },
     {
      "id": "starboard_structure:29",
      "rect": [
       438.75,
       541,
       445.5,
       547.75
      ]
     },
     {
      "id": "starboard_structure:30",
      "rect": [
       445.5,
       541,
       452.25,
       547.75
      ]
     },
     {
      "id": "starboard_structure:31",
      "rect": [
       452.25,
       541,
       459,
       547.75
      ]
     },
     {
      "id": "starboard_structure:32",
      "rect": [
       459,
       541,
       465.75,
       547.75
      ]
     },
     {
      "id": "starboard_structure:33",
      "rect": [
       438.75,
       547.75,
       445.5,
       554.5
      ]
     },
     {
      "id": "starboard_structure:34",
      "rect": [
       445.5,
       547.75,
       452.25,
       554.5
      ]
     },
     {
      "id": "starboard_structure:35",
      "rect": [
       452.25,
       547.75,
       459,
       554.5
      ]
     },
     {
      "id": "starboard_structure:36",
      "rect": [
       459,
       547.75,
       465.75,
       554.5
      ]
     },
     {
      "id": "starboard_structure:37",
      "rect": [
       438.75,
       554.5,
       445.5,
       561.25
      ]
     },
     {
      "id": "starboard_structure:38",
      "rect": [
       445.5,
       554.5,
       452.25,
       561.25
      ]
     },
     {
      "id": "starboard_structure:39",
      "rect": [
       452.25,
       554.5,
       459,
       561.25
      ]
     },
     {
      "id": "starboard_structure:40",
      "rect": [
       459,
       554.5,
       465.75,
       561.25
      ]
     },
     {
      "id": "starboard_structure:41",
      "rect": [
       438.75,
       561.25,
       445.5,
       568
      ]
     },
     {
      "id": "starboard_structure:42",
      "rect": [
       445.5,
       561.25,
       452.25,
       568
      ]
     },
     {
      "id": "starboard_structure:43",
      "rect": [
       452.25,
       561.25,
       459,
       568
      ]
     },
     {
      "id": "starboard_structure:44",
      "rect": [
       459,
       561.25,
       465.75,
       568
      ]
     },
     {
      "id": "starboard_structure:45",
      "rect": [
       438.75,
       568,
       445.5,
       574.75
      ]
     },
     {
      "id": "starboard_structure:46",
      "rect": [
       445.5,
       568,
       452.25,
       574.75
      ]
     },
     {
      "id": "starboard_structure:47",
      "rect": [
       452.25,
       568,
       459,
       574.75
      ]
     },
     {
      "id": "starboard_structure:48",
      "rect": [
       459,
       568,
       465.75,
       574.75
      ]
     }
    ]
   },
   {
    "id": "port_thrust",
    "kind": "thruster",
    "section": "port",
    "armour": 3,
    "verified": false,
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
       85.5,
       494.75,
       92.25,
       501.5
      ]
     },
     {
      "id": "port_thrust:2",
      "rect": [
       92.25,
       494.75,
       99,
       501.5
      ]
     },
     {
      "id": "port_thrust:3",
      "rect": [
       99,
       494.75,
       105.75,
       501.5
      ]
     },
     {
      "id": "port_thrust:4",
      "rect": [
       85.5,
       501.5,
       92.25,
       508.25
      ]
     },
     {
      "id": "port_thrust:5",
      "rect": [
       92.25,
       501.5,
       99,
       508.25
      ]
     },
     {
      "id": "port_thrust:6",
      "rect": [
       99,
       501.5,
       105.75,
       508.25
      ]
     },
     {
      "id": "port_thrust:7",
      "rect": [
       85.5,
       508.25,
       92.25,
       515
      ]
     },
     {
      "id": "port_thrust:8",
      "rect": [
       92.25,
       508.25,
       99,
       515
      ]
     },
     {
      "id": "port_thrust:9",
      "rect": [
       99,
       508.25,
       105.75,
       515
      ]
     },
     {
      "id": "port_thrust:10",
      "rect": [
       85.5,
       515,
       92.25,
       521.75
      ]
     },
     {
      "id": "port_thrust:11",
      "rect": [
       92.25,
       515,
       99,
       521.75
      ]
     },
     {
      "id": "port_thrust:12",
      "rect": [
       99,
       515,
       105.75,
       521.75
      ]
     },
     {
      "id": "port_thrust:13",
      "rect": [
       85.5,
       521.75,
       92.25,
       528.5
      ]
     },
     {
      "id": "port_thrust:14",
      "rect": [
       92.25,
       521.75,
       99,
       528.5
      ]
     },
     {
      "id": "port_thrust:15",
      "rect": [
       99,
       521.75,
       105.75,
       528.5
      ]
     }
    ],
    "iconValue": 5
   },
   {
    "id": "starboard_thrust",
    "kind": "thruster",
    "section": "starboard",
    "armour": 3,
    "verified": false,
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
       522,
       499.25,
       528.75,
       506
      ]
     },
     {
      "id": "starboard_thrust:2",
      "rect": [
       528.75,
       499.25,
       535.5,
       506
      ]
     },
     {
      "id": "starboard_thrust:3",
      "rect": [
       535.5,
       499.25,
       542.25,
       506
      ]
     },
     {
      "id": "starboard_thrust:4",
      "rect": [
       522,
       506,
       528.75,
       512.75
      ]
     },
     {
      "id": "starboard_thrust:5",
      "rect": [
       528.75,
       506,
       535.5,
       512.75
      ]
     },
     {
      "id": "starboard_thrust:6",
      "rect": [
       535.5,
       506,
       542.25,
       512.75
      ]
     },
     {
      "id": "starboard_thrust:7",
      "rect": [
       522,
       512.75,
       528.75,
       519.5
      ]
     },
     {
      "id": "starboard_thrust:8",
      "rect": [
       528.75,
       512.75,
       535.5,
       519.5
      ]
     },
     {
      "id": "starboard_thrust:9",
      "rect": [
       535.5,
       512.75,
       542.25,
       519.5
      ]
     },
     {
      "id": "starboard_thrust:10",
      "rect": [
       522,
       519.5,
       528.75,
       526.25
      ]
     },
     {
      "id": "starboard_thrust:11",
      "rect": [
       528.75,
       519.5,
       535.5,
       526.25
      ]
     },
     {
      "id": "starboard_thrust:12",
      "rect": [
       535.5,
       519.5,
       542.25,
       526.25
      ]
     },
     {
      "id": "starboard_thrust:13",
      "rect": [
       522,
       526.25,
       528.75,
       533
      ]
     },
     {
      "id": "starboard_thrust:14",
      "rect": [
       528.75,
       526.25,
       535.5,
       533
      ]
     },
     {
      "id": "starboard_thrust:15",
      "rect": [
       535.5,
       526.25,
       542.25,
       533
      ]
     }
    ],
    "iconValue": 5
   },
   {
    "id": "reactor",
    "kind": "reactor",
    "section": "primary",
    "armour": 5,
    "verified": false,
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
      "id": "reactor:1",
      "rect": [
       337.5,
       508.5,
       344.25,
       515.25
      ]
     },
     {
      "id": "reactor:2",
      "rect": [
       344.25,
       508.5,
       351,
       515.25
      ]
     },
     {
      "id": "reactor:3",
      "rect": [
       351,
       508.5,
       357.75,
       515.25
      ]
     },
     {
      "id": "reactor:4",
      "rect": [
       357.75,
       508.5,
       364.5,
       515.25
      ]
     },
     {
      "id": "reactor:5",
      "rect": [
       364.5,
       508.5,
       371.25,
       515.25
      ]
     },
     {
      "id": "reactor:6",
      "rect": [
       337.5,
       515.25,
       344.25,
       522
      ]
     },
     {
      "id": "reactor:7",
      "rect": [
       344.25,
       515.25,
       351,
       522
      ]
     },
     {
      "id": "reactor:8",
      "rect": [
       351,
       515.25,
       357.75,
       522
      ]
     },
     {
      "id": "reactor:9",
      "rect": [
       357.75,
       515.25,
       364.5,
       522
      ]
     },
     {
      "id": "reactor:10",
      "rect": [
       364.5,
       515.25,
       371.25,
       522
      ]
     },
     {
      "id": "reactor:11",
      "rect": [
       337.5,
       522,
       344.25,
       528.75
      ]
     },
     {
      "id": "reactor:12",
      "rect": [
       344.25,
       522,
       351,
       528.75
      ]
     },
     {
      "id": "reactor:13",
      "rect": [
       351,
       522,
       357.75,
       528.75
      ]
     },
     {
      "id": "reactor:14",
      "rect": [
       357.75,
       522,
       364.5,
       528.75
      ]
     },
     {
      "id": "reactor:15",
      "rect": [
       364.5,
       522,
       371.25,
       528.75
      ]
     },
     {
      "id": "reactor:16",
      "rect": [
       337.5,
       528.75,
       344.25,
       535.5
      ]
     },
     {
      "id": "reactor:17",
      "rect": [
       344.25,
       528.75,
       351,
       535.5
      ]
     },
     {
      "id": "reactor:18",
      "rect": [
       351,
       528.75,
       357.75,
       535.5
      ]
     },
     {
      "id": "reactor:19",
      "rect": [
       357.75,
       528.75,
       364.5,
       535.5
      ]
     },
     {
      "id": "reactor:20",
      "rect": [
       364.5,
       528.75,
       371.25,
       535.5
      ]
     },
     {
      "id": "reactor:21",
      "rect": [
       337.5,
       535.5,
       344.25,
       542.25
      ]
     },
     {
      "id": "reactor:22",
      "rect": [
       344.25,
       535.5,
       351,
       542.25
      ]
     },
     {
      "id": "reactor:23",
      "rect": [
       351,
       535.5,
       357.75,
       542.25
      ]
     },
     {
      "id": "reactor:24",
      "rect": [
       357.75,
       535.5,
       364.5,
       542.25
      ]
     },
     {
      "id": "reactor:25",
      "rect": [
       364.5,
       535.5,
       371.25,
       542.25
      ]
     }
    ]
   },
   {
    "id": "command",
    "kind": "command",
    "section": "primary",
    "armour": 5,
    "verified": false,
    "boxes": 12,
    "rows": [
     2,
     4,
     4,
     2
    ],
    "damageBoxes": [
     {
      "id": "command:1",
      "rect": [
       272.25,
       510.75,
       279,
       517.5
      ]
     },
     {
      "id": "command:2",
      "rect": [
       279,
       510.75,
       285.75,
       517.5
      ]
     },
     {
      "id": "command:3",
      "rect": [
       265.5,
       517.5,
       272.25,
       524.25
      ]
     },
     {
      "id": "command:4",
      "rect": [
       272.25,
       517.5,
       279,
       524.25
      ]
     },
     {
      "id": "command:5",
      "rect": [
       279,
       517.5,
       285.75,
       524.25
      ]
     },
     {
      "id": "command:6",
      "rect": [
       285.75,
       517.5,
       292.5,
       524.25
      ]
     },
     {
      "id": "command:7",
      "rect": [
       265.5,
       524.25,
       272.25,
       531
      ]
     },
     {
      "id": "command:8",
      "rect": [
       272.25,
       524.25,
       279,
       531
      ]
     },
     {
      "id": "command:9",
      "rect": [
       279,
       524.25,
       285.75,
       531
      ]
     },
     {
      "id": "command:10",
      "rect": [
       285.75,
       524.25,
       292.5,
       531
      ]
     },
     {
      "id": "command:11",
      "rect": [
       272.25,
       531,
       279,
       537.75
      ]
     },
     {
      "id": "command:12",
      "rect": [
       279,
       531,
       285.75,
       537.75
      ]
     }
    ]
   },
   {
    "id": "primary_structure",
    "kind": "structure",
    "section": "primary",
    "armour": 5,
    "verified": false,
    "boxes": 50,
    "rows": [
     10,
     10,
     10,
     10,
     10
    ],
    "damageBoxes": [
     {
      "id": "primary_structure:1",
      "rect": [
       279,
       556.75,
       285.75,
       563.5
      ]
     },
     {
      "id": "primary_structure:2",
      "rect": [
       285.75,
       556.75,
       292.5,
       563.5
      ]
     },
     {
      "id": "primary_structure:3",
      "rect": [
       292.5,
       556.75,
       299.25,
       563.5
      ]
     },
     {
      "id": "primary_structure:4",
      "rect": [
       299.25,
       556.75,
       306,
       563.5
      ]
     },
     {
      "id": "primary_structure:5",
      "rect": [
       306,
       556.75,
       312.75,
       563.5
      ]
     },
     {
      "id": "primary_structure:6",
      "rect": [
       312.75,
       556.75,
       319.5,
       563.5
      ]
     },
     {
      "id": "primary_structure:7",
      "rect": [
       319.5,
       556.75,
       326.25,
       563.5
      ]
     },
     {
      "id": "primary_structure:8",
      "rect": [
       326.25,
       556.75,
       333,
       563.5
      ]
     },
     {
      "id": "primary_structure:9",
      "rect": [
       333,
       556.75,
       339.75,
       563.5
      ]
     },
     {
      "id": "primary_structure:10",
      "rect": [
       339.75,
       556.75,
       346.5,
       563.5
      ]
     },
     {
      "id": "primary_structure:11",
      "rect": [
       279,
       563.5,
       285.75,
       570.25
      ]
     },
     {
      "id": "primary_structure:12",
      "rect": [
       285.75,
       563.5,
       292.5,
       570.25
      ]
     },
     {
      "id": "primary_structure:13",
      "rect": [
       292.5,
       563.5,
       299.25,
       570.25
      ]
     },
     {
      "id": "primary_structure:14",
      "rect": [
       299.25,
       563.5,
       306,
       570.25
      ]
     },
     {
      "id": "primary_structure:15",
      "rect": [
       306,
       563.5,
       312.75,
       570.25
      ]
     },
     {
      "id": "primary_structure:16",
      "rect": [
       312.75,
       563.5,
       319.5,
       570.25
      ]
     },
     {
      "id": "primary_structure:17",
      "rect": [
       319.5,
       563.5,
       326.25,
       570.25
      ]
     },
     {
      "id": "primary_structure:18",
      "rect": [
       326.25,
       563.5,
       333,
       570.25
      ]
     },
     {
      "id": "primary_structure:19",
      "rect": [
       333,
       563.5,
       339.75,
       570.25
      ]
     },
     {
      "id": "primary_structure:20",
      "rect": [
       339.75,
       563.5,
       346.5,
       570.25
      ]
     },
     {
      "id": "primary_structure:21",
      "rect": [
       279,
       570.25,
       285.75,
       577
      ]
     },
     {
      "id": "primary_structure:22",
      "rect": [
       285.75,
       570.25,
       292.5,
       577
      ]
     },
     {
      "id": "primary_structure:23",
      "rect": [
       292.5,
       570.25,
       299.25,
       577
      ]
     },
     {
      "id": "primary_structure:24",
      "rect": [
       299.25,
       570.25,
       306,
       577
      ]
     },
     {
      "id": "primary_structure:25",
      "rect": [
       306,
       570.25,
       312.75,
       577
      ]
     },
     {
      "id": "primary_structure:26",
      "rect": [
       312.75,
       570.25,
       319.5,
       577
      ]
     },
     {
      "id": "primary_structure:27",
      "rect": [
       319.5,
       570.25,
       326.25,
       577
      ]
     },
     {
      "id": "primary_structure:28",
      "rect": [
       326.25,
       570.25,
       333,
       577
      ]
     },
     {
      "id": "primary_structure:29",
      "rect": [
       333,
       570.25,
       339.75,
       577
      ]
     },
     {
      "id": "primary_structure:30",
      "rect": [
       339.75,
       570.25,
       346.5,
       577
      ]
     },
     {
      "id": "primary_structure:31",
      "rect": [
       279,
       577,
       285.75,
       583.75
      ]
     },
     {
      "id": "primary_structure:32",
      "rect": [
       285.75,
       577,
       292.5,
       583.75
      ]
     },
     {
      "id": "primary_structure:33",
      "rect": [
       292.5,
       577,
       299.25,
       583.75
      ]
     },
     {
      "id": "primary_structure:34",
      "rect": [
       299.25,
       577,
       306,
       583.75
      ]
     },
     {
      "id": "primary_structure:35",
      "rect": [
       306,
       577,
       312.75,
       583.75
      ]
     },
     {
      "id": "primary_structure:36",
      "rect": [
       312.75,
       577,
       319.5,
       583.75
      ]
     },
     {
      "id": "primary_structure:37",
      "rect": [
       319.5,
       577,
       326.25,
       583.75
      ]
     },
     {
      "id": "primary_structure:38",
      "rect": [
       326.25,
       577,
       333,
       583.75
      ]
     },
     {
      "id": "primary_structure:39",
      "rect": [
       333,
       577,
       339.75,
       583.75
      ]
     },
     {
      "id": "primary_structure:40",
      "rect": [
       339.75,
       577,
       346.5,
       583.75
      ]
     },
     {
      "id": "primary_structure:41",
      "rect": [
       279,
       583.75,
       285.75,
       590.5
      ]
     },
     {
      "id": "primary_structure:42",
      "rect": [
       285.75,
       583.75,
       292.5,
       590.5
      ]
     },
     {
      "id": "primary_structure:43",
      "rect": [
       292.5,
       583.75,
       299.25,
       590.5
      ]
     },
     {
      "id": "primary_structure:44",
      "rect": [
       299.25,
       583.75,
       306,
       590.5
      ]
     },
     {
      "id": "primary_structure:45",
      "rect": [
       306,
       583.75,
       312.75,
       590.5
      ]
     },
     {
      "id": "primary_structure:46",
      "rect": [
       312.75,
       583.75,
       319.5,
       590.5
      ]
     },
     {
      "id": "primary_structure:47",
      "rect": [
       319.5,
       583.75,
       326.25,
       590.5
      ]
     },
     {
      "id": "primary_structure:48",
      "rect": [
       326.25,
       583.75,
       333,
       590.5
      ]
     },
     {
      "id": "primary_structure:49",
      "rect": [
       333,
       583.75,
       339.75,
       590.5
      ]
     },
     {
      "id": "primary_structure:50",
      "rect": [
       339.75,
       583.75,
       346.5,
       590.5
      ]
     }
    ]
   },
   {
    "id": "engine",
    "kind": "engine",
    "section": "primary",
    "armour": 5,
    "verified": false,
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
       270,
       615.75,
       276.75,
       622.5
      ]
     },
     {
      "id": "engine:2",
      "rect": [
       276.75,
       615.75,
       283.5,
       622.5
      ]
     },
     {
      "id": "engine:3",
      "rect": [
       283.5,
       615.75,
       290.25,
       622.5
      ]
     },
     {
      "id": "engine:4",
      "rect": [
       263.25,
       622.5,
       270,
       629.25
      ]
     },
     {
      "id": "engine:5",
      "rect": [
       270,
       622.5,
       276.75,
       629.25
      ]
     },
     {
      "id": "engine:6",
      "rect": [
       276.75,
       622.5,
       283.5,
       629.25
      ]
     },
     {
      "id": "engine:7",
      "rect": [
       283.5,
       622.5,
       290.25,
       629.25
      ]
     },
     {
      "id": "engine:8",
      "rect": [
       290.25,
       622.5,
       297,
       629.25
      ]
     },
     {
      "id": "engine:9",
      "rect": [
       263.25,
       629.25,
       270,
       636
      ]
     },
     {
      "id": "engine:10",
      "rect": [
       270,
       629.25,
       276.75,
       636
      ]
     },
     {
      "id": "engine:11",
      "rect": [
       276.75,
       629.25,
       283.5,
       636
      ]
     },
     {
      "id": "engine:12",
      "rect": [
       283.5,
       629.25,
       290.25,
       636
      ]
     },
     {
      "id": "engine:13",
      "rect": [
       290.25,
       629.25,
       297,
       636
      ]
     },
     {
      "id": "engine:14",
      "rect": [
       270,
       636,
       276.75,
       642.75
      ]
     },
     {
      "id": "engine:15",
      "rect": [
       276.75,
       636,
       283.5,
       642.75
      ]
     },
     {
      "id": "engine:16",
      "rect": [
       283.5,
       636,
       290.25,
       642.75
      ]
     }
    ],
    "iconValue": 8
   },
   {
    "id": "jump",
    "kind": "jump-engine",
    "section": "primary",
    "armour": 5,
    "verified": false,
    "boxes": 15,
    "rows": [
     5,
     5,
     5
    ],
    "damageBoxes": [
     {
      "id": "jump:1",
      "rect": [
       337.5,
       622,
       344.25,
       628.75
      ]
     },
     {
      "id": "jump:2",
      "rect": [
       344.25,
       622,
       351,
       628.75
      ]
     },
     {
      "id": "jump:3",
      "rect": [
       351,
       622,
       357.75,
       628.75
      ]
     },
     {
      "id": "jump:4",
      "rect": [
       357.75,
       622,
       364.5,
       628.75
      ]
     },
     {
      "id": "jump:5",
      "rect": [
       364.5,
       622,
       371.25,
       628.75
      ]
     },
     {
      "id": "jump:6",
      "rect": [
       337.5,
       628.75,
       344.25,
       635.5
      ]
     },
     {
      "id": "jump:7",
      "rect": [
       344.25,
       628.75,
       351,
       635.5
      ]
     },
     {
      "id": "jump:8",
      "rect": [
       351,
       628.75,
       357.75,
       635.5
      ]
     },
     {
      "id": "jump:9",
      "rect": [
       357.75,
       628.75,
       364.5,
       635.5
      ]
     },
     {
      "id": "jump:10",
      "rect": [
       364.5,
       628.75,
       371.25,
       635.5
      ]
     },
     {
      "id": "jump:11",
      "rect": [
       337.5,
       635.5,
       344.25,
       642.25
      ]
     },
     {
      "id": "jump:12",
      "rect": [
       344.25,
       635.5,
       351,
       642.25
      ]
     },
     {
      "id": "jump:13",
      "rect": [
       351,
       635.5,
       357.75,
       642.25
      ]
     },
     {
      "id": "jump:14",
      "rect": [
       357.75,
       635.5,
       364.5,
       642.25
      ]
     },
     {
      "id": "jump:15",
      "rect": [
       364.5,
       635.5,
       371.25,
       642.25
      ]
     }
    ],
    "powerRequired": 4
   },
   {
    "id": "aft_structure",
    "kind": "structure",
    "section": "aft",
    "armour": 4,
    "verified": false,
    "boxes": 48,
    "rows": [
     16,
     16,
     16
    ],
    "damageBoxes": [
     {
      "id": "aft_structure:1",
      "rect": [
       256.5,
       687.25,
       263.25,
       694
      ]
     },
     {
      "id": "aft_structure:2",
      "rect": [
       263.25,
       687.25,
       270,
       694
      ]
     },
     {
      "id": "aft_structure:3",
      "rect": [
       270,
       687.25,
       276.75,
       694
      ]
     },
     {
      "id": "aft_structure:4",
      "rect": [
       276.75,
       687.25,
       283.5,
       694
      ]
     },
     {
      "id": "aft_structure:5",
      "rect": [
       283.5,
       687.25,
       290.25,
       694
      ]
     },
     {
      "id": "aft_structure:6",
      "rect": [
       290.25,
       687.25,
       297,
       694
      ]
     },
     {
      "id": "aft_structure:7",
      "rect": [
       297,
       687.25,
       303.75,
       694
      ]
     },
     {
      "id": "aft_structure:8",
      "rect": [
       303.75,
       687.25,
       310.5,
       694
      ]
     },
     {
      "id": "aft_structure:9",
      "rect": [
       310.5,
       687.25,
       317.25,
       694
      ]
     },
     {
      "id": "aft_structure:10",
      "rect": [
       317.25,
       687.25,
       324,
       694
      ]
     },
     {
      "id": "aft_structure:11",
      "rect": [
       324,
       687.25,
       330.75,
       694
      ]
     },
     {
      "id": "aft_structure:12",
      "rect": [
       330.75,
       687.25,
       337.5,
       694
      ]
     },
     {
      "id": "aft_structure:13",
      "rect": [
       337.5,
       687.25,
       344.25,
       694
      ]
     },
     {
      "id": "aft_structure:14",
      "rect": [
       344.25,
       687.25,
       351,
       694
      ]
     },
     {
      "id": "aft_structure:15",
      "rect": [
       351,
       687.25,
       357.75,
       694
      ]
     },
     {
      "id": "aft_structure:16",
      "rect": [
       357.75,
       687.25,
       364.5,
       694
      ]
     },
     {
      "id": "aft_structure:17",
      "rect": [
       256.5,
       694,
       263.25,
       700.75
      ]
     },
     {
      "id": "aft_structure:18",
      "rect": [
       263.25,
       694,
       270,
       700.75
      ]
     },
     {
      "id": "aft_structure:19",
      "rect": [
       270,
       694,
       276.75,
       700.75
      ]
     },
     {
      "id": "aft_structure:20",
      "rect": [
       276.75,
       694,
       283.5,
       700.75
      ]
     },
     {
      "id": "aft_structure:21",
      "rect": [
       283.5,
       694,
       290.25,
       700.75
      ]
     },
     {
      "id": "aft_structure:22",
      "rect": [
       290.25,
       694,
       297,
       700.75
      ]
     },
     {
      "id": "aft_structure:23",
      "rect": [
       297,
       694,
       303.75,
       700.75
      ]
     },
     {
      "id": "aft_structure:24",
      "rect": [
       303.75,
       694,
       310.5,
       700.75
      ]
     },
     {
      "id": "aft_structure:25",
      "rect": [
       310.5,
       694,
       317.25,
       700.75
      ]
     },
     {
      "id": "aft_structure:26",
      "rect": [
       317.25,
       694,
       324,
       700.75
      ]
     },
     {
      "id": "aft_structure:27",
      "rect": [
       324,
       694,
       330.75,
       700.75
      ]
     },
     {
      "id": "aft_structure:28",
      "rect": [
       330.75,
       694,
       337.5,
       700.75
      ]
     },
     {
      "id": "aft_structure:29",
      "rect": [
       337.5,
       694,
       344.25,
       700.75
      ]
     },
     {
      "id": "aft_structure:30",
      "rect": [
       344.25,
       694,
       351,
       700.75
      ]
     },
     {
      "id": "aft_structure:31",
      "rect": [
       351,
       694,
       357.75,
       700.75
      ]
     },
     {
      "id": "aft_structure:32",
      "rect": [
       357.75,
       694,
       364.5,
       700.75
      ]
     },
     {
      "id": "aft_structure:33",
      "rect": [
       256.5,
       700.75,
       263.25,
       707.5
      ]
     },
     {
      "id": "aft_structure:34",
      "rect": [
       263.25,
       700.75,
       270,
       707.5
      ]
     },
     {
      "id": "aft_structure:35",
      "rect": [
       270,
       700.75,
       276.75,
       707.5
      ]
     },
     {
      "id": "aft_structure:36",
      "rect": [
       276.75,
       700.75,
       283.5,
       707.5
      ]
     },
     {
      "id": "aft_structure:37",
      "rect": [
       283.5,
       700.75,
       290.25,
       707.5
      ]
     },
     {
      "id": "aft_structure:38",
      "rect": [
       290.25,
       700.75,
       297,
       707.5
      ]
     },
     {
      "id": "aft_structure:39",
      "rect": [
       297,
       700.75,
       303.75,
       707.5
      ]
     },
     {
      "id": "aft_structure:40",
      "rect": [
       303.75,
       700.75,
       310.5,
       707.5
      ]
     },
     {
      "id": "aft_structure:41",
      "rect": [
       310.5,
       700.75,
       317.25,
       707.5
      ]
     },
     {
      "id": "aft_structure:42",
      "rect": [
       317.25,
       700.75,
       324,
       707.5
      ]
     },
     {
      "id": "aft_structure:43",
      "rect": [
       324,
       700.75,
       330.75,
       707.5
      ]
     },
     {
      "id": "aft_structure:44",
      "rect": [
       330.75,
       700.75,
       337.5,
       707.5
      ]
     },
     {
      "id": "aft_structure:45",
      "rect": [
       337.5,
       700.75,
       344.25,
       707.5
      ]
     },
     {
      "id": "aft_structure:46",
      "rect": [
       344.25,
       700.75,
       351,
       707.5
      ]
     },
     {
      "id": "aft_structure:47",
      "rect": [
       351,
       700.75,
       357.75,
       707.5
      ]
     },
     {
      "id": "aft_structure:48",
      "rect": [
       357.75,
       700.75,
       364.5,
       707.5
      ]
     }
    ]
   },
   {
    "id": "main_thrust_1",
    "kind": "thruster",
    "section": "aft",
    "armour": 4,
    "verified": false,
    "boxes": 8,
    "rows": [
     4,
     4
    ],
    "damageBoxes": [
     {
      "id": "main_thrust_1:1",
      "rect": [
       219.25,
       741.25,
       226,
       748
      ]
     },
     {
      "id": "main_thrust_1:2",
      "rect": [
       226,
       741.25,
       232.75,
       748
      ]
     },
     {
      "id": "main_thrust_1:3",
      "rect": [
       232.75,
       741.25,
       239.5,
       748
      ]
     },
     {
      "id": "main_thrust_1:4",
      "rect": [
       239.5,
       741.25,
       246.25,
       748
      ]
     },
     {
      "id": "main_thrust_1:5",
      "rect": [
       219.25,
       748,
       226,
       754.75
      ]
     },
     {
      "id": "main_thrust_1:6",
      "rect": [
       226,
       748,
       232.75,
       754.75
      ]
     },
     {
      "id": "main_thrust_1:7",
      "rect": [
       232.75,
       748,
       239.5,
       754.75
      ]
     },
     {
      "id": "main_thrust_1:8",
      "rect": [
       239.5,
       748,
       246.25,
       754.75
      ]
     }
    ],
    "iconValue": 2
   },
   {
    "id": "main_thrust_2",
    "kind": "thruster",
    "section": "aft",
    "armour": 4,
    "verified": false,
    "boxes": 8,
    "rows": [
     4,
     4
    ],
    "damageBoxes": [
     {
      "id": "main_thrust_2:1",
      "rect": [
       271,
       741.25,
       277.75,
       748
      ]
     },
     {
      "id": "main_thrust_2:2",
      "rect": [
       277.75,
       741.25,
       284.5,
       748
      ]
     },
     {
      "id": "main_thrust_2:3",
      "rect": [
       284.5,
       741.25,
       291.25,
       748
      ]
     },
     {
      "id": "main_thrust_2:4",
      "rect": [
       291.25,
       741.25,
       298,
       748
      ]
     },
     {
      "id": "main_thrust_2:5",
      "rect": [
       271,
       748,
       277.75,
       754.75
      ]
     },
     {
      "id": "main_thrust_2:6",
      "rect": [
       277.75,
       748,
       284.5,
       754.75
      ]
     },
     {
      "id": "main_thrust_2:7",
      "rect": [
       284.5,
       748,
       291.25,
       754.75
      ]
     },
     {
      "id": "main_thrust_2:8",
      "rect": [
       291.25,
       748,
       298,
       754.75
      ]
     }
    ],
    "iconValue": 2
   },
   {
    "id": "main_thrust_3",
    "kind": "thruster",
    "section": "aft",
    "armour": 4,
    "verified": false,
    "boxes": 8,
    "rows": [
     4,
     4
    ],
    "damageBoxes": [
     {
      "id": "main_thrust_3:1",
      "rect": [
       324,
       741.25,
       330.75,
       748
      ]
     },
     {
      "id": "main_thrust_3:2",
      "rect": [
       330.75,
       741.25,
       337.5,
       748
      ]
     },
     {
      "id": "main_thrust_3:3",
      "rect": [
       337.5,
       741.25,
       344.25,
       748
      ]
     },
     {
      "id": "main_thrust_3:4",
      "rect": [
       344.25,
       741.25,
       351,
       748
      ]
     },
     {
      "id": "main_thrust_3:5",
      "rect": [
       324,
       748,
       330.75,
       754.75
      ]
     },
     {
      "id": "main_thrust_3:6",
      "rect": [
       330.75,
       748,
       337.5,
       754.75
      ]
     },
     {
      "id": "main_thrust_3:7",
      "rect": [
       337.5,
       748,
       344.25,
       754.75
      ]
     },
     {
      "id": "main_thrust_3:8",
      "rect": [
       344.25,
       748,
       351,
       754.75
      ]
     }
    ],
    "iconValue": 2
   },
   {
    "id": "main_thrust_4",
    "kind": "thruster",
    "section": "aft",
    "armour": 4,
    "verified": false,
    "boxes": 8,
    "rows": [
     4,
     4
    ],
    "damageBoxes": [
     {
      "id": "main_thrust_4:1",
      "rect": [
       375.75,
       741.25,
       382.5,
       748
      ]
     },
     {
      "id": "main_thrust_4:2",
      "rect": [
       382.5,
       741.25,
       389.25,
       748
      ]
     },
     {
      "id": "main_thrust_4:3",
      "rect": [
       389.25,
       741.25,
       396,
       748
      ]
     },
     {
      "id": "main_thrust_4:4",
      "rect": [
       396,
       741.25,
       402.75,
       748
      ]
     },
     {
      "id": "main_thrust_4:5",
      "rect": [
       375.75,
       748,
       382.5,
       754.75
      ]
     },
     {
      "id": "main_thrust_4:6",
      "rect": [
       382.5,
       748,
       389.25,
       754.75
      ]
     },
     {
      "id": "main_thrust_4:7",
      "rect": [
       389.25,
       748,
       396,
       754.75
      ]
     },
     {
      "id": "main_thrust_4:8",
      "rect": [
       396,
       748,
       402.75,
       754.75
      ]
     }
    ],
    "iconValue": 2
   },
   {
    "id": "w_01",
    "kind": "weapon",
    "section": "forward",
    "armour": 5,
    "verified": false,
    "boxes": 5,
    "weaponCardId": "medium-blast-cannon",
    "mountNumber": 1,
    "rows": [
     1,
     1,
     3
    ],
    "damageBoxes": [
     {
      "id": "w_01:1",
      "rect": [
       308.625,
       281.875,
       315.375,
       288.625
      ]
     },
     {
      "id": "w_01:2",
      "rect": [
       308.625,
       288.625,
       315.375,
       295.375
      ]
     },
     {
      "id": "w_01:3",
      "rect": [
       301.875,
       295.375,
       308.625,
       302.125
      ]
     },
     {
      "id": "w_01:4",
      "rect": [
       308.625,
       295.375,
       315.375,
       302.125
      ]
     },
     {
      "id": "w_01:5",
      "rect": [
       315.375,
       295.375,
       322.125,
       302.125
      ]
     }
    ]
   },
   {
    "id": "w_02",
    "kind": "weapon",
    "section": "forward",
    "armour": 3,
    "verified": false,
    "boxes": 6,
    "weaponCardId": "medium-pulse-cannon",
    "mountNumber": 2,
    "rows": [
     1,
     2,
     3
    ],
    "damageBoxes": [
     {
      "id": "w_02:1",
      "rect": [
       238.625,
       261.875,
       245.375,
       268.625
      ]
     },
     {
      "id": "w_02:2",
      "rect": [
       235.375,
       268.625,
       242.125,
       275.375
      ]
     },
     {
      "id": "w_02:3",
      "rect": [
       242.125,
       268.625,
       248.875,
       275.375
      ]
     },
     {
      "id": "w_02:4",
      "rect": [
       231.875,
       275.375,
       238.625,
       282.125
      ]
     },
     {
      "id": "w_02:5",
      "rect": [
       238.625,
       275.375,
       245.375,
       282.125
      ]
     },
     {
      "id": "w_02:6",
      "rect": [
       245.375,
       275.375,
       252.125,
       282.125
      ]
     }
    ]
   },
   {
    "id": "w_03",
    "kind": "weapon",
    "section": "forward",
    "armour": 3,
    "verified": false,
    "boxes": 6,
    "weaponCardId": "medium-pulse-cannon",
    "mountNumber": 3,
    "rows": [
     1,
     2,
     3
    ],
    "damageBoxes": [
     {
      "id": "w_03:1",
      "rect": [
       376.625,
       261.875,
       383.375,
       268.625
      ]
     },
     {
      "id": "w_03:2",
      "rect": [
       373.375,
       268.625,
       380.125,
       275.375
      ]
     },
     {
      "id": "w_03:3",
      "rect": [
       380.125,
       268.625,
       386.875,
       275.375
      ]
     },
     {
      "id": "w_03:4",
      "rect": [
       369.875,
       275.375,
       376.625,
       282.125
      ]
     },
     {
      "id": "w_03:5",
      "rect": [
       376.625,
       275.375,
       383.375,
       282.125
      ]
     },
     {
      "id": "w_03:6",
      "rect": [
       383.375,
       275.375,
       390.125,
       282.125
      ]
     }
    ]
   },
   {
    "id": "w_04",
    "kind": "weapon",
    "section": "forward",
    "armour": 2,
    "verified": false,
    "boxes": 4,
    "weaponCardId": "light-blast-cannon",
    "mountNumber": 4,
    "rows": [
     1,
     3
    ],
    "damageBoxes": [
     {
      "id": "w_04:1",
      "rect": [
       190.625,
       333.25,
       197.375,
       340
      ]
     },
     {
      "id": "w_04:2",
      "rect": [
       183.875,
       340,
       190.625,
       346.75
      ]
     },
     {
      "id": "w_04:3",
      "rect": [
       190.625,
       340,
       197.375,
       346.75
      ]
     },
     {
      "id": "w_04:4",
      "rect": [
       197.375,
       340,
       204.125,
       346.75
      ]
     }
    ]
   },
   {
    "id": "w_05",
    "kind": "weapon",
    "section": "forward",
    "armour": 2,
    "verified": false,
    "boxes": 4,
    "weaponCardId": "standard-particle-beam",
    "mountNumber": 5,
    "rows": [
     1,
     1,
     1,
     1
    ],
    "damageBoxes": [
     {
      "id": "w_05:1",
      "rect": [
       238.625,
       336.5,
       245.375,
       343.25
      ]
     },
     {
      "id": "w_05:2",
      "rect": [
       238.625,
       343.25,
       245.375,
       350
      ]
     },
     {
      "id": "w_05:3",
      "rect": [
       238.625,
       350,
       245.375,
       356.75
      ]
     },
     {
      "id": "w_05:4",
      "rect": [
       238.625,
       356.75,
       245.375,
       363.5
      ]
     }
    ]
   },
   {
    "id": "w_06",
    "kind": "weapon",
    "section": "forward",
    "armour": 2,
    "verified": false,
    "boxes": 4,
    "weaponCardId": "standard-particle-beam",
    "mountNumber": 6,
    "rows": [
     1,
     1,
     1,
     1
    ],
    "damageBoxes": [
     {
      "id": "w_06:1",
      "rect": [
       378.625,
       336.5,
       385.375,
       343.25
      ]
     },
     {
      "id": "w_06:2",
      "rect": [
       378.625,
       343.25,
       385.375,
       350
      ]
     },
     {
      "id": "w_06:3",
      "rect": [
       378.625,
       350,
       385.375,
       356.75
      ]
     },
     {
      "id": "w_06:4",
      "rect": [
       378.625,
       356.75,
       385.375,
       363.5
      ]
     }
    ]
   },
   {
    "id": "w_07",
    "kind": "weapon",
    "section": "forward",
    "armour": 2,
    "verified": false,
    "boxes": 4,
    "weaponCardId": "standard-particle-beam",
    "mountNumber": 7,
    "rows": [
     1,
     1,
     1,
     1
    ],
    "damageBoxes": [
     {
      "id": "w_07:1",
      "rect": [
       422.625,
       326.5,
       429.375,
       333.25
      ]
     },
     {
      "id": "w_07:2",
      "rect": [
       422.625,
       333.25,
       429.375,
       340
      ]
     },
     {
      "id": "w_07:3",
      "rect": [
       422.625,
       340,
       429.375,
       346.75
      ]
     },
     {
      "id": "w_07:4",
      "rect": [
       422.625,
       346.75,
       429.375,
       353.5
      ]
     }
    ]
   },
   {
    "id": "w_08",
    "kind": "weapon",
    "section": "forward",
    "armour": 2,
    "verified": false,
    "boxes": 4,
    "weaponCardId": "interceptor-mk-i",
    "mountNumber": 8,
    "rows": [
     2,
     2
    ],
    "damageBoxes": [
     {
      "id": "w_08:1",
      "rect": [
       277.25,
       271.25,
       284,
       278
      ]
     },
     {
      "id": "w_08:2",
      "rect": [
       284,
       271.25,
       290.75,
       278
      ]
     },
     {
      "id": "w_08:3",
      "rect": [
       277.25,
       278,
       284,
       284.75
      ]
     },
     {
      "id": "w_08:4",
      "rect": [
       284,
       278,
       290.75,
       284.75
      ]
     }
    ]
   },
   {
    "id": "w_09",
    "kind": "weapon",
    "section": "port",
    "armour": 2,
    "verified": false,
    "boxes": 4,
    "weaponCardId": "light-blast-cannon",
    "mountNumber": 9,
    "rows": [
     1,
     2,
     1
    ],
    "damageBoxes": [
     {
      "id": "w_09:1",
      "rect": [
       157.25,
       452.625,
       164,
       459.375
      ]
     },
     {
      "id": "w_09:2",
      "rect": [
       164,
       459.375,
       170.75,
       466.125
      ]
     },
     {
      "id": "w_09:3",
      "rect": [
       164,
       452.625,
       170.75,
       459.375
      ]
     },
     {
      "id": "w_09:4",
      "rect": [
       164,
       445.875,
       170.75,
       452.625
      ]
     }
    ]
   },
   {
    "id": "w_10",
    "kind": "weapon",
    "section": "port",
    "armour": 2,
    "verified": false,
    "boxes": 4,
    "weaponCardId": "standard-particle-beam",
    "mountNumber": 10,
    "rows": [
     4
    ],
    "damageBoxes": [
     {
      "id": "w_10:1",
      "rect": [
       150.5,
       608.625,
       157.25,
       615.375
      ]
     },
     {
      "id": "w_10:2",
      "rect": [
       157.25,
       608.625,
       164,
       615.375
      ]
     },
     {
      "id": "w_10:3",
      "rect": [
       164,
       608.625,
       170.75,
       615.375
      ]
     },
     {
      "id": "w_10:4",
      "rect": [
       170.75,
       608.625,
       177.5,
       615.375
      ]
     }
    ]
   },
   {
    "id": "w_11",
    "kind": "weapon",
    "section": "port",
    "armour": 2,
    "verified": false,
    "boxes": 4,
    "weaponCardId": "standard-particle-beam",
    "mountNumber": 11,
    "rows": [
     4
    ],
    "damageBoxes": [
     {
      "id": "w_11:1",
      "rect": [
       136.5,
       428.625,
       143.25,
       435.375
      ]
     },
     {
      "id": "w_11:2",
      "rect": [
       143.25,
       428.625,
       150,
       435.375
      ]
     },
     {
      "id": "w_11:3",
      "rect": [
       150,
       428.625,
       156.75,
       435.375
      ]
     },
     {
      "id": "w_11:4",
      "rect": [
       156.75,
       428.625,
       163.5,
       435.375
      ]
     }
    ]
   },
   {
    "id": "w_12",
    "kind": "weapon",
    "section": "starboard",
    "armour": 2,
    "verified": false,
    "boxes": 4,
    "weaponCardId": "light-blast-cannon",
    "mountNumber": 12,
    "rows": [
     1,
     2,
     1
    ],
    "damageBoxes": [
     {
      "id": "w_12:1",
      "rect": [
       456,
       606.625,
       462.75,
       613.375
      ]
     },
     {
      "id": "w_12:2",
      "rect": [
       449.25,
       599.875,
       456,
       606.625
      ]
     },
     {
      "id": "w_12:3",
      "rect": [
       449.25,
       606.625,
       456,
       613.375
      ]
     },
     {
      "id": "w_12:4",
      "rect": [
       449.25,
       613.375,
       456,
       620.125
      ]
     }
    ]
   },
   {
    "id": "w_13",
    "kind": "weapon",
    "section": "starboard",
    "armour": 2,
    "verified": false,
    "boxes": 4,
    "weaponCardId": "standard-particle-beam",
    "mountNumber": 13,
    "rows": [
     4
    ],
    "damageBoxes": [
     {
      "id": "w_13:1",
      "rect": [
       456.75,
       452.625,
       463.5,
       459.375
      ]
     },
     {
      "id": "w_13:2",
      "rect": [
       450,
       452.625,
       456.75,
       459.375
      ]
     },
     {
      "id": "w_13:3",
      "rect": [
       443.25,
       452.625,
       450,
       459.375
      ]
     },
     {
      "id": "w_13:4",
      "rect": [
       436.5,
       452.625,
       443.25,
       459.375
      ]
     }
    ]
   },
   {
    "id": "w_14",
    "kind": "weapon",
    "section": "starboard",
    "armour": 2,
    "verified": false,
    "boxes": 4,
    "weaponCardId": "standard-particle-beam",
    "mountNumber": 14,
    "rows": [
     4
    ],
    "damageBoxes": [
     {
      "id": "w_14:1",
      "rect": [
       462.75,
       630.625,
       469.5,
       637.375
      ]
     },
     {
      "id": "w_14:2",
      "rect": [
       456,
       630.625,
       462.75,
       637.375
      ]
     },
     {
      "id": "w_14:3",
      "rect": [
       449.25,
       630.625,
       456,
       637.375
      ]
     },
     {
      "id": "w_14:4",
      "rect": [
       442.5,
       630.625,
       449.25,
       637.375
      ]
     }
    ]
   },
   {
    "id": "w_15",
    "kind": "weapon",
    "section": "aft",
    "armour": 2,
    "verified": false,
    "boxes": 4,
    "weaponCardId": "light-blast-cannon",
    "mountNumber": 15,
    "rows": [
     3,
     1
    ],
    "damageBoxes": [
     {
      "id": "w_15:1",
      "rect": [
       178.625,
       736,
       185.375,
       742.75
      ]
     },
     {
      "id": "w_15:2",
      "rect": [
       185.375,
       729.25,
       192.125,
       736
      ]
     },
     {
      "id": "w_15:3",
      "rect": [
       178.625,
       729.25,
       185.375,
       736
      ]
     },
     {
      "id": "w_15:4",
      "rect": [
       171.875,
       729.25,
       178.625,
       736
      ]
     }
    ]
   },
   {
    "id": "w_16",
    "kind": "weapon",
    "section": "aft",
    "armour": 2,
    "verified": false,
    "boxes": 4,
    "weaponCardId": "light-blast-cannon",
    "mountNumber": 16,
    "rows": [
     3,
     1
    ],
    "damageBoxes": [
     {
      "id": "w_16:1",
      "rect": [
       432.625,
       722,
       439.375,
       728.75
      ]
     },
     {
      "id": "w_16:2",
      "rect": [
       439.375,
       715.25,
       446.125,
       722
      ]
     },
     {
      "id": "w_16:3",
      "rect": [
       432.625,
       715.25,
       439.375,
       722
      ]
     },
     {
      "id": "w_16:4",
      "rect": [
       425.875,
       715.25,
       432.625,
       722
      ]
     }
    ]
   },
   {
    "id": "w_17",
    "kind": "weapon",
    "section": "aft",
    "armour": 2,
    "verified": false,
    "boxes": 4,
    "weaponCardId": "standard-particle-beam",
    "mountNumber": 17,
    "rows": [
     1,
     1,
     1,
     1
    ],
    "damageBoxes": [
     {
      "id": "w_17:1",
      "rect": [
       154.625,
       744.75,
       161.375,
       751.5
      ]
     },
     {
      "id": "w_17:2",
      "rect": [
       154.625,
       738,
       161.375,
       744.75
      ]
     },
     {
      "id": "w_17:3",
      "rect": [
       154.625,
       731.25,
       161.375,
       738
      ]
     },
     {
      "id": "w_17:4",
      "rect": [
       154.625,
       724.5,
       161.375,
       731.25
      ]
     }
    ]
   },
   {
    "id": "w_18",
    "kind": "weapon",
    "section": "aft",
    "armour": 2,
    "verified": false,
    "boxes": 4,
    "weaponCardId": "standard-particle-beam",
    "mountNumber": 18,
    "rows": [
     1,
     1,
     1,
     1
    ],
    "damageBoxes": [
     {
      "id": "w_18:1",
      "rect": [
       456.625,
       724.75,
       463.375,
       731.5
      ]
     },
     {
      "id": "w_18:2",
      "rect": [
       456.625,
       718,
       463.375,
       724.75
      ]
     },
     {
      "id": "w_18:3",
      "rect": [
       456.625,
       711.25,
       463.375,
       718
      ]
     },
     {
      "id": "w_18:4",
      "rect": [
       456.625,
       704.5,
       463.375,
       711.25
      ]
     }
    ]
   },
   {
    "id": "w_19",
    "kind": "weapon",
    "section": "aft",
    "armour": 2,
    "verified": false,
    "boxes": 4,
    "weaponCardId": "standard-particle-beam",
    "mountNumber": 19,
    "rows": [
     1,
     1,
     1,
     1
    ],
    "damageBoxes": [
     {
      "id": "w_19:1",
      "rect": [
       202.625,
       698.75,
       209.375,
       705.5
      ]
     },
     {
      "id": "w_19:2",
      "rect": [
       202.625,
       692,
       209.375,
       698.75
      ]
     },
     {
      "id": "w_19:3",
      "rect": [
       202.625,
       685.25,
       209.375,
       692
      ]
     },
     {
      "id": "w_19:4",
      "rect": [
       202.625,
       678.5,
       209.375,
       685.25
      ]
     }
    ]
   },
   {
    "id": "w_20",
    "kind": "weapon",
    "section": "aft",
    "armour": 2,
    "verified": false,
    "boxes": 4,
    "weaponCardId": "interceptor-mk-i",
    "mountNumber": 20,
    "rows": [
     2,
     2
    ],
    "damageBoxes": [
     {
      "id": "w_20:1",
      "rect": [
       482,
       718,
       488.75,
       724.75
      ]
     },
     {
      "id": "w_20:2",
      "rect": [
       475.25,
       718,
       482,
       724.75
      ]
     },
     {
      "id": "w_20:3",
      "rect": [
       482,
       711.25,
       488.75,
       718
      ]
     },
     {
      "id": "w_20:4",
      "rect": [
       475.25,
       711.25,
       482,
       718
      ]
     }
    ]
   }
  ]
 },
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
    "death_pulse"
   ],
   [
    7,
    7,
    "death_medium_blast"
   ],
   [
    8,
    8,
    "death_light_blast"
   ],
   [
    9,
    10,
    "death_particle"
   ],
   [
    11,
    11,
    "death_interceptor"
   ],
   [
    12,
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
    5,
    "death_light_blast"
   ],
   [
    6,
    7,
    "death_particle"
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
    5,
    "death_light_blast"
   ],
   [
    6,
    7,
    "death_particle"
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
    "death_light_blast"
   ],
   [
    9,
    10,
    "death_particle"
   ],
   [
    11,
    11,
    "death_interceptor"
   ],
   [
    12,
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
  "totalBoxes": 540,
  "verifiedIndividualBoxes": false,
  "verifiedArmour": false,
  "smallCraftBoxes": 30,
  "sourceSha256": "5aff058121a4d6ab365db7cc42fcb48f9ae65d2adbd94c283b632df31f8c0749"
 },
 "scsImage": "/images/death-four-horsemen-arc-v1-schematic.svg",
 "selectable": true,
 "automaticCombatReady": true,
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
   "death_medium_blast": [
    "w_01"
   ],
   "death_pulse": [
    "w_02",
    "w_03"
   ],
   "death_light_blast": [
    "w_04"
   ],
   "death_particle": [
    "w_05",
    "w_06",
    "w_07"
   ],
   "death_interceptor": [
    "w_08"
   ]
  },
  "port": {
   "side_thrust": [
    "port_thrust"
   ],
   "side_structure": [
    "port_structure"
   ],
   "death_light_blast": [
    "w_09"
   ],
   "death_particle": [
    "w_10",
    "w_11"
   ]
  },
  "starboard": {
   "side_thrust": [
    "starboard_thrust"
   ],
   "side_structure": [
    "starboard_structure"
   ],
   "death_light_blast": [
    "w_12"
   ],
   "death_particle": [
    "w_13",
    "w_14"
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
   "death_light_blast": [
    "w_15",
    "w_16"
   ],
   "death_particle": [
    "w_17",
    "w_18",
    "w_19"
   ],
   "death_interceptor": [
    "w_20"
   ]
  }
 },
 "smallCraftDamageTracks": {
  "ordinaryShuttles": [
   [
    {
     "id": "shuttle_1:1",
     "rect": [
      34,
      86,
      42.5,
      94.5
     ]
    },
    {
     "id": "shuttle_1:2",
     "rect": [
      42.5,
      86,
      51,
      94.5
     ]
    },
    {
     "id": "shuttle_1:3",
     "rect": [
      51,
      86,
      59.5,
      94.5
     ]
    },
    {
     "id": "shuttle_1:4",
     "rect": [
      59.5,
      86,
      68,
      94.5
     ]
    },
    {
     "id": "shuttle_1:5",
     "rect": [
      68,
      86,
      76.5,
      94.5
     ]
    },
    {
     "id": "shuttle_1:6",
     "rect": [
      76.5,
      86,
      85,
      94.5
     ]
    },
    {
     "id": "shuttle_1:7",
     "rect": [
      85,
      86,
      93.5,
      94.5
     ]
    },
    {
     "id": "shuttle_1:8",
     "rect": [
      93.5,
      86,
      102,
      94.5
     ]
    },
    {
     "id": "shuttle_1:9",
     "rect": [
      102,
      86,
      110.5,
      94.5
     ]
    },
    {
     "id": "shuttle_1:10",
     "rect": [
      110.5,
      86,
      119,
      94.5
     ]
    }
   ],
   [
    {
     "id": "shuttle_2:1",
     "rect": [
      34,
      101,
      42.5,
      109.5
     ]
    },
    {
     "id": "shuttle_2:2",
     "rect": [
      42.5,
      101,
      51,
      109.5
     ]
    },
    {
     "id": "shuttle_2:3",
     "rect": [
      51,
      101,
      59.5,
      109.5
     ]
    },
    {
     "id": "shuttle_2:4",
     "rect": [
      59.5,
      101,
      68,
      109.5
     ]
    },
    {
     "id": "shuttle_2:5",
     "rect": [
      68,
      101,
      76.5,
      109.5
     ]
    },
    {
     "id": "shuttle_2:6",
     "rect": [
      76.5,
      101,
      85,
      109.5
     ]
    },
    {
     "id": "shuttle_2:7",
     "rect": [
      85,
      101,
      93.5,
      109.5
     ]
    },
    {
     "id": "shuttle_2:8",
     "rect": [
      93.5,
      101,
      102,
      109.5
     ]
    },
    {
     "id": "shuttle_2:9",
     "rect": [
      102,
      101,
      110.5,
      109.5
     ]
    },
    {
     "id": "shuttle_2:10",
     "rect": [
      110.5,
      101,
      119,
      109.5
     ]
    }
   ],
   [
    {
     "id": "shuttle_3:1",
     "rect": [
      34,
      116,
      42.5,
      124.5
     ]
    },
    {
     "id": "shuttle_3:2",
     "rect": [
      42.5,
      116,
      51,
      124.5
     ]
    },
    {
     "id": "shuttle_3:3",
     "rect": [
      51,
      116,
      59.5,
      124.5
     ]
    },
    {
     "id": "shuttle_3:4",
     "rect": [
      59.5,
      116,
      68,
      124.5
     ]
    },
    {
     "id": "shuttle_3:5",
     "rect": [
      68,
      116,
      76.5,
      124.5
     ]
    },
    {
     "id": "shuttle_3:6",
     "rect": [
      76.5,
      116,
      85,
      124.5
     ]
    },
    {
     "id": "shuttle_3:7",
     "rect": [
      85,
      116,
      93.5,
      124.5
     ]
    },
    {
     "id": "shuttle_3:8",
     "rect": [
      93.5,
      116,
      102,
      124.5
     ]
    },
    {
     "id": "shuttle_3:9",
     "rect": [
      102,
      116,
      110.5,
      124.5
     ]
    },
    {
     "id": "shuttle_3:10",
     "rect": [
      110.5,
      116,
      119,
      124.5
     ]
    }
   ]
  ]
 },
 "crewQuality": "elite",
 "variantOf": "raider-battlewagon-v3-2e-sf",
 "uniqueVessel": true,
 "customRefit": {
  "status": "reviewed-custom",
  "source": "The Lurker's Guide to Freedom Station, Death entry, printed pp. 65\u201366. Custom B5 Wars conversion, not an official AOG SCS.",
  "scenarioCraft": {
   "type": "Delta-V2",
   "count": 18,
   "ordinaryShuttles": 3
  },
  "fighterHandling": "18 source-listed fighters, separately priced. No spare fighter spaces in this proposal.",
  "crewHandling": "Elite uses the shared crewQuality mechanic. Base hull valuation remains unpriced.",
  "combatPointsProvisional": true,
  "pricingBasis": "No CP value assigned. Zero is a game placeholder for N/A; fighter costs are separate.",
  "geometryReview": "Catalogue source outlines placed at native scale. Conversion geometry remains provisional.",
  "capacityBasis": "18 Delta-V2 fighters and 3 light shuttles. Full complement interpreted as 21 spaces. Exact B5 Wars capacity and layout remain conversion assumptions.",
  "configurationReview": {
   "status": "provisional-source-mapped",
   "source": "The Lurker\u2019s Guide to Freedom Station, printed pp. 65\u201366",
   "sourceRpgWeaponSpaces": 20,
   "mappedPhysicalWeaponSystems": 20,
   "note": "RPG arc listings mapped one per physical system. Box counts, armour, positions and angular limits are conversion assumptions."
  },
  "chartReview": {
   "status": "provisional-death-routing",
   "basis": "Battlewagon section chart framework with Death-specific weapon groups",
   "note": "RPG does not specify B5 Wars hit probabilities or component selection. Weights and routing remain provisional."
  },
  "pointValue": "N/A"
 },
 "geometryProvenance": {
  "mode": "custom-conversion",
  "reviewStatus": "reviewed",
  "parentId": "raider-battlewagon-v3-2e-sf",
  "sourceReference": "The Lurker's Guide to Freedom Station, printed pp. 65\u201366, SHA256 f7c950ed75a5e318131b2b98bf9ba569259e9b73a7ee0e549b09e0f0aa047f4d. Parent artwork and geometry basis: Raider Battlewagon SCS, Version 3: 2E/SF, page 1, SHA256 5aff058121a4d6ab365db7cc42fcb48f9ae65d2adbd94c283b632df31f8c0749. Death is a custom conversion. RPG weapon groups and craft complement inform the conversion; box geometry, armour, angular arcs and hit weights are proposed values.",
  "systemDigests": {
   "retro_thrust": "1a247d9042712db4d6e6781dd225ccb8131b25538de90f936098c0edf18751eb",
   "forward_structure": "e44a46dfe902f1d55796f07021c0e103d0fa47b71b2293e81b96455c07f0193e",
   "cargo": "19130d7727203cb005fa723bc3025000094b3dda85f27fd0e7e7042e5ee82235",
   "sensors": "7438cba89916bfce386cf74011d5c4b3bd6bef2050b99417a24fdda3e2e44d66",
   "hangar": "1841f2d38f7cfa130d283370b4847f0de232fa639995e5f65c7c457ef662f95f",
   "port_structure": "1e58748b6be18481b117f81b4e2b4c6e6283c096384420299b8c5d2e5a78b85c",
   "starboard_structure": "5b5e48982a6c90da79faf7dc3cc7cf0ede732cd90b86951ca406f8b8ddafc5e7",
   "port_thrust": "8acc09d64c533173b26b20ecb9471107a37d45d329e707ec3315ab7c4c15f107",
   "starboard_thrust": "308d2c345c2052dca9779dca0c3734e384b19d7a1bf6438ec09e9a8623789b39",
   "reactor": "f38f70c498757a3da37cf933d1dfb6e0cdf0ec15fc6926294e185c9321003513",
   "command": "a0a3432a9767cef338ce18067def993940ccbbc22069dd598b1f4693e2437374",
   "primary_structure": "eb156fbabe6a6ac111f286ca6b4d560283b2aebd5273ea808d3635f6a28e727f",
   "engine": "51a10468f72043ced7c95c8c72d0d3a6f4a184bf786c9c7c9fec6cd3b7ab4843",
   "jump": "6764ae6e87cc539e7e15b412d624348516ad53d30354d746725475b4d02bf0dc",
   "aft_structure": "cd0d4376e4f65f8a6df5a025fc598fb9f0f92d3f004e5e5b39b6f9b20c0a8b23",
   "main_thrust_1": "8f6aabf0623762f5c885ad1a271b3d8a8eb5d0f69ab5cb41123b4ce4ff14fc7b",
   "main_thrust_2": "8301aebe12a5590e1e469e6c1e5e68c765ca63e8bf612a5eca54c2dcfe01bf62",
   "main_thrust_3": "6b92f8b67b3f6c4a33bf628612e2071bae5a75e01c1cf3bfe3af5b47d3cb46db",
   "main_thrust_4": "bbe1d30f51dae4fe0cf49e0997ca723cab9ac8a234680c9be5f36e9290c43e29",
   "w_01": "880feed18d3d18f81259d6289445f4c0c78d6d86a76919c797f6fdcafa5b07fb",
   "w_02": "8196f42139744f4c18d6ed1ee67b704f4071e01ac21837ce2b7f67e4a18e62e2",
   "w_03": "8636adf038e394148cc72d564ece75527afbc3422e2717faa457c69903359e70",
   "w_04": "e2e1f34d09080b9eae5aee6422ddf0414e1aeccddd5ab02993f4b403f488e570",
   "w_05": "93abfcc727a8348049bd4563f34a1f48bb3282e3e2ce1f8da9d89d1c0bcf712f",
   "w_06": "29bde6d18ca4961af974f09d5c8d622241e8f15c4a1b41b78b5da584cb2f976a",
   "w_07": "afe1eb4275233904063346524bf00db5145861486c48e1f9b639a7636fb60937",
   "w_08": "ded57006f5b99c7880108bebe2caec2f9363192d3865d46b7cbd5cff78596566",
   "w_09": "cee7529c4d3708740e6568ab495d51027edcc2a5b9b207c1d8a3be1278872a06",
   "w_10": "ae195a60743aee3a9c28f6351b3706bb7aa635e1f7cebc682430f39750b0ab94",
   "w_11": "9c115ae0d9df4852f522893ea6b31da324c4df0ef0a98a136a6497a4daee1e64",
   "w_12": "2d0019d5b950173cf1d4e5ff4821cfb74defc96b36ef594472bd8d18b6708343",
   "w_13": "94303fc22a09d3f9ada468b359b988315414ee0b58709c1a1c11503bb61a0d57",
   "w_14": "1bcd0309aa19291825f40194fd8cfd8bc96134504244e96cebfc32956a8a43da",
   "w_15": "82f08d57b40f65ed2bb99ef95b54e67d8ce812ca53739e15c3af0f3aba43cb4b",
   "w_16": "0a368181bb6c6989deda75d5a6437eff75599092b3b8c1f195a995a7a38ab672",
   "w_17": "d81528018e6a07a405c3d44af4a928b45080e043b8a420ed19eae6a645a78d08",
   "w_18": "7278a66f6d094d8ac3971d84fd33c2fce23b355d87acc5175e4ecca32501295a",
   "w_19": "1056dbcb72df97795a6829c6757330505d622a4e41a14515bce6b7492df94688",
   "w_20": "a527eed94a81d66d0dcd7154be0cdf1f9af7162e5a7b44876091593c39fe15ce"
  },
  "routingDigest": "88dc85a51c9ac23f1908885152d58e5dd222926f77c710f1a14e025502e0d1cd",
  "diagramDigest": "999da7f958cab8ea4dae5148a88ac35efe348fcae9bca9241b7d31a3dddf8f2b",
  "mountDigest": "11c0c715b87d439b165a70ec7e07135f9a3f14b9d4205c4931b1ebbdbc035dd9",
  "reviewReference": "docs/death-four-horsemen-geometry-review.json",
  "reviewedBy": "Codex \u2014 custom conversion geometry review"
 },
 "fixedFighterComplement": {
  "id": "raider-delta-v-v2-2e-rpp",
  "count": 18
 },
 "verification": {
  "sourceReviewed": false,
  "readyForCombat": true,
  "issues": [],
  "warnings": [
   "Custom conversion. Geometry, armour, arc limits, hit weights and capacity are proposed conversion values. CP is N/A (0 in game)."
  ]
 },
 "provisionalCombatPoints": true,
 "completeForAutomaticCombat": true
};
