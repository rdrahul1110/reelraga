# Track B — Creator understanding and hybrid writer evaluation

Updated 30 Dec 2026. Owner: primary ChatGPT workstream. Experimental only; no production changes.

## Coordination
- Track A (Claude): core script writing, hooks, narrative. Confirm current scope with owner.
- Track B: adaptive intake, creator context, open-vocabulary niche routing, format safeguards, comparative experiments.
- Track C (second ChatGPT): independent scenarios, rubrics and QA; proposed synthetic dataset, not yet evaluated.
- Update this document after each milestone. Keep private creator data, prompts, secrets, raw outputs and internal dataset identifiers out of this public repository; obtain access to Braintrust separately. No changes to shared prompts, existing datasets, or production without owner approval. Reserved holdout stays untouched.

## Completed
- 15 historical development creator replay: control offered 45 questions vs adaptive candidate 16; 0 vs 1 accepted evidence-backed answer; 14 identical writer input pairs; strict script pass 3/15 each. Not real user answers or satisfaction.
- Hybrid V1 offline prototype: shared writer and intent/format plus optional module for five supported niches. Unknown/mixed/profile-only/low-confidence cases use general logic. User-selected topic/format takes precedence.
- Synthetic routing pilot (15): correct route/module/format 15/15; content intent 14/15, full exact match 14/15. One fashion tutorial/showcase mismatch.
- Six synthetic writer smoke cases: 6/6 structural checks; manual quality issues included duration mismatch, generic speaker labels and misunderstanding a squat setup. 46/46 combined code checks. No production changes. Niche instructions provisional; test models differ from production.

## Completed generation — matched script comparison
Use 15 previously frozen development briefs, exact opening, format and identical observed context. A: archived prior baseline outputs (not current live writer); B: new shared writer with general logic; C: same new writer plus supported niche module. Compare B/C with matched model/configuration; baseline historical, not a fresh live control. Report structural and blind semantic quality separately; no evidence of real-user preference. No holdout reads or production changes. Do not publish raw creator content here.

## Results (30 Dec)
- All 30 new scripts generated (15 general and 15 hybrid), plus 15 archived baseline scripts. Same model/configuration and frozen information for both new variants; historical baseline not rerun. Five archival niche groups, 3 creators per group; fixed intent and format. This tests module inclusion, not router accuracy. Model was GPT-OSS 120B, not current live production model.
- First-pass structural validation: B 14/15 (93.3%), C 14/15 (93.3%). One schema failure each; no repairs before scoring. Historical A 3/15 strict pass in earlier test with a different rubric; not directly comparable. The new writers tied structurally.
- Provider throttling initially blocked 7 of 10 batches; exact-config retries recovered all missing outputs. No remaining missing generation rows.
- Full seven-criterion blind model review failed to produce valid scores (rate limit, token cap, JSON errors). Simplified pairwise pilot returned 3/15 decisions (one general, one hybrid, one tie); not representative. Do not claim quality winner or release readiness.
- New authorized Braintrust dataset named `Track B - blind script review packet 15 dev cases`: verified 15 unique briefs, each with three masked candidate scripts. Existing data/holdout unchanged. Track C may review relevance, authenticity, hook, naturalness, filmability, payoff, format; return candidate label scores and reason without attempting to identify writer variants. Keep the answer key separate. Authorized reviewers can locate dataset by name; raw content is not linked publicly.

## Completed independent blind review (30 Dec)
Track C submitted all 15 cases, 45 scripts, and seven 0/1 ratings per script. Verified case IDs and labels and decoded using the original private key. One AI reviewer, not a creator or human study. Each criterion equally weighted; preferences use fractional credit for the sole two-way tie.

| Metric | Historical baseline | General | Hybrid |
|---|---:|---:|---:|
| Relevance and personalisation ( /15) | 15 | 15 | 14 |
| Authenticity ( /15) | 14 | 13 | 11 |
| Hook ( /15) | 15 | 14 | 15 |
| Naturalness ( /15) | 9 | 14 | 15 |
| Filmability ( /15) | 15 | 15 | 13 |
| Content payoff ( /15) | 7 | 12 | 11 |
| Format adherence ( /15) | 4 | 15 | 15 |
| Total criterion points ( /105) | 79 | 98 | 94 |
| All seven acceptable ( /15) | 3 | 11 | 7 |
| Sole preferred cases | 2 | 9 | 3 |
| Fractional preferences ( /15) | 2.5 | 9.5 | 3 |

General and hybrid had equal first-pass automated structural validity (14/15 each); joint structural valid AND all seven semantic grades acceptable: general 10/15 vs hybrid 7/15. On paired criterion sums, general wins 5, hybrid 2, ties 8; preferences are separate from criterion sums. The blind reviewer sometimes preferred imperfect scripts. General co-led or led in all five studied niches; hybrid preferred in 3 individual cases. General had more grounded, filmable and satisfying outputs; hybrid had stronger hook/naturalness but more unconfirmed details and shooting assumptions. Four points on 105 correlated binary ratings is small and not evidence of statistical significance. General is a provisional candidate, not a production winner. Previous failed automated judging not deleted; historical baseline is a different run, and all samples are development cases.

## Next gate / recommendation
Retain shared writer, intent/format and creator context architecture. Prefer general writer as provisional default in both entry points, keep supported-niche modules as optional experimental feature flag until they demonstrate incremental value. Improve authenticity, promised payoff and concrete filmability via evidence-based clarification; don't confuse topic relevance with performance intelligence. Validate with Track C's independently developed unfamiliar-niche/edge scenarios, then freeze before reserved holdout. No production changes, no modification of Claude's prompts, no change to existing datasets or schema; owner approval needed for deployment. Raw review and key remain private.

## New development pilot — niche-assisted questioning and clarification impact (30 Dec)
- Track C's 30 scenario dataset was not visible in the authorized Braintrust project when checked. Used **12 new pre-labeled synthetic development cases authored by Track B**, not independent data or real-user responses. Eight supported (six ask/two ready) and four unsupported (three ask/one ready), across talking, voiceover, visual and performance. Both matched arms receive niche/intent/format and the same V6 prompt; only optional niche question guide differs. Unknowns general only. Same GPT-OSS 120B temperature 0; two rate-limited batches retried unchanged; 20/20 results. Existing 46 unit tests pass.
- General 8/8 versus niche-assisted 8/8 on matched supported cases; all six asked for semantically equivalent missing facts; both skipped two complete briefs. General 4/4 on unknown niches. Manual editorial review and decision guard, not independent review; clear asks/ready cases, one Hinglish, no multi-turn or ambiguous classifier test. A tie on this small pilot, not proof no value. Retain niche identifier/context and experimental optional specialized guide; no default changes yet.
- Fixed general writer pilot: 4 selected pairs (2 supported/2 unsupported; talking/voiceover/visual) with exact same brief, opening, format, model and writer, only accepted synthetic clarification differs. 8/8 scripts returned after one throttling retry. First-pass structural pass no answer 3/4 vs answer 4/4. All 4 answered scripts used the supplied fact and manual inspection found closer personalised payoff. Yet unconfirmed first-person details remained in some examples; no-answer story invented clothes/welcome; no-answer recipe invented measurements/cook timing. Giving an answer helps but does not guarantee grounded output. No blind preference or real user outcome yet.
- New private dataset `Track B - question impact blind review 4 synthetic pairs` verified four masked pairs, initial brief and confirmed detail; no existing datasets changed. Independent Track C should assess grounding and payoff (not only format). Raw scripts, answer mapping and internal identifiers remain private.
- Next: independent Track C unfamiliar-niche/ambiguity/skip scenarios; stress safe no-answer fallback, evidence-only first-person facts, meaningful answer use and question burden. Coordinate grounding defect with Track A, do not edit its production writer. No holdout, app, schema or production changes. General questioning/writer remain provisional defaults, not released.

## Adaptive Questioning V7 / V7.1 sequential development (30 Dec)
- Offline state-machine candidate only. Tracks actual shown question IDs, pending reply, accepted/rejected verbatim replies, explicit refusal/skip, conflict/correction and max two displayed questions. Classifies final response even at limit; stale/double/blank submissions ignored. Conservative writer handoff separates observed profile from accepted creator answers, flags corrections/conflicts, excludes rejected replies. This is an unintegrated contract, not a grounding guarantee or script-quality result. V6 and Claude writer unchanged. 31 V7 plus 10 V7.1 new code tests; 87/87 combined pass.
- Nine new Track B-authored synthetic development conversations (not Track C, not real creators); actual sequential generated questions and predetermined replies only if relevant; manual editorial checks by implementing agent. 120B first stage returned 6/9 then provider daily request cap; not mixed with separate 20B pilot. Full 20B V7: 4/9 strict initial, 2/9 strict complete conversations, 9 terminal, 5 guard fallbacks, 7 shown questions, maximum 2. Problems: inactive metadata malformed, unnecessary performance exercise question, conflict/correction misclassification, semantically repeated question, proposed third question (guard blocked).
- V7.1 deterministic safe normalization of inactive fields, limited explicit conflict/correction cues, same-slot vague follow-up stop plus refined prompt; no fact extraction. On SAME nine regression cases and same 20B/config: 8/9 strict guarded initial (6/9 raw; 2 inactive metadata corrections), 5/9 complete, 9 terminal, 0 fallback flags, 7 shown questions, max 2. Five normalizations. No overall quality/speed improvement or release claim; regression not independent validation.
- Remaining failures: premature ready for missing outfit; meaningful two-word 'Wrong lift' rejected as vague; vague response stopped without requested narrower clarification; paraphrased feature question with different slot still repeated, model suggested a third question and invented options (suppressed by cap). No script generation or real-user outcome measured. Both variants cap and rejected-answer exclusion protect state only; metadata heuristics are not semantic guarantees.
- Next gate: separately test short-answer acceptance and meaningful follow-up choice; reject semantic repeats and unsafe no-answer handoff; compare with V6 using Track C independently developed scenarios before any freeze/holdout. Do not integrate or modify production; Track A can consume proposed grounding contract after coordination and evaluation.
