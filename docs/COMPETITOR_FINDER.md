# Competitor finder: full context for another AI assistant or developer

**Snapshot:** 29 December 2026, about 4 PM IST. **The formula is LOCKED by Rahul (version 15). Change it only when Rahul asks.** Status: **open to visitors** once the app is published; see the last update at the end, which wins over older lines.
**General project context:** `PROJECT_CONTEXT.md`. Where the two differ on this feature, this file is newer.
**This is the public copy: the exact points, limits and thresholds of the formula are left out.** They are in `rivals_rules` in Supabase and in Rahul's full version.
**Also left out:** API keys, test codes, preview keys, private links and the handles of real test accounts. Ask Rahul for the test link.

## 1. What it does

A creator types only their own Instagram handle. Riyaz finds up to 6 creators close to them and shows Reels that did far better than those creators' own usual views. The creator ticks up to 3, and Riyaz makes ideas from their Reels. The target is about 1 minute from handle to result.

## 2. Rahul's decisions (do not reverse without asking)

- The user never has to name a competitor.
- Built on **Bright Data, not Apify**.
- **One fixed formula for every account.** Never write a rule for one account.
- Open to visitors since 29 December, with Rahul's yes.
- Test changes on 2 or 3 accounts, not 8 to 10.
- Rahul's judgement of the matches is the measure, not the AI's.
- Push app code to GitHub; **Rahul clicks Publish in Lovable**. Never publish it yourself.
- Rahul allowed the testing AI key for this finder on the live website (29 December). Other live features must not use it.
- Never contact creators.

## 3. Where everything is

| Part | Place |
|---|---|
| Page | Visitors: `src/routes/picks.tsx`. Test: `src/routes/report.tsx` (needs the test code and preview key; `flow=3` opens the finder alone) |
| Screen | `src/components/explore/CreatorsLikeYou.tsx` in the report, `Competitors.tsx` for the finder alone |
| Types, texts and calls | `src/lib/rivals.ts` |
| Tests | `src/test/rivals.test.ts` |
| Backend | Supabase edge function **`rivals`** (version 12). It is **not in the GitHub repository**; read it in Supabase |
| Formula | `public.config`, key **`rivals_rules`** (locked at `"v": 15`; a copy of the formula is in `rivals_rules_locked`, still with the older 8 and 6 look-ups per round, older ones in `rivals_rules_v14` and `rivals_rules_v12`) |
| Saved-creator query | SQL function `rival_known(kind, handle, followers, n)` |
| Night job | cron `rivals-nightly`, 3:44 AM IST, 2 kinds; `rivals-nightly-extra`, 5:15 AM on 30 and 31 Dec and 1 Jan, 3 kinds |

`rivals_formula` in `config` is the old version 8 and is unused. The functions `rivals-test`, `rivals-test-2`, `rivals-fast-test`, `serp-test` and `ig-usage-test` are old experiments.

**Tables**
- `rival_kinds`: the kinds of creator, their night search phrases, related kinds and last run.
- `rival_pool`: every creator read, with followers, usual views, captions, up to 4 best Reels and `ok` (usable or not).
- `rival_tests`: one row per run. `me` = the creator's page, `topic` = the AI's description, `looked` = everyone rated with points and the reason they were dropped, `picks` = what was shown, `times` = milliseconds since the start, `ig_calls`, `credits`, `error`. **Start here when a result looks wrong.**

## 4. How one search runs

1. **Read the page** through Instagram's official look-up. A page read in the last 7 days is reused. A personal account, or one asked for while look-ups are paused, is read through Bright Data (up to 45 seconds).
2. **Describe the creator.** AI writes kind, subject, what viewers get, who is speaking, format, language, a group from `rival_kinds`, 4 searches and 4 wider searches.
3. **Rate saved creators.** `rival_known` returns up to 20 of the same or a related kind, closest in followers first.
4. **Search for new ones** only if fewer than 4 match. Google results for Instagram come through Bright Data's search. AI drops unlikely accounts from one caption each, then up to 8 are read on Instagram.
5. **Second, wider search** only if there are still fewer than 3 and less than 35 seconds have passed (`second_by`). Up to 6 more are read.
6. **Rank** saved and new creators in one list and show at most 6. Weak matches are never used to fill the list.
7. **Save** every creator read, under what they post themselves.

**Backend calls:** `start` and `get` run the search, `covers` returns small cover pictures. `night` and `meter` are private and need the sync key.

## 5. The locked formula (version 15, 29 December 2026)

The exact numbers are in `public.config`, key `rivals_rules`. In short:

- AI compares five things: what viewers get, the subject, who is speaking, how close the follower counts are, and the language. The first counts most and language least.
- AI only describes and rates, twice, and the average counts. Code does the maths and the ranking.
- A creator is shown only above a minimum score. They must also be Indian, one person or a duo, within a size range, and have a recent Reel that did far better than their usual views and that this creator could make too.
- Weak matches are never used to fill the list.

**To change it (only if Rahul asks):** edit `rivals_rules` and raise `"v"`. No deploy is needed. Without a new `"v"`, answers up to 24 hours old are shown again.

## 6. Limits

- **Instagram look-ups are the bottleneck.** One hourly allowance is shared by all of Riyaz, live visitors included. It runs out on processing time (`total_time` in the `x-app-usage` header), not on the number of calls. The finder stops early to leave room for visitors.
- When Instagram refuses, `ig_rest_until` in `config` pauses new look-ups **everywhere, the live site included**. Avoid heavy testing.
- **Bright Data** has a monthly cap of our own.
- **`busy`** in `rival_tests.error` means the allowance cut the search short.

## 7. What we have learned

| Test | Result |
|---|---|
| Bright Data "related accounts" | None came back in our test |
| Bright Data's slower search | 2 to 6 minutes; replaced by its SERP search at about 2 seconds a page |
| Apify similar accounts | Good at 13K followers, celebrities at 610; dropped by Rahul's decision |
| AI naming competitors from memory | 0 of 6 usable |
| Filling the list up to 6 | Brought in half-matches; removed |

**v12 so far**

| Account type | Result | Rahul's view |
|---|---|---|
| Exam student, study habits | 3 matches in 4 s, saved creators only | Not given yet |
| 9-5 and living-alone vlogs | 5 matches in 4.5 s, saved creators only | Liked the earlier v8 list; v12 not judged |
| Film recommendations | 4 matches in 9 s, saved creators only | Liked the first version; v12 not judged |
| Student comedy, 50K followers | 4 matches in 66 s, full search with both rounds | Not given yet |
| Hindi poetry, 600 followers | 3 matches in 51 s (29 Dec); the best one was saved by the night search | Not given yet |
| Student self-growth, 2K followers | v12: 2 matches in 85 s, both looked non-Indian. v13: 2 Indian student creators in 40 s | Not given yet |
| Student comedy again, v14 | 6 matches in 4.5 s, all from saved creators | 4th and 5th weak |
| Student comedy, v15 (locked) | The other 4 stay, in 4.3 s | Locked on this basis |
| Film recommendations again, v13 | 5 matches in 4.5 s, all from saved creators | Not given yet |

**Faults already fixed**
- Captions cut inside an emoji made the database refuse a whole batch, so nobody from that search was saved. Text is now cut by whole characters, and rows are retried one by one.
- A limit error was stored as "can't be read" for good creators.
- One wrong AI rating could drop a creator as "not one creator". Now both must say so. Confirmed on the film account on 29 December.
- Relatable comedy was sometimes filed under daily vlogs, so saved comedy creators were missed. The descriptions of both kinds in `rival_kinds.means` are now clearer.
- Some AI answers hang for 15 seconds. Another model is now asked after 6 seconds, and the first good answer counts. A search for new creators stops waiting after 9 seconds.

## 8. Open problems

1. **Speed.** Full two-round searches now took 40 and 56 seconds. That is under 1 minute but close to it, and reading a personal account can add up to 45 seconds.
2. **Few saved creators** in most new kinds. The night search covers 3 kinds a night; the first run, on 29 December, covered comedy, poetry and self-growth.
3. **AI judges captions and bios, not the video.** Short or vague captions give weaker matches, and a Reel that does not fit can slip through.
4. **The AI's group can change** between runs of the same account, which changes which saved creators are considered. Clearer descriptions fixed the comedy case; watch for others.
5. **Hourly allowance** is too small for a public launch.

## 9. Waiting for Rahul

- Which of the latest matches feel right for the exam student.
- Whether to move Riyaz's own refresh of saved creators to the night, to free look-ups by day.
- When visitors may see the finder.

## 10. Before you change anything

1. Read the run in `rival_tests` first: `looked` shows every creator's points and why they were dropped.
2. Prefer a change in `rivals_rules` over a code change.
3. Check the meter before a full search.
4. Re-test on 2 or 3 accounts, including one the change was not made for.
5. Update this file, including the version number and the date.

## Update, 29 December 2026: "Creators like you" in the report (PRIVATE TEST)

- The report's test page now shows "Creators like you" right after the 3 ideas (code: `src/components/explore/CreatorsLikeYou.tsx`, `likeView()` in `src/lib/rivals.ts`). Visitors' `/picks` is unchanged; there the `like` switch of `CreatorReport` is off.
- Edge function `rivals` v11: `start` takes `saved: true`. It then checks only creators we already know and never searches. The reason `more` means fewer than 4 matched, so the page offers the full search on a tap. A `more` answer never counts as a finished full search.
- `rivals` first reuses a page read by itself in the last 7 days, then the page the report read (SQL `rival_report_page`, server only), and only then asks Instagram.
- The formula (v15) did not change.
- It starts when the ideas are ready, not while they are made, because both use the same test AI key. With its own key it can start earlier.
- To go back to v10: remove `saved` from `run()` and from the start action, and remove the `rival_report_page` step.

## Update, 29 December 2026, afternoon: open to visitors

- Rahul asked for "Creators like you" on the live website and allowed the testing AI key for it. It shows on `/picks` after the 3 ideas once the app is published.
- **Switch off at once:** set `rivals_live` to false in `public.config`. No Publish needed; the report then asks for a name, as before.
- `rivals` v12: visitors send no code. It only accepts accounts Riyaz has looked up itself, and a job can only be read together with its handle.
- For visitors, saved creators are checked while the 3 ideas are being made. The ideas use a different AI key, so they don't slow each other down.
- Getting ideas from ticked creators still runs in `first-look`, on the live AI key and with its own daily limit.
- **Limits** (`public.config`): `slot_rivals_live_*` (checks of saved creators), `slot_rivals_search_*` and `rivals_search_per_hour` (full searches), `bright_finder_day_max` and `bright_finder_month_max` (credits). The test page keeps its own limits.
- **Fewer look-ups per search:** 4 new creators per round instead of 8 (`reads_first`, `reads_second`), and at most 9 credits per round instead of 17. The formula did not change.
- **Saved creators are read again only at night** (`ig_fetch_hours`, India time), so look-ups by day are for visitors. Remove that row to read all day.
- Night search: 2 kinds a night, plus 3 extra a night until the year ends.
- Visitors' searches are deleted after 30 days (`rivals-forget`).
- Bright Data credits, not AI, are the first limit when many people run a full search.
