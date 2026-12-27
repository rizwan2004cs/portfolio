import type { MetadataRoute } from "next";
import { SITE } from "@/content/site";

export default function robots(): MetadataRoute.Robots {
  // /agent?q=… and /agent?new are the same page as /agent: crawling them spent Google's visits that the project pages needed
  const disallow = ["/api/", "/agent?"];
  // search and AI crawlers are named so the permission is explicit, not just inherited from "*"
  const bots = ["Googlebot", "Bingbot", "GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-User", "Claude-SearchBot", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot", "Applebot-Extended", "DuckDuckBot", "CCBot", "Bytespider", "Amazonbot", "cohere-ai", "meta-externalagent"];
  return { rules: [{ userAgent: "*", allow: "/", disallow }, ...bots.map((userAgent) => ({ userAgent, allow: "/", disallow }))], sitemap: `${SITE.url}/sitemap.xml`, host: SITE.url };
}
