"""Versioned research contracts and abstract reference scenarios."""
from probability import distribution, advance, expectation, variance


def require_text(record, key):
    value = record.get(key)
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"Missing {key}")
    return value


def validate_input(record):
    """Validate a proposed input. Eligibility is scoped to a named claim."""
    if record.get("schema") != "r2-input-v1":
        raise ValueError("Unknown input schema")
    for key in ("id", "population", "source_revision", "rules_revision", "claim"):
        require_text(record, key)
    if record["population"] not in ("starship", "fighter", "flight"):
        raise ValueError("Unknown population")
    if record.get("decision") not in ("hold", "eligible"):
        raise ValueError("Unknown decision")
    for key in ("evidence", "open_issues"):
        if not isinstance(record.get(key), list) or not all(
                isinstance(x, str) and x.strip() for x in record[key]):
            raise ValueError(f"{key} must be a list of references or descriptions")
    if record["decision"] == "eligible" and (not record["evidence"] or record["open_issues"]):
        raise ValueError("Eligibility requires evidence and no open issues")
    return record


def require_eligible(record, claim, population):
    validate_input(record)
    if (record["decision"], record["claim"], record["population"]) != (
            "eligible", claim, population):
        raise ValueError("Input is not eligible for this claim and population")
    return record


def validate_scenario(record):
    if record.get("schema") != "r2-scenario-v1":
        raise ValueError("Unknown scenario schema")
    for key in ("id", "population", "objective", "policy", "environment",
                "rules_revision", "outcome", "resolution_order"):
        require_text(record, key)
    if record["population"] not in ("synthetic", "starship", "fighter", "flight"):
        raise ValueError("Unknown population")
    if type(record.get("horizon")) is not int or record["horizon"] < 1:
        raise ValueError("Horizon must be a positive integer")
    if not isinstance(record.get("inputs"), list):
        raise ValueError("Inputs must be listed")
    if not all(isinstance(x, str) and x.strip() for x in record["inputs"]):
        raise ValueError("Invalid input identifier")
    if len(set(record["inputs"])) != len(record["inputs"]):
        raise ValueError("Duplicate input identifier")
    if record["population"] == "synthetic" and record["inputs"]:
        raise ValueError("Synthetic cases cannot use catalogue inputs")
    return record


def resolve_inputs(scenario, registry):
    validate_scenario(scenario)
    if scenario["population"] == "synthetic":
        return []
    if not scenario["inputs"]:
        raise ValueError("A catalogue scenario needs inputs")
    result = []
    for key in scenario["inputs"]:
        if key not in registry:
            raise ValueError("Unknown input: " + key)
        item = require_eligible(registry[key], scenario["objective"], scenario["population"])
        if item["id"] != key or item["rules_revision"] != scenario["rules_revision"]:
            raise ValueError("Input identity or rules revision mismatch")
        result.append(item)
    return result


def synthetic_reference(case):
    """Small abstract cases with closed-form checks. No catalogue inputs."""
    if case == "independent":
        kernel = lambda n: {n: "1/2", n + 1: "1/2"}
        result = advance(advance({0: 1}, kernel), kernel)
    elif case == "absorbing":
        kernel = lambda n: {1: 1} if n else {0: "1/2", 1: "1/2"}
        result = advance(advance({0: 1}, kernel), kernel)
    elif case == "ordered":
        result = advance(advance({0: 1}, lambda n: {n + 1: 1}),
                         lambda n: {2 * n: 1})
    else:
        raise ValueError("Unknown reference case")
    return distribution(result)


def reference_metrics(case):
    result = synthetic_reference(case)
    return expectation(result, lambda n: n), variance(result, lambda n: n)
