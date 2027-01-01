# PROJECT_CONTEXT: Riyaz.ai

**Snapshot date:** 29 December 2026 (about 6:30 PM IST). Row counts and most switch values were last read on 28 December.
**Owner:** Rahul (product owner; not a full-time developer, prefers plain-language explanations)
**Purpose:** everything another AI assistant needs to understand this project and continue it.

## How to read this file

| Label | Meaning |
|---|---|
| **LIVE** | Real visitors can use it today |
| **LIVE, LIMITED** | Works, but only for some accounts, niches or Reels |
| **PRIVATE TEST** | Built, reachable only with a private link or an internal key |
| **BACKGROUND** | Runs on the server; users only see its results |
| **PARTLY BUILT** | Some pieces exist, the feature is not complete |
| **ON GITHUB** | Pushed to `main`; live once Rahul has clicked Publish in Lovable, so check the live site |
| **PLANNED** | Discussed or agreed, not built |
| **IDEA** | Only suggested; no decision from Rahul |
| **REJECTED / PARKED** | Tried or considered, then dropped or put on hold |

**This is the public copy.** Security notes, exact limits, visitor numbers and the exact competitor formula are left out, because anyone can read this repository. Rahul has the full version and can share it.

**Also left out:** passwords, API keys, tokens, the preview key, test-page codes, private links made for creators, internal key values, server addresses, email addresses and testers' names or handles. Where one is needed, this file says what it is called and where it is kept. Ask Rahul for access.

**Trust order when sources disagree:** live database and deployed functions, then the GitHub `main` branch, then this file, then older chats. Numbers move daily; those marked "28 Dec" were read from the live database that day. Known gaps in this file are listed at the end.

## Contents

1. [Product vision and problem statement](#1-product-vision-and-problem-statement)
2. [Target users and personas](#2-target-users-and-personas)
3. [Complete feature inventory](#3-complete-feature-inventory)
4. [User journeys and workflows](#4-user-journeys-and-workflows)
5. [Technical architecture and tech stack](#5-technical-architecture-and-tech-stack)
6. [Database structure and integrations](#6-database-structure-and-integrations)
7. [Design system and frontend structure](#7-design-system-and-frontend-structure)
8. [Important product decisions and their reasoning](#8-important-product-decisions-and-their-reasoning)
9. [Previous experiments and iterations](#9-previous-experiments-and-iterations)
10. [Known bugs and unresolved issues](#10-known-bugs-and-unresolved-issues)
11. [Current development status](#11-current-development-status)
12. [Upcoming roadmap and priorities](#12-upcoming-roadmap-and-priorities)
13. [Relevant instructions and constraints](#13-relevant-instructions-and-constraints)
14. [Important conversations and conclusions](#14-important-conversations-and-conclusions)
15. [Approaches we rejected and why](#15-approaches-we-rejected-and-why)
16. [Appendix: glossary, first steps and gaps](#16-appendix-glossary-first-steps-and-gaps)

---

# 1. Product vision and problem statement

## One line
**Riyaz.ai tells Instagram creators what to film next, based on what already works on their own page and in their niche, and then helps them script, shoot and check it.**

Current homepage promise: **"Know what to film next."** with "3 Reel ideas, made from what already works on your own Instagram."

## The problem
- Small creators don't know **what to post next**. They scroll for hours, save Reels and still guess.
- They see that a Reel went viral but not **why**, or what they could copy without copying the content.
- "Viral" lists are misleading. A big account's Reel gets big views anyway. A useful example is one that **beat that creator's own usual views or follower count**, ideally from someone of similar size.
- Going from "nice Reel" to a finished video is a second gap: the idea, first line, script, shots, song and editing.
- Normal analytics show numbers, not the next action. Early creators find charts too complicated.

## The solution loop
1. **Find** Reels that broke out for their creator's size.
2. **Understand** why each one worked, with evidence from the video itself.
3. **Decide** what to film, from the creator's own best Reels first.
4. **Make** it: first line, script in the creator's own language, shot list, practice, song.
5. **Check** the result after posting and feed it into the next idea. (This last step is only partly built.)

## Product principles
- **Specific beats generic.** Every advice line should quote a real Reel, with real views.
- **Never invent facts** about the creator or about results. Honest empty states are better than filler.
- **Value before sign-up.** No login or password is needed for the main flow.
- **Simple words, little text.** Two numbers and one sentence beat a chart.
- **Never promise virality.** "No tool can promise that" is part of the homepage FAQ.
- **One fixed formula for every account.** If an account fails, fix the rule for everyone.

## Names
| Name | When |
|---|---|
| SwarPulse | First concept, early December 2026 |
| ReelRaga | First app version; the GitHub repository is still called `reelraga` |
| **Riyaz / Riyaz.ai** | On the coming-soon page from 8 December, in the app since 18 December |
| Music Trend Radar | Name of the Supabase project (`music-trend-radar`) |
| RiyazAI | Name of the Lovable project |

"Riyaz" is the word for a musician's regular practice. The product began as a tool for Hindi singing covers.

## Business model
- **LIVE:** early access is free.
- **PLANNED:** a paid plan with extra features "later" (stated in the homepage FAQ). No price, plan limits or payment system has been decided or built.

---

# 2. Target users and personas

**Main market:** small and growing Instagram Reels creators in India, who speak Hindi, Hinglish or English and mostly film on a phone.

**Niches the app studies (LIVE):** fitness and self-improvement, fashion, GRWM (get ready with me), singing, guitar.
**Any other niche (LIVE, LIMITED):** the handle report works from the creator's own Reels. There is no feed of studied Reels for poetry, comedy, food, travel and so on.

These personas are working summaries from the product work and two creator interviews (19 and 20 December). They are not a formal research segmentation.

| Persona | Situation | Main need | Best features today |
|---|---|---|---|
| **The motivation / fitness creator** | Has a message, films gym clips with text or voiceover | Strong true statements, scripts, not repeating themselves | Handle report, script flow, Quick/Deep watch |
| **The bedroom singer or guitarist** | Covers known songs on a phone | Which song, which part, how to open | Songs, best part to sing, hooks, shot plan |
| **The fashion / GRWM creator** | Shows outfits or getting ready | A story or twist that makes the look worth watching | Fashion/GRWM feeds, three-part reasons, script flow |
| **The creator from an unstudied niche** | Poetry, lifestyle, food, comedy | Ideas although there is no matching library | Own-Reels report, name a creator, "Creators like you" |
| **The beginner** | Has never posted a Reel | See what works before sharing anything | "I don't post Reels yet" to the mixed feed |
| **The connected creator** | Has a Creator/Business account and wants private numbers | Skip rate, saves, shares, what to fix | Connect Instagram (testers only) |

## What the two interviews taught us
(Paraphrased; personal details removed.)
- **Editing is the biggest pain**, more than having ideas.
- Creators already use AI to turn their own notes into scripts, so the script must keep their voice and facts.
- They repeat a small number of formats and make more of what worked.
- They download reference videos while planning.
- Deep analytics feel too early for a small creator.

Limit: two people, both close to one type of content. Treat this as direction, not proof.

---

# 3. Complete feature inventory

## 3.1 Homepage and entry

| Feature | Status | Notes |
|---|---|---|
| New homepage, "Know what to film next." | **LIVE** since 28 Dec, redesigned 29 Dec | Moving wall of real Reels that fills the screen height, six numbered self-playing sections (01 Ideas, 02 Script, 03 Shot list, 04 Result, 05 Breakdown, 06 Discover), five FAQs |
| Handle box, "Get my ideas" | **LIVE** | The only main action. Two boxes: at the top and near the end. "We only read your public profile and Reels." |
| "I don't post Reels yet" | **LIVE** | Opens `/browse` at once, without a question |
| Mixed feed of all five niches (`/browse`) | **LIVE** | Up to 40 Reels per niche; 142 in total on 28 Dec |
| Shared niche bar on `/browse`, `/style`, `/feed` | **LIVE** | All, plus the five niches |
| "Posted your first Reel? Add your handle" card | **LIVE** | In all three feeds |
| Old start screen `/start` (niche, size, goal) and "teach us your taste" `/explore` | **LIVE**, no longer the main path | `/explore` is now reached only from `/picks` |
| Waitlist sign-up | **REMOVED from the page** 23 Dec | Tables, functions and code still exist |
| Asking "Whose Reels do you love?" during the one-minute wait | **PLANNED**, not built | Was in the first homepage proposal |

Homepage headlines in page order: "Your best Reel already knows your next one.", "One line in. Full script out.", "Your phone is the whole film crew.", "Flop, hit or breakout? Now you'll know.", "Know exactly why it blew up.", "Catch it before everyone copies it."

## 3.2 Handle report (the core feature, `/picks`)

| Feature | Status | Notes |
|---|---|---|
| Look up a public handle and ask "Is this your account?" | **LIVE** | Official Instagram read first; personal accounts are read a slower way (about a minute). No bottom tabs on this step since 29 Dec |
| Best 3 Reels next to usual ones, and views lately (up, down, steady) | **LIVE** | Usually within seconds |
| **"Film these 3 next"** cards | **LIVE** since 27 Dec | Up to 3: Repeat your best idea; Your hidden winner / Your second idea; Make a weaker Reel better |
| On each card: exact line, one-line proof, Write my script, Another idea | **LIVE** | "How to film it" and the song reason are folded |
| **"Film this next."**: the same cards shown as one recommended Reel, the others behind "See N other ideas", the numbers behind "Your numbers" | **ON GITHUB** 29 Dec (`15fc942`) | Replaces the list of 3 cards once published. Recommended = first "Repeat your best idea" card, else the first; no new AI call. The button is now called **Make this Reel** and does exactly what "Write my script" did. "Why this one?" lists only Reels the report names, with real links, views and "N× your usual views". The cover shows only when the best Reel from the handle look-up has exactly the same link; the report itself has no covers. Code: `FilmNext.tsx`, `src/lib/report.ts`, `src/test/filmNext.test.tsx` |
| Filming steps linked to a real moment ("Like in your 1.2M-view Reel, at 5 seconds") | **LIVE** | Shown only when that moment is in the notes |
| Ideas in the creator's own language mix | **LIVE** | If 30% or more of their Reels are not in English, lines follow their mix |
| Changing loading screen with facts and their own covers | **LIVE** | Covers are not clickable |
| Matching saved Reels from other creators | **LIVE, LIMITED** | Only when the creator's niche is one we study |
| "Whose Reels do you wish you had made?" (name up to 3 creators) | **LIVE** | Replaced by "Creators like you" in the new report, where "Add someone else" still opens it. Still the question in the older report, and when `rivals_live` is false |
| Older report (FirstLook / OwnReels) | **LIVE as fallback** | Used when the new report is full, switched off or the account has too few Reels |
| "Creators like you": competitors found from the handle, right after the 3 ideas | **ON GITHUB** 29 Dec | Tick up to 3 and get ideas from them. Switch: `rivals_live` in `public.config` |
| Showing each idea as soon as it is ready | **IDEA** | Not built |
| Checking back after posting, for handle-only users | **PLANNED** | Suggested as the reason to sign up |

**Recommended Reel refinement (direct GitHub, 29 Dec):** the pink hero and separate proof area match the approved visual direction; the reference thumbnail appears only for a true URL match, the most directly available above-usual evidence is emphasized, and alternatives remain collapsed. The existing script handoff, questions, writer, and RPC contracts are unchanged. Invalid web links and nonfinite ratios are excluded. The previous full build/browser checks predate this refinement; focused selection/evidence tests were checked directly, and the full suite/preview should be validated before publishing.

## 3.3 Reel discovery and explanations

| Feature | Status | Notes |
|---|---|---|
| Music feed (`/feed`) | **LIVE** | Singing and guitar; by genre and style, creator size, phone or mic |
| Fashion, GRWM, fitness feeds (`/style`) | **LIVE** | About 80 to 150 Reels per niche depending on the list |
| Full-screen Reels mode, quick view, Instagram's official player | **LIVE** | Licensed songs may only play on Instagram itself |
| Breakout badge and views compared with followers/usual | **LIVE** | Breakout is 5 times the followers in views |
| Reel age badge | **LIVE** since 28 Dec | Pink for the first 7 days, dark afterwards. Not on saved Reels or the songs page; the homepage wall shows it too |
| **Quick watch** (short AI analysis of the actual video) | **LIVE, LIMITED** | Called `medium_watch` / `medium-plus` in the backend |
| **Deep watch** (second-by-second, with speech) | **LIVE, LIMITED** | 44 finished on 28 Dec |
| "What you can take" cards: idea, first line, steps, look, sound | **LIVE, LIMITED** | Only for Reels that were analysed |
| "Comment X to get Y" detector | **LIVE** | Explains when comments are driven by a giveaway |
| One "Why it worked" page for all five niches | **ON GITHUB** 29 Dec | Same order everywhere: video, how it did, what you can take, breakdown on a tap, main button |
| Hashtags with Copy all | **LIVE** | |
| Reactions (love, not my style, and so on) | **LIVE** | Also hides or re-ranks Reels on that device |
| Save a Reel, first line or idea without login | **LIVE** | Kept in `saved_items`, designed so a later login can claim them |

Saved analyses by niche (28 Dec update): Quick watch 81 fitness, 26 GRWM, 20 fashion, 1 music. Deep watch 24 fitness, 5 GRWM, 11 fashion, 4 music. 15 Reels had both.

## 3.4 Creators

| Feature | Status |
|---|---|
| "Creators worth learning from" list and a page per creator | **LIVE** |
| Follow a creator on this device, newest Reels from followed creators | **LIVE** |
| Similar creators of a similar size | **LIVE** |

## 3.5 Scripts

| Feature | Status | Notes |
|---|---|---|
| Script flow: thought, twist, first line, script | **LIVE** | From a Reel, an idea card or the creator's own thought (`/script/new`). One progress bar: Idea, Script, Film. No bottom tabs while writing |
| Three questions (a moment, a feeling, an opinion), answer any one | **LIVE** | Or show others, or write your own detail |
| Speak instead of typing | **LIVE** | iPhones record and send to the server for text |
| Finished first lines with one already picked | **LIVE** | No fill-in brackets |
| Hinglish or English | **LIVE** | |
| Shorter / Longer / Undo, edit each line | **LIVE** | Longer has known weaknesses, see section 10 |
| Shot list: your words and what to do in each shot | **ON GITHUB** 29 Dec | The cartoon drawings were removed |
| Listen with an Indian voice, karaoke practice, teleprompter | **LIVE** | Sarvam voice |
| Save scripts, with Undo after deleting | **LIVE** | Tested on the real database on 28 Dec |
| Two-screen version (thought, then finished script) | **MOCKUP** only, 26 Dec | Rahul asked to see it; the three questions were built instead, the two-screen flow was not |
| Longer scripts (medium and long) | **PRIVATE TEST, PARKED** | |
| Turning a script into an AI video | **STUDY** | One hand-made sample; nothing in the app |
| "Copy video prompts" button | **IDEA** | |

## 3.6 Music tools

| Feature | Status |
|---|---|
| Songs to cover: creators like you, trending now, be early | **LIVE** |
| 30-second previews (Apple Music, YouTube fallback) | **LIVE** |
| Best part to sing, with time in the song | **LIVE** |
| Hooks and captions, with "Make mine" rewriting | **LIVE** |
| Songs asked for by your followers | **LIVE, LIMITED** to connected testers; no requests stored yet |

## 3.7 Plan, shoot and improve

| Feature | Status | Notes |
|---|---|---|
| Shot plan for one Reel (`/shoot/:id`) | **LIVE** | Singer and guitarist versions; fashion, GRWM and fitness use their own plan |
| Editing kit with "Watch how" YouTube tutorials | **LIVE** | Instagram or Edits app; only checked tutorials |
| Master plan and tick-off list from several Reels | **LIVE** | |
| "Did it work?" check-in | **LIVE** | User types the views |
| Automatic check 72 hours after posting | **PARTLY BUILT** | For connected accounts; its nightly job is switched off right now |

## 3.8 Private pages and tools

| Page or tool | Status | Purpose |
|---|---|---|
| Report test page (`/report`) | **PRIVATE TEST** | Same report with the newest rules and the test AI key. Needs a code and the preview key |
| Test flow 2 on `/report` | **PRIVATE TEST** | Opens only "name a creator you admire" |
| Test flow 3 on `/report`: **competitor finder** alone | **PRIVATE TEST** | Shows up to 6 close creators; tick up to 3; continues to flow 2 |
| Personal idea links (`/for/...`) | **PRIVATE** | Six ideas for one creator with "I'd film this" / "Not for me" |
| Eval review, Quick watch review, niche finder test, shot-list preview | **PRIVATE** | Older review tools in `src/components/waitlist/`, opened with keys |

**`/report` without a flow** shows the full journey, with "Creators like you" after the 3 ideas on the test AI key and with its own limits. Visitors get the same part on `/picks` (commit `3908ad6`).

## 3.9 Connect Instagram (`/connect`)
**LIVE, LIMITED: only people added by hand as testers in Meta's dashboard can connect.**

Built: first insight, best Reel reveal, biggest leak, playbook ("what breakout Reels do that yours don't"), twin Reels, report cards (hook, watch time, shares and saves), missions, comments, song requests.
Not possible for the public until Meta approves the app (sections 10 and 12).

## 3.10 Not built
Login or accounts for normal users, payments, push or email messages, scheduling or posting to Instagram, video editing, native mobile apps, a public privacy policy page, a data deletion page.

---

# 4. User journeys and workflows

## 4.1 Main journey: from handle to script (LIVE)
1. Visitor opens the homepage and types an Instagram handle.
2. `/picks` looks up the public profile and asks **"Is this your account?"**
3. After "yes", numbers appear in a few seconds: best 3, usual Reels, views lately.
4. A loading screen shows facts about their account while the AI watches some of their Reels.
5. **"Film these 3 next"** appears, typically after 30 to 95 seconds.
6. They can ask for another idea, open the filming steps, save it, or tap **Write my script**. With "Film this next." (on GitHub since 29 Dec): one recommended idea leads, the others are behind "See N other ideas", the numbers of step 3 are behind "Your numbers", and the button is called **Make this Reel**. What happens after the button is unchanged.
7. **"Creators like you"** shows up to 6 creators of the same kind. They tick up to 3, or add someone themselves, and get the ideas behind those creators' best Reels. The first time, these ideas take about 1.5 to 2 minutes.

**When something goes wrong**
- Private or misspelled account: a clear message, no guess.
- Fewer than 6 Reels older than 2 days: older report or a clear message.
- Limit reached: the older report or "try later". Accounts already opened keep working.
- AI busy: other models or a retry. A weak idea is hidden instead of shown.

## 4.2 Beginner (LIVE)
Homepage → "I don't post Reels yet" → `/browse` → open a Reel → see why it worked → make your own version → later add a handle.

## 4.3 From one Reel to a shoot (LIVE)
Feed → Reel page → what worked → either **write a script** or **shot plan** → choose song or first line → add steps to the plan → film and edit → "Did it work?"

## 4.4 Script flow (LIVE)
1. Type or say a thought.
2. Answer any one of three questions, or write your own detail.
3. Choose a twist (what people think, what you found).
4. Choose a first line. One is already picked.
5. Read the script; change length, language or lines.
6. Make a shot list, listen, practise, save.

## 4.5 Competitor finder (open to visitors since 29 Dec)
**Full and newer details: `COMPETITOR_FINDER.md`, in the same folder.**

Handle → read the page → AI names the kind of content → match with saved creators → if fewer than 4 close matches, search the web for new ones → check captions → check numbers through Instagram → rank → user ticks up to 3 → ideas from those creators.

**Agreed place in the journey (Rahul, 29 Dec):** right after the 3 ideas. Saved creators are checked in the background; a full search (about a minute) starts only on a tap. It replaces "Whose Reels do you wish you had made?", with a small "Add someone else" link, and is the backup when no good ideas are found.

## 4.6 Connected account (TESTERS ONLY)
You tab → Facebook/Instagram login → choose the account → data sync → first insight → weekly playbook, twins, report cards → mission → result after posting.

## 4.7 How content gets into the app (BACKGROUND)
1. **Collect:** known creators mostly through Meta's free official lookup; missing video links through Bright Data; limited Apify runs.
2. **Copy covers** to our storage, because Instagram links expire within days.
3. **Label:** niche, style, hook, look, song, whether someone really performs.
4. **Score** after 72 hours: compare with the creator's usual views and follower count.
5. **Analyse** the best ones with Quick watch or Deep watch.
6. **Show** them in feeds, explanations, hooks, song lists and ideas.

## 4.8 How we ship a change
1. Try new AI behaviour in a private function or on the private test page.
2. Judge it on several different accounts, not one.
3. Get Rahul's yes before visitors see it.
4. **Website code:** push to `main` on GitHub, then Rahul clicks **Publish** in Lovable.
5. **Database or edge functions:** these are live the moment they are deployed. There is no Publish step to protect users.

---

# 5. Technical architecture and tech stack

## 5.1 Overview

```text
Browser (React app, hosted by Lovable)
   |-- database functions (RPC) ----------> Supabase Postgres, Mumbai (ap-south-1)
   |-- edge functions (about 80, Deno) ---> Gemini, Sarvam, Instagram Graph API,
   |                                        Bright Data, Apify, Apple Music, YouTube
   |-- Instagram's official player

Supabase scheduled jobs (pg_cron + pg_net) --> edge functions and SQL
n8n on a small server --> older music pipeline (WF-0 to WF-4)
GitHub main <--> Lovable (Rahul clicks Publish)
```

## 5.2 Frontend stack

| Part | Choice |
|---|---|
| Framework | React 19.2, TanStack Start 1.168, TanStack Router (file routes), TanStack Query 5 |
| Styling | Tailwind CSS 4, shadcn/ui on Radix, lucide icons |
| Language and build | TypeScript, Vite 8, Nitro, Bun lockfile |
| Tests | Vitest 4 |
| Other | Zod 4, Recharts, Sonner, Vaul, supabase-js 2 |
| Hosting | Lovable, public address `https://riyaz-ai.lovable.app` |
| Code | `rdrahul1110/reelraga` on GitHub. **The repository is public** |

Commands: `bun install`, `bun run dev`, `bun run build`, `bun run lint`, `bun run test`, `bun run format`.

## 5.3 Backend stack
- **Supabase project:** `music-trend-radar`. Postgres, edge functions, storage, vault, `pg_cron`, `pg_net`.
- **Pattern:** browser calls public database functions, which mostly wrap logic in the private `app_internal` schema. Longer or AI work goes through edge functions.
- **Access:** nearly all edge functions have `verify_jwt = false` and do their own checks: internal key header, test code, per-device limits. Any new function must include such a check.
- **280 migrations** on 28 Dec.
- **Important:** server code and migrations are **not on GitHub**. They exist only in Supabase. Read a function with the Supabase tools before changing it.

## 5.4 Edge functions by job

| Area | Functions |
|---|---|
| Handle report | `handle-picks`, `creator-report`, `film-next`, `first-look`, `named-picks`, `style-match`, `rivals` |
| Reel analysis | `medium-plus` (Quick watch), `deep-watch`, `deep-watch-analyse`, `reel-parts`, `reel-category`, `reel-transcript` |
| Reel files | `reel-capture`, `reel-refetch`, `reel-embed`, `cache-thumbs`, `shrink-covers`, `thumb-small` |
| Labels | `fitness-tag`, `lifestyle-tag`, `guitar-tag`, `creator-concept` |
| Scripts | `script-flow` (the live one), `script-writer`, `make-it-mine`, `say-it`, `shot-list`, `shot-voice`, `script-voice` |
| Music and hooks | `chart-collector`, `song-traits`, `song-hooks`, `song-previews`, `hook-templates`, `hook-rephrase`, `tutorial-finder` |
| Connected Instagram | `ig-auth`, `ig-sync`, `ig-report`, `ig-comments`, `ig-own-traits` |
| Collection | `ig-fetch`, `ig-vet`, `meta-refresh`, `apify-direct` |
| Creator votes | `film-next-vote` |
| Tests and probes, never call from the app | `film-next-test`, `film-next-quota`, `first-look-test` (used by the test page), `first-lines-test`, `script-long-test`, `script-long-run`, `story-plan-test`, `story-judge-test`, `script-writer-v2`, `next-reel`, `niche-finder`, `rivals-test`, `rivals-test-2`, `rivals-fast-test`, `serp-test`, `bright-test`, `model-test`, `qwen-trial`, `key-trial`, `gemini-probe` and other `*-test` functions |

Several test functions are no longer used but still deployed.

## 5.5 How the "3 Reels to film next" report works
1. `handle-picks` reads the public page.
2. `creator-report` checks limits, returns the counted numbers and the state, and starts `film-next`.
3. `film-next` watches the 3 best Reels and up to 2 others, finds what repeats, writes options, checks them and keeps the best.
4. **Counting, quotes and numbers are checked by code**, not left to the AI.
5. Rule texts live in the table `app_internal.film_next_rules`, one set per version. **Live uses locked version 32** (`film_next_live_rules`).
6. The answer is kept 7 days per handle.

Main rules:
- **Usual** is the middle number (median) of views. Reels under 2 days old are skipped.
- **A pattern** must appear in at least 2 of the 3 best Reels and at most 1 of 4 usual ones.
- **Hidden winner:** views below usual, at least 10 comments and 3 times the usual comments per view. 60 of 125 saved creators had one.
- **Style:** the AI first decides whether the creator speaks in messages, scenes or true facts.
- True-story ideas need a checked source. No swearing. No weight-loss, diet or medicine lines.

Measured timing: numbers about 1 to 8 seconds; ideas 31 to 94 seconds. Slow cases come mostly from fetching video links (6 to 38 seconds).

## 5.6 AI models and limits

| Use | Model or service |
|---|---|
| Scripts, tagging, Quick watch (main) | `gemini-3.5-flash-lite` |
| Live report ideas, and backup for scripts | `gemini-3.1-flash-lite` |
| Deep watch | `gemini-3.8-flash`, `gemini-3.6-flash` |
| Indian voice and speech to text | Sarvam |

- The free limit is about **500 requests a day per model**; the backup model also allows only 15 a minute.
- It resets at midnight in Los Angeles, about **1:30 PM IST**.
- Main model split since 28 Dec: **200 for Quick watch, 60 for visitors, 240 for everything else**. Visitors are never blocked by this split.
- A report needs about 12 requests. One Quick watch Reel needs about 8.
- Paid price seen on 27 Dec: about $0.02 to $0.04 per report for writing and checking, about $0.05 with watching (estimate).

## 5.7 Main switches and limits (`public.config`)
Read the current values in the table before relying on them.

| Setting | Meaning |
|---|---|
| `report_live` | **Set to false to return to the old report at once** |
| `film_next_live_rules` | Locked rule version for visitors |
| `report_live_per_day`, `report_test_per_day` | New accounts a day, live and test |
| `slot_*` | Limits per browser and for everyone |
| `ai_reserved_for_quick_watch` | AI requests kept for Quick watch; 0 turns it off |
| `medium_plus_nightly_max` | Quick watch target per night |
| `bright_month_max`, `monthly_budget_usd`, `budget_stop_pct` | Spending guards |
| `capture_max_mb` | Stops saving new video copies above this |
| `rivals_live` | **Set to false to switch "Creators like you" off for visitors at once** |
| `rivals_search_per_hour`, `bright_finder_day_max`, `bright_finder_month_max` | Limits for visitors' full searches |
| `ig_fetch_hours` | Hours (IST) in which saved creators are read again |
| `scraping_enabled` | Kill switch |
| `maturity_hours` | Age before a Reel is judged |
| `rivals_rules` | The locked competitor formula |

## 5.8 Scheduled jobs (IST; Supabase stores them in UTC)

| Time | Job |
|---|---|
| Every 1 to 4 minutes | Quick watch queue, transcripts, Reel parts, refetching, covers, matching |
| 11 PM to 8 AM, every 4 minutes | Read our saved creators again through Instagram. Only at night since 29 Dec (`ig_fetch_hours`), with a pause around the competitor searches |
| 1:00 to 4:45 AM | Deep watch preparation and analysis |
| 1:30 to 5:30 AM | Quick watch may start new Reels |
| 2:30, 2:40, 4:45 AM | Free check of candidate creators |
| 2:50 AM | Refetch missing video links; clean old look-ups |
| 2:55 AM | Delete visitors' competitor searches older than 30 days |
| 3:44 AM | Competitor search, 2 kinds a night |
| 5:15 AM | Extra competitor search, 3 kinds, only on 30 and 31 Dec and 1 Jan |
| 4:43 AM | n8n music pipeline WF-0 (fixed 29 Dec, see section 10) |
| 4:50 to 7:27 AM | Collect and label fashion, GRWM, fitness and guitar |
| 6:00 to 7:00 AM | Charts, songs, previews, trends, best part, hook templates |
| 7:30 to 9:20 AM | Save video copies, clean up, detect offers |

**Switched off on 28 Dec:** the nightly jobs for connected Instagram (`ig-nightly-sync`, `ig-nightly-report`, `ig-comments-nightly`, `ig-own-traits-nightly`), `match-plans-nightly`, and the hourly model speed test. The reason was not found.

## 5.9 Older n8n music pipeline
- **WF-0** daily start and demand router: turns user preferences into hashtags to collect.
- **WF-1a / WF-1b** start an Apify run and save the results.
- **WF-2** labels music Reels with Gemini.
- **WF-3** scores with SQL and explains why a Reel worked.
- **WF-4** writes shoot plans and copy.

Scoring idea: views compared with the creator's own median, pulled toward the average when there are few Reels, plus engagement and fit with the user's size. Missing views stay empty and are never saved as 0.

---

# 6. Database structure and integrations

Two schemas matter: **`public`** (tables plus the functions the app calls) and **`app_internal`** (private logic, limits and test data).

## 6.1 Core content tables

| Table | Rows (28 Dec) | What it holds |
|---|---|---|
| `videos` | 3,913 | One row per Reel: handle, caption, hashtags, audio, length, posted date, cover, link |
| `snapshots` | about 14,600 | Views, likes, comments, shares at a moment in time |
| `video_scores` | about 3,700 | Usual views, outlier score, reach, `is_breakout`. **1,088 breakouts** |
| `video_tags` | about 810 | Music labels: genre, hook, voice, setting, key moments |
| `content_tags` | 664 | Labels for fitness 444, fashion 59, GRWM 43, no niche 118 |
| `guitar_video_tags` | about 150 | Guitar labels |
| `medium_watch` | 159 (129 finished in the current version, 30 older) | **Quick watch** results |
| `deep_watch` | 56 (44 done, 7 waiting, 5 failed) | **Deep watch** results |
| `reel_parts` | about 170 | Idea, first line, steps, look, sound |
| `reel_transcripts`, `reel_notes` | 40, 230 | Speech and notes |
| `reel_offers` | about 160 | "Comment X to get Y" |
| `reel_style_match`, `match_themes` | about 770, 28 | Matching Reels to a creator |

`videos.id` is a text id and links most tables through `video_id`.

## 6.2 Creators and collection
`seed_accounts` (9 rows, 6 active), `candidate_seeds` (creators found, about 460), `seed_hashtags`, `hashtag_candidates`, `preference_hashtag_map`, `creator_kinds`, `creator_concepts`, `niches`, `runs_log` (every pipeline run with cost and errors), `bright_usage`, `reel_refetch`.

## 6.3 Handle report

| Table | Purpose | Kept for |
|---|---|---|
| `handle_lookups` | Public numbers and recent Reels of a searched handle | 30 days; name and picture 1 day |
| `app_internal.creator_reports` | Finished new reports | Reused for 7 days |
| `first_looks`, `own_looks` | Older report and comparisons | 2 days |
| `named_creators` | Creators typed by users | |
| `reel_looks` | What was seen in Reels | |
| `app_internal.film_next_rules`, `film_next_test` | Rule versions and test runs | |
| `app_internal.film_next_invites`, `film_next_votes`, `owner_devices` | Private links, answers, exempt devices | |

## 6.4 Competitor finder
`rival_kinds` (12 new kinds plus the studied ones), `rival_pool` (every creator read), `rival_tests` (each run). New kinds: self growth, comedy, food, travel, dance, tech and AI, money, films, books, poetry, daily-life vlogs, study.

## 6.5 Scripts, hooks and songs
`line_shapes`, `opening_lines`, `hook_templates`, `user_scripts`, `script_runs`, `voice_log`, `songs`, `song_chart_daily`, `chart_song_labels`, `song_trend_daily`, `video_songs`, `song_moments`, `song_requests`, `tutorial_links`, `tutorial_feedback`.

## 6.6 Users, usage and tests
- `saved_items`: Reels, lines, ideas; has `session_id` now and `user_id` / `claimed_at` for a future login.
- `page_events`: anonymous funnel events with a random device id.
- `user_preferences`, `user_demand_logs`: early preference and feedback tables.
- `ai_slot_log`, `ai_usage`: visitor limits and daily AI counters.
- `eval_sets`, `eval_items`, `eval_grades`, `app_internal.script_eval`: test material and marks.

## 6.7 Connected Instagram
`ig_connections`, `ig_profiles`, `ig_media`, `ig_media_insights`, `ig_account_insights`, `ig_media_tags`, `ig_comments`, `ig_reports`, `ig_missions`, `ig_plans`. Access tokens are referenced through Supabase vault, not stored as plain table text.

## 6.8 Useful database functions
- Feeds: `get_discovery_feed`, `get_lifestyle_feed`, `get_all_niche_reels`, `get_home_showcase`, `get_creators`, `get_creator`.
- Reel details: `get_reel_detail`, `get_lifestyle_reel`, `get_shoot_plan`, `get_reel_hooks`.
- Songs and hooks: `get_trending_songs`, `get_early_songs`, `get_hook_templates`.
- Saves and scripts: `set_saved`, `set_saved_idea`, `set_saved_line`, `save_script`, `get_script_start`.
- Limits: `take_ai_slot`, `ai_take`, `bright_take`, `app_internal.ai_left`.
- Health: `pipeline_health`.

## 6.9 Storage

| Bucket | Public | Size on 28 Dec |
|---|---|---|
| `reel-videos` (copies waiting for analysis) | No | 527 MB |
| `reel-thumbs` (covers) | Yes | 139 MB |
| `script-voice` | No | 12 MB |

Total is about 690 MB of the 1,000 MB free limit.

## 6.10 Integrations

| Service | Used for | Limits and notes |
|---|---|---|
| **Instagram Graph API** | Public Creator/Business look-ups, connected accounts | About 40 to 50 look-ups an hour, **shared by visitors, tests and night jobs** |
| **Google Gemini** | Watching, labelling, writing | Free limits in 5.6 |
| **Bright Data** | Video links, personal accounts, web search for competitors | 5,000 free credits a month; own cap 4,500; web search about 17 credits per competitor run |
| **Apify** | Some Reel collection | $5 a month. Rahul wants its use kept low |
| **Sarvam** | Hindi/Hinglish voice, speech to text | Small one-time credit |
| **Apple Music, YouTube** | Charts, previews, tutorials | |
| **n8n** | Older music pipeline | Self-hosted |
| **Lovable, GitHub** | Hosting and code | Pushes to `main` sync to Lovable |
| **Braintrust** | Eval project "Riyaz.ai" | 4 datasets, all about scripts and made-up facts |
| **Groq, OpenRouter, NVIDIA, Z.ai** | Tested as alternatives | Not used for live writing |

---

# 7. Design system and frontend structure

## 7.1 Look and feel
- Light, clean and close to Instagram. Off-white page, near-black text, white cards, Reel covers as the main colour.
- **Homepage:** full width, very large bold headlines, one or two words in pink italic serif, alternating dark, pink and white sections.
- **App:** one phone-width column of **430 px**, also on desktop.
- Main buttons are solid dark pink everywhere (`igButton` in `src/components/app/ui-classes.ts`). The orange, pink and purple gradient is only for the logo. Selected options and small links are still Instagram blue.
- Short, friendly sentences for people whose first language may not be English.

## 7.2 Tokens (`src/styles.css`)

| Token | Value | Use |
|---|---|---|
| `background` | #FAFAFA | Page |
| `foreground` | #262626 | Text |
| `primary` | #0095F6 | Selected options, small links, active tab |
| `muted-foreground` | #737373 | Secondary text |
| `border` | #DBDBDB | Lines |
| `ink` | #18181B | Dark sections |
| `pink-soft`, `pink-strong` | oklch | Highlights, readable pink text |
| `opportunity`, `rising`, `crowded` | green, amber, red | Meaning colours, each with a soft version |
| `bg-ig-gradient` | orange to pink to purple | Logo |

- Fonts: **Inter** for everything, **Instrument Serif** italic for highlights.
- Colours are written in `oklch`. Use tokens, not raw colours.
- For small coloured text use the `*-strong` tokens, which meet 4.5:1 contrast.
- Touch targets are at least 44 px. Animations stop for people who prefer reduced motion.

## 7.3 Navigation
Four bottom tabs: **Discover** (`/browse`, `/feed` or `/style`), **Ideas** (`/ideas`), **Plan** (`/ready`), **You** (`/connect`).

## 7.4 Routes

| Route | Purpose |
|---|---|
| `/` | Homepage |
| `/picks` | Live handle report |
| `/browse`, `/feed`, `/style` | All niches; music; fashion, GRWM and fitness |
| `/reel/:id`, `/style/:id` | Why a Reel worked (music; other niches) |
| `/shoot/:id`, `/plan`, `/ready`, `/checkin/:id` | Plan, shoot card, result |
| `/ideas`, `/songs`, `/scripts` | Ideas, songs, older script preview |
| `/script/new`, `/script/:id` | Script flow |
| `/creators`, `/creator/:handle` | Creators |
| `/start`, `/lane`, `/about`, `/explore` | Older onboarding and preferences |
| `/connect`, `/connect/callback`, `/me`, `/playbook`, `/reels`, `/twins` | Connected Instagram (the last four sit under `/connect`) |
| `/report`, `/for/:key` | Private pages |
| `/home`, `/early/:niche` | Older marketing pages |

App pages open only after someone picks a way in on the homepage or used a preview link; a bare link goes to the homepage first.

## 7.5 Code map

| Folder or file | Contents |
|---|---|
| `src/routes/` | Pages |
| `src/components/landing/` | Current homepage and its animated scenes |
| `src/components/explore/` | Handle report, loader, idea cards, competitor finder |
| `src/components/app/` | Header, tabs, niche bar, profile sheet, states |
| `src/components/reel/`, `style/` | Tiles, players, badges, analysis cards |
| `src/components/script/` | Script flow, shot list, teleprompter, voice |
| `src/components/waitlist/` | **Old homepage and private review pages** |
| `src/lib/api.ts` | Most database calls and types |
| `src/lib/report.ts`, `rivals.ts`, `scriptFlow.ts`, `landing.ts` | Report, competitor finder, scripts, entry and events |
| `src/lib/homeShowcase.ts` | Hand-picked homepage Reels, example texts, FAQ. Two sections must never use the same Reel |
| `src/components/reel/WhyPage.tsx`, `src/lib/take.ts` | The single "Why it worked" page |
| `src/components/explore/CreatorsLikeYou.tsx` | "Creators like you" in the report |
| `src/components/explore/FilmNext.tsx` | "Film this next.": the recommended idea and the folded other ideas |
| `docs/GEMINI_ANALYSIS.md` | Gemini's product proposals (29 Dec). Proposals only; each needs Rahul's yes before it is built |
| `src/components/script/ShotList.tsx` | The app's shot list |
| `src/lib/local.ts` | Everything saved on the device |
| `src/test/` | Unit tests |
| `docs/niche-finder-playbook.md` | Lessons from the niche finder tests |

## 7.6 Frontend rules
- Fetch data in the browser with `useQuery`, not in route loaders.
- Device data goes through the stores in `local.ts`; wait for `useHydrated` before showing it.
- Send reactions through `useReact` in `feedback.ts`. Don't refetch the list after "not my style".
- Keep number formatting in tested pure functions (`format.ts`, `checkin.ts`).
- Numbers come from the database or the user, never from hard-coded text. (The homepage example scripts are the labelled exception and were written by Claude.)
- Use `BottomDock` for fixed actions and keep sticky sub-bars inside `AppHeader`.
- Never edit or commit `routeTree.gen.ts`. A build changes it: restore it and stage files by name.
- A screen that carries `data-no-tabs` hides the bottom tabs.
- Never show a size choice such as "Under 1K" as someone's follower number: use `ownNumbers()` (`checkin.ts`) and the `followers_exact` flag.
- Read typed numbers with `parseCount()` (`format.ts`); it understands 1.2K and 1 lakh.
- Each script draft has its own key `own-<time>` (`openDraft` in `scriptFlow.ts`); `removeFlow()` returns an undo.
- Pin report and competitor calls to the Mumbai region; from the US each answer took about 4 seconds instead of under 1.

---

# 8. Important product decisions and their reasoning

| Decision | Reasoning |
|---|---|
| **Judge a Reel against its creator's usual views and size**, not total views | A big account's normal Reel is not a useful lesson for a small creator |
| **Wait 72 hours before scoring** | New Reels are still collecting views |
| **Widen from music to fashion, GRWM (mid Dec) and fitness (20 Dec)** | Bigger audience; the same loop works outside music |
| **Use the handle as the main entry** | Most personal result without a password; sign-up can come later |
| **Put the 3 ideas first in value** | Rahul: users will judge Riyaz by these ideas |
| **Page order: best 3, usual, views lately, film these 3, matching Reels, creators you admire** | Proof first, then the action |
| **Two numbers and a sentence instead of charts** | Rahul found a 25-bar chart too complicated for creators |
| **Short idea cards, details folded** | Full cards were too long |
| **Base filming steps on the creator's own moments** | More believable and doable than general tips |
| **Numbers first, ideas after** | Waiting 2 to 4 minutes was "far too long"; people would leave |
| **Non-clickable covers in the loader** | Keeps people on the page while showing that the work is real |
| **Match the creator's language** | An English line feels wrong for a Hindi or Hinglish creator |
| **Ask for one real detail before writing a script** | It cut made-up facts and gave clearly better lines |
| **Three questions, answer any one** | The whole script depends on that answer, so users need control over the direction |
| **The twist guides but is never copied into the script** | The writer had turned suggested twists into false facts |
| **Never show on-screen text or lyrics for music Reels** | It is usually copyrighted lyrics |
| **Store our own small covers** | Instagram links expire and left blank pictures across the app |
| **Homepage has one action** | Before the redesign very few visitors typed a handle |
| **Homepage uses no Reels from Rahul, friends or testers** | Privacy, and it should look like a real market |
| **Leave Connect Instagram off the homepage** | The public can't use it until Meta approves the app |
| **"I don't post Reels yet" opens the app at once** | Rahul removed the extra question to reduce friction |
| **Limit of 3 accounts a day per browser** | Protects the free AI and Instagram limits |
| **Reserve 40% of the free AI for Quick watch** | Tests had used the whole allowance and no Reels were analysed that night |
| **Bright Data for competitor search, not Apify** | Rahul: Apify is already used in enough places |
| **Lock live rules at a tested version** | Tests can continue without changing what visitors see |
| **Creators' answers count more than AI marks** | Even Rahul's marks agreed with the creators on only 4 of 7 shared lines |

---

# 9. Previous experiments and iterations

## 9.1 Timeline

| Date | Milestone |
|---|---|
| 30 Nov to 7 Dec | First app for singers; collection, labels and scoring; rebuilt on live data |
| 8 to 10 Dec | Coming-soon page and waitlist; Connect Instagram, playbook, twin Reels |
| 12 to 15 Dec | Shot plan, master plan, editing kit, songs to cover, be early |
| 16 to 17 Dec | Fashion and GRWM, report cards, post and improve loop, best part to sing |
| 18 Dec | Renamed to Riyaz; four tabs; in-app player; hooks and captions |
| 20 to 21 Dec | Fitness, first script writer, storyboards, Deep watch, Make it mine, niche finder test |
| 22 to 23 Dec | Eval pages, offer detector, Quick watch, new landing game, then original homepage restored |
| 24 to 25 Dec | Creators, saves, script flow for every niche, first look for unstudied niches, mic |
| 26 Dec | New script writer live, three questions, own-Reels analysis, covers shrunk |
| 27 Dec | New report built, tested by two creators and made live |
| 28 Dec | Age badge, new homepage, mixed feed, competitor finder on the test page, 10 UX fixes |
| 29 Dec | Homepage redesign, one button style and progress bar, one "Why it worked" page, shot list without the cartoon, competitor formula locked, "Creators like you" for visitors |

## 9.2 Script writer evals
**Five questions per script:** nothing made up; sounds natural; goes somewhere; first line stops the scroll; only this creator could post it.
**Judges:** ChatGPT, Gemini and Claude; a "yes" needs 2 of 3. Hidden control scripts check that judges pay attention.

| Out of 16 ideas (pass mark 14) | Old writer | New writer (live) |
|---|---|---|
| True | 13 | **15** |
| Only this creator | 14 | **16** |
| Goes somewhere | 6 | **12** |
| First line | 11 | 11 |
| Natural | 3 | **9** |
| Passed all five | 1 | **6** |

- An earlier version was true in only 11 of 19 scripts. Asking for real details fixed most of that.
- A blind test led to teaching the writer from better examples; the taught version won 4 of 5.
- **Mixing two models didn't help:** 3.5 alone passed 8 of 15, 3.1 alone 6, and 3.1 corrected by 3.5 passed 7.
- Lesson: never put test ideas in the instructions. Four of the first 20 were there by mistake and had to be removed from the score.

**First lines (step 4), bar: no made-up options**

| Version | Good first pick | Bent facts |
|---|---|---|
| Old | 8 of 16 | not counted |
| L7 | 12 of 16 | 3 of 59 |
| L8 | 11 of 16 | 2 of 34, four ideas empty |
| **L9 (best)** | 12 of 16 | 3 of 64, none pre-picked |
| L10 | 12 of 16 | 5 of 59 |

The bar was not reached. Rahul chose to continue with L9. It is **not live**. These marks are Claude's own.

**Step 5 (28 Dec), passed:** ChatGPT and Gemini, judging blind, each preferred the new pre-picked line on 13 of 16. The other options are weaker, so show only the pre-picked line.
**Step 6, final exam (28 Dec), failed:** 5 of 10 passed and 8 were needed. All 10 first lines were true; the rest of the script failed through small invented details, a repeated line and a contradiction. Those 10 ideas are now used, so a new exam needs about 10 new ones.

**Fix for the part after the first line (29 Dec), private test:** every line must come from the person's exact words. Two fact checks and one read of the whole script look for problems, a judge decides which of them matter, and only the bad line is repaired or removed.

| 16 known ideas, Claude's own marks | Passed |
|---|---|
| Live writer | 10 of 16 |
| New writer | 15 of 16 (one still says "clothes" instead of "shirts") |

This is not proof: the new writer was tuned on these same ideas, two of them needed a second run, and Claude's marks have been too soft before. A blind A/B file is ready for ChatGPT and Gemini, and their answers are still missing. Code: edge function `script-rest-test`. The prompts are in `app_internal.script_eval`, round P6, and the results in round S3. The live `script-flow` is unchanged.

- Lesson: the reader of the whole script often calls true details "added", so its objections need a judge.
- Lesson: without a clear rule, the writer copies half English sentences into the Hinglish.

**Track A, a story plan before writing (30 Dec), private test:** the writer lists the facts, picks the ending first, and uses a story pattern only if the true facts fit. Same first lines, checks and repair in every version; only the plan differs. Tested on the 10 exam ideas, which are already used, so this is not a fair final exam.

| Compared with no plan (Claude's own reading, not blind) | Better | Similar | Worse |
|---|---|---|---|
| Plan and write in one request | 3 | 5 | 2 |
| Plan first, then write | 2 | 4 | 4 |

**Blind result (31 Dec):** ChatGPT and Gemini judged the same 10 stories, 20 verdicts in all. "No plan" is the private writer from 29 Dec.

| Both judges together | Live writer | Private, no plan | Private, plan in one request |
|---|---|---|---|
| Picked as best | 5 | 5 | 10 |
| Picked as weakest | 6 | 6 | 8 |
| Scripts with an untrue line after the first | 8 | 4 | 2 |
| Flow, ending and natural speech, out of 120 | 70 | 76 | 73 |

No clear winner, so nothing goes live. Both private writers add fewer untrue details. The judges disagree on "no plan": one scored it highest, the other lowest. The plan fails when it squeezes two facts into one line, forces in the song's name, or sounds like an interview answer. One fix round ran on 31 Dec (prompts P8, results T3): one fact per line, no song name, no interview answers. By Claude's own reading, 4 of the 10 scripts got better, 5 stayed similar and 1 got worse. Two repeated the first line; a stricter repeat check (prompts P9, results T4) removed that, but one of them now has a single line after the opening, because no other new fact was used. P9 is frozen for the final test. Because there are no real users to test with yet, Rahul agreed on 31 Dec to use 10 true stories that people shared publicly (Indian blogs, news columns, guitar forums and one saved Reel), each turned into an idea and two short answers. Claude wrote the questions. Both writers (live and P9) have run on them, and the blind file is waiting for ChatGPT and Gemini. 5 made-up difficult cases (too few facts, contradicting answers) ran too, without a score. Known bug in the private writer: it used the male verb form for a woman in 2 of the 15 scripts. This test can pick the better writer, but it can't show if creators would film the scripts, so 3 to 5 real creators are still needed later.

**Result (31 Dec, evening; ChatGPT and Gemini, 20 verdicts):** the private writer P9 did not beat the live writer. Better script: live 11, private 9. Flow, ending and natural speech: live 96 of 120, private 83. Natural speech alone: live 31 of 40, private 23. Scripts with an untrue line: live 12, private 9. Can be posted with one word changed: live 10, private 9. **Decision proposed to Rahul: drop the story plan, keep the live writer and add a fact check after it.**

**Fact check after the live writer (PRIVATE TEST):** Supabase function `line-fix-test` takes the finished lines, finds the ones the person never told us and repairs only those. On 20 older live scripts it corrected 10 of the 16 lines that a judge had marked untrue, missed 6, and changed 1 line nobody had marked. The other lines stayed word for word. This is not a fair score: its instructions were written after reading the judges' comments on 10 of these scripts. It needs a test on new stories. It takes about 4 to 5 AI requests per script.

A fair test of the fact check ran on 31 Dec, evening, on 10 new true public stories with the same instructions (P10): it changed 7 of the 10 live scripts (9 lines, one of them removed) and left 3 as they were. The result is below. The separate "plan first" request is dropped. The automatic scorer never got an answer, because its free AI model was overloaded. Code: edge functions `story-plan-test` and `story-judge-test`; prompts in `app_internal.script_eval` round P7, results in rounds T1 (one request), T2 (plan first) and B1 (no plan). The live `script-flow` is unchanged.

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

- Where it comes from: ideas for the plan from Reel Runbook, Viral Reel Playbook and Video Agent Skills. The scorer uses shortened rules and a quote check adapted from Short-form script benchmark (MIT, license kept in the function) and ideas from Hinglish-Bench. Writing, fact checks and repair are our own.

## 9.3 "Film these 3 next" rules
- More than 30 rule versions between 26 and 27 December.
- Generic lines improved when the rules asked for the **kind of surprise**, a small scene and something a camera can show.
- Stricter rules didn't help: 14 of 27 good cards against 15 of 27 before (Claude's marks).
- Rahul rated 30 lines: **22 "I'd film this", 8 "Generic"**. He was less strict than Claude.
- Two creators answered 12 ideas from their own Reels: **6 yes, 6 no**. The free model got 4 of 5 yes; stronger models 2 of 7. So paying was not justified.
- Liked: short true statements or small events with something visible.
- Turned down: someone saying something ordinary, telling the viewer off, small confessions, plain facts.
- **No creator has judged version 32 yet**, although it is live.

## 9.4 Competitor finding

| Method | Result |
|---|---|
| Apify similar accounts | Good at 13,000 followers, mixed at 2,000 to 4,000, celebrities at about 600 |
| AI names creators from memory | 0 of 6 usable |
| Bright Data scraper search | 2 to 7 minutes |
| **Google results through Bright Data** | 18 to 39 seconds; good for gym and lifestyle, weak for tiny Hindi poetry accounts |
| **Saved creators first** | 6 to 14 seconds |

## 9.5 Other tests
- **Your next Reel (invented ideas):** 1 of 4 good. Replaced by ideas built from the creator's own proof.
- **Longer scripts:** about 18 s today, 23 s medium, 30 s long. Each true detail gives only 5 to 6 seconds, so length needs more details, not more words. Parked.
- **Script to AI video:** three silent clips joined with a Sarvam voice and captions gave a 19-second sample. Estimated about $1.60 for 23 seconds with a paid tool. Waiting for Rahul's verdict.
- **Other free models:** most took over 2 minutes, were busy or wrote poor Hinglish. Qwen 4 answered within 30 seconds in 7 of 22 hourly checks.
- **Niche finder:** worked but cost about $0.26 to $0.50 per search. Its lessons are in the repository playbook.
- **Female-singer hashtags:** almost no results. Voice has to be recognised from the video, not from hashtags.
- **Covers:** shrinking them cut cover storage from about 360 MB to 139 MB without visible loss in the samples checked.

## 9.6 Unfinished evals
"Why it worked" 1 of 15 graded; Reel tags 17 of 60 (user view) and 0 of 58 (detailed); first look planned for 10 accounts; no eval for the name-a-creator flow, matching, hooks or the connected report.

---

# 10. Known bugs and unresolved issues

## High priority

| Issue | Detail |
|---|---|
| **Nightly music job: check the fix** | WF-0 failed on 27, 28 and 29 Dec because one step needs about 15 s and the REST API stopped it after 8 s. On 29 Dec `build_reel_insights`, `build_shoot_plans` and `generate_demand_seeds` got their own 120 s limit (to undo: `alter function ... reset statement_timeout`). The first two were also run by hand that morning: 342 Reels and 8 plans refreshed. First real night with the fix: 30 Dec, 4:43 AM IST |
| **Server code has no Git copy** | Edge functions and 280 migrations exist only in Supabase. Risky to review or roll back |
| **Meta approval not started** | The public can't connect Instagram. A registered business is needed for Business Verification first |
| **No privacy policy or data deletion page found in the app** | Needed for Meta and good practice |
| **Instagram look-up limit is shared** | A test on 28 Dec used it up and paused new handles for visitors until 3:38 PM IST |

## Product and quality
- **First lines** can still bend a fact (best version 3 of 64).
- **Scripts** pass all five checks in only 6 of 16 cases; natural Hinglish is the weakest area.
- **Longer:** the extra detail a user types seems not to be saved for the next change (found in code, not reproduced). Results can still be short, and the backup model can repeat or invent details.
- **Twist step** can return no suggestion. A recorded 30 Dec `script-flow` response returned HTTP 503 with an AI error offering write-your-own or skip. The frontend now opens the existing twist screen on AI/no-suggestions results and exposes Retry (labelled “Try again”), Write my own and Skip while retaining thought, song and question answers. Refusal/limit results stay on the current screen. All script actions release their busy state after unexpected rejected requests. No server, model, question or writer changes; the deployed function's internal cause remains unverified without its source/log connection. Regression tests and production build pass; offline browser checks at 390/1280 px reproduce the 503 and exercise custom entry and Skip (null twist to the existing first-line request). No live AI or event calls were made in those checks; not published.
- **True-story accounts** are the weakest report type; a wrong film fact has passed the checker before.
- **Idea speed** depends on slow video links.
- **Tiny accounts in new niches** get weak competitor results.
- **25 analysed fitness Reels** were outside the feed's limit of 80. Raising it was suggested; no answer yet.
- **Fashion and GRWM** have far fewer Reels than fitness.
- The "Edit with Lovable" badge is still visible on the site.
- Error screens in the report could give clearer next steps. Rahul: leave for now.
- "Creators like you" can wait a second time: ideas from ticked creators took about a minute and a half in the first two tests.
- Homepage wall Reels are hand-picked and will look old unless refreshed.

## Operations
- `reel-videos` is at 527 MB, above its 450 MB cap, so new copies pause until it shrinks.
- The 200 reserved AI requests cover about 25 Quick watch Reels; the target of 40 needs about 325.
- One Apify refetch failed on 28 Dec because the allowed cost was below Apify's minimum.
- Nightly jobs for connected Instagram are switched off (section 5.8).
- `pg_net` can get stuck behind long calls; the known fix is `select net.worker_restart();`.

---

# 11. Current development status

**Stage:** working public beta, free, with very little real traffic so far.

| Area | Status |
|---|---|
| Website, five-niche feeds, handle report, scripts, songs, plans | **LIVE** |
| New homepage and mixed feed | **LIVE** since 28 Dec; redesign on GitHub 29 Dec |
| "Film this next." (one recommended Reel in the report) | On GitHub, 29 Dec (`15fc942`). Frontend only. Checked with made-up report data, not yet with a real account |
| Competitor finder, "Creators like you" | On GitHub for visitors, 29 Dec. Formula locked (version 15). See `COMPETITOR_FINDER.md` |
| Overnight competitor search | 3:44 AM IST, 2 kinds a night, plus 3 extra until 1 Jan. Check the first extra run on 30 Dec |
| Script eval | Step 5 of 7 passed, **step 6 failed (5 of 10)**. The part after the first line is fixed in a private test (29 Dec); waiting for the blind marks from ChatGPT and Gemini. A story plan before writing (Track A, 30 Dec) was picked best most often in a blind test (31 Dec), but also weakest most often: no clear winner |
| Script to video | Sample made, waiting for Rahul's opinion |
| UX plan, phases 1 to 4 | Done and on GitHub, except the parts left for later below |
| UX plan, phase 5 (My Reels, filming one shot at a time, three tabs) | **Later**, start only when Rahul says so |
| Longer scripts | Parked |
| Meta approval | Not started |
| Login and payments | Not built |

Visitor numbers from before the redesign are in the full version, to compare with later.

**Latest commits on `main`**
- `3908ad6` "Creators like you" for visitors
- `5aa4fbd` "Creators like you" on the test page
- `41b76ed` app shot list without the cartoon
- `472ce9f`, `c36c0cf` homepage Shot list with its own real Reel
- `f3ce190`, `a6368c8` one "Why it worked" page
- `778f6ee` one button style, one progress bar, no tabs while writing
- `bd45bdf` no tabs on "Is this your account?"
- `02e661a` to `82d129b` homepage redesign
- `2dae83c` the 10 UX fixes
- `a7acdfe` competitor finder on the test page
- `ee6759e` "I don't post Reels yet" opens all niches
- `c9aa512` new homepage
- `c4bdef1` test flow 2 on the test AI key
- `cad4788` Reel age badge

**Fast ways back**

| To undo | Do this |
|---|---|
| "Creators like you" | Set config `rivals_live` to false; no Publish needed |
| New report | Set config `report_live` to false; no Publish needed |
| Any website change | `git revert` its commit, push, Rahul publishes. Never force-push. Later commits touch the same files, so expect conflicts with older ones |
| Age badge | `git revert cad4788`, push, Rahul publishes |
| Quick watch reservation | Set `ai_reserved_for_quick_watch` to 0 |

---

# 12. Upcoming roadmap and priorities

There is no single roadmap signed off by Rahul. "Agreed" items are work Rahul asked for. The order of the rest is a **suggestion** based on open work.

## Now (agreed or in progress)
1. **"Creators like you":** watch how visitors use it: do the creators feel right, is the wait for ideas (about a minute and a half) too long, and do the credits last?
2. **Scripts:** get the blind marks from ChatGPT and Gemini for the new part after the first line (section 9.2). Then a new exam with about 10 new ideas (at least 8 must pass), then 3 to 5 real creators.
3. Check the first night run of the music job with the fix (30 Dec).
4. Compare homepage results with the baseline.

## Next (suggested)
5. Let creators judge live ideas (version 32), so quality is measured by users.
6. Save server code in Git, after making the repository private or choosing a private one.
7. Fix the Longer button.
8. Privacy policy and data deletion pages; remove unused Instagram permissions.
9. More fashion and GRWM Reels.

## Later (planned or ideas)

| Item | Status |
|---|---|
| Meta Business Verification and App Review (estimate 1 to 2 months) | **PLANNED**, needs a registered business |
| Login that keeps saved items | **PLANNED**; database already prepared. Rahul wants two things built with it: Save on the idea cards, and a "See my results" link on the homepage |
| UX phase 5: My Reels, filming one shot at a time, three tabs instead of four | **PLANNED**, waits for Rahul |
| Clearer error screens in the report | **PARKED** by Rahul, 29 Dec |
| "We'll check if it worked" after posting | **PLANNED** |
| Paid plan | **PLANNED**, undefined |
| Onboarding for new niches: search starts in the background while the user answers; a niche opens publicly after about 10 good creators; ask for WhatsApp or email at the end | **IDEA**. Open: which niches first, and is asking for contact details OK? |
| More room for the competitor finder | **IDEA**: paid credits or an own AI key, once many people use it |
| Copy video prompts, then AI video in the app | **IDEA** |
| Two-screen script flow | **IDEA** with a mockup |
| Longer scripts | **PARKED** |

## Waiting for Rahul
- Publish the latest code in Lovable.
- About 10 new script ideas with true answers, from Rahul or creators, for the next exam.
- Opinion on the AI video sample.
- Which niches to add first, and whether to ask new-niche users for contact details.
- Make the GitHub repository private before adding server code?
- Show more than 80 fitness Reels?

---

# 13. Relevant instructions and constraints

## Rahul's standing rules
1. **Don't publish the app yourself.** Push to GitHub and tell Rahul, who clicks Publish in Lovable.
2. **The Gemini key kept in the secret `GEMINI_API_KEY_TEST.` (the name ends with a dot) is for testing, and since 29 Dec also for "Creators like you" on the live website.** Never use it for other live features until Rahul says so.
3. **Never contact creators.** Rahul sends all messages and links.
4. **Visitors see no change** from a test until Rahul approves it.
5. **One fixed formula for every account.** Never write a rule for a single creator.
6. **Homepage:** show only features the platform has; nothing may overlap the covers at the top; little text but not empty; features play by themselves with nothing to click inside; the only buttons lead to entering the handle; no Reels from Rahul, friends or testers; never the same Reel in two sections.
7. **Don't restart the search for free AI models** for now.
8. **Keep Apify use low** and stay within free limits. Ask before spending money.
9. **Morning update when asked:** new Reels by niche, labels, Quick watch, Deep watch, Apify cost, storage, good finds and problems, compared with the night before, since 6 PM IST.

10. **The competitor formula is locked** (version 15). Change it only when Rahul asks. Nobody should have to name a competitor.
11. **Show pictures or the result before pushing app code**, and push only after Rahul says yes.
12. **Keep these documents up to date with every change** (Rahul, 29 Dec), so that both AI agents know the same things.

## How Rahul likes to work
- Simple English, short answers, result first, then what they need to do.
- A mockup before larger screen changes.
- Real examples and links they can check.
- Honest marks and clearly named mistakes. Developer terms explained in one line.
- Times in India time (IST).

## Technical rules
- Don't force-push or rewrite history on `main`; it is synced with Lovable.
- Don't enable Lovable Cloud, create tables from Lovable or add mock data.
- Don't commit `src/routeTree.gen.ts` or edit generated files.
- Make database changes as named migrations, and look at the live version first. **They affect users immediately.**
- Test functions with small batches: at most 3 AI-heavy calls a minute, and few Instagram look-ups.
- Don't use the shared Instagram limit for tests while visitors may need it.
- To test usage counters, use a made-up day in a rolled-back transaction. Never clear today's `ai_usage`.
- The **newest** version in `film_next_rules` goes to the test page at once; live stays on the version in `film_next_live_rules`.
- `first-look-test` is a copy of `first-look`; copy later changes by hand.
- Before changing Reel deletion or cleanup, check that eval and test Reels are protected.

## Content and safety rules
- No invented facts, reactions or numbers. No promise of views.
- No swearing. No weight-loss, diet or medicine lines.
- Don't show song lyrics.
- Don't guess relationships between people in a Reel.
- Keep look-ups to public data and keep the current deletion periods.
- India's 2026 rules require labels on AI-made video. Check the current text before building that feature.

---

# 14. Important conversations and conclusions

| Date | Topic | Conclusion |
|---|---|---|
| 2 Dec | Recommendations | A good suggestion is achievable, repeatable and not overcrowded. The app must know the person and learn from them |
| 2 to 3 Dec | Fixed hashtags | Rahul didn't want the same accounts and tags forever. Led to a demand router and a tested hashtag list. Voice must be detected from the video |
| 13 Dec | Apify credit | Hashtag discovery stopped and refreshes slowed to save money |
| 19 to 20 Dec | Two creator interviews | Editing is the biggest pain; keep scripts in the creator's voice; no heavy analytics |
| 24 to 25 Dec | Script quality | Two AI judges plus Claude; truth first; test ideas must stay out of the instructions |
| 25 Dec | Unstudied niches | Start with the creator's own best Reel, then compare with creators they like |
| 25 Dec | Singing tab showed gym Reels | One shared rule now decides if someone is really performing music |
| 25 Dec | Blank covers | Always use our own saved covers |
| 25 Dec | "A few lines of text have no impact" | Show proof, one clear thing to film and a reason to return. This led to the new report |
| 26 Dec | AI limits slowed everything | Backup model added; user limits separated from tests; later the 40% reservation |
| 26 Dec | Too much friction in scripts | Finished first lines, no brackets, three questions with free choice |
| 26 to 27 Dec | What to show after the handle | No complex charts, no generic advice, 3 ideas are what users judge |
| 27 Dec | Speed | 2 to 4 minutes is too long; numbers now come first |
| 27 Dec | Pay for a stronger model? | No. Ratings showed no real gain |
| 27 Dec | Go live | After two creators answered, Rahul asked to deploy the new report |
| 28 Dec | Homepage | One flow, one action, self-playing features |
| 28 Dec | Competitors | The creator types only their handle; Bright Data; test page plus overnight search |
| 28 Dec | UX review | Five phases agreed one at a time; script questions and script writing stay as they are |
| 29 Dec | Homepage design | A "Your next Reels" sheet at the top was tried and removed: little impact |
| 29 Dec | Shot list | The cartoon looked AI generated; replaced by a real Reel cover and the words |
| 29 Dec | Where the competitor finder goes | After the 3 ideas, never before them |
| 28 Dec | Publishing | Code goes to GitHub; Rahul publishes |

**Main lessons**
- Real creator answers are worth more than AI marks.
- One real detail from the user improves a script more than another page of instructions.
- Small models follow short reminders at the end of a prompt best, and code must check facts and counts.
- More rules stop helping quickly. After two rounds without a gain, change the approach.
- Test on several kinds of accounts. Small score differences are mostly chance.

---

# 15. Approaches we rejected and why

| Approach | Why not |
|---|---|
| Ranking by total views | Rewards big accounts, teaches small ones little |
| Fixed list of creators and hashtags | Gets stale and doesn't follow demand |
| Finding female singers through hashtags | Those tags returned almost nothing |
| Static "golden" hashtag list alone | Trends change and many preferences are not hashtags |
| Waitlist as the homepage goal | Replaced by immediate value from a handle |
| Guess-the-Reel game and several entry choices | Too many things to do; one action is clearer |
| Asking beginners a question first | Rahul wanted the app to open directly |
| 25-bar chart and category names in the report | Too complicated and generic |
| Best time to post, growth forecasts, made-up scores | Not supported by enough data |
| "Accounts your size" comparison for everyone | Only fitness has enough accounts |
| Invented "your next Reel" idea | Only 1 of 4 was good |
| Three first lines instead of ideas | Often riddle-like or not something the creator would say |
| Special rules per creator | Doesn't scale and hides weak rules |
| More and stricter idea rules | No gain, and more empty results |
| Paying for a stronger idea model now | Creators didn't prefer its lines |
| A separate fact-checker script version | Scripts became short and repetitive |
| Two models working on one script | Slightly worse than the main model alone |
| Forced minimum script length | Caused filler and repetition |
| Fill-in-the-blank first lines | Confusing; users had to delete brackets |
| Skip link for the story question | Without a real detail the script becomes general |
| Gemini voice as a user choice | Sarvam alone is simpler and suits Hindi/Hinglish |
| AI video model's own Hindi voice | Hindi wasn't properly supported when checked |
| NVIDIA, Z.ai, OpenRouter, Groq as live writers | Too slow, too busy, too few requests or weaker Hinglish |
| Apify for the competitor finder | Rahul's decision; weak for tiny accounts too |
| AI naming competitors from memory | 0 of 6 usable |
| Keyword search on Instagram for look-alikes | Mostly returns large accounts |
| Real video clips on the loading screen | They would all have to pass through our server |
| Contacting creators automatically | Rahul does this personally |
| Showing Connect Instagram on the homepage | Not available to the public yet |

---

# 16. Appendix: glossary, first steps and gaps

## Glossary

| Term | Meaning |
|---|---|
| **Breakout** | Views of at least 5 times the creator's followers |
| **Usual views** | Median views of recent Reels |
| **Hidden winner** | Low views but unusually many comments per view |
| **Quick watch** | Short video analysis; `medium-plus` / `medium_watch` in code |
| **Deep watch** | Detailed second-by-second analysis |
| **Twist** | What people think, against what the creator found |
| **First look** | The older report |
| **Flow 1, 2, 3** | Test page: full report; named creators; competitor finder |
| **WF-0 to WF-4** | Older n8n music workflows |
| **Slot** | One use counted against a daily limit |

## First steps for a new assistant
1. Read sections 8, 10, 11 and 13.
2. Ask Rahul for access to GitHub, Supabase and Lovable. Never ask for keys to be pasted in chat.
3. Check the latest commits and whether Rahul has published them.
4. Before touching a server function, download its live version.
5. Check `runs_log`, `ai_usage`, storage size and the Instagram limit before running tests.
6. Confirm the current priority with Rahul; several items wait for an answer.

## Project files worth knowing (shared project folder)
- `project-context/COMPETITOR_FINDER.md`: everything about the competitor finder.
- `script-eval/first-lines-for-chatgpt-and-gemini.md`: the finished step 5 judging file. A separate answer key exists; **never show it to the judges**.
- `script-to-video/`: sample clips, voice, captions and the joining script.
- `film-next/`: key for the 30 rated ideas.


## Gaps in this file
- The full chat from 3 to 24 December is very long and was not read message by message. That period comes from project notes, the complete commit history, saved files and selected chat pages.
- Server functions were listed and described from notes and page code; their source was not reviewed line by line.
- Row counts marked "about" are database estimates.
- Changes pushed on 29 December may not all be published yet. Check the live site.
- Outside prices and free limits are what was seen in late December 2026. Check them again before relying on them.
