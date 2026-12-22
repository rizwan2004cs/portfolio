import { describe, expect, it } from "vitest";
import { digestEmail, handleDigest, yesterday, type DigestTurn } from "@/server/digest";

const T = (session: string, question: string, answer: string | null = "PACK."): DigestTurn => ({ session, question, answer, country: "IN" });
const NOW = Date.parse("2026-12-23T03:30:00Z"); // 09:00 in Bangalore

describe("visitor digest", () => {
  it("covers the whole of yesterday in Bangalore, whenever it runs", () => {
    for (const at of ["2026-12-22T18:30:00Z", "2026-12-23T03:30:00Z", "2026-12-23T18:29:59Z"]) {
      const y = yesterday(Date.parse(at));
      expect(y.day).toBe("2026-12-22");
      expect([y.from.toISOString(), y.to.toISOString()]).toEqual(["2026-12-21T18:30:00.000Z", "2026-12-22T18:30:00.000Z"]);
    }
  });
  it("groups questions by visitor and escapes what they typed", () => {
    const m = digestEmail([T("a", "What is PACK?"), T("b", "<img src=x>"), T("a", "is it live?", null)], "2026-12-22");
    expect(m.subject).toBe("2 visitors asked your agent 3 questions · 2026-12-22");
    expect(m.html).not.toContain("<img"); expect(m.html).toContain("&lt;img src=x&gt;");
    expect(m.text.indexOf("is it live?")).toBeLessThan(m.text.indexOf("Visitor 2"));
  });
  it("sends once a day, and nothing on a quiet day", async () => {
    let sent = 0, claims = 0;
    const deps = (turns: DigestTurn[]) => ({ now: () => NOW, claim: async () => ++claims === 1, turns: async () => turns, send: async () => { sent++; } });
    const busy = deps([T("a", "hi")]);
    await handleDigest(busy); await handleDigest(busy);
    expect(sent).toBe(1);
    claims = 0; await handleDigest(deps([]));
    expect(sent).toBe(1);
  });
  it("a failed send raises an alert and gives nothing away", async () => {
    const alerts: string[] = [];
    const r = await handleDigest({ now: () => NOW, claim: async () => true, turns: async () => [T("a", "hi")], send: async () => { throw new Error("Resend 500"); }, alert: (w) => alerts.push(w) });
    expect(r.status).toBe(502); expect(await r.text()).toBe(""); expect(alerts[0]).toContain("Resend 500");
  });
});
