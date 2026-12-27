"""Audit R1 release metadata without using historical prices or performance data."""
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def read_rows(path):
    with (ROOT / path).open() as stream:
        return [json.loads(line) for line in stream if line.strip()]


def index(rows):
    result = {row["id"]: row for row in rows}
    if len(result) != len(rows):
        raise ValueError("Duplicate IDs")
    return result


def audit():
    decisions = index(read_rows("baseline-v1/decisions.jsonl"))
    scope = index(read_rows("certification/scope.jsonl"))
    if set(decisions) != set(scope):
        raise ValueError("Scope and decision membership differ")
    if any(r["release"] != "inventory only" for r in decisions.values()):
        raise ValueError("Unexpected release; review new baseline")
    # Only authority labels are used from the supplemental review.
    with (ROOT / "authority-review/register.json").open() as stream:
        authority = json.load(stream)
    return {
        "decisions": len(decisions),
        "scope_counts": dict(sorted(Counter(r["scope"] for r in scope.values()).items())),
        "authority_review_counts": dict(sorted(Counter(r["authority"] for r in authority).items())),
        "quantitative_releases": 0,
        "decision": "hold",
        "reason": "Inventory and product corroboration do not establish claim-level accuracy.",
    }


if __name__ == "__main__":
    print(json.dumps(audit(), indent=2, sort_keys=True))
