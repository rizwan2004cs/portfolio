// Fills the `facts` table in Neon from src/content/facts.ts: creates the pgvector extension, table and indexes when
// missing, embeds new or changed facts with Nemotron, upserts by id and deletes facts no longer in the source.
//   npx tsx scripts/index-facts.ts            (reads DATABASE_URL and NVIDIA_API_KEY from the env, .env.local, .env.neon.local)
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";
import { FACTS } from "../src/content/facts";
import { EMBED_DIMS, embed, vec } from "../src/server/retrieval";
import { LIMITS_DDL } from "../src/server/limits";
import { HEALTH_DDL } from "../src/server/health";

for (const f of [".env.local", ".env.neon.local"]) {
  try { for (const line of readFileSync(f, "utf8").split("\n")) { const m = /^([A-Z_]+)=(.*)$/.exec(line.trim()); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"(.*)"$/, "$1"); } } catch { /* optional */ }
}
// a preview build must not rewrite what production reads: on Vercel only the production build indexes
if (process.env.VERCEL && process.env.VERCEL_ENV !== "production") { console.log(`facts index: skipped (${process.env.VERCEL_ENV} build)`); process.exit(0); }
const url = process.env.DATABASE_URL, key = process.env.NVIDIA_API_KEY;
// run as a build step on Vercel (where both are set) and by hand; a build without them just skips the index
if (!url || !key) { console.log(`facts index: skipped (${!url ? "no DATABASE_URL" : "no NVIDIA_API_KEY"})`); process.exit(process.env.REQUIRE_INDEX ? 1 : 0); }
const sql = neon(url);

await sql`create extension if not exists vector`;
// DDL takes no bind parameters: the dimension is spliced in as a literal
await sql.query(`create table if not exists facts (
  id text primary key, kind text not null, project text, text text not null,
  tsv tsvector generated always as (to_tsvector('english', text)) stored,
  embedding halfvec(${EMBED_DIMS}) not null, updated_at timestamptz not null default now())`);
await sql`create index if not exists facts_embedding_hnsw on facts using hnsw (embedding halfvec_cosine_ops)`;
await sql.query(LIMITS_DDL); // the shared rate-limit counters live in the same database
await sql.query(HEALTH_DDL); // and the model keys' shared health
await sql`create index if not exists facts_tsv_gin on facts using gin (tsv)`;

const have = new Set((await sql`select id from facts`).map((r) => String(r.id)));
const fresh = FACTS.filter((f) => !have.has(f.id));
const stale = [...have].filter((id) => !FACTS.some((f) => f.id === id));
console.log(`${FACTS.length} facts in source · ${have.size} in the index · ${fresh.length} to embed · ${stale.length} stale`);

// stale facts go first: a fact that is no longer true must not outlive an embeddings outage
if (stale.length) await sql`delete from facts where id = any(${stale})`;
// an embeddings outage must not block a deploy: what isn't embedded now is still missing next build, so it is retried then
try {
  for (let i = 0; i < fresh.length; i += 32) {
    const batch = fresh.slice(i, i + 32);
    const vectors = await embed(batch.map((f) => f.text), "passage", key);
    for (const [j, f] of batch.entries()) {
      await sql`insert into facts (id, kind, project, text, embedding) values (${f.id}, ${f.kind}, ${f.project ?? null}, ${f.text}, ${vec(vectors[j])}::halfvec)
                on conflict (id) do update set kind = excluded.kind, project = excluded.project, text = excluded.text, embedding = excluded.embedding, updated_at = now()`;
    }
    console.log(`embedded ${Math.min(i + 32, fresh.length)} of ${fresh.length}`);
  }
} catch (e) {
  console.warn(`⚠ embeddings unavailable (${e instanceof Error ? e.message : e}): new facts not embedded; the next build retries them`);
}
const [{ n }] = await sql`select count(*)::int as n from facts`;
console.log(`index holds ${n} facts`);
