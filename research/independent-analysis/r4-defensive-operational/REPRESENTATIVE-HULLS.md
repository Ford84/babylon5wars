# R4 — Representative hull validation

## Result

Five version 3 2E/SF configurations were compared with the frozen resolved dataset. The sample covers Earth Alliance, Centauri, Minbari and Narn. It is purposive and does not establish catalogue-wide validity.

The [field results](hull-results.json) confirm acceleration cost, pivot and roll costs, engine efficiency, extra power, initiative, directional defence, and printed turn and delay charts. Explicit stored ratios were checked where present. The Primus and Vorchan records store charts without ratio fields, so only the charts were compared.

## Evidence limits

| Configuration | Decision |
|---|---|
| Omega Alpha | Named fields agree with the reviewed sheet. |
| Primus | Named fields agree. R1 authority restrictions remain. |
| Vorchan | Named fields agree. The resolved record lacks a source digest. The standalone PDF matches the R3 verified digest, but the record itself does not pin that digest. Retain this provenance limitation. |
| Sharlin | Named fields agree. Its explicit gravitic-drive note supports the R4 permission exception. |
| G'Quan | Named fields agree. R1 field-review restrictions remain. |

No sensor rating, power allocation diagram, structure track, critical table or individual special technology is certified by this comparison. The earlier R4 synthetic integration checks remain the evidence for those accounting boundaries. Sheet headings and charts do not establish a complete hull simulation.

## Reproduction

Run python3 -B hulls.py /path/to/hulls-resolved.json /path/to/sheets and compare the output with hull-results.json. The optional sheet directory must contain omega.pdf, primus.pdf, vorchan.pdf, r3source0.pdf and r3source1.pdf as named in hulls.py. The script checks PDF digests and compares the transcribed fields to the dataset. It does not independently extract PDF text.

Run python3 -B -m unittest discover -s . -v for the reference tests. The source transcriptions and results are restricted to non-weapon fields. No Combat Points enter these checks.

## Next decision

The representative comparison supports qualified R4 acceptance for the tested fields. A final assessment must retain the provenance and coverage limits and decide whether the remaining research objectives are adequately supported. No production records were modified.
