# Five Centauri official SCS variants — staged integration

Upload the exact prepared `centauri-five-json-import.zip` to the root of this branch. The workflow verifies its SHA-256, uses the checked-in adapter to validate and import canonical ship JSON and both SVGs using existing model paths, runs the full tests, asset audit and build, and commits only after success.

Do not merge until the import job passes and its generated modules and SVGs are present. All five remain disabled for battles pending the individual rules/acceptance gates; models are available to the viewer through the catalogue. No new GLBs are copied. Source classification uses the existing `official-aog` label. A separate reviewed activation must address the current 34-ship circular preset cap if more ships become selectable.

Activation gates: Altaron standard combat acceptance; Accelerator Primus post-2205 critical vulnerability; Emperor's Transport armed yacht, dual C&C and Specialty deployment; upgraded Kendari post-2195 reliability and deployment; Primus Maximus fleet-wide initiative and dual C&C.

After validation, merge the branch using a squash merge to avoid retaining the redundant ZIP in main's history. The normal main deployment workflow will build and deploy. This import workflow is restricted to the dedicated branch.
