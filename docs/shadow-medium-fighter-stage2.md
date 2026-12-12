# Shadow Medium Fighter — stage 2 candidate

Source: Ships of the Fleet, Shadow Medium Fighters, Version 2: 2E/SF, page 1. PDF SHA256: 86a3f84e59fa31c45d512bffe73a0f6d839365a04529fa6bb878e9fa7b0b7664. Original vector conversion SHA256: aedc91084cdc74c06630c20fe0f8dc061617f9375ab1283a4cb4632bab5a54e4. Original PDF remains local. Compendium pp. 57, 86, 237–238, 243 govern advanced armour, Polarity Cannon, Energy Diffusers and Fighter Bombs.

- Exact profile: 150 CP each; 12 structure; two 3-point tendrils; no dropout. 15 thrust, +20 initiative, +8 offensive bonus, 7 defence all sides. One Polarity Cannon, 2D6+2, -2/hex. No launch-turn fire, two shots first active turn, three after idle turn.
- Fighter Bombs buy individual essence; group into flights of 1–6, never use ordinary hangar servicing. No purchase without accepted carrier and fighter.
- Actual original PDF geometry reviewed: 8 flights × 6 fighters × (12 structure + 6 diffuser + 1 destroyed) = 912 distinct cells, PDF coordinates rounded to 0.01 pt. No invented dropout cell. Missing/reabsorbed slots are unmarked.
- Artwork rebuild uses pinned existing repository fonts (City 166 text elements, Engravers Gothic BT 4, Badloc ICG 1; 1845 glyph positions), retaining vector/image artwork. Browser checks render original, live marks, and static outline sheet; verify model digest and all markers. Keep original font files out of generated artifacts.
- Tests use a synthetic carrier in a custom-test scope, not a registered Shadow Cruiser. 47 targeted Node tests passed locally using the previous reconciled offline kit; all edited pre-existing files matched the current Stage 1 head by Git blob hash.
- Recovery excludes repair-locked diffusers. If no room remains, existing provisional random-intact-system overflow policy applies; source gives no system table. Existing automatic fighter discharge policy remains unchanged; player-selected discharge is a separate remaining UI/rules task.
- Fighter profile stays disabled until rendered source artwork acceptance and registered carrier integration. No Shadow Cruiser/Carrier/Dreadnought activation in this PR. The prior Stage 1 candidate must merge first.
