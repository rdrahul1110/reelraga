# Handover: start here

**Updated:** 29 December 2026, about 4 PM IST. This is the short version; details are in [`PROJECT_CONTEXT.md`](PROJECT_CONTEXT.md).

## Access you need from Rahul
GitHub (this repository), Supabase (`music-trend-radar`) and Lovable (`RiyazAI`). Never ask for keys or passwords in a chat. Rahul also has a full version of these documents with the parts left out of this public repository.

## The app in one minute
1. A creator types their Instagram handle on the homepage.
2. `/picks` asks "Is this your account?", then shows their best Reels, 3 ideas to film next and creators like them.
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

A commit on `main` is live only after Rahul clicks Publish, so check the live site.

## What is next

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
