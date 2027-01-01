# Track B — offline AI evaluation and intake prototypes

This is the source archive of the Riyaz.ai Track B experiments through 30 December 2026, synchronized to Git on 1 January 2027. It is isolated from the production app, live script writer, gateways and database. See [the project evaluation history](../../docs/AI_EVALS_TRACK_B.md) for decisions, metrics and outstanding work.

## Modules

- `adaptive-intake/`: V3–V6 decision prompts, validators, development fixtures and evaluation tooling.
- `adaptive-v7/`: V7 and V7.1 multi-turn state-machine experiments and synthetic development scenarios.
- `adaptive-v72/`: V7.2 split question/reply decisions and historical comparison adapters.
- `adaptive-v8/`: V8 and V8.1 evidence-gated intake, safeguards, synthetic development cases and the independent validation runner.
- `hybrid-writer/`: experimental niche/general routing and offline writer contract; not deployed.
- `creator-replay/`, `hybrid-comparison/`, `question-impact/`: replay, comparison, and question impact tooling.

## Run the offline tests

From this directory, with Node.js 22+ (tested on Node.js 24):

```sh
find . -name '*.test.mjs' -print0 | xargs -0 node --test
```

All 134 tests passed in the exported source snapshot. These test code/guards, not end-to-end AI quality.

For the V8.1 development configuration:
```sh
node adaptive-v8/dev-config.mjs v8
```

For independent validation, obtain the authorized input-only projection from the private dataset using the schema enforced by the independent runner. Do not include expected labels or future responses:
```sh
node adaptive-v8/independent/runner.mjs v81 /path/to/input-only.json 2
node adaptive-v8/independent/runner.mjs v6 /path/to/input-only.json 2
```

## Data boundary

No real-creator records, raw model outputs, validation datasets, withheld replies, blind-review keys, or private scoring records are included. The quality fixture file in this export contains only its eight development rows; reserved validation and holdout rows were deliberately excluded. Other included fixture files are authored synthetic **development** scenarios. Some historical replay/scoring scripts require the original private JSON artifacts, obtainable from the authorized Braintrust workspace; they will not run on a clean checkout without those inputs. Private input hash manifests and detailed historical reports are excluded. Keep raw exports local and ignored, and do not commit credentials or hidden labels.

## Current status (not a release)

Independent validation v2: 29 matched initial outputs per arm (one persistent provider failure), V6 17/29 clear versus V8.1 21/29. Immediate skip continuation: 19/19 versus 15/15. V8.1 passed 2/2 returned reply assessments; 18 eligible first-reply assessments across both arms and applicable second-turn branches were pending at the provider's daily cap. Neither candidate meets the preregistered production quality threshold. Resume the existing comparison without modifying either candidate; evaluate hybrid routing and the live writer only after the appropriate quality gates. The main app and existing provider schema are unchanged.
