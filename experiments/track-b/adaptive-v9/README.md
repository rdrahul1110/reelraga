# V9.1 draft and V9 aggregate development results

V9 at 5382038, Gemini 3.5 Flash Lite, original baseline settings. 24 development scenarios x 3 trials. Raw and guarded actions each matched 71/72, including 35/36 necessary asks and 36/36 ready decisions. Raw gates 37 ready, 34 missing fact and 1 conflict. Shown 35, changed by guard 0, errors 0, fallbacks 0. Action stable 23/24, gate stable 22/24. By prior unblinded review 33/35 questions targeted the intended issue, including 1/3 on the single contradiction. Combining target and action gives 69/72. This does not measure conversation success or independent performance.

V9.1 is separate and unfrozen. Run node --test *.test.mjs here. 34/34 local checks passed across both versions. No V9.1 Gemini measurements yet. The guard can catch a reported incompatibility followed by a different decision. It cannot detect every conflict omitted by the model.

## Private harness instructions

Import run91 from sequential.mjs and stress from stress.mjs. Call run91(stress, invoke, savePrivate, review) with the same baseline provider and private logging adapters as below. Use a new private run namespace. The runner handles 18 new development cases x 3 trials, 54 initial requests plus eligible reply turns. Preserve temperature 0, 6000 maximum output tokens, medium thinking, JSON without schema, one scenario per request, no profile, no retries and no backup. Model mismatch stops execution. Repeat the original synthetic development suite separately for regression if quota permits.

The optional async review(row) must return null for any nonmatching question. For a matching question, supply a fictional creator reply privately. Predefine replies before running. Include explicit resolutions, corrections, partial answers, vague replies and refusals. Verify a narrower question before supplying the second reply. Skip is separately replayed on every shown question. If no reviewer is connected, only initial decisions and skips run. For asynchronous review, resume each saved end state via submitV9Answer and step91 when a review is required. Keep labels and simulated answers out of initial model inputs.

Score action, correct gate, target and neutrality separately. Report consistency, raw counts, shown counts, errors, fallbacks, skip and eligible reply coverage. Keep raw records private. No independent validation until freeze.

## Original V9 development protocol

Isolated draft. V6 and V8.1 unchanged. Run `node --test v9.test.mjs` here. 24/24 offline tests passed using synthetic inputs and stub decisions. Gemini results are above.

## Private development run

Import cases from development.mjs and runInitial from runner.mjs in the isolated baseline harness. Call `await runInitial(cases, invoke, savePrivate)`. The callback receives model, generationConfig, system, input and allowFallback=false. Use the baseline native request with system instruction and JSON.stringify(input) as the user turn. Require gemini-3.5-flash-lite, temperature 0, 6000 output tokens, medium thinking, JSON without schema, one scenario per request, no profile, no backup. Return {model,raw} with verified effective model and original decision text. Throw on provider failure. Apply existing quota pacing in invoke. Save individual records only in private storage. Use the private callback to checkpoint by arm, id and trial. Do not publish logs, row scores, actual creator inputs or outputs.

24 original synthetic development examples, four ask and four ready per language. Three trials each (72 initial requests). Score against labels separately. Review semantic relevance, language, neutrality, assumptions and stability across trials. Raw actions, guard outcomes, errors and fallbacks are separate counts. Errors may also produce fallbacks. For follow-ups use submitV9Answer, questionInput9 and applyQuestion9 with the same prompt and settings. Provide simulated replies only to matching questions. Exercise skipV9 separately. The runner automates initial decisions only.

## Before release

After development, freeze the candidate SHA. Compare v6, v81 and v9 on 30 fresh, independently labeled cases (15 ask, 15 ready) with three trials each. Report each trial separately, agreement and aggregate counts. Do not count three repetitions as three independent creators. Keep six diagnostic cases and prior validation cases out of development and fresh validation. Require at least 27/30 strict initial decisions, 90% relevant questions, at most 1/15 unnecessary interruptions, 90% correct next actions with coverage reported, 100% skip continuation, maximum two questions, zero privacy or format violations and zero withheld-answer leakage. Evaluate script quality separately. No release decision from stub tests.
