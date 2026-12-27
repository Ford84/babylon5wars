import unittest
from fractions import Fraction as F
from scenario import (validate_input, require_eligible, validate_scenario,
                      resolve_inputs, synthetic_reference, reference_metrics)


def example_input():
    return dict(schema="r2-input-v1", id="example", population="starship",
                source_revision="test-source", rules_revision="test-rules",
                claim="test-claim", decision="eligible",
                evidence=["synthetic test evidence"], open_issues=[])


def example_scenario():
    return dict(schema="r2-scenario-v1", id="example", population="starship",
                objective="test-claim", policy="fixed", environment="test",
                rules_revision="test-rules", outcome="count",
                resolution_order="declared", horizon=2, inputs=["example"])


class ScenarioTests(unittest.TestCase):
    def test_valid_scoped_input(self):
        item = example_input()
        self.assertEqual(resolve_inputs(example_scenario(), {"example": item}), [item])

    def test_hold_and_missing_evidence(self):
        item = example_input()
        item["open_issues"] = ["unresolved"]
        with self.assertRaises(ValueError):
            validate_input(item)
        item["decision"] = "hold"
        validate_input(item)
        with self.assertRaises(ValueError):
            require_eligible(item, "test-claim", "starship")
        item.update(decision="eligible", open_issues=[], evidence=[])
        with self.assertRaises(ValueError):
            validate_input(item)

    def test_scope_and_revision_mismatch(self):
        for key, value in (("population", "flight"), ("claim", "other"),
                           ("rules_revision", "other")):
            with self.assertRaises(ValueError):
                resolve_inputs(example_scenario(), {"example": dict(example_input(), **{key: value})})

    def test_invalid_scenarios(self):
        for key, value in (("horizon", 0), ("horizon", True),
                           ("inputs", ["example", "example"]), ("schema", "unknown")):
            with self.assertRaises(ValueError):
                validate_scenario(dict(example_scenario(), **{key: value}))
        with self.assertRaises(ValueError):
            resolve_inputs(example_scenario(), {})

    def test_synthetic_reference_cases(self):
        self.assertEqual(synthetic_reference("independent"), {0: F(1, 4), 1: F(1, 2), 2: F(1, 4)})
        self.assertEqual(reference_metrics("independent"), (F(1), F(1, 2)))
        self.assertEqual(synthetic_reference("absorbing"), {0: F(1, 4), 1: F(3, 4)})
        self.assertEqual(reference_metrics("absorbing"), (F(3, 4), F(3, 16)))
        self.assertEqual(synthetic_reference("ordered"), {2: F(1)})

    def test_synthetic_cannot_import_catalogue(self):
        with self.assertRaises(ValueError):
            validate_scenario(dict(example_scenario(), population="synthetic"))
        self.assertEqual(resolve_inputs(dict(example_scenario(), population="synthetic", inputs=[]), {}), [])


if __name__ == "__main__":
    unittest.main()
