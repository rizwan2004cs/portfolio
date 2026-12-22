import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { GET as llms } from "@/app/llms.txt/route";
import { minutes, POSTS } from "@/content/posts";
import { SITE } from "@/content/site";

describe("writing", () => {
  it("every post is in the sitemap and llms.txt, with a snippet search engines show whole", async () => {
    const urls = sitemap().map((x) => x.url), txt = await llms().text();
    expect(new Set(POSTS.map((p) => p.slug)).size).toBe(POSTS.length);
    for (const p of POSTS) {
      expect(urls).toContain(`${SITE.url}/writing/${p.slug}`); expect(txt).toContain(`/writing/${p.slug}`);
      expect(p.description.length, p.slug).toBeLessThanOrEqual(160); expect(p.title.length, p.slug).toBeLessThanOrEqual(60);
      expect(minutes(p)).toBeGreaterThan(0);
    }
  });
});
