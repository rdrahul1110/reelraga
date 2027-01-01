# Track B V9 development

Isolated draft. V6 and V8.1 unchanged. Run `node --test v9.test.mjs` here. 24/24 offline tests passed using synthetic inputs and stub decisions. No Gemini requests or quality scores yet.

## Private development run

Import cases from development.mjs and runInitial from runner.mjs in the isolated baseline harness. Call `await runInitial(cases, invoke, savePrivate)`. The callback receives model, generationConfig, system, input and allowFallback=false. Use the baseline native request with system instruction and JSON.stringify(input) as the user turn. Require gemini-3.5-flash-lite, temperature 0, 6000 output tokens, medium thinking, JSON without schema, one scenario per request, no profile, no backup. Return {model,raw} with verified effective model and original decision text. Throw on provider failure. Apply existing quota pacing in invoke. Save individual records only in private storage. Use the private callback to checkpoint by arm, id and trial. Do not publish logs, row scores, actual creator inputs or outputs.

24 original synthetic development examples, four ask and four ready per language. Three trials each (72 initial requests). Score against labels separately. Review semantic relevance, language, neutrality, assumptions and stability across trials. Raw actions, guard outcomes, errors and fallbacks are separate counts. Errors may also produce fallbacks. For follow-ups use submitV9Answer, questionInput9 and applyQuestion9 with the same prompt and settings. Provide simulated replies only to matching questions. Exercise skipV9 separately. The runner automates initial decisions only.

## Before release

After development, freeze the candidate SHA. Compare v6, v81 and v9 on 30 fresh, independently labeled cases (15 ask, 15 ready) with three trials each. Report each trial separately, agreement and aggregate counts. Do not count three repetitions as three independent creators. Keep six diagnostic cases and prior validation cases out of development and fresh validation. Require at least 27/30 strict initial decisions, 90% relevant questions, at most 1/15 unnecessary interruptions, 90% correct next actions with coverage reported, 100% skip continuation, maximum two questions, zero privacy or format violations and zero withheld-answer leakage. Evaluate script quality separately. No release decision from stub tests.
