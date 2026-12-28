import { describe, expect, it } from "vitest";
import { asIsoDateTime, profilePage } from "@/seo/jsonld";

describe("profilePage dateModified", () => {
  it("is a full ISO 8601 datetime with a UTC offset, which Search Console accepts", () => {
    const ld = profilePage("/") as { dateModified: string };
    expect(ld.dateModified).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/);
    expect(Number.isNaN(Date.parse(ld.dateModified))).toBe(false);
  });
  it("keeps the calendar day it was given", () => {
    expect(asIsoDateTime("2026-12-26")).toBe("2026-12-26T00:00:00+05:30");
  });
});
