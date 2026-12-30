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

## In progress — matched script comparison
Use 15 previously frozen development briefs, exact opening, format and identical observed context. A: archived prior baseline outputs (not current live writer); B: new shared writer with general logic; C: same new writer plus supported niche module. Compare B/C with matched model/configuration; baseline historical, not a fresh live control. Report structural and blind semantic quality separately; no evidence of real-user preference. No holdout reads or production changes. Do not publish raw creator content here.

## Next gate
Evaluate B/C and compare to historical baseline with qualifications; freeze candidate only after defects are reviewed. Independent Track C unfamiliar-niche cases later, with no reuse as tuning data for a final holdout.
