# Script Engine V2 — research and execution handover

Status: proposed experiments, 30 December 2026. No production changes approved or made by this plan. Preserve the current script-generation evaluation baseline. The Recommended Reel frontend and Guided Shooting checklist were implemented previously; see [GUIDED_SHOOTING.md](GUIDED_SHOOTING.md). The current main branch also includes twist failure recovery. Publication status has not been independently checked.

## Research
- [Reel Runbook](https://github.com/opus-pro/reel-runbook): payoff-first planning, story beats and hooks.
- [Video Agent Skills](https://github.com/Melvynx/video-agent-skills): voice profiles from creator examples and outlier-informed concepts.
- [Viral Reel Playbook](https://github.com/s77sh/viral-reel-playbook): choose a pattern that fits real supplied facts.
- [Self-Refine](https://github.com/madaan/self-refine): feedback-driven revision.
- [GEPA](https://github.com/gepa-ai/gepa) and [DSPy](https://github.com/stanfordnlp/dspy): offline evaluation-driven optimization.
- [Short-form script benchmark](https://github.com/viewgum/short-form-script-benchmark), [Hinglish-Bench](https://github.com/instax-dutta/hinglish-bench), and [AutoEvals](https://github.com/braintrustdata/autoevals): ideas for evaluation and language quality.

These are research references, not validated dependencies or claims of measured improvement. Verify licensing before copying or incorporating third-party code or content.

## Sequence and implementation boundaries
0. Freeze existing evaluation versions and reserve unseen cases. Establish a read-only baseline for quality, factuality, latency, costs and creator effort. Keep existing checks and scores comparable.
1. Prototype a Story Planner with the same creator answers and selected hook. Identify supplied facts and evidence IDs, visual-only details, missing information, eligible story format, best payoff and beats. Respect the selected opening; test a simple single-call planning-and-writing variant against a separate planner + writer. Use an internal structured object and map final output to the current script response contract.
2. Add targeted editing: detect unsupported personal facts, redundant lines, unnatural spoken language, weak endings, production directions in dialogue, altered user lines and silent-mode violations. Use at most one repair if required; validate the candidate and keep the better valid version. Separate writer-only, planner-only and planner+editor comparisons.
3. Parallel experiment: adaptive intake. Current client asks for input, presents three generated questions (one answer is enough), then twist and opening choices before writing. Question generation is a request even for rich input. The alternative should first inspect supplied context, select a feasible narrative pattern and identify the one missing detail most valuable to its payoff. If ready, proceed without a question. If needed, show one focused question with an optional answer; at most one more optional question in the initial experiment. Skip must be available and lead to a simpler factual script. If request fails, provide free-text and continue. Avoid asking for information already provided. Do not invent user experiences or use speculative answers as facts. Give suggestions only if grounded, otherwise allow neutral choice or free text. Keep twist/opening selection initially to isolate intake impact; later test optional automatic selection as a separate variant.
4. Test a dedicated spoken-Hinglish rubric, and add optional creator voice data from authorized existing transcript samples when available. Use language preferences and generic natural language if samples missing. Never imitate other creators verbatim.
5. Use GEPA offline only after evaluator reliability is established. Adapt feedback and scores to candidate prompt optimization, with evaluation budget and untouched held-out data. Compare against manual prompt tuning.
6. Investigate a database-backed story-pattern library from analyzed Reels. Audit data coverage and permissions, abstract techniques rather than copying exact transcripts, retrieve by narrative format, voice and niche; have a no-reference fallback.
7. Release only validated winners under an explicit rollout switch after testing frontend and downstream contracts. Preserve legacy behavior until rollout passes. Personalized editing guide remains separate.

## Adaptive intake — proposed internal contract
Input: thought, existing answers, format, language, available authorized reference/creator context; optional visual-only facts.
Output (internal only): status (ready/ask), evidence-backed facts, feasible narrative formats, missing detail, question text, reason and skip strategy. Validate with a schema; prevent repeated questions and cap question count in application code. Never depend on an LLM's confidence alone. Reuse the structured result for planning in the experiment; avoid an intake call followed by redundant planning if possible. Persist optional answers locally by draft, without altering the existing production payload.
Rich input: skip questioning. Sparse input: ask about a concrete moment, consequence or intended performance context. Explicit silent/performance format: avoid making up dialogue. If skipped, stick to known material and choose a simpler format. Treat one-word meaningful answers as valid where applicable.

## Evaluation
- Keep same baseline inputs for writer ablations. Evaluate a blinded, randomized comparison of scripts on story progression, payoff, specificity, spoken naturalness, filmability and whether a creator would record it.
- Reject unsupported personal facts, corrupted response contracts, changed protected opening lines and spoken text in silent formats.
- For intake, offline replay tests question relevance and repetition; prospective creator tests measure answer burden, time to usable script, abandonment and script acceptance. Never simulate user answers and report them as real. Include rich, sparse, silent and contradictory inputs and no creator-history cases.
- Provisional gate: improve blind script preference over baseline, maintain critical-check performance, reduce median questions/time to usable script; calibrate numeric thresholds against baseline before making rollout decisions. Track cost and latency separately.
- Record the version, test dataset, judge and costs for each experiment. Treat user-confirmed filming intent as a product metric; do not infer actual filming or views.
- Protect existing evaluation artifacts and script contracts. No production endpoint, dataset, prompt or database mutation is part of this research handover.

## Next action
Implement the Story Planner experiment and adaptive intake prototype independently, after agreement on the evaluation protocol. The plan does not authorize a production release.


## Parallel execution agreement

Track A: story planning and writing experiments. Use the same frozen evaluation examples and selected hooks, compare baseline vs single-call planner+writer vs separate planner and writer, then targeted editor as an independent variant. Record blind preference, critical failures, latency and cost. Keep production writer and existing evaluation results unchanged.

Track B: adaptive intake prototype. Read the same existing thought, niche, language, format and answered questions; return ready/ask, one relevant question, missing detail, and a safe skip strategy internally. Use a maximum of two optional questions for the initial test and keep twist/first-line screens unchanged. Test rich/sparse inputs, existing details, silent/music formats, skip, failed requests, no history and repeated questions. Keep the current external script request and response shape unchanged. Use an isolated branch/prototype until approved.

Integration: agree on the existing script input contract as the shared boundary. Track B passes confirmed creator answers through the existing answers array, never planner speculation. Track A uses those inputs without requiring new fields. Evaluate isolated variants first, then the combined flow. Merge only reviewed, compatible changes; release separately after validation.

## Track B progress (30 Dec)
The isolated adaptive intake prototype, synthetic fixtures, reproducible evaluation configuration and results are documented on [experiment/adaptive-intake](https://github.com/rdrahul1110/reelraga/tree/experiment/adaptive-intake/experiments/adaptive-intake). The current version passes 18 local state/validation tests. Two small model pilots exposed redundant and compound questions, language issues and provider rate limits. The revised v3 prompt needs another model evaluation and held-out script comparison before integration. No production writer, UI, database, edge function or existing evaluation artifact was changed. Track A can continue independently using the current writer contract; Track B passes only creator-confirmed answers.

## Track B — question quality experiment (30 Dec)
See the [quality report](https://github.com/rdrahul1110/reelraga/blob/experiment/adaptive-intake/experiments/adaptive-intake/QUALITY_REPORT.md) on the isolated branch. Tested 30 model trials across 20 synthetic briefs with five editorial criteria (relevance, grounding, single detail, language/format, and payoff) plus application validation. On the same eight development cases V3 passed 3/8 and V4 passed 8/8 strictly. V4 first holdout passed 4/6; revised V5 passed 5/6 new validation cases and 2/2 targeted regressions. Different held-out sets are not head-to-head comparisons. V5 asks directly for the missing payoff, but one Hinglish question returned in English; language fidelity is a release blocker. All 24 local tests passed. Candidate V5 remains experimental. Next: fresh language and multi-turn testing, isolated UI prototype, then comparison using authorized real answers and frozen writer baseline. No production/UI/database/edge/writer changes or earlier Braintrust eval modifications. Track A continues independently.

## Track A progress (30 Dec)
A private story planner is built and compared in three versions with the same answers and first lines: no plan, plan and write in one request, and plan first then write. On the 10 exam ideas (already used, so not held-out), Claude's own non-blind reading finds one request 3 better, 5 similar and 2 worse than no plan, and plan first 2 better, 4 similar and 4 worse. Provisional view: drop the separate planner request, keep the one-request version only if it wins the blind score, and expect more from better creator answers (Track B). The blind score and a test on new ideas with real answers are still missing. Details, sources and code: section 9 of [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md). No production changes.

**Blind result (31 Dec), live / no plan / plan in one request:** best 5 / 5 / 10, weakest 6 / 6 / 8, scripts with an untrue line 8 / 4 / 2, quality 70 / 76 / 73 of 120 (two judges, 10 used ideas). No clear winner, so no release. The separate planner request is dropped. Next: one fix round (one fact per line, no song name, no interview answers), then a test on about 10 new ideas with real creator answers.

**Fix round (31 Dec, 2 PM):** 4 of 10 scripts better, 5 similar, 1 worse (Claude's own reading, used ideas). Prompts are frozen as P9 until the test on new ideas. Useful for Track B: a script needs at least 2 facts that the first line doesn't already give away. When fewer are left, one more question helps more than better writing.

**Final test (31 Dec, 3 PM):** there are no real users to test with yet, so it uses 10 true stories that people shared publicly, plus 5 made-up difficult cases without a score. The live writer and the private writer (P9) have both run. The blind file is waiting for ChatGPT and Gemini.

**Result (31 Dec, evening; ChatGPT and Gemini, 20 verdicts):** the private writer P9 did not beat the live writer. Better script: live 11, private 9. Flow, ending and natural speech: live 96 of 120, private 83. Natural speech alone: live 31 of 40, private 23. Scripts with an untrue line: live 12, private 9. Can be posted with one word changed: live 10, private 9. **Decision proposed to Rahul: drop the story plan, keep the live writer and add a fact check after it.**

**Fact check after the live writer (PRIVATE TEST):** Supabase function `line-fix-test` takes the finished lines, finds the ones the person never told us and repairs only those. On 20 older live scripts it corrected 10 of the 16 lines that a judge had marked untrue, missed 6, and changed 1 line nobody had marked. The other lines stayed word for word. This is not a fair score: its instructions were written after reading the judges' comments on 10 of these scripts. It needs a test on new stories. It takes about 4 to 5 AI requests per script.

A fair test of the fact check ran on 31 Dec, evening, on 10 new true public stories with the same instructions (P10): it changed 7 of the 10 live scripts (9 lines, one of them removed) and left 3 as they were. The result is below.

**Result of the fair fact check test (31 Dec, night; ChatGPT and Gemini, 14 verdicts on the 7 changed scripts):** the checked version was better 12 times, the live version once, and once they were the same. Scripts with an untrue line: live 12, checked 5. Can be posted with one word changed: live 1, checked 8. Flow, ending and natural speech: live 57 of 84, checked 60. It still misses small lost details ("not sure" became a definite no, "in my language" was dropped), and it doesn't fix repeated or disconnected lines. **Rahul said yes to adding it to the live writer.**

**Private copy with a time limit (31 Dec, night):** Supabase function `script-check-test` (file `check.ts`) takes a finished live script and returns it in the same shape. The first line and any line the person typed are never changed. If the time runs out (20 seconds), the AI is busy or too few lines are left, the original script comes back untouched. A busy or slow AI model hands the request to a second one. In 8 runs, 4 scripts were repaired, 2 were judged fine (one of them had been repaired in an earlier run), and 2 kept the original because the AI was busy. It took 4 to 19 seconds and 3 to 10 AI requests (about 6 on average). To go live, `script-flow` would call this check just before it sets the final timing. The live `script-flow` is unchanged. Source: our own code and prompts, no outside repo.

**ON GITHUB, waiting for Publish (31 Dec, night; Rahul said yes): the fact check after the live writer.** `askScript` in `src/lib/scriptFlow.ts` calls the new edge function `script-check` right after `script-flow` wrote a new script, and shows what comes back. `script-flow` itself is not changed. The check only runs on new scripts, not on Shorter and Longer. If it fails, finds nothing or takes longer than 20 seconds, the person sees the writer's own script (the app also stops waiting after 25 seconds).

- **Switch:** config `script_check`, field `on`. Set it to false and the check is off at once, without a new publish. The prompts and the time limit are in the same row. It uses the app's own AI key and has its own daily limits (config `slot_flowcheck_*`).
- **First live calls:** 6 calls, 2 scripts repaired, 2 with nothing found, 2 ran out of time because Google's AI was slow. The check is not perfect: when the main model is busy it can miss a small detail that it caught in another run.
- **Track B:** today's questions stay as they are, and Track B is not live. The check reads only the existing `answers` array, the same boundary that Track B uses, so nothing in it has to change when Track B is released. New confirmed answers must be in that array, or the check will treat facts from them as made up.
- **Tests:** `src/test/factCheck.test.ts`. Source: our own code and prompts, no outside repo.

**Creator comparison of today's questions and Track B (1 Jan, PRIVATE TEST):** 6 creators we had looked up before, one idea each. All answers were taken from their own public words, not given by them. Today: three questions, live writer. New: Track B V8.1 (unchanged code), live writer, fact check. The writer was the live `script-flow` in both.

- **On the app's own AI model (Gemini 3.5 Flash Lite), Track B asked no question on all 6 ideas.** It called each thin idea "sufficient". The scripts were empty or invented. On GPT-OSS 20B, the model Track B was tested with, it asked on 5 of 6. **Track B must be tuned and tested on the model the app will run.**
- With the GPT-OSS questions, Claude's own reading (not blind) finds today better on 3, Track B with the check better on 2, and 1 tie. Track B's best question asked for the real moment. Its weak ones were broad ("which lesson do you want to highlight?") or asked for a label instead of a story.
- The fact check repaired 6 of 17 scripts, found problems in 3 more but kept them because too little would be left, and ran out of time on 1. It can't rescue a script that has no facts.
- Live writer defects seen: it said our own question aloud as a line, and turned a question into something a person had said. The check missed both.
- Code: edge function `track-b-test` loads `v81.mjs` from GitHub at commit a1a8faf. Rounds CC, CA (today), CB (Track B on Gemini), CG (Track B on GPT-OSS) in `app_internal.script_eval`. No production changes.

**Our own question said aloud in a script (2 Jan; Rahul said yes, running on the server, reaches users when the fact check is published):** the live writer sometimes says the app's question as a line of the script, or claims that "people ask" it. Found in 4 of 46 scripts, 2 of them made-up hard cases. The fact check on its own misses this.

- **Fix:** a separate question check in the private function `script-check-test` (version 7). It runs at the same time as the fact check, as one more small AI request plus a plain word comparison, so the fact check's own prompts stay the same. The question line is taken out, not rewritten. An earlier version put it inside the fact check and made that miss an untrue line: don't go back to it.
- **Test on scripts used while building (version 6, 19 scripts):** question found in 6 of 6, removed in 5. No good line of the other 13 was taken for a question. 2 runs ran out of time.
- **Test on 17 more scripts (3 of them repeated from the first test; 16 on version 6, 1 on version 7):** question found in 7 of 7 (1 real, 6 planted by Claude), removed in 6. No good line of the other 10 was taken for a question. Claude judged the results, so this is not a blind test.
- **Version 7:** when the fact check runs out of time or too little would be left, the question is still taken out of the writer's own script. Checked on one script for each case.
- **Limits:** a question in the first line stays, because the check never changes the first line. If the question line is all there is after the first line, the script stays as it is.
- **Where:** prompts P14 (the live P10 plus `question`) and rounds Q0 to Q6 in `app_internal.script_eval`. The live function `script-check` (version 2) has the same code, and config `script_check` has the extra prompt `question`. Remove that prompt to switch off the AI part of the question check; `on` switches off everything. No app change was needed. Two calls to the live function both took the question out; in one, the fact check's own rewrite left a repetitive ending. Source: our own code and prompts, no outside repo.

**Gemini baseline for Track B (2 Jan, PRIVATE TEST, totals only):** the same 6 scenarios through today's three questions, frozen V6 and frozen V8.1. Candidates, prompts and production code were not changed. V9 was not started.

*Settings for V6 and V8.1:* `gemini-3.5-flash-lite` only, confirmed by the API on every call, no backup model. Temperature 0, `maxOutputTokens` 6000, `thinkingLevel` medium, `responseMimeType` JSON without a response schema. One scenario per request, the candidate's own system prompt and native input, no profile observations. Largest answer including thinking: 1,074 tokens, so the earlier 1,800 limit would have been enough here. Today's questions: same model, temperature 0.5, 12,000 tokens, medium thinking, with a response schema.

*Differences from the earlier validation:* that one ran GPT-OSS 20B on Groq (temperature 0, 1,800 completion tokens, JSON object, two cases per batch with an extra batch instruction). GPT-OSS 120B was only used in early configs and a separate V7.2 pilot, never pooled.

| | Today's 3 questions | V6 | V8.1 |
|---|---|---|---|
| Question runs | 6 | 18 (6 x 3) | 18 (6 x 3) |
| Raw decision to ask | always asks | 18 of 18 | 2 of 18 |
| Question shown after safeguards | 6 of 6 (3 each) | 15 of 18 | 2 of 18 |
| Shown where essential information was missing (5 scenarios) | 5 of 5 | 12 of 15 | 2 of 15 |
| Shown where it was optional (1 scenario) | 1 of 1 | 3 of 3 | 0 of 3 |
| Model errors, broken JSON or retries in the question step | 0 | 0 | 0 |
| Scripts where the fact check flagged an untrue line | 3 of 6 | 3 of 6 | 6 of 6 |
| Scripts still holding a flagged line at the end | 1 of 6 | 1 of 6 | 6 of 6 |

- **The 1 Jan result is reproduced.** V8.1 asked nothing in run 1 on all 6, and asked on one scenario in runs 2 and 3. Its raw answer was "sufficient" 15 times and "optional" once. The two asks used the `conflict` gate for an open choice, not for a real contradiction. Safeguards blocked nothing, so the cause is the decision, not the guard.
- **V6 has the opposite problem.** It asked every time, also where nothing essential was missing. Some questions presume a feeling or a funny reason.
- **Safeguard defect:** V6's compound-question check blocked a good single question in 3 of 3 runs, because "aur" joined two nouns before "kya". The V7 guard that V8.1 uses has the same pattern, so V9 should test it with "X aur Y" questions in Hinglish.
- **Scripts:** run 1 was used, with the same live writer and a copy of the live fact check (same code and prompts) for all three. Without an answer the writer invents events, and the check then finds too little left and keeps the original. Four of 18 checks were repeated after a per-minute limit. In one V6 script the check also removed a true line, and in another it left only empty lines.
- **Limits:** 6 scenarios, all used before. Answers came from public words, not from the creators. "Essential" is Claude's own label, set after the 1 Jan result was known. The fact check uses the same model family as the writer, and it missed one line that says our own question. This is a baseline, not proof that one system is better. The writer's built-in backup model can't be switched off without changing production, so it stayed on for all three.
- Code: edge function `track-b-baseline` (loads the candidates from commit a1a8faf). Rounds B3, B6, B6b, B8 (questions) and X3, X6, X8 (scripts) in `app_internal.script_eval`. Raw answers stay private. Repos used: none besides GPT's own candidates.
