# R3 source-specific validation

## Vorchan Twin Array printed damage

The owner's [Vorchan sheet](https://drive.google.com/file/d/1HTDYR1ATEHI7VMOrHVXUfrJIV9SDGpd0/view) is version 3, 2E/SF. Its SHA-256 is 04d59dec44a446771c50aa5e617d90652ff96e758b7b4617c5e05d68a1e76af9, matching baseline-v1/sources.jsonl. The sheet prints Twin Array standard-mode damage as 1d10+4.

The [Second Edition Rules Compendium](https://drive.google.com/file/d/1bGNAy4RzX0v8lzi7_yhBEH95QBOsTapA/view), SHA-256 3fabcf1ef4f89bc26c3395f7e1a9a3f6077d091e0f1c6ce4df01aa4c0dfb3cd3, PDF p42 describes standard-mode damage as one volley. PDF p33 describes rate of fire and readiness. PDF pp36–38 describe targeting as a separate calculation. These observations do not establish the outcome of a whole attack.

Assuming a fair ten-sided die, the printed damage roll has ten equally likely values from 5 through 14. Its expectation is 19/2, variance 33/4 and probability of at least 10 is 1/2. vorchan_reference.py and its test reproduce these values. This is a conditional distribution of the printed damage roll, prior to hit probability and damage resolution. The fair-die model is explicit.

## Eligibility decision

The frozen R1 decision for this configuration identifies unresolved or nonstandard authority and field review. Matching a source digest verifies file identity, not publisher authority or all fields. The calculation is a provisional transcription check for this one field of this particular sheet. It does not release the configuration for catalogue-wide valuation. The authority and field-review holds remain.

## Acceptance reassessment

Full R3 acceptance remains open. One independently reopened sheet and a conditional reference distribution cannot validate the full R3 scope, which includes accuracy, fire control, range, cycle, arcs, damage modes, interception, requirements and special effects. The other categories and representative source-specific comparisons require their own evidence and checks. Synthetic tests do not establish these claims. R4 has not started and no Combat Points are assigned.
