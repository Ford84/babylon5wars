# R6 — Slicer termination investigation

## Finding

The two missing journal segments from the seed-42 Shadow Cruiser attack were investigated in the full guided-resolution state. The nine-segment plan records indices 1 through 7. After segment 7, the resolution state marks target b1 shipDestroyed=true. The last segment destroys the remaining primary structure. The guided resolver then ends that attack rather than allocating segments 8 and 9 to the destroyed target.

The user's Second Edition Rules Compendium states in its Shuttle/Fighter Escape section that destruction of a ship is handled immediately in game terms. This supports ending further allocation to that destroyed ship. It does not mean other ships' already-declared simultaneous attacks may be cancelled. The focused automated-battle tests include preservation of opposing simultaneous attacks.

The prior report's two missing segment events are therefore explained for this scenario. No change to game data is supported by this finding. This does not establish behaviour for other weapons, targets or simultaneous-fire situations.

## Evidence and tests

shadow-slicer-segments.json records the seven events and the target-destroyed flag from each action state. The flag is false for segments 1–6 and true for segment 7. shadow-termination-reference.py checks the full regenerated ledger. Its input is /tmp/r6-shadow-cruiser-ledger.json or another full ledger path.

At simulator main revision 3bd07ff42c894ee6330a2bda6ab6b7bacae83b, automated-battle and tfs-system-monitor-cannon suites passed all 45 tests. The source Shadow Cruiser v2 2E/SF sheet lists 16d10+36 for a three-turn slicer, 15-point raking and armour ignored. Those fields agree with the captured shot.

## Acceptance

This resolves the selected trace question. R6 full acceptance remains open because source verification of all initial states, cross-faction specialist outcomes and complete representative multi-turn damage histories has not been demonstrated. Simulation outputs are still conditional on scenario and policy. No CP calibration or production change is included.
