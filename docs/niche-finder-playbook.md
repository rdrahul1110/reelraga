# Niche finder — playbook and learnings

The niche finder takes a creator's Instagram handle and returns 5–10 Reels from creators like them that went viral *for their size*, as recipes to copy.
This file records what each test taught us, so every new batch of creators starts from the process that worked best.
Update it after every test run.

## The current process (v1.4, 22 Dec 2026)

| Step | What happens | Apify cost |
|---|---|---|
| 1. Read the creator | Profile (followers, bio) + their last 12 Reels **with view counts** (reel scraper). Usual views = median of Reels older than 3 days. | ~$0.035 |
| 2. Fingerprint | Flash-Lite labels each Reel with a topic **number** from 2–4 topics it defines, plus format and language. Topic shares are weighted to recent Reels. A **separate cover-only question** checks the topics (agreement score). | Gemini only |
| 3. Choose | If the top topic is under 60%, the creator picks which topic to grow (one tap). | — |
| 4. Search | Phrases are written **after** step 2, from the chosen topic + format. Indian cue word only if the creator looks Indian. + the creator's own top hashtag on that topic. **40 results total**, however many phrases. | ~$0.10 |
| 5. Look-alikes | Read 12 profiles (followers). | ~$0.03 |
| 6. Look-alike Reels | Fill **all 6 slots**: creators near the creator's size first, then the next-smallest. Read 6 Reels each **with views** → each creator's usual. | ~$0.095 |
| 7. Viral test | Usual known (3+ Reels): must get **≥1.5x their usual**. Unknown: views ≥ followers. Breakout = **≥3x their usual** (or ≥5x followers if usual unknown). Fresh = last 60 days. | — |
| 8. Proven recipes | Older than 60 days (up to 2 years): only a small creator's huge hit (**≥20x their followers**), shown in its own "Proven recipe (older)" label. | — |
| 9. Fit check | Flash-Lite scores topic, format, language, region and overall fit 0–10 from cover + caption. Must be ≥6 (region ≥6 for Indian creators). | Gemini only |
| 10. Rank | final = viral × fit/10 × size_fit × freshness, max 2 per creator, fresh first then proven. | — |

**Total: about $0.26 per search.** Every number above is a setting in the database (`config.niche_finder_v1`), not in code.

## Rules learned (keep these)

1. **Never trust the profile scraper for views.** Its `latestPosts` has 0 views. Always use the reel scraper when views matter. *(aditiquea, v1)*
2. **Write search phrases after the maths has picked the topic.** When the AI wrote phrases straight away, it drifted to a minor topic ("desi lifestyle vlogs" for a life-lessons creator). *(abhinav run 1)*
3. **Only add "desi / indian / hindi" when the creator looks Indian.** For Indian creators it removes US/Korean/Spanish results; for others it pulls in the wrong audience. *(aditiquea v1, abhinav run 1)*
4. **Keyword search returns the most popular Reels, so mostly big accounts.** Expect 70–90% of look-alikes to be far bigger than a small creator. That is why the look-alike step has to fill slots and judge every creator against *their own* usual. *(abhinav runs 1–3)*
5. **Never mark "Breakout" from reach alone when we know their usual.** A 312k Reel at 0.7x the creator's usual is not a breakout. *(aditiquea v1.1)*
6. **A cover check asked in the same question as the topic is fake.** The AI copies its own answer (100% agreement). Ask it separately with only the images. *(aditiquea v1.1)*
7. **Read Apify costs a few seconds after a run ends.** Read immediately, it under-counts (we logged $0.15 for a $0.26 run). *(aditiquea v1.1)*
8. **Small creators' big hits are often old.** @maanask.singh (4.5k followers) had a 26M-view Reel 457 days old. Keep them as "proven recipes", clearly labelled, not mixed with fresh ones. *(abhinav run 2)*
9. **Gemini can be busy for minutes.** A busy answer must make the step wait and retry, not fail the search. Free key first, paid key on retry. *(abhinav run 3)*
11. **Instagram's "Suggested for you" list is the best source of same-size look-alikes** (20 of 20 near Aditi's size vs 4 of 5 from keyword search). The Apify profile reader never returns it (always empty); a separate actor is needed (`memo23~instagram-similar-profiles-scraper`, ~$0.06 for 20 on the free plan). *(aditiquea v2.0)*
12. **Choose which look-alikes to read by topic, not only size.** Size-only choice gave Reel slots to a meme page and a student council. *(aditiquea v2.0)*
10. **pg_net (the database's web-request service) can freeze** on one stuck request. `select net.worker_restart();` fixes it. *(22 Dec)*

## Test log

| Run | Creator | Followers | Main topic | Found → judged → viral → fit → shown | Cost | What it taught us |
|---|---|---|---|---|---|---|
| v0 | aditiquea | 4.2k | — | Bangalore scenic pages from big accounts | $0.05 | Place names and generic tags in search = useless results |
| v1 | aditiquea | 4.2k | college & lifestyle vlogs | 40 → 12 → 1 → 0 → 0 | $0.17 | Look-alikes had no view counts (rule 1) |
| v1.1 | aditiquea | 4.2k | college & lifestyle vlogs | 40 → 48 → 8 → 7 → **7** | $0.26 | Reading look-alike Reels with views works; labels and cover check needed fixing (rules 5–7) |
| v1.2 | abhinav_mandikal | 2.0k | life lessons | 38 → 14 → 0 → 0 → 0 | $0.17 | Phrases drifted to a minor topic; all look-alikes huge (rules 2–4) |
| v1.3 | abhinav_mandikal | 2.0k | life lessons | 35 → 24 → 0 → 0 → 0 | $0.19 | Right kind of creator found, but only 2 near his size; slots not filled; small creators' hits were old (rule 8) |
| v1.4 | abhinav_mandikal | 2.0k | life lessons (86%) | 39 → 47 → 1 + 1 proven → 1 → **1** | $0.26 | All 6 slots filled; still thin because 5 of 6 look-alikes were big pages with few recent hits |
| v2.0 | aditiquea | 4.2k | college & lifestyle vlogs (67%) | similar 20 + keyword 39 + reels search 20 → 77 judged → 5 viral + 8 proven → 6 → **6** (2 fresh, 4 proven) | $0.50 | Instagram's "Suggested for you" gave 20 creators, **all 20 near her size** (keyword search: 4 of 5; reels search: 2 of 2 creators). Look-alikes were picked by size only, so meme/college-council pages got Reel slots. Reels search added little ($0.05, one off-format meme) |

## Open problems / next ideas

- **Finding small creators in a niche is the hard part.** Keyword search favours big pages. Ideas to test: search phrases with series words from the creator's captions ("episode", "day 1"); a second search page of results; using creators the look-alikes collaborate with.
- **The fit check is strict on format.** For abhinav it dropped a 26M-view life-lesson Reel because it was a cartoon. Consider scoring format separately so a great topic match can still be shown with a "different format" note.
- **Fingerprints vary between runs** (abhinav: 50% then 86% life lessons) because the AI defines the topics fresh each time. Consider saving the creator's topics after the first run.
