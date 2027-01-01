# Handover: start here

**Updated:** 30 December 2026. This is the short version; details are in [`PROJECT_CONTEXT.md`](PROJECT_CONTEXT.md).

## Access you need from Rahul
GitHub (this repository), Supabase (`music-trend-radar`) and Lovable (`RiyazAI`). Never ask for keys or passwords in a chat. Rahul also has a full version of these documents with the parts left out of this public repository.

## The app in one minute
1. A creator types their Instagram handle on the homepage.
2. `/picks` asks "Is this your account?", then shows one recommended Reel to film next (the other ideas folded below it), their numbers behind "Your numbers", and creators like them.
3. They pick an idea, answer one question and get a script and a shot list.
4. Someone who doesn't post Reels yet goes to `/browse`, with Reels from five niches: fitness, fashion, GRWM, singing and guitar.

## Finished on 28 and 29 December

| Work | Commits |
|---|---|
| 10 UX fixes: honest follower numbers, separate drafts, Undo and more | `2dae83c` |
| Homepage redesign | `02e661a` to `82d129b` |
| No bottom tabs on "Is this your account?" | `bd45bdf` |
| One main button style, one progress bar, no tabs while writing | `778f6ee` |
| One "Why it worked" page for all niches | `f3ce190`, `a6368c8` |
| Homepage Shot list with a real Reel | `472ce9f`, `c36c0cf` |
| The app's shot list without the cartoon | `41b76ed` |
| "Creators like you", first on the test page, then for visitors on `/picks` | `5aa4fbd`, `3908ad6` |
| "Film this next.": one recommended Reel in the report | `15fc942` |

A commit on `main` is live only after Rahul clicks Publish, so check the live site.

## "Film this next." (29 Dec, on GitHub, not published)
Rahul approved the design (mockup v2) and this build. It changes only how the finished report on `/picks` and `/report` looks.

- **What shows:** a short line on top (handle, usual views, "Your numbers"), the title "Film this next.", one pink card "Recommended for you" with the first line, "Why this one?" and **Make this Reel →**, then "How to film it". The other ideas are behind "See N other ideas", each a smaller card. "Creators like you" and everything after it are as before.
- **Which idea is recommended:** the first "Repeat your best idea" card, else the first card, in the order the report gives them. No new AI call and no reranking. Ideas without a first line are left out; with one idea there is no "other ideas" button.
- **The button is the old one:** "Make this Reel" runs `navigate({ to: "/script/new", search: startScriptWith(scriptTip(x), about ?? "general") })` with the idea on screen, also after "Another idea" and on the other cards. No new page, sheet, question or server call. The script questions and writer are untouched.
- **Evidence is only what the report names:** the idea's own Reel and the Reels its filming steps copy, with their real links and views, and "N× your usual views" when both numbers exist ("About" or "Below your usual views" otherwise). A repeat card without a named Reel shows its view numbers as text. View numbers are never turned into links.
- **Known limit, covers:** the report has no cover pictures for its Reels. The small cover shows only when the best Reel from the handle look-up has exactly the same link as one of the idea's Reels; otherwise there is no picture. The loading covers are not used, because they carry no link.
- **Still there:** the full numbers (open "Your numbers"), the fact to check, "Like in your … Reel" links, the song reason, loading, errors, the no-ideas card, the older report as fallback and the test page.
- **Code:** `src/components/explore/FilmNext.tsx` (cards), `CreatorReport.tsx` (summary line), `src/lib/report.ts` (`recommendedFirst`, `ideaEvidence`, `vsUsual`, `evidenceCover`, `stepsTag`), tests in `src/test/filmNext.test.tsx`.
- **Tested:** `bun run test` 174 of 174, `bun run build` passes, type errors unchanged (53 old ones, none in these files). Browser at 360, 390 and 1280 px with made-up report data only: `functions/v1` and `log_page_event` were answered locally. Not yet seen with a real account's report.

## Recommended Reel — direct GitHub refinement (29 Dec)

After the initial implementation landed, the approved mockup was aligned more closely: a soft-pink hero with the opening line and matched reference cover, separate white proof area, prominent real comparison, bordered evidence rows and the collapsed alternatives control. The CTA, backend, original script flow and report contracts remain unchanged. The selected idea and disclosure state reset when the handle changes. Invalid reference links and overflowing view ratios are omitted. The Gemini analysis remains in `docs/GEMINI_ANALYSIS.md`. Focused evidence/selection tests checked directly with Node; the prior full build and browser checks documented above predate this refinement, so rerun them in the full project before publishing.

## Script quality and adaptive intake — proposed next work (30 Dec)

See [Script Engine V2 research and execution handover](SCRIPT_ENGINE_V2_HANDOVER.md) for the phased plan, research references, and adaptive questionnaire. Preserve existing script evaluations and response contracts. No production changes from this research. Guided Shooting was implemented earlier; see [Guided Shooting](GUIDED_SHOOTING.md).

## What is next

### Twist failure recovery (30 Dec, frontend only, not published)

The recorded `script-flow` response returned HTTP 503 with “Couldn't find a good twist. Write your own, or skip this step.” The client previously stayed on the thought screen, where neither choice was available. It now opens the existing twist screen for an AI/no-suggestions result, shows the message and exposes **Try again**, **Write my own** and **Skip**. The thought, song and question answers remain saved. Safety refusals and usage limits do not advance the screen. The shared async action now clears its busy state even if a request unexpectedly throws.

The script questions, model calls, writer and first-line request are unchanged; Skip still sends a null twist. No Supabase function was changed or called live during testing. The function's internal reason for rejecting the twist is unverified: its deployed source and logs are not connected here, so the server may still return 503. Tests cover recovery, refusal/limit handling, rejected requests and the existing Skip handoff. The full suite and production build pass; the browser reproduces the 503 locally at 390 and 1280 px and checks custom entry and Skip, with all Supabase calls (including events) intercepted.

| Item | State |
|---|---|
| **"Creators like you"** | Open to visitors once published. Watch the quality of matches and the credits. To switch it off at once, set `rivals_live` to false in `public.config` |
| **Scripts** | The final exam failed (5 of 10, 8 needed) because of the part after the first line. A new writer for that part is in a private test; Rahul gives a blind file to ChatGPT and Gemini. If they prefer it, run a new exam with about 10 new ideas and real answers. The live writer is unchanged |
| **Nightly music job** | Fixed on 29 Dec. Check the first real run, 30 Dec at 4:43 AM IST |
| **Login** | Later. Save on the idea cards and a "See my results" link on the homepage come with it |
| **My Reels, filming one shot at a time, three tabs** | Later. Start only when Rahul says so |
| **Clearer error screens in the report** | On hold by Rahul |

## How to ship a change
1. Start from the newest `main`. Lovable and other agents push here too.
2. For a visible change, show Rahul a picture first.
3. Build it, then run `bun run test` and `bun run build`. Check phone sizes (360 and 390 px) and a computer.
4. Run `git checkout src/routeTree.gen.ts`, because a build changes that file. Stage files by name.
5. Push to `main` only after Rahul says yes. Never force-push.
6. Tell Rahul to click **Publish** in Lovable. Never publish it yourself.
7. **Update the documents in the same push** (Rahul's rule): this file, plus the matching part of `PROJECT_CONTEXT.md` or `COMPETITOR_FINDER.md`. Do it for database and server changes too, because nothing else in this repository shows them.

**Going back:** `git revert` the commit, push, and Rahul publishes. To bring back the older report at once, set `report_live` to false in Supabase `public.config`.

## Working next to another agent
- Two AI agents work on this project. Fetch `main` before you start and again before you push, and keep the other agent's changes.
- Before a larger change, read the log below. After it, add a line.
- Changes in Supabase leave no trace here, so always write them down.

## Change log (newest first)

| Date | Change | Where |
|---|---|---|
| 2 Jan, night | Private fix for scripts that say our own question aloud: a separate question check next to the fact check. Found in 13 of 13 test scripts that had one, no good line mistaken. Rahul said yes: now in the live function `script-check`. Users get it when Rahul publishes the fact check in Lovable | Section 9 of `PROJECT_CONTEXT.md` and `SCRIPT_ENGINE_V2_HANDOVER.md`; Supabase: functions `script-check` version 2 and `script-check-test` version 7, config `script_check`, `app_internal.script_eval` rounds P14, Q0 to Q6 |
| 2 Jan, night | Gemini baseline for Track B before V9: V8.1 asked in 2 of 18 runs, V6 in 18 of 18 (3 blocked by a safeguard defect). Gemini 3.5 Flash Lite is now Track B's main development and test model (Rahul). No production changes | Section 9 of `PROJECT_CONTEXT.md` and `SCRIPT_ENGINE_V2_HANDOVER.md`; Supabase: function `track-b-baseline` |
| 1 Jan, evening | Today's questions compared with Track B V8.1 + fact check on 6 creators. Track B asks nothing on the app's own AI model, so it isn't ready. No production changes | Section 9 of `PROJECT_CONTEXT.md`; Supabase: function `track-b-test`, `app_internal.script_eval` rounds CC, CA, CB, CG |
| 31 Dec, night | Fact check added after the live script writer (Rahul said yes). The server part is running; the app part is on GitHub and **waits for Rahul to click Publish**. Track B is not released | `src/lib/scriptFlow.ts`, `src/test/factCheck.test.ts`; Supabase: function `script-check`, config `script_check` (switch) and `slot_flowcheck_*`; section 9 of `PROJECT_CONTEXT.md` |
| 31 Dec, night | The fact check won the blind test on new stories (12 of 14 verdicts). Private copy with a time limit built and tested. Waiting for Rahul's yes before it goes live. No production changes | Section 9 of `PROJECT_CONTEXT.md`; Supabase: function `script-check-test`, `app_internal.script_eval` rounds C1, C2 |
| 31 Dec, night | Fact check tested on 10 new public stories, blind file waiting for ChatGPT and Gemini. No production changes | Section 9 of `PROJECT_CONTEXT.md`; Supabase: `app_internal.script_eval` rounds N1, NF, NW (n 61 to 70) and F3 |
| 31 Dec, evening | Final test: the private story plan writer did not beat the live one (9 against 11). New private test: a fact check after the live writer. No production changes | Section 9 of `PROJECT_CONTEXT.md`; Supabase: function `line-fix-test`, `app_internal.script_eval` rounds P10, F1, F2 |
| 31 Dec, 3 PM | Final test without real users: 10 true public stories, live writer against private writer P9, blind file waiting for ChatGPT and Gemini. No production changes | Section 9 of `PROJECT_CONTEXT.md`; Supabase: `app_internal.script_eval` rounds N1 (stories), NF (first lines), NW (live), T5 (private) |
| 31 Dec, 2 PM | Track A fix round: 4 of 10 scripts better, 5 similar, 1 worse (Claude's own reading, used ideas). Prompts P9 are frozen until a test on new ideas. No production changes | Section 9 of `PROJECT_CONTEXT.md`; Supabase: `app_internal.script_eval` rounds P9 and T4 |
| 31 Dec | Blind result for Track A from ChatGPT and Gemini: no clear winner between the live writer and the two private ones; the private ones add fewer untrue details. One fix round is next, then new ideas with real answers. No production changes | Section 9 of `PROJECT_CONTEXT.md`; Supabase: `app_internal.script_eval` rounds P8 and T3 |
| 30 Dec | Track A private test: a story plan before writing. No clear gain on 10 used exam ideas (Claude's own reading); blind score pending. Live `script-flow` unchanged | Supabase: new functions `story-plan-test`, `story-judge-test`, helper `app_internal.story_plan_tick`; `app_internal.script_eval` rounds P7, T1, T2, B1. Section 9 of `PROJECT_CONTEXT.md` |
| 30 Dec | Track B question quality evaluation: V5 candidate, 24 tests pass; language fidelity remains open, no production changes | `SCRIPT_ENGINE_V2_HANDOVER.md`, `experiment/adaptive-intake` quality report |
| 30 Dec | Adaptive intake Track B isolated experiment and 18 passing local tests; model validation pending, no production changes | `SCRIPT_ENGINE_V2_HANDOVER.md`, branch `experiment/adaptive-intake` |
| 30 Dec | Script quality research and adaptive intake proposal documented; no production change | `SCRIPT_ENGINE_V2_HANDOVER.md` |
| 30 Dec | Recover from a failed twist suggestion using the existing write/skip controls; preserve inputs and release busy state after exceptions. Frontend only; live `script-flow` not changed. Tests and build pass; offline browser at 390/1280 px | `ScriptFlow.tsx`, `scriptRecovery.test.tsx`, both handover/context documents |
| 29 Dec | Direct GitHub refinement of approved recommended Reel UI, evidence safeguards, tests; no backend or downstream changes | `FilmNext.tsx`, `CreatorReport.tsx`, `report.ts`, `filmNext.test.tsx` |
| 29 Dec, 6:30 PM | "Film this next.": one recommended Reel, other ideas folded, numbers behind "Your numbers". Frontend only, nothing changed in Supabase. `GEMINI_ANALYSIS.md` moved from the top folder into `docs/` | App `15fc942`; docs in the next commit |
| 29 Dec, 3:45 PM | "Creators like you" for visitors, with its own limits and the switch `rivals_live` | App `3908ad6`; Supabase: function `rivals` v12, migration `creators_like_you_live` |
| 29 Dec, 3:35 PM | Saved creators are read again only from 11 PM to 8 AM IST | Supabase: `ig_fetch_tick`, `ig_fetch_hours` |
| 29 Dec, 1:35 to 2 PM | Private test of a new writer for the script after the first line. The live `script-flow` is unchanged | Supabase: new function `script-rest-test`; prompts and results in `app_internal.script_eval` (rounds P6 and S3) |
| 29 Dec, 1:35 PM | "Creators like you" on the test page | App `5aa4fbd`; Supabase: `rivals` v11, `rival_report_page` |
| 29 Dec, 10:40 AM | Nightly music job: three functions got a 120 s limit; insights and shoot plans refreshed by hand | Supabase: `build_reel_insights`, `build_shoot_plans`, `generate_demand_seeds` |

## Easy mistakes
- **Database and server functions are live the moment you deploy them.** Publish does not protect visitors there. Read the live version first and save a copy.
- **Tests share limits with visitors.** Instagram look-ups and free AI requests are limited. In browser tests, block `log_page_event` and `functions/v1`.
- **The competitor formula, script questions and script writing stay as they are** unless Rahul asks.
- **The AI key kept for testing** is also used by "Creators like you" on the live website. Rahul allowed only that; no other live feature may use it.
- **This repository is public.** Never add keys, private links, test codes, emails or the names of testers.
- `tsc` shows many old route type errors. Compare before and after your change.

The rest of Rahul's rules are in [section 13 of the project context](PROJECT_CONTEXT.md#13-relevant-instructions-and-constraints).
