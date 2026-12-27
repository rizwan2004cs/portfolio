// Submit every sitemap URL to IndexNow (Bing, Yandex and others share it): node scripts/indexnow.mjs [siteUrl]
// The key file is public/<key>.txt, served at <site>/<key>.txt. Run it after a deploy; it is never run by the build.
const site = (process.argv[2] || process.env.SITE_URL || "https://mohammad-rizwan.com").replace(/\/$/, "");
const key = "5e16afe77cb445ed41e9b62af972d507";
const host = new URL(site).host;

const xml = await (await fetch(`${site}/sitemap.xml`)).text();
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim()).filter((u) => new URL(u).host === host);
if (!urlList.length) throw new Error(`no URLs found in ${site}/sitemap.xml`);

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host, key, keyLocation: `${site}/${key}.txt`, urlList }),
});
console.log(`IndexNow: submitted ${urlList.length} URLs for ${host} -> HTTP ${res.status}`);
if (!res.ok && res.status !== 202) process.exit(1);
