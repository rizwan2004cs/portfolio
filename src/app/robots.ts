import type { MetadataRoute } from "next";
import { SITE } from "@/content/site";

export default function robots(): MetadataRoute.Robots {
  // /agent?q=… and /agent?new are the same page as /agent: crawling them spent Google's visits that the project pages needed
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/agent?"] }], sitemap: `${SITE.url}/sitemap.xml`, host: SITE.url };
}
