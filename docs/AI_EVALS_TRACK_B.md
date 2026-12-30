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
