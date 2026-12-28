import { describe, expect, it } from "vitest";
import { POSTS } from "@/content/posts";
import * as ld from "@/seo/jsonld";

describe("structured data dates", () => {
  it("carry a time and zone, which Google requires", () => {
    const text = JSON.stringify([ld.profilePage("/"), ...POSTS.map((p) => ld.blogPosting(p))]);
    const dates = [...text.matchAll(/"date(?:Modified|Published)":"([^"]*)"/g)].map((m) => m[1]);
    expect(dates.length).toBeGreaterThan(POSTS.length);
    for (const d of dates) { expect(d).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$/); expect(Number.isNaN(Date.parse(d))).toBe(false); }
  });
});
