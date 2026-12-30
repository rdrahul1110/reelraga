# Track B: adaptive creator intake (isolated experiment)

30 December 2026. **Not production-ready.** No application, writer, edge function, database, existing prompt or existing dataset was changed. The synthetic fixtures are not real creator data.

## Flow

1. Read the existing thought, extra, creator context, language, format and answered questions.
2. Ask a low-cost model for a ready/ask decision, missing detail, short reason and one targeted question.
3. Validate the shape in application code. A valid ready decision proceeds without a questionnaire; an ask decision shows one optional question. After its answer, re-evaluate once at most. Skip, invalid output, errors and the two-question cap continue with the existing context.
4. Pass only confirmed question/answer pairs into the unchanged writer answers array. The existing twist and opening steps stay intact. The skip strategy is fixed in code, never model-generated facts.

The module is an injectable experiment, not a production integration. The gateway call belongs in an approved server-side integration later. No new schema or secrets needed. No external route changes. Question state is local to this prototype; draft persistence and race handling for the production UI are not yet integrated.

## Files and commands

- `intake.mjs`: v3 prompt, input normalization, model decision guard, state machine and writer answer adapter.
- `fixtures.mjs`: 12 labeled synthetic cases (rich, sparse, existing answers, one-word answers, no history, silent/music, Hinglish, conflict, prompt injection).
- `intake.test.mjs`: 18 deterministic tests; all passed locally with Node.
- `eval-config.mjs`: generates Braintrust inline evaluation data and task config for the exact current prompt; optional fixture IDs select cases.
- `score.mjs`: scores exported root rows (input, expected, output, error) using the application guard. No network calls.

```sh
node --test experiments/adaptive-intake/intake.test.mjs
node experiments/adaptive-intake/eval-config.mjs
node experiments/adaptive-intake/score.mjs exported-root-rows.json
```

## Pilot evidence (synthetic, not a production quality claim)

| Experiment | Attempted | Model completions | Raw status matches |
|---|---:|---:|---:|
| v1 model pilot | 12 | 10 | 9 / 10 |
| v2 targeted pilot | 8 | 7 | 6 / 7 |

Model: GPT-OSS 120B. One trial per example, temperature 0. Model output shape and raw decisions were reviewed from experiment rows; these are manually counted status matches, not an automatic Braintrust judge or user research. Earlier setup attempts failed because of timeout and unqualified model name. Successful runs also hit a provider rate limit. The two samples differ, so do not interpret this table as a model-quality comparison.

- v1: asked for a takeaway already implied in a supplied answer, used English for a requested Hinglish question, sometimes suggested fictional or assumed details if skipped.
- v2: used the prescribed safe skip strategy and produced a Hinglish question as requested, but still repeated an implied takeaway, generated compound questions and sometimes asked in Hinglish on English examples.
- v3: adds default language, stronger readiness wording, and heuristic compound-question detection. The code sets a fixed fact-safe fallback and accepts valid one-word answers. Local tests are green; **the v3 model pilot is still pending**. Regex safeguards are not semantic guarantees.

## Next, before rollout

1. Re-run v3 on the synthetic set in rate-limited batches and review question relevance, language, semantic repetition, unsupported assumptions and output validity (not just ask/ready).
2. Expand to a held-out set, with real creator input only where authorized. Compare question burden vs the current 3-question form and have blind reviewers compare scripts using real answers. Do not manufacture user responses as evaluation evidence.
3. Prototype the visible flow and integrate a server-side adapter under an experimental flag only after approval. Handle stale responses and draft state. Assess failures, latency, cost and script quality; validate against the frozen writer baseline.
4. Coordinate with Track A via the unchanged confirmed `answers: [{q,a}]` contract. Merge/release only when reviewed and approved.
