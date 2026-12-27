"""Run a fixed-size synthetic study with exact reference values."""
import json
from pathlib import Path
from fractions import Fraction
from metrics import numeric_distribution, summary, dominates
from sampling import sample, bounded_mean_interval


def run(spec):
    if spec.get("schema") != "r3-synthetic-study-v1" or spec.get("population") != "synthetic":
        raise ValueError("Only synthetic reference studies are supported")
    if spec.get("preference") != "larger":
        raise ValueError("Unsupported preference")
    groups, seeds = spec["groups"], spec["seeds"]
    if len(groups) != 2 or len(seeds) != 2 or groups[0]["id"] == groups[1]["id"]:
        raise ValueError("Two distinct groups and two seeds are required")
    alpha = spec["family_alpha"]
    if not 0 < alpha < 1:
        raise ValueError("Invalid family significance level")
    results, distributions = [], []
    for group, seed in zip(groups, seeds):
        masses = numeric_distribution(group["masses"])
        distributions.append(masses)
        exact = summary(masses, spec["threshold"])
        values = list(sample(masses, spec["count_per_group"], seed))
        mean, low, high = bounded_mean_interval(values, min(masses), max(masses), alpha / 2)
        results.append({
            "id": group["id"],
            "exact": {key: str(value) for key, value in exact.items()},
            "sample_mean": str(mean),
            "mean_interval": [low, high],
            "exact_mean_in_interval": low <= float(exact["mean"]) <= high,
        })
    return {
        "study": spec["id"],
        "interval_method": "Hoeffding, fixed n, Bonferroni across two means",
        "groups": results,
        "A_dominates_B": dominates(*distributions),
        "B_dominates_A": dominates(*reversed(distributions)),
    }


if __name__ == "__main__":
    spec = json.loads(Path(__file__).with_name("reference-study.json").read_text())
    print(json.dumps(run(spec), indent=2, sort_keys=True))
