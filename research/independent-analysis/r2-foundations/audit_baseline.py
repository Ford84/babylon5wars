"""Audit the frozen inventory boundary. Does not release quantitative inputs."""
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def rows(path):
    with (ROOT / path).open() as stream:
        return [json.loads(line) for line in stream if line.strip()]


def indexed(path):
    records = rows(path)
    result = {r["id"]: r for r in records}
    if len(result) != len(records):
        raise ValueError("Duplicate identifiers in " + path)
    return result


def audit():
    hulls = indexed("baseline-v1/hulls.jsonl")
    flights = indexed("baseline-v1/fighters.jsonl")
    decisions = indexed("baseline-v1/decisions.jsonl")
    scope = indexed("certification/scope.jsonl")
    if set(hulls) & set(flights):
        raise ValueError("Overlapping populations")
    catalogue = set(hulls) | set(flights)
    if set(decisions) != set(scope) or not catalogue <= set(decisions):
        raise ValueError("Decision membership mismatch")
    if any(scope[k]["scope"] != "excluded" for k in set(scope) - catalogue):
        raise ValueError("Unaccounted scope record")
    if not catalogue <= set(scope):
        raise ValueError("Missing scope")
    if any(decisions[k]["release"] != "inventory only" for k in catalogue):
        raise ValueError("Unexpected decision release")
    return {
        "hulls": len(hulls),
        "flight_profiles": len(flights),
        "excluded_scope_records": len(set(scope) - catalogue),
        "decision_scopes": dict(sorted(Counter(r["release"] for r in decisions.values()).items())),
        "quantitative_releases": 0,
        "note": "Inventory audit only; no claim-level eligibility inferred."
    }


if __name__ == "__main__":
    print(json.dumps(audit(), indent=2, sort_keys=True))
