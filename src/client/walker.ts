// The robot that keeps a visitor company: it walks the bottom edge of the screen after the cursor, or along with the
// scroll where there is no cursor, and picks up something that fits the section being read. On the home page it is the
// robot from the hero's office: it stays at work there until the visitor scrolls, then comes along.
import type { Act } from "./bot";
import { fine, reduce } from "./shared";

const SPEED = 300, LEAVE_AT = 80; // px a second; px scrolled before it leaves its desk
const HOLDS: Record<string, Act> = { about: "read", work: "read", projects: "check", principles: "shelf", events: "done", outside: "idle", contact: "idle" };

export function mountWalker(el: Element | null, office: Element | null): () => void {
  const svg = el as SVGElement | null;
  if (!svg || reduce) return () => {};
  const ac = new AbortController(), sig = { signal: ac.signal, passive: true };
  const look = [svg, office].flatMap((s) => (s ? [s.querySelector<SVGElement>(".look")!] : []));
  const sections = [...document.querySelectorAll<HTMLElement>(".csec[id]")];
  let x = -80, goal = 24, raf = 0, last = 0, rest = 0, out = false, at = "";

  const stage = () => document.documentElement.clientWidth - svg.getBoundingClientRect().width - 8;
  const clamp = (v: number) => Math.max(8, Math.min(stage(), v));
  const step = (t: number) => {
    const dt = Math.min(50, t - last) / 1000; last = t;
    const gap = goal - x, move = Math.min(Math.abs(gap), SPEED * dt);
    x += Math.sign(gap) * move;
    svg.style.transform = `translate3d(${Math.round(x)}px,0,0)`;
    if (Math.abs(goal - x) > 0.5) { raf = requestAnimationFrame(step); return; }
    raf = 0; settle();
  };
  /** legs stop a moment after the last movement, then it takes out whatever suits the section */
  const settle = () => {
    clearTimeout(rest);
    rest = window.setTimeout(() => {
      if (raf) return;
      svg.removeAttribute("data-walk");
      const line = innerHeight * 0.5, here = sections.findLast((s) => s.getBoundingClientRect().top < line)?.id ?? "";
      if (here !== at) { at = here; svg.dataset.act = HOLDS[here] ?? "idle"; }
      // a phone has no margin to stand in: once the scroll stops it ducks away, so it never covers what is being read
      if (!fine()) rest = window.setTimeout(() => svg.setAttribute("data-duck", ""), 700);
    }, 180);
  };
  const walk = () => {
    if (!out) return;
    clearTimeout(rest); svg.removeAttribute("data-duck"); svg.setAttribute("data-walk", "");
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
  };
  const face = (mx: number, my: number) => look.forEach((g) => {
    const r = g.getBoundingClientRect(); if (!r.width) return;
    const dx = mx - (r.left + r.width / 2), dy = my - (r.top + r.height / 2);
    g.style.transform = `translate(${Math.abs(dx) < 30 ? 0 : Math.sign(dx)}px,${dy < -60 ? -1 : 0}px)`;
  });
  const place = () => {
    const now = !office || scrollY > LEAVE_AT;
    if (now !== out) { out = now; svg.toggleAttribute("data-out", out); office?.toggleAttribute("data-away", out); if (out) x = -80; }
    if (!fine()) { const room = document.documentElement.scrollHeight - innerHeight; goal = clamp(room > 0 ? (scrollY / room) * stage() : 24); }
    walk();
  };
  addEventListener("scroll", place, sig);
  addEventListener("resize", () => { goal = clamp(goal); walk(); }, sig);
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    face(e.clientX, e.clientY);
    // it stops a little short of the cursor, on whichever side it came from, so it isn't under what is being pointed at
    const w = svg.getBoundingClientRect().width, to = clamp(e.clientX > x + w / 2 ? e.clientX - w - 28 : e.clientX + 28);
    if (Math.abs(to - goal) > 6) { goal = to; walk(); }
  }, sig);
  place();
  return () => { ac.abort(); cancelAnimationFrame(raf); clearTimeout(rest); svg.removeAttribute("data-out"); office?.removeAttribute("data-away"); };
}
