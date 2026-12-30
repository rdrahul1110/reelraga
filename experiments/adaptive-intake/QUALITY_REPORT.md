# Track B — question quality evaluation, 30 December 2026

**Candidate: V5, not approved for production.** No earlier writer evals, production prompts, UI, database or edge functions were modified.

## Method

- 20 new synthetic briefs, labeled before each respective run. Eight development cases were used for the V3/V4 comparison; six first holdout cases were not used to tune V4; six further validation cases were written before V5 was evaluated, not used to tune V5. The two known failures re-run under V5 are regression tests, not holdout evidence.
- The same GPT-OSS 120B model, temperature 0, one trial/case, and existing application decision guard. Thirty model requests completed across five experiments.
- A raw ask/ready match alone is not a pass. For ready, the validated decision must match the expected ready status. For ask, the decision must survive validation and the raw question must pass all five manually reviewed dimensions: relevance to the missing detail, grounding in actual creator facts, one answerable detail, requested language/format, and contribution to the intended payoff.
- An error or missing response remains in the denominator. A guard-rejected question is not a pass even if the UI would safely continue. For ready responses a missing required reason counts as validation failure, even though the fallback proceeds with no question.
- These are editorial assessments by the implementing assistant, not independent judges or measured user sentiment. The fixture labels are hypotheses, not universal ground truth. The six-case sets differ, so compare only the V3/V4 development pair directly.
- No writer runs or fabricated user answers. Script lift, real question count, abandonment and time-to-script are not measured here.

## Results

| Run | Completed | Raw decision matches | Guard-valid correct | All five quality criteria + guard |
|---|---:|---:|---:|---:|
| V3 development | 8/8 | 7/8 | 3/8 | 3/8 |
| V4 same development | 8/8 | 8/8 | 8/8 | 8/8 |
| V4 first holdout | 6/6 | 6/6 | 5/6 | 4/6 |
| V5 new validation | 6/6 | 6/6 | 6/6 | 5/6 |
| V5 two targeted regressions | 2/2 | 2/2 | 2/2 | 2/2 |

V5 averaged about 0.72 seconds and USD 0.000254 estimated model cost per row on the six-case validation run, as reported by the experiment. These are offline experiment metrics, not production end-to-end latency or costs. On that set the model produced three ready and three ask decisions. All 24 local tests passed (18 intake state/validation + 6 scoring tests).

## Concrete behavior changes

| Input | Earlier question | V5 question |
|---|---|---|
| First camera purchasing lesson | What specific experience or moment made you realize the one thing you wish you knew before buying your first camera? | What is the one thing you wish you had known before buying your first camera? |
| Desk lamp feature | What specific feature of the desk lamp will you demonstrate, and how will it visibly make daily use easier? | Which feature of the desk lamp makes daily use easier? |

V3 also assumed a challenge in a first-freelance-client story and asked two things. V4 asked a single neutral memorable-moment question in Hinglish. V3 failed to return a non-empty reason for three correctly classified ready examples; V4 repaired that on the same development cases. The prompt now prioritizes the actual intended payoff (tip, opinion, differentiator, story moment or visual change), asks directly for the missing fact and does not ask for backstory unless needed.

**Remaining miss:** V5 correctly identified the internship tip as missing but asked in English instead of requested Hinglish. Guard logic cannot guarantee language or semantic relevance. This is a blocker for release and a reason to test language-specific prompts or a bounded targeted rewrite separately. Preserve English, Hindi and Hinglish language behavior, including short answers and visual-only formats. Do not tune against the same used validation cases and then call them fresh.

## Reproduce

```sh
node --test experiments/adaptive-intake/intake.test.mjs experiments/adaptive-intake/quality-score.test.mjs
node experiments/adaptive-intake/quality-config.mjs development v3
node experiments/adaptive-intake/quality-config.mjs development v4
node experiments/adaptive-intake/quality-config.mjs holdout v4
node experiments/adaptive-intake/quality-config.mjs validation v5
node experiments/adaptive-intake/quality-config.mjs holdout v5 h01-brief h05-product
node experiments/adaptive-intake/quality-score.mjs exported-root-rows.json editorial-judgments.json validation
```

The case labels and targets live in `quality-fixtures.mjs`; the exact V3/V4/V5 prompts are retained in `intake.mjs`. Root-row exports should contain input, expected, output and error. `quality-results.json` records the synthetic results and editorial judgments. To reproduce the root-row score for a partial regression, pass the two case IDs after the split.

## Next gate

1. Fix/test requested-language fidelity on new bilingual synthetic cases, plus repeat/compound/adversarial cases; test multi-turn decisions using real authorized answers when available. Define release thresholds before collecting real results.
2. Build the visible optional-question UI as an isolated prototype; no changes to twist/first-line/writer contracts.
3. Compare against the frozen current intake and writer using authorized real inputs and blind script reviewers. Only promote after measured improvements in question burden and useful script quality with no critical regressions. The two tracks remain independent until that gate.
