import { describe, expect, it } from "vitest";
import { PROJECTS } from "@/content/data";
import { STORIES } from "@/content/stories";

describe("project write-ups", () => {
  it("belong to real projects, are long enough to be worth a page, and share no paragraph", () => {
    const seen = new Set<string>();
    for (const [id, sections] of Object.entries(STORIES)) {
      expect(PROJECTS.some((p) => p.id === id), id).toBe(true);
      const text = sections.flatMap((s) => s.p);
      expect(text.join(" ").split(/\s+/).length, id).toBeGreaterThan(250);
      for (const t of text) { expect(seen.has(t), t).toBe(false); seen.add(t); }
    }
  });
});
