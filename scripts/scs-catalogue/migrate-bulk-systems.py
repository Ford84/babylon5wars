"""Migrate registered standalone SCS modules without changing expanded records."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess

import compact_scs as compact

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "docs/scs-sheet-migration/stage-5/manifest.json"


def canonical(value):
    def normalize(v):
        if isinstance(v, dict): return {k: normalize(n) for k, n in v.items()}
        if isinstance(v, list): return [normalize(n) for n in v]
        if type(v) is float and v.is_integer(): return int(v)
        return v
    return json.dumps(normalize(value), sort_keys=True, separators=(",", ":"), ensure_ascii=False,
                      allow_nan=False).encode()


def digest(data):
    return hashlib.sha256(data).hexdigest()


def git_blob(data):
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()


def safe_path(path):
    result = (ROOT / path).resolve()
    if not result.is_relative_to(ROOT) or not path.startswith("shared/ships/") or not path.endswith("-scs.mjs"):
        raise ValueError("Invalid SCS module path: " + path)
    return result


def read_modules(paths):
    code = """import {pathToFileURL} from 'node:url';
const paths=JSON.parse(await new Promise(r=>{let s='';process.stdin.setEncoding('utf8');process.stdin.on('data',c=>s+=c);process.stdin.on('end',()=>r(s));}));
let out=[];for(const p of paths)out.push((await import(pathToFileURL(p).href)).default);
process.stdout.write(JSON.stringify(out));"""
    result = subprocess.run(["node", "--input-type=module", "-e", code],
                            input=json.dumps([str(p) for p in paths]), text=True,
                            capture_output=True, cwd=ROOT, check=True)
    return json.loads(result.stdout)


def render_object(scs):
    fields = []
    for key, value in scs.items():
        if key == "compactSystems":
            val = "[\n" + ",\n".join("    " + json.dumps(s, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
                                      for s in value) + "\n  ]"
        else:
            val = json.dumps(value, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
        fields.append("  " + json.dumps(key) + ": " + val)
    return "{\n" + ",\n".join(fields) + "\n}"


def render(scs):
    # Direct importers still receive the expanded SCS contract.
    return ("// Source-coordinate systems using shared component definitions.\n"
            'import {expandCompactHull} from "../../compact-scs.mjs";\n'
            "const scs=" + render_object(scs) + ";\n"
            "export default expandCompactHull({scs}).scs;\n")


def render_inline(record, mapping=False):
    scs=render_object(record["scs"])
    fields=[json.dumps(k)+":"+json.dumps(v,ensure_ascii=False,separators=(",",":"))
            for k,v in record.items() if k!="scs"]
    wrapper=("export default {...record,scs:expandCompactHull({scs:record.scs}).scs};\n"
             if mapping else "export default expandCompactHull(record);\n")
    return ("// Source-coordinate systems using shared component definitions.\n"
            'import {expandCompactHull} from "../../compact-scs.mjs";\n'
            "const scs="+scs+";\nconst record={"+",".join(fields)+',"scs":scs};\n'+wrapper)


def statistics(scs):
    systems = scs["compactSystems"]
    return {"systems": len(systems), "damageCells": sum(sum(s["grid"]["rows"]) for s in systems),
            "regularGrids": sum("rects" not in s["grid"] for s in systems),
            "explicitGrids": sum("rects" in s["grid"] for s in systems),
            "cellsWithProperties": sum(len(s["grid"].get("cellProperties", {})) for s in systems)}


def run(action, manifest):
    entries = manifest["modules"]
    paths = [safe_path(e["path"]) for e in entries]
    if len(set(paths)) != len(paths): raise ValueError("Duplicate module path")
    records = read_modules(paths)
    for entry, path, scs in zip(entries, paths, records):
        if action == "build":
            if git_blob(path.read_bytes()) != entry["sourceGitBlob"]:
                raise ValueError("Source module changed: " + entry["path"])
            if "compactSystems" in scs:
                raise ValueError("Already compact: " + entry["path"])
            encoded = compact.compact_record({"scs": scs})
            if compact.expand_record(encoded)["scs"] != scs:
                raise ValueError("Round trip differs: " + entry["path"])
            if digest(canonical(scs)) != entry["sourceRecordSha256"]:
                raise ValueError("Source record differs: " + entry["path"])
            data = render(encoded["scs"]).encode()
            if digest(data) != entry["outputSha256"]:
                raise ValueError("Generated module differs: " + entry["path"])
        else:
            if digest(path.read_bytes()) != entry["outputSha256"]:
                raise ValueError("Module bytes differ: " + entry["path"])
            encoded=json.loads(path.read_text().split("const scs=",1)[1].split(";\nexport default ",1)[0])
            if "compactSystems" not in encoded:
                raise ValueError("Module is not compact: " + entry["path"])
            expanded=compact.expand_record({"scs":encoded})["scs"]
            if expanded!=scs or digest(canonical(scs))!=entry["sourceRecordSha256"]:
                raise ValueError("Expanded record differs: " + entry["path"])
            if statistics(encoded) != entry["counts"]:
                raise ValueError("Module counts differ: " + entry["path"])
    inline=manifest.get("inlineModules",[])
    inline_paths=[(ROOT/e["path"]).resolve() for e in inline]
    if any(not p.is_relative_to(ROOT/"shared/ships") for p in inline_paths):
        raise ValueError("Invalid inline module path")
    inline_records=read_modules(inline_paths) if inline else []
    for entry,path,record in zip(inline,inline_paths,inline_records):
        if action=="build":
            if git_blob(path.read_bytes())!=entry["sourceGitBlob"]:
                raise ValueError("Source module changed: "+entry["path"])
            encoded=compact.compact_record(record)
            if compact.expand_record(encoded)!=record: raise ValueError("Inline round trip differs")
            if digest(canonical(record))!=entry["sourceRecordSha256"]: raise ValueError("Inline source differs")
            if digest(render_inline(encoded,entry["mapping"]).encode())!=entry["outputSha256"]:
                raise ValueError("Inline output differs")
        else:
            if digest(path.read_bytes())!=entry["outputSha256"]: raise ValueError("Inline module bytes differ")
            if digest(canonical(record))!=entry["sourceRecordSha256"]: raise ValueError("Inline record differs")
            raw=json.loads(path.read_text().split("const scs=",1)[1].split(";\nconst record=",1)[0])
            if statistics(raw)!=entry["counts"]: raise ValueError("Inline counts differ")
    if action == "build":
        # All inputs have been checked before changing any file.
        for entry, path, scs in zip(entries, paths, records):
            path.write_text(render(compact.compact_record({"scs": scs})["scs"]))
        for entry,path,record in zip(inline,inline_paths,inline_records):
            path.write_text(render_inline(compact.compact_record(record),entry["mapping"]))
    return {"modules": len(entries), "inlineModules":len(inline), **{k: sum(e["counts"][k] for e in entries)
            for k in ("systems", "damageCells", "regularGrids", "explicitGrids", "cellsWithProperties")}}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("build", "verify"))
    parser.add_argument("--manifest", type=Path, default=MANIFEST)
    args = parser.parse_args()
    print(json.dumps(run(args.action, json.loads(args.manifest.read_text())), sort_keys=True))
