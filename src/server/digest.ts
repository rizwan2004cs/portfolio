import { neon } from "@neondatabase/serverless";
import * as Sentry from "@sentry/nextjs";
import { esc, sendMail } from "./contact";
import { neonLimiter } from "./limits";

/** The morning email: what real visitors asked the agent yesterday (Bangalore time). Nothing is sent on a quiet day.
 *  Only turns with a session id count: the chat page sends one, the scheduled test runs don't. */
export interface DigestTurn { session: string; question: string; answer: string | null; country: string | null }
export interface DigestDeps {
  turns?: (from: Date, to: Date) => Promise<DigestTurn[]>;
  /** true for the first caller of the day only, so the route can be public: a second call sends nothing */
  claim?: (day: string) => Promise<boolean>;
  send?: (mail: { subject: string; html: string; text: string }) => Promise<void>;
  alert?: (why: string) => void;
  now: () => number;
}

const IST = 330 * 60_000, DAY = 86_400_000;
/** Yesterday in Bangalore, as an instant range: the same all day long, whenever the job runs. */
export function yesterday(now: number): { day: string; from: Date; to: Date } {
  const today = Math.floor((now + IST) / DAY) * DAY - IST;
  return { day: new Date(today - DAY + IST).toISOString().slice(0, 10), from: new Date(today - DAY), to: new Date(today) };
}

export function digestEmail(turns: DigestTurn[], day: string) {
  const by = new Map<string, DigestTurn[]>();
  for (const t of turns) by.set(t.session, [...(by.get(t.session) ?? []), t]);
  const visitors = [...by.values()], n = visitors.length, short = (t: string, k: number) => (t.length > k ? `${t.slice(0, k)}…` : t);
  const subject = `${n} visitor${n === 1 ? "" : "s"} asked your agent ${turns.length} question${turns.length === 1 ? "" : "s"} · ${day}`;
  const html = `<!doctype html><html><body style="margin:0;background:#f9f8f5;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#171717"><div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #171717;padding:24px 28px"><div style="font-size:18px;font-weight:600">${esc(subject)}</div>${
    visitors.map((v, i) => `<div style="margin-top:22px;padding-top:14px;border-top:1px solid #e4e1db;font-size:12px;color:#6b6964">Visitor ${i + 1}${v[0].country ? ` · ${esc(v[0].country)}` : ""}</div>${
      v.map((t) => `<div style="margin-top:10px;font-size:15px;line-height:22px;font-weight:600">${esc(short(t.question, 300))}</div><div style="font-size:14px;line-height:21px;color:#4a4844">${esc(short(t.answer ?? "(no answer)", 400))}</div>`).join("")}`).join("")}</div></body></html>`;
  const text = visitors.map((v, i) => `Visitor ${i + 1}${v[0].country ? ` (${v[0].country})` : ""}\n${v.map((t) => `Q: ${short(t.question, 300)}\nA: ${short(t.answer ?? "(no answer)", 400)}`).join("\n\n")}`).join("\n\n---\n\n");
  return { subject, html, text };
}

export async function handleDigest(deps: DigestDeps): Promise<Response> {
  const done = (status = 200) => new Response(null, { status: status === 200 ? 204 : status, headers: { "Cache-Control": "no-store" } });
  if (!deps.turns || !deps.claim || !deps.send) return done(503);
  try {
    const { day, from, to } = yesterday(deps.now());
    if (!(await deps.claim(day))) return done();
    const turns = await deps.turns(from, to);
    if (turns.length) await deps.send(digestEmail(turns, day));
    return done();
  } catch (e) {
    const why = e instanceof Error ? e.message.slice(0, 300) : "failed";
    console.error("visitor digest failed", why);
    deps.alert?.(`visitor digest failed: ${why}`);
    return done(502);
  }
}

export function defaultDigestDeps(env = process.env): DigestDeps {
  const sql = env.DATABASE_URL ? neon(env.DATABASE_URL) : undefined, limiter = neonLimiter(env.DATABASE_URL, 5000), key = env.RESEND_API_KEY;
  return {
    now: () => Date.now(),
    alert: (why) => { Sentry.captureMessage(why, { level: "error", tags: { area: "digest" } }); },
    claim: limiter ? async (day) => {
      const n = await limiter.hit(`digest:${day}`, 3 * 86_400);
      if (n === null) throw new Error("database unavailable");
      return n === 1;
    } : undefined,
    turns: sql ? async (from, to) => (await sql`select session, question, answer, country from agent_turns
      where at >= ${from.toISOString()} and at < ${to.toISOString()} and session is not null order by at limit 200`) as DigestTurn[] : undefined,
    send: key ? (mail) => sendMail(key, mail) : undefined,
  };
}
