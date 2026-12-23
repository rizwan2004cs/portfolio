// Moves the pixel robot in BotScene. One attribute (data-act) says what it is doing and CSS draws it; this file decides
// where it stands and makes sure each act stays up long enough to be seen when real steps arrive faster than that.
export type Act = "idle" | "read" | "shelf" | "type" | "fallback" | "check" | "done" | "offline";

/** Where it stands for each act; an act without a place is done wherever it already is. */
const AT: Partial<Record<Act, number>> = { idle: 31, read: 31, shelf: 18, offline: 18, type: 34, fallback: 71 };
export const SAYS: Record<Act, string> = {
  idle: "", read: "reading the question", shelf: "looking through his facts", type: "writing", fallback: "model failed · using the next one",
  check: "checking it against his facts", done: "done", offline: "model offline · answering from his facts",
};
const HOLD = 400, PER_UNIT = 14; // ms an act stays up; ms to walk one pixel

/** The act for one real trace step, or null when the step is bookkeeping the scene doesn't show. */
export function actFor(step: string, detail: string, level: string): Act | null {
  if (step === "outage") return level === "err" ? "offline" : "idle";
  if (step === "model") return level === "err" ? (/offline|no model/.test(detail) ? "offline" : "fallback") : level === "ok" ? "type" : null;
  if (step === "handoff") return "fallback";
  if (step === "fallback" || step === "budget") return "offline";
  if (step === "retrieval" || step === "facts" || step === "cache") return "shelf";
  if (step === "working") return "type";
  if (step === "grounding" || step === "self-check" || step === "output guard") return "check";
  if (step === "intent" || step === "guard" || step === "scope" || step === "clarify" || step === "typos") return "read";
  return null;
}

export interface Bot { act(a: Act): void; stop(): void }

/** `still` (reduced motion) keeps the robot in its resting pose: nothing moves and nothing swaps. */
export function mountBot(el: Element | null, opts: { still?: boolean; hold?: number; say?: (line: string) => void } = {}): Bot {
  const svg = el as SVGElement | null;
  if (!svg || opts.still) return { act() {}, stop() {} };
  let x = AT.idle!, now: Act = "idle", last: Act = "idle", timer = 0, broken = false;
  const queue: Act[] = [];
  const next = () => {
    timer = 0;
    const a = queue.shift();
    if (!a) return;
    now = a;
    if (a === "read" || a === "idle") broken = false; // a new question starts at the main model again
    if (a === "fallback") broken = true;
    const to = AT[a] ?? x, walk = Math.abs(to - x) * PER_UNIT;
    x = to;
    svg.style.setProperty("--x", `${to}px`); svg.style.setProperty("--walk", `${walk}ms`);
    svg.toggleAttribute("data-broken", broken);
    svg.dataset.act = a; svg.toggleAttribute("data-walk", walk > 0);
    opts.say?.(SAYS[a]);
    if (walk) window.setTimeout(() => svg.removeAttribute("data-walk"), walk);
    timer = window.setTimeout(next, walk + (a === "done" ? 1400 : opts.hold ?? HOLD));
  };
  return {
    act(a) {
      // after a failure the second desk is the one in use, until the next question
      const failed = queue.length ? queue.lastIndexOf("fallback") > queue.lastIndexOf("read") || (broken && !queue.includes("read")) : broken;
      if (a === "type" && failed) a = "fallback";
      if (a === (queue.at(-1) ?? now) && a === last) return;
      last = a;
      // a new question drops whatever was still waiting to be acted out
      if (a === "read") queue.length = 0;
      queue.push(a);
      if (!timer) next();
    },
    stop() { clearTimeout(timer); queue.length = 0; },
  };
}
