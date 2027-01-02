# Component types

The Stage 1 inventory contains 7,564 indexed installations. Grouping by the
existing labels produces 28 component families and 110 types when distinct
registered weapon profiles are retained. The 2,861 weapon entries include
82 named weapon profiles and three legacy generic mounts.

The [catalogue](catalogue.json) lists each type and its installation count.
The compressed [installation mapping](installations.jsonl.gz) maps every
original inventory ID to its type ID. The original inventory retains source
paths, system IDs, locations, armour, capacities and arcs.

An engine always maps to `engine`. Jump and warp engines retain their
separately labelled families. Section names on legacy structure entries
map to `structure`. The three legacy weapon mounts retain the generic
`weapon` type until a specific weapon profile is supplied. No artwork or
mechanical equivalence review is required for this classification.

These are label-based types. The mapping does not establish that every
original vector has identical geometry. No gameplay records, SVGs or
damage histories are changed.

Regenerate from the repository root

```sh
python3 scripts/scs-catalogue/catalogue-component-types.py
python3 -m unittest discover -s tests/scs-catalogue -p test_component_type_catalogue.py
```
