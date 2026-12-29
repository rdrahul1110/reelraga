import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const navigate = vi.fn();
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));
vi.mock("@/lib/firstLook", () => ({ startScriptWith: (tip: string, about: string) => ({ k: `${about}|${tip}` }) }));
vi.mock("@/lib/supabase", () => ({ supabase: {} }));

import { FilmNext } from "@/components/explore/FilmNext";
import { evidenceCover, filmCards, ideaEvidence, recommendedFirst, stepsTag, vsUsual, type FilmCard, type FilmIdea } from "@/lib/report";

const reel = (views: number, link: string, name = "") => ({ name, views, day: "2026-08-10", link });
const idea = (line: string, p: Partial<FilmIdea> = {}): FilmIdea => ({ line, film: ["Hold the phone low", "Walk in"], reel: null, times_comments: null, song: null, source: null, ...p });
const card = (kind: FilmCard["kind"], ideas: FilmIdea[], p: Partial<FilmCard> = {}): FilmCard => ({ kind, proven: null, proof: null, hidden: false, ideas, ...p });

afterEach(cleanup);
beforeEach(() => navigate.mockClear());

describe("which idea is recommended", () => {
  it("is the repeat card when there is one, else the first, in the order they came", () => {
    const second = card("second", [idea("s")]), repeat = card("repeat", [idea("r")]), upgrade = card("upgrade", [idea("u")]);
    expect(recommendedFirst([second, repeat, upgrade]).main?.kind).toBe("repeat");
    expect(recommendedFirst([second, repeat, upgrade]).others.map((c) => c.kind)).toEqual(["second", "upgrade"]);
    expect(recommendedFirst([second, upgrade]).main?.kind).toBe("second");
  });
  it("leaves out ideas without a first line and cards without ideas", () => {
    const cards = [card("repeat", [idea("  ")]), card("second", [idea(""), idea("kept")]), card("upgrade", [])];
    expect(filmCards(cards).map((c) => [c.kind, c.ideas.map((i) => i.line)])).toEqual([["second", ["kept"]]]);
    expect(recommendedFirst(cards)).toMatchObject({ main: { kind: "second" }, others: [] });
    expect(recommendedFirst(undefined)).toEqual({ main: null, others: [] });
  });
});

describe("the evidence behind an idea", () => {
  it("compares with usual views only when both numbers are real", () => {
    expect(vsUsual(7000, 2000)).toBe("3.5× your usual views");
    expect(vsUsual(250000, 2000)).toBe("125× your usual views");
    expect(vsUsual(2010, 2000)).toBe("About your usual views");
    expect(vsUsual(900, 2000)).toBe("Below your usual views");
    expect(vsUsual(7000, 0)).toBeNull();
    expect(vsUsual(null, 2000)).toBeNull();
    expect(vsUsual(Number.NaN, 2000)).toBeNull();
    expect(vsUsual(Number.MAX_VALUE, Number.MIN_VALUE)).toBeNull();
  });
  it("links only the Reels the report names, each once", () => {
    const a = reel(7000, "https://ig/a", "Lambi Judai"), b = reel(900, "https://ig/b");
    const x = idea("l", { reel: a, like: [{ step: 1, at: 2, what: "w", reel: a }, { step: 2, at: 0, what: "w", reel: b }] });
    expect(ideaEvidence(card("repeat", [x], { proof: [7000, 5000] }), x, 2000)).toEqual([
      { name: "Lambi Judai", views: 7000, link: "https://ig/a", times: "3.5× your usual views" },
      { name: "Your Reel of 10 Aug", views: 900, link: "https://ig/b", times: "Below your usual views" },
    ]);
  });
  it("does not present a non-web reference as a link", () => {
    const x = idea("l", { reel: reel(7000, "javascript:alert(1)") });
    expect(ideaEvidence(card("repeat", [x], { proof: [7000] }), x, 2000)).toEqual([{ name: null, views: 7000, link: null, times: "3.5× your usual views" }]);
  });
  it("shows the card's view numbers as text, never as links, when no Reel is named", () => {
    const x = idea("l");
    expect(ideaEvidence(card("repeat", [x], { proof: [7444, 4953] }), x, 0)).toEqual([
      { name: null, views: 7444, link: null, times: null },
      { name: null, views: 4953, link: null, times: null },
    ]);
    expect(ideaEvidence(card("second", [x]), x, 2000)).toEqual([]);
  });
  it("uses the cover of their best Reel only for exactly that Reel", () => {
    const rows = ideaEvidence(card("repeat", [idea("l", { reel: reel(7000, "https://ig/a") })]), idea("l", { reel: reel(7000, "https://ig/a") }), 2000);
    expect(evidenceCover({ link: "https://ig/a", thumb: "a.jpg" }, rows)?.src).toBe("a.jpg");
    expect(evidenceCover({ link: "https://ig/a/", thumb: "a.jpg" }, rows)).toBeNull();
    expect(evidenceCover({ link: "https://ig/a", thumb: null }, rows)).toBeNull();
    expect(evidenceCover({ link: "https://ig/a", thumb: "a.jpg" }, [{ name: null, views: 7000, link: null, times: null }])).toBeNull();
    expect(evidenceCover(null, rows)).toBeNull();
  });
  it("counts filming steps, not shots", () => {
    expect(stepsTag(idea("l"))).toBe("2 filming steps");
    expect(stepsTag(idea("l", { film: ["One"] }))).toBe("1 filming step");
    expect(stepsTag(idea("l", { film: [] }))).toBeNull();
  });
});

describe("Film this next", () => {
  const a = reel(7000, "https://ig/a", "Lambi Judai");
  const repeat = card("repeat", [idea("First line one", { reel: a, like: [{ step: 2, at: 2, what: "w", reel: a }], song: { title: "Saiyaara", rank: 3, up: true }, source: { title: "Raga", link: "https://w/raga", quote: "A raga is a mode." } }), idea("First line two")], { proven: true, proof: [7000, 5000] });
  const second = card("second", [idea("Second card line", { reel: reel(3000, "https://ig/c", "Chai") }), idea("Second card other")]);
  const upgrade = card("upgrade", [idea("Upgrade line", { reel: reel(900, "https://ig/d", "Old one") })]);

  it("shows one recommended idea with its real evidence and folds the others", () => {
    render(<FilmNext cards={[second, repeat, upgrade]} usual={2000} about="singing" best={{ link: "https://ig/a", thumb: "a.jpg" }} />);
    const main = screen.getByText("Recommended for you").closest("article")!;
    expect(within(main).getByRole("heading", { name: "“First line one”" })).toBeTruthy();
    expect(within(main).getByText("2 of your best Reels use this idea: 7,000 and 5,000 views.")).toBeTruthy();
    expect(within(main).getByRole("link", { name: /Lambi Judai.*7,000 views.*3\.5× your usual views/ }).getAttribute("href")).toBe("https://ig/a");
    expect(within(main).getByRole("link", { name: "Open Lambi Judai on Instagram" }).querySelector("img")?.getAttribute("src")).toBe("a.jpg");
    expect(within(main).getByText("2 filming steps")).toBeTruthy();
    // what was on the card before is still there
    expect(within(main).getByRole("link", { name: "Wikipedia, Raga" })).toBeTruthy();
    expect(within(main).getByRole("link", { name: "Like in your 7,000-view Reel, at 2 seconds" })).toBeTruthy();
    expect(within(main).getByText(/Saiyaara is number 3 on the India chart and going up/)).toBeTruthy();
    const toggle = screen.getByRole("button", { name: "See 2 other ideas" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(document.getElementById(toggle.getAttribute("aria-controls")!)?.hidden).toBe(true);
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("heading", { name: "“Second card line”" })).toBeTruthy();
    expect(screen.getByText("Your Reel “Old one” got only 900 views. This one starts with your best idea.")).toBeTruthy();
  });
  it("has no cover without an exact match and no toggle with one idea", () => {
    render(<FilmNext cards={[repeat]} usual={2000} about={null} best={{ link: "https://ig/other", thumb: "o.jpg" }} />);
    expect(document.querySelector("img")).toBeNull();
    expect(screen.queryByRole("button", { name: /See \d+ other idea/ })).toBeNull();
    expect(screen.getByRole("link", { name: /Lambi Judai/ })).toBeTruthy();
  });
  it("opens the script with the idea on screen, also after Another idea and on the other cards", () => {
    render(<FilmNext cards={[repeat, second]} usual={2000} about="singing" />);
    const main = screen.getByText("Recommended for you").closest("article")!;
    fireEvent.click(within(main).getByRole("button", { name: /Make this Reel/ }));
    expect(navigate).toHaveBeenLastCalledWith({ to: "/script/new", search: { k: "singing|Start with: “First line one”" } });
    fireEvent.click(within(main).getByRole("button", { name: "Another idea" }));
    expect(within(main).getByRole("heading", { name: "“First line two”" })).toBeTruthy();
    fireEvent.click(within(main).getByRole("button", { name: /Make this Reel/ }));
    expect(navigate).toHaveBeenLastCalledWith({ to: "/script/new", search: { k: "singing|Start with: “First line two”" } });
    // the other card keeps its own choice while folded
    const toggle = screen.getByRole("button", { name: "See 1 other idea" });
    fireEvent.click(toggle);
    const other = screen.getByRole("heading", { name: "“Second card line”" }).closest("article")!;
    fireEvent.click(within(other).getByRole("button", { name: "Another idea" }));
    fireEvent.click(toggle);
    fireEvent.click(toggle);
    fireEvent.click(within(other).getByRole("button", { name: "Make this Reel" }));
    expect(navigate).toHaveBeenLastCalledWith({ to: "/script/new", search: { k: "singing|Start with: “Second card other”" } });
    expect(navigate).toHaveBeenCalledTimes(3);
  });
  it("falls back to the general script when the niche is unknown", () => {
    render(<FilmNext cards={[upgrade]} usual={0} about={null} />);
    fireEvent.click(screen.getByRole("button", { name: /Make this Reel/ }));
    expect(navigate).toHaveBeenLastCalledWith({ to: "/script/new", search: { k: "general|Start with: “Upgrade line”" } });
    expect(screen.queryByText(/your usual views/i)).toBeNull();
  });
});
