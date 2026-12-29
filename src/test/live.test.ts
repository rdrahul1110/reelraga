import { isBlankAnswer, saysNoSpeech } from "@/lib/format";
import { newPeopleLine, reportFix, reportLines, splitSummary } from "@/lib/reportCard";
import { focusState, focusVerdict, progressLine, smallWin, usualFromSeries, weakestMetric } from "@/lib/loop";
import { buildStylePlan, styleLabelText, styleReachLine, styleWhyLines } from "@/lib/stylePlan";
import { describe, expect, it } from "vitest";
import { breakoutTarget, checkinVerdict, ownNumbers } from "@/lib/checkin";
import { applyToggle } from "@/lib/feedback";
import { asksLabel, breakoutLabel, countHint, earlyReason, fmtCount, fmtReach, fmtVsFollowers, isBreakout, lifestyleFinding, momentLabel, parseCount, reasonGroup, songFitLabels, songMoveLabel, songRole, strongBasics, topBasics } from "@/lib/format";
import { cleanProfile, profilePayload } from "@/lib/local";

describe("number formatting", () => {
  it("formats views and followers like 443K, 1.97M, 3,379", () => {
    expect(fmtCount(443187)).toBe("443K");
    expect(fmtCount(1_970_000)).toBe("1.97M");
    expect(fmtCount(3379)).toBe("3,379");
  });
  it("formats reach like 131× and one decimal under 10", () => {
    expect(fmtReach(131.2)).toBe("131×");
    expect(fmtReach(5.5)).toBe("5.5×");
  });
  it("calls a Reel a breakout at 5× reach or more", () => {
    expect(isBreakout(5)).toBe(true);
    expect(isBreakout(4.9)).toBe(false);
    expect(isBreakout(null)).toBe(false);
  });
});

describe("numbers people type", () => {
  it.each([
    ["1200", 1200], ["1,200", 1200], ["1 200", 1200], ["1.2K", 1200], ["1.2 k views", 1200], ["12k+", 12000], ["1 lakh", 100000], ["1.5L", 150000], ["1,00,000", 100000], ["2 lakhs", 200000], ["1.97M", 1970000], ["1.5 crore", 15000000], ["0", 0],
  ])("reads %s as %i", (text, n) => expect(parseCount(text)).toBe(n));
  it.each(["", "abc", "1.2", "1.2.3K", "-5", "12 likes", "k"])("doesn't guess at %j", (text) => expect(parseCount(text)).toBeNull());
  it("shows what it understood only when that isn't already on screen", () => {
    expect(countHint("1 lakh")).toBe("= 1,00,000");
    expect(countHint("1.2K")).toBe("= 1,200");
    expect(countHint("1200")).toBeNull();
    expect(countHint("abc")).toBeNull();
  });
  it("says what a multiple is compared with", () => {
    expect(fmtVsFollowers(1851)).toBe("1,851× followers");
    expect(fmtVsFollowers(null)).toBe("");
  });
});

describe("profile sent to the data source", () => {
  it("omits what the user skipped and defaults the window to 30 days", () => {
    const p = cleanProfile({ genre: "bollywood", sub_style: undefined, followers: undefined, can_film_at: [] });
    expect(p).toEqual({ genre: "bollywood" });
    expect(profilePayload(p, "sid", 30)).toEqual({ genre: "bollywood", time_window: 30, session_id: "sid", limit: 30 });
  });
});

describe("reactions", () => {
  const counts = { love: 2, made_one: 0, cant_sing: 0, saved: 0 };
  it("toggles love on and off with the count", () => {
    const on = applyToggle([], counts, "love");
    expect(on).toMatchObject({ on: true, mine: ["love"], counts: { love: 3 } });
    const off = applyToggle(on.mine, on.counts, "love");
    expect(off).toMatchObject({ on: false, mine: [], counts: { love: 2 } });
  });
});

describe("plan basics", () => {
  const items = [
    { label: "Length", proof: "1 of 10 breakouts" },
    { label: "Sound", proof: "7 of 10 breakouts" },
    { label: "Part", proof: "9 of 10 breakouts" },
    { label: "Light", proof: "5 of 10 breakouts" },
    { label: "Ending", proof: "2 of 10 breakouts" },
    { label: "Ten", proof: "10 of 18 breakouts" },
  ];
  it('skips rows whose proof starts with "1 of"', () => {
    expect(strongBasics(items).map((i) => i.label)).toEqual(["Sound", "Part", "Light", "Ending", "Ten"]);
  });
  it("picks the 3 best-proven basics for the shoot card", () => {
    expect(topBasics(items).map((i) => i.label)).toEqual(["Ten", "Part", "Sound"]);
  });
});

describe("check-in", () => {
  it("targets 5× followers, falling back to 5× usual views", () => {
    expect(breakoutTarget({ followers: 3000, usual_views: 2000 })).toBe(15000);
    expect(breakoutTarget({ usual_views: 2000 })).toBe(10000);
    expect(breakoutTarget({})).toBeNull();
  });
  it("gives the right verdict", () => {
    const p = { followers: 3000, usual_views: 2000 };
    expect(checkinVerdict(15000, p)).toEqual({ kind: "breakout" });
    expect(checkinVerdict(6000, p)).toEqual({ kind: "multiple", times: 3 });
    expect(checkinVerdict(900, p)).toEqual({ kind: "not_yet" });
  });
  it("says nothing about how it did when they gave no numbers", () => {
    expect(checkinVerdict(300, {})).toEqual({ kind: "logged" });
    expect(checkinVerdict(300, ownNumbers({ followers: 50 }))).toEqual({ kind: "logged" });
  });
  it("uses only numbers that are really theirs", () => {
    expect(ownNumbers({ followers: 500 })).toEqual({}); // "Under 1K"
    expect(ownNumbers({ followers: 500, followers_exact: true })).toEqual({ followers: 500 });
    expect(ownNumbers({ followers: 1234 })).toEqual({ followers: 1234 }); // typed before we kept followers_exact
    expect(breakoutTarget(ownNumbers({ followers: 3000, usual_views: 800 }))).toBe(4000);
    expect(profilePayload({ followers: 500, followers_exact: true }, "sid")).toEqual({ followers: 500, time_window: 30, session_id: "sid" });
  });
});

describe("why it worked", () => {
  it("labels breakouts and the rest", () => {
    expect(breakoutLabel(6)).toBe("Breakout");
    expect(breakoutLabel(1.4)).toBe("Not a breakout");
    expect(breakoutLabel(null)).toBeNull();
  });
  it("splits reasons into visuals and audio", () => {
    expect(reasonGroup("text_style")).toBe("visual");
    expect(reasonGroup("duration_bucket")).toBe("visual");
    expect(reasonGroup("hook_type")).toBe("audio");
    expect(reasonGroup("emotional_angle")).toBe("audio");
    expect(reasonGroup(null)).toBe("visual");
  });
});

describe("songs to cover", () => {
  it("picks the role from the instrument", () => {
    expect(songRole("guitar")).toBe("guitarist");
    expect(songRole("keys")).toBe("singer");
    expect(songRole(undefined)).toBe("singer");
  });
  it("labels movement honestly", () => {
    expect(songMoveLabel("new", null)).toBe("New");
    expect(songMoveLabel("up", 12)).toBe("↑ 12");
    expect(songMoveLabel("down", -4)).toBe("↓ 4");
    expect(songMoveLabel(null, null)).toBeNull();
  });
  it("shows labels that fit the role", () => {
    const s = { vocal_difficulty: "easy", guitar_hook: "famous_riff", solo_guitar_friendly: true, mood: "sad" };
    expect(songFitLabels(s, "singer")).toEqual(["Easy to sing", "Sad"]);
    expect(songFitLabels(s, "guitarist")).toEqual(["Famous riff", "Works with just a guitar", "Sad"]);
  });
});

describe("early look findings", () => {
  it("turns a tag count into a plain sentence", () => {
    expect(lifestyleFinding({ field: "cta", value: "comment_keyword", n: 11, total: 22 })).toBe("11 of 22 ask viewers to comment a word to get the links");
    expect(lifestyleFinding({ field: "face_first_second", value: "true", n: 20, total: 25 })).toBe("20 of 25 show the creator's face in the first second");
    expect(lifestyleFinding({ field: "unknown_field", value: "x", n: 1, total: 2 })).toBeNull();
  });
});

describe("be early songs", () => {
  it("explains why a song is early", () => {
    expect(earlyReason({ is_new: false, climb: 14, peer_reels: 0 })).toBe("Up 14 places in a few days · no creator like you has covered it yet");
    expect(earlyReason({ is_new: true, climb: null, peer_reels: 1 })).toBe("New on the charts · only 1 creator like you has covered it");
  });
  it("labels a calendar moment", () => {
    expect(momentLabel({ name: "Christmas", days_until: 10 })).toBe("Christmas in 10 days");
    expect(momentLabel({ name: "Lohri", days_until: 1 })).toBe("Lohri tomorrow");
    expect(momentLabel(null)).toBeNull();
  });
});

describe("fashion & GRWM plan", () => {
  const t = (key: string, value: string, value_label: string, same_n = 3, total = 30) => ({ key, label: key, group: "look" as const, value, value_label, same_n, total });
  const reel = {
    niche: "grwm" as const,
    first_3s_text: "POV: 5 min look",
    audio_name: null,
    duration_sec: 14.6,
    hashtags: ["grwm", "makeup"],
    tags: [t("hook_type", "transition_reveal", "Transition reveal", 7, 32), t("audio_type", "trending_audio", "Trending audio"), t("setting", "bedroom", "Bedroom"), t("cta", "none", "None")],
  };
  it("labels and reach lines", () => {
    expect(styleLabelText("breakout")).toBe("Breakout");
    expect(styleReachLine({ own_x: 8.46, reach_x: 4.03 })).toBe("8.5× their usual views");
    expect(styleReachLine({ own_x: 1, reach_x: 0.25 })).toBe("0.3× their followers");
  });
  it("explains what the Reel does with peer counts", () => {
    const why = styleWhyLines(reel);
    expect(why[0]).toEqual({ group: "Opening", text: "Opens with: transition reveal", share: "7 of 32 GRWM Reels do this" });
    expect(why.some((w) => w.text.startsWith("Asks viewers"))).toBe(false);
  });
  it("builds a 5-stage plan from the tags", () => {
    const plan = buildStylePlan(reel);
    expect(plan.map((s) => s.id)).toEqual(["setup", "opening", "film", "edit", "post"]);
    expect(plan[1]!.steps[0]!.detail).toContain("before");
    expect(plan[3]!.steps.find((s) => s.id === "edit:length")?.detail).toBe("Aim for about 15 seconds, like this Reel.");
    expect(plan[4]!.steps.find((s) => s.id === "post:hashtags")?.detail).toContain("#grwm #makeup");
  });
});

describe("follower requests", () => {
  it("counts askers", () => {
    expect(asksLabel(1)).toBe("Asked by 1 follower");
    expect(asksLabel(4)).toBe("Asked by 4 followers");
  });
});

describe("reel report card", () => {
  const reel = { ig_media_id: "1", views: 1628, reach: 1117, likes: 52, comments: 18, shares: 63, saved: 5, avg_watch_ms: 6122, skip_rate: 65.3, stay_pct: 34.7, spread_per_1k: 41.8, too_early: false };
  const usual = { stay_pct: 45, avg_watch_ms: 6500, spread_per_1k: 8, views: 1200, reels: 20 };
  it("says each number in plain words against your usual", () => {
    const lines = reportLines(reel, usual);
    expect(lines.map((l) => [l.id, l.mark])).toEqual([["hook", "low"], ["watch", "ok"], ["spread", "good"]]);
    expect(lines[0]!.text).toBe("3 in 10 people kept watching past the first 3 seconds");
    expect(lines[2]!.text).toBe("68 people shared or saved it, 5.2× your usual");
  });
  it("picks the weakest number to fix, and waits 72 hours", () => {
    expect(reportFix(reel, reportLines(reel, usual))).toContain("first 3 seconds");
    expect(reportFix({ ...reel, too_early: true }, [])).toContain("72 hours");
  });
  it("only claims new people when reach beats followers", () => {
    expect(newPeopleLine(1117, 1148)).toBeNull();
    expect(newPeopleLine(2000, 1148)).toContain("At least 852");
  });
  it("summarises followers vs new people", () => {
    const s = splitSummary({ follower: 11, non_follower: 102, days: 28 });
    expect(s?.newPct).toBe(90);
    expect(s?.headline).toBe("9 in 10 accounts you reached didn't follow you");
  });
});

describe("post -> improve -> post loop", () => {
  const mk = (i: number, stay: number, watch: number, spread: number, early = false) => ({
    ig_media_id: String(i), posted_at: `2026-08-${String(i).padStart(2, "0")}`, views: 1000, reach: 800, likes: 50, comments: 5, shares: 5, saved: 5,
    avg_watch_ms: watch, skip_rate: 100 - stay, stay_pct: stay, spread_per_1k: spread, too_early: early,
  });
  const usual = { stay_pct: 45, avg_watch_ms: 7000, spread_per_1k: 8, views: 1000, reels: 10 };
  const s = [mk(1, 30, 7000, 8), mk(2, 46, 7100, 8), mk(3, 50, 7000, 9), mk(4, 45, 5000, 8), mk(5, 47, 7800, 8), mk(6, 55, 8000, 30, true)];
  it("starts with the weakest number and turns it into a habit after 2 wins", () => {
    expect(weakestMetric(s[0]!, usual)).toBe("hook");
    expect(focusState(s, usual)).toEqual({ focus: "watch", streak: 1, habits: ["hook"], lastMet: true, lastFocus: "watch" });
  });
  it("shows progress, small wins and whether the focus was met", () => {
    expect(progressLine(s, "hook")?.text).toBe("Hook: 4 in 10 → 5 in 10 stayed");
    expect(smallWin(s[4]!, s)).toBe("Your best watch time in your last 5 Reels");
    expect(focusVerdict(s[4]!, usual, "watch")?.met).toBe(true);
  });
  it("works out the usual from the creator's own Reels", () => {
    expect(usualFromSeries(s)?.stay_pct).toBe(46);
  });
});

describe("bestPartLine", () => {
  it("joins the time in the original and what peers sing", async () => {
    const { bestPartLine } = await import("@/lib/format");
    expect(bestPartLine({ start_sec: 116, end_sec: 140, part: "chorus", peers: { total: 5, chorus: 5, verse: 0, intro: 0 } })).toEqual({
      line: "Sing the chorus",
      detail: "1:56–2:20 in the original · 5 of 5 creators sing this part",
    });
    expect(bestPartLine({ start_sec: null, end_sec: null, part: null, peers: { total: 3, chorus: 2, verse: 0, intro: 1 } })?.detail).toBe("2 of 3 creators sing this part");
    expect(bestPartLine(null)).toBeNull();
  });
});

describe("igEmbedUrl", () => {
  it("turns Reel/post links into Instagram's official embed", async () => {
    const { igEmbedUrl, igMeasuredHeight } = await import("@/lib/igEmbed");
    expect(igEmbedUrl("https://www.instagram.com/reel/DdEXT8gowWc/?igsh=x")).toBe("https://www.instagram.com/reel/DdEXT8gowWc/embed/");
    expect(igEmbedUrl("https://www.instagram.com/p/DdEXT8gowWc/")).toBe("https://www.instagram.com/p/DdEXT8gowWc/embed/");
    expect(igEmbedUrl("https://youtube.com/watch?v=1")).toBeNull();
    expect(igMeasuredHeight('{"type":"MEASURE","details":{"height":712}}')).toBe(712);
    expect(igMeasuredHeight("nope")).toBeNull();
  });
});

describe("scripts preview", () => {
  it("counts scripts left per day and resets the next day", async () => {
    const { scriptsLeft, SCRIPTS_PER_DAY } = await import("@/lib/scriptsPreview");
    expect(scriptsLeft({ day: "2026-12-20", used: 2 }, "2026-12-20")).toBe(SCRIPTS_PER_DAY - 2);
    expect(scriptsLeft({ day: "2026-12-20", used: 9 }, "2026-12-20")).toBe(0);
    expect(scriptsLeft({ day: "2026-12-19", used: 3 }, "2026-12-20")).toBe(SCRIPTS_PER_DAY);
  });
  it("beat plans fill the whole length and scripts end on time", async () => {
    const { beatPlan, buildScript, PREVIEW_REELS } = await import("@/lib/scriptsPreview");
    for (const len of [15, 30, 60] as const) {
      expect(beatPlan(len).reduce((a, b) => a + b.share, 0)).toBeCloseTo(1, 5);
      const s = buildScript(PREVIEW_REELS[0]!, { start: ["skinny"], beliefs: ["discipline"], hardest: "diet", detail: "" }, { len, lang: "english", mode: "spoken", angle: "start", belief: "discipline", variant: 0 });
      expect(s.lines[0]!.kind).toBe("hook");
      expect(s.lines.at(-1)!.end).toBe(len);
    }
  });
});

describe("fitness niche", () => {
  it("names the niche and reads fitness findings", async () => {
    const { styleNicheWord, lifestyleFinding } = await import("@/lib/format");
    expect(styleNicheWord("fitness")).toBe("fitness");
    expect(styleNicheWord("grwm")).toBe("GRWM");
    expect(lifestyleFinding({ field: "format", value: "text_over_broll", n: 3, total: 5 })).toBe("3 of 5 are text or a quote over gym footage, no voice");
    expect(lifestyleFinding({ field: "quote_source", value: "own_words", n: 1, total: 5 })).toBe("1 of 5 use the creator's own words");
  });
  it("sends fitness to the style feed", async () => {
    const { discoverPath, isStyleNiche } = await import("@/lib/landing");
    expect(isStyleNiche("fitness")).toBe(true);
    expect(discoverPath("fitness", false)).toBe("/style");
  });
});

describe("style reach line", () => {
  it("switches to followers when 'their usual' explodes", async () => {
    const { styleReachLine } = await import("@/lib/stylePlan");
    expect(styleReachLine({ own_x: 5191, reach_x: 42.55 })).toBe("43× their followers");
    expect(styleReachLine({ own_x: 3.2, reach_x: 1.1 })).toBe("3.2× their usual views");
  });
});

describe("scripts preview variety", () => {
  it("picks an unused angle and belief next, so scripts from the same answers differ", async () => {
    const { freshAngle, freshBelief, buildScript, PREVIEW_REELS } = await import("@/lib/scriptsPreview");
    const story = { start: ["skinny"], beliefs: ["discipline", "sleep"], hardest: "diet", detail: "52 kg at 19" };
    const h = [{ reel: "x", angle: "start" as const, belief: "discipline", at: "" }];
    expect(freshAngle([])).toBe("start");
    expect(freshAngle(h)).not.toBe("start");
    expect(freshBelief(story, h)).toBe("sleep");
    const a = buildScript(PREVIEW_REELS[0]!, story, { len: 30, lang: "english", mode: "spoken", angle: "start", belief: "discipline", variant: 0 });
    const b = buildScript(PREVIEW_REELS[0]!, story, { len: 30, lang: "english", mode: "spoken", angle: "belief", belief: "sleep", variant: 1 });
    expect(a.lines.map((l) => l.say).join()).not.toBe(b.lines.map((l) => l.say).join());
    expect(a.lines[1]!.say).toContain("52 kg at 19");
  });
});

describe("script voice text", () => {
  it("reads spoken lines, or screen text for text-only scripts", async () => {
    const { buildScript, scriptForVoice, PREVIEW_REELS } = await import("@/lib/scriptsPreview");
    const story = { start: ["skinny"], beliefs: ["discipline"], hardest: "diet", detail: "" };
    const o = { len: 15 as const, lang: "english" as const, angle: "start" as const, belief: "discipline", variant: 0 };
    const spoken = buildScript(PREVIEW_REELS[0]!, story, { ...o, mode: "spoken" });
    const text = buildScript(PREVIEW_REELS[0]!, story, { ...o, mode: "text" });
    expect(scriptForVoice(spoken, "spoken")).toContain(spoken.lines[1]!.say);
    expect(scriptForVoice(text, "text")).toContain(text.lines[0]!.screen);
  });
});

describe("coming-soon page", () => {
  it("offers Fitness and opens its feed", async () => {
    const { NICHES, nicheById } = await import("@/lib/landing");
    expect(NICHES.map((n) => n.id)).toContain("fitness");
    expect(nicheById("fitness")?.mode).toBe("app");
  });
});

describe("landing niche switch", () => {
  it("the landing pick overrides the niche saved earlier", async () => {
    const { openFreeApp, startAnswersStore } = await import("@/lib/landing");
    startAnswersStore.set({ niche: "fitness", size: "1k10k", goal: "views", done: true });
    expect(openFreeApp("singing")).toBe("/start");
    expect(startAnswersStore.get().niche).toBe("singing");
    expect(startAnswersStore.get().size).toBe("1k10k");
  });
});

describe("watch-first moments", () => {
  const tag = (key: string, value: string) => ({ key, label: key, group: "what" as const, value, value_label: value, same_n: 1, total: 1 });
  it("builds 3 moments from tags: hook, middle, end", async () => {
    const { buildMoments, recipeChips } = await import("@/lib/moments");
    const r = { duration_sec: 15, first_3s_text: "MEESHO FINDS", tags: [tag("hook_type", "result_first"), tag("format", "try_on_haul"), tag("cta", "comment_keyword"), tag("shot_type", "tripod_full_body")] };
    const b = buildMoments(r);
    expect(b.source).toBe("tags");
    expect(b.moments.map((m) => m.key)).toEqual(["hook", "middle", "end"]);
    expect(b.moments[0]!.frame).toBe("fullbody");
    expect(recipeChips(r).map((c) => c.key)).toContain("cta");
  });
  it("prefers the saved timeline and keeps the hook first", async () => {
    const { buildMoments } = await import("@/lib/moments");
    const tl = [
      { start: 0, end: 2, beat: "hook", shot: "Holding up the product", text: "Tell me this isn't" },
      { start: 2, end: 6, beat: "setup", shot: "Applying it", text: null },
      { start: 6, end: 13, beat: "demo", shot: "Showing her lips", text: null },
      { start: 13, end: 20, beat: "cta", shot: "Clipping it to a bag", text: null },
    ];
    const b = buildMoments({ duration_sec: 20, first_3s_text: null, tags: [], timeline: tl });
    expect(b.source).toBe("timeline");
    expect(b.moments[0]!.start).toBe(0);
    expect(b.moments.map((m) => m.start)).toEqual([0, 6, 13]);
  });
});

describe("moment wording", () => {
  it("never says 'talks to camera' on a Reel with no talking", async () => {
    const { buildMoments } = await import("@/lib/moments");
    const tag = (key: string, value: string) => ({ key, label: key, group: "what" as const, value, value_label: value, same_n: 1, total: 1 });
    const m = buildMoments({ duration_sec: 12, first_3s_text: null, tags: [tag("hook_type", "talking_to_camera"), tag("audio_type", "trending_audio")] }).moments[0]!;
    expect(m.title).toBe("Looks straight into the camera");
  });
});

describe("deep watch labels", () => {
  it("formats humour keys and clock", async () => {
    const { humourLabel, clockFromSec } = await import("@/lib/format");
    expect(humourLabel("self_roast")).toBe("Roasts herself");
    expect(humourLabel("new_style")).toBe("new style");
    expect(clockFromSec(30)).toBe("0:30");
    expect(clockFromSec(84)).toBe("1:24");
  });
});

describe("moments from deep watch", () => {
  it("uses the 3 deep-watch moments when present, else falls back", async () => {
    const { buildMoments, clockToSec } = await import("@/lib/moments");
    expect(clockToSec("1:03-1:06")).toBe(63);
    const dw: any = {
      top_moments: [
        { start_sec: 22, t: "0:22", title: "Guitar joke", notice: "n1", why: "w1", try_it: "t1" },
        { start_sec: 40, t: "0:40", title: "Dry skin", notice: "n2", why: "w2", try_it: "t2" },
        { t: "1:03", title: "Broken camera", notice: "n3", why: "w3", try_it: "t3" },
      ],
      timeline: [{ t: "0:19-0:22", visual: "holds guitar", spoken: "Next", screen_text: "Guitar" }, { t: "0:22-0:25", visual: "hugs guitar", spoken: "Bilkul bhi nahi", screen_text: null }],
    };
    const b = buildMoments({ tags: [], duration_sec: 84, first_3s_text: null, deep_watch: dw });
    expect(b.source).toBe("deep");
    expect(b.moments.map((m) => m.start)).toEqual([22, 40, 63]);
    expect(b.moments[0]!.shot).toBe("hugs guitar");
    expect(b.moments[0]!.why).toBe("w1");
    expect(buildMoments({ tags: [], duration_sec: 20, first_3s_text: null, deep_watch: null }).source).toBe("tags");
  });
});

describe("deep watch checklist answers", () => {
  it("turns answer keys into plain words and leaves free text alone", async () => {
    const { answerLabel } = await import("@/lib/format");
    expect(answerLabel("starts_mid_action")).toBe("Starts mid action");
    expect(answerLabel("0:22 she hits the high note")).toBe("0:22 she hits the high note");
    expect(answerLabel("yes")).toBe("yes");
  });
});

describe("deep-watch shoot plan", () => {
  it("keeps the setup stage, then opening, beats with fill-ins, delivery, edit and checks", async () => {
    const { deepStylePlan } = await import("@/lib/stylePlan");
    const setup = { id: "setup" as const, title: "Set up", steps: [{ id: "setup:place", title: "Pick your spot", detail: "x" }] };
    const p = { idea: "i", length: "15s", opening: [{ title: "o", detail: "d" }], beats: [{ t: "0:00-0:03", title: "Hook", detail: "d", fill: "your move" }],
      edit: [{ title: "e", detail: "d" }], delivery: [{ title: "v", detail: "d" }], before_post: ["Is the feat in the first 12s?"] };
    const out = deepStylePlan(p, [setup, { id: "opening", title: "old", steps: [] }]);
    expect(out.map((s) => s.id)).toEqual(["setup", "opening", "film", "deliver", "edit", "post"]);
    expect(out[2]!.steps[0]!.fill).toBe("your move");
    expect(out[2]!.steps[0]!.title).toBe("0:00-0:03 · Hook");
  });
});

describe("make it mine labels", () => {
  it("labels profile chips and beat budgets in plain words", async () => {
    const { mineLabel, beatBudgetLine } = await import("@/lib/format");
    expect(mineLabel("face_talking")).toBe("Face + talking");
    expect(mineLabel("office_desk")).toBe("Desk");
    expect(mineLabel("unknown_place")).toBe("unknown place");
    expect(beatBudgetLine(12, 4)).toBe("12 words · 4s");
    expect(beatBudgetLine(1)).toBe("1 word");
  });
});

describe("script writer helpers", () => {
  it("formats reel clock and checks if a beat's words fit its time", async () => {
    const { reelClock, beatWordFit } = await import("@/lib/format");
    expect(reelClock(7)).toBe("0:07");
    expect(reelClock(75)).toBe("1:15");
    const fit = beatWordFit([{ text: "Diwali sale mein raat do baje", pause_after: 0.5 }, { text: "Myntra pe scroll", pause_after: 0 }], 4, 4.1);
    expect(fit.words).toBe(9);
    expect(fit.max).toBe(16);
  });
});

describe("deep / quick watch card hides empty values", () => {
  it("treats none, 0, n/a and 'no talking' style answers as empty", () => {
    for (const v of ["none", "None.", "0", 0, "n/a", "no_talking", "No reveal", "unsure", "", null, "No"]) expect(isBlankAnswer(v)).toBe(true);
  });
  it("keeps real answers", () => {
    for (const v of ["0:53", "emotional", "Face mid", "2", "Nobody takes you seriously", "no money for trainer"]) expect(isBlankAnswer(v)).toBe(false);
  });
  it("spots a 'no speech' language line", () => {
    expect(saysNoSpeech("No speech or talking in this video, only a Tamil song plays in the background.")).toBe(true);
    expect(saysNoSpeech("Spoken entirely in casual Hinglish.")).toBe(false);
  });
});

describe("shot list timing", () => {
  const shots = [{ n: 1, words: 10, pause_after: 0.5, t0: 0, t1: 4 }, { n: 2, words: 0, pause_after: 0, t0: 4, t1: 6 }];
  it("follows the real voice clips, and keeps silent shots", async () => {
    const { shotTiming } = await import("@/lib/shotList");
    const r = shotTiming(shots, [{ n: 1, dur: 3 }]);
    expect(r.shots[0]!.t1).toBeCloseTo(3.35);
    expect(r.total).toBeCloseTo(5.35);
  });
  it("uses a relaxed pace without a voice", async () => {
    const { shotTiming } = await import("@/lib/shotList");
    expect(shotTiming(shots).shots[0]!.t1).toBeCloseTo(10 / 2.7 + 0.85);
  });
});
