# R2 — Mathematical and Mechanical Foundations

**Status** Started with owner approval on 27 December 2026. The R1 certificate remains qualified. This is a research-only operation. No production changes, historical CP calibration or ICP assignment are authorised by this work.

## Baseline and eligibility

The starting research revision is `3565ecac` on `research/independent-analysis`. Use the frozen R1 baseline and its certification, with the Stage 3C adjudications as supplementary evidence. The Lupa corrections were merged separately in production PR 468. A production merge does not rewrite the frozen research baseline. Record any future baseline refresh explicitly.

R1 established source accounting and classification with exceptions. Unverified source authority, missing rules, custom Churio designs, unresolved arc conventions, provisional family links and unknown values are ineligible for quantitative inputs unless separately resolved. The 47 incomplete vector matches are diagnostic flags, not 47 proven gameplay errors. Do not silently replace missing values with zero. Keep historical CP and price-bearing files outside independent model inputs. Fighter and starship models remain separate.

## Meaning of combat value

Combat value is conditional on an explicitly stated ruleset, engagement environment and policy. Begin with a distribution over observable outcomes for a specified horizon. Preserve multiple measures, such as mission success, survival and resource consumption, until a defensible comparison or calibration rule is established. A scalar score requires an explicit utility function and justification. No universal weighting, conversion factor or CP scale is selected here.

For configuration \(h\), environment \(e\), policy \(\pi\) and horizon \(T\), let \(P_{h,e,\pi}(S_T=s)\) denote the terminal-state distribution. For an explicitly defined observable \(g\), its expected value is

\[
 E[g(S_T)] = \sum_s P_{h,e,\pi}(S_T=s)g(s).
\]

Report the distribution and uncertainty alongside any expectation. Equal means can hide different tail risks. Comparing configurations requires matched environments, policies, horizons and resource assumptions. Where outcomes conflict, retain the trade-off.

## Probability and sequencing

A finite distribution has non-negative masses summing to one. Conditional transitions use

\[
 p_{t+1}(s') = \sum_s p_t(s) K_t(s,s').
\]

The state must retain all information needed for the next transition, including any pending decisions or effects. If history matters, expand the state or condition on that history. A transition kernel must conserve probability for each reachable state. Explicitly represent terminal states and simultaneous outcomes. Reordering events is permissible only when the relevant kernels commute. The implementation preserves intermediate distributions.

Convolution of independent quantities is valid only when independence is justified. Shared conditions and sequential effects require a joint distribution or conditional kernels. For a measure \(g\), variance is \(E[(g-E[g])^2]\). Keep units and discrete outcomes explicit.

## Representations and environments

A research input must identify configuration, source revision, provenance, ruleset and eligibility. Record printed, transcribed and effective values separately, with an explicit unknown state. A scenario specification must identify objectives, starting conditions, map constraints, time horizon, information available to each policy, environmental assumptions and resolution order. Separate scenario parameters from ship attributes.

Begin with controlled, matched environments, then vary one assumption at a time and examine interactions. Keep individual fighters, flights and carriers in distinct populations. Embarked assets require an explicit accounting convention to prevent double counting. No coefficient is transferred between populations.

## Validation requirements

1. Check probability conservation, valid domains, boundary cases and deterministic limits.
2. Compare exact small examples against independently enumerated outcomes. Test conditional dependence, order sensitivity and absorbing states.
3. Trace every real mechanical input to an eligible source and rule version. Record exceptions and exclusions with their impact.
4. Before simulations, specify scenarios, policies, seeds, sample sizes, outcome measures and uncertainty reporting. Compare simulation estimates with exact cases where feasible. Assess sensitivity to assumptions and policy choices.
5. Reserve held-out scenarios and configurations for validation. Record failures and limitations. Published CP may be compared only after independent calibration is fixed.

## Executable foundation

`probability.py` implements finite distributions, rational expectations and variance, conditional transitions, ordered sequences and explicitly independent sums. The examples are synthetic mathematical checks, not measured game results. Run from the repository root with

```sh
python3 -B -m unittest discover -s research/independent-analysis/r2-foundations -v
```

Seven tests cover probability validation, an enumerated two-dice distribution, dependence, sequence order, absorbing states and unknown values. Exact arithmetic is intended for small reference cases. Large state spaces will require a separately validated representation.

## Remaining R2 work

- Specify versioned scenario and input schemas with explicit eligibility checks and a traceable R1 exclusion manifest.
- Map the relevant published game sequencing and decision boundaries to the abstract state model, documenting source references and unresolved interpretations.
- Define an initial set of controlled scenarios and pre-register validation and sensitivity criteria.
- Review the resulting foundation against the R2 objective before starting R3. The current synthetic tests establish mathematical behaviour only.

## Continuation

[Research protocol](PROTOCOL.md) defines the versioned contracts, source traceability limits and controlled reference cases. scenario.py validates declarations and claim-scoped eligibility. audit_baseline.py checks the frozen inventory boundary without releasing inputs. Run the audit with

~~~sh
python3 -B research/independent-analysis/r2-foundations/audit_baseline.py
~~~

Fourteen tests currently cover the probability operations, scenario contracts and inventory boundary. R2 remains open pending source verification and real-input eligibility decisions.

## Acceptance

[ACCEPTANCE.md](ACCEPTANCE.md) records qualified R2 foundation acceptance, original-source references, the controlled initiative study and restrictions for R3. The reference suite now contains 21 tests.
