"""Sensitivity reference for two abstract alternatives and two contexts."""
import json
from fractions import Fraction
from pathlib import Path
from context import mixture, decomposition
from metrics import dominates


def run(spec):
    if spec["schema"] != "r3-context-reference-v1" or spec["population"] != "synthetic":
        raise ValueError("Synthetic reference only")
    results = []
    for weight in spec["weights"]:
        weights = {"first": weight, "second": str(1 - Fraction(weight))}
        summaries, distributions = {}, {}
        for name, conditional in spec["alternatives"].items():
            mean, within, between = decomposition(weights, conditional)
            summaries[name] = dict(mean=str(mean), within=str(within), between=str(between))
            distributions[name] = mixture(weights, conditional)
        a, b = distributions["A"], distributions["B"]
        results.append(dict(first_context_weight=weight, summaries=summaries,
                            A_dominates_B=dominates(a, b), B_dominates_A=dominates(b, a)))
    return results


if __name__ == "__main__":
    spec = json.loads(Path(__file__).with_name("context-study.json").read_text())
    print(json.dumps(run(spec), indent=2, sort_keys=True))
