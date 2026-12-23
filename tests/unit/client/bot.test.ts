// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { actFor, mountBot } from "@/client/bot";

describe("actFor: real trace steps to what the robot does", () => {
  it.each([
    ["intent", "work · 0.95 confidence", "ok", "read"],
    ["retrieval", "6 facts by meaning", "info", "shelf"],
    ["model", "gpt-oss-120b · 486ms · answered", "ok", "type"],
    ["model", "gpt-oss-120b timed out → gpt-oss-20b", "err", "fallback"],
    ["model", "offline · taken down by visitor", "err", "offline"],
    ["model", "chain ordered by availability: a → b", "info", null],
    ["grounding", "all 2 sentences checked", "ok", "check"],
    ["harness", "topped up the next-step chips", "info", null],
    ["outage", "model restored", "ok", "idle"],
  ])("%s (%s, %s) → %s", (step, detail, level, act) => expect(actFor(step, detail, level)).toBe(act));
});

describe("mountBot", () => {
  let el: Element, seen: string[];
  beforeEach(() => {
    vi.useFakeTimers(); document.body.innerHTML = '<svg data-act="idle"></svg>'; el = document.querySelector("svg")!; seen = [];
  });
  afterEach(() => vi.useRealTimers());
  const mount = (still = false) => mountBot(el, { still, say: () => seen.push((el as SVGElement).dataset.act!) });

  it("shows every act of a fast run in order, and stays at the second desk after a failure", () => {
    const bot = mount();
    (["read", "read", "shelf", "fallback", "type", "check", "done", "idle"] as const).forEach((a) => bot.act(a));
    vi.runAllTimers();
    expect(seen).toEqual(["read", "shelf", "fallback", "check", "done", "idle"]);
    expect(el.hasAttribute("data-broken")).toBe(false);
  });
  it("a new question drops what was still waiting and starts at the main desk", () => {
    const bot = mount();
    (["read", "shelf", "fallback", "check"] as const).forEach((a) => bot.act(a));
    bot.act("read"); bot.act("type");
    vi.runAllTimers();
    // one "read" per question; the shelf, the failure and the check of the dropped one never play
    expect(seen).toEqual(["read", "read", "type"]);
  });
  it("does nothing for reduced motion or a missing scene", () => {
    mount(true).act("type"); mountBot(null).act("type"); vi.runAllTimers();
    expect(seen).toEqual([]); expect((el as SVGElement).dataset.act).toBe("idle");
  });
});
