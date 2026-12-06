// Source-backed deployment-only identities; NOT hull profiles or playable catalogue entries.
// Original parent and variant SCS pages independently reopened and hashed 6 December 2026.
export const DEPLOYMENT_FAMILIES=Object.freeze([
  {
    "id": "minbari-rogata-v2-2e-sf",
    "name": "Rogata Tug",
    "serviceYear": 2105,
    "points": 650,
    "member": "Minbari/Ships of the Fleet/minbari rogata tug.pdf",
    "hash": "b938ac917396046b239d9799b28b0e0969333344ea0bfa4cd729c4ab17a7237f",
    "child": "minbari-rolentha-v2-2e-sf2",
    "childMember": "Minbari/Ships of the Fleet/minbari rolentha combat tug.pdf",
    "childHash": "616560e4deba805d0a60e18a6a152cc5888f27837c07b344ee36bf1cc35b588f",
    "deployment": "Rare",
    "printed": "Rogata Variant (Common) (Rare in Minbari Service)"
  },
  {
    "id": "minbari-torotha-v2-2e-sf",
    "name": "Torotha Assault Frigate",
    "serviceYear": 2006,
    "points": 550,
    "member": "Minbari/Ships of the Fleet/minbari torotha assault frigate.pdf",
    "hash": "d4a97d0db5f0613a6d46f106487cf6f4f9346c11c8fc31f70fcd66dcadc90e44",
    "child": "minbari-tradana-v1-2e-s3",
    "childMember": "Minbari/Showdowns-3/minbari tradana.pdf",
    "childHash": "032f906e7762f254b8db534660f85b221e553d7c61be34dc682fe5183eac171f",
    "deployment": "Rare",
    "printed": "Torotha Variant (Uncommon) (Rare in Minbari Service)"
  },
  {
    "id": "minbari-troligan-v2-2e-sf",
    "name": "Troligan Armored Cruiser",
    "serviceYear": 2166,
    "points": 950,
    "member": "Minbari/Ships of the Fleet/minbari troligan armored cruiser.pdf",
    "hash": "42668ddc61f29181aed1fcc8982eaaba07ea464a1dc80562a0704cde56e9677d",
    "child": "minbari-trolata-v4-2e-v4",
    "childMember": "Minbari/Variants-4/minbari trolata armored cruiser.pdf",
    "childHash": "dad265ea29300a10a74c0e51ed13ebaef330ecb0b987369b862a4f58cae76029",
    "deployment": "Uncommon",
    "printed": "Troligan Variant (Uncommon)"
  }
].map(x=>Object.freeze({...x,faction:'Minbari'})));
export const deploymentFamily=id=>DEPLOYMENT_FAMILIES.find(x=>x.id===id)??null;
// Only the explicitly reviewed child and exact original source may use a family-only reference.
export function reviewedVariantFamily(h){const f=deploymentFamily(h?.variantOf);return f&&h.id===f.child&&h.faction===f.faction&&h.deployment===f.deployment&&h.source?.sha256===f.childHash?f:null;}
