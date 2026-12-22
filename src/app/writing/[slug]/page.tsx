import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClassicIsland } from "@/components/ClassicIsland";
import { Header } from "@/components/Header";
import { longDate, minutes, postBySlug, POSTS } from "@/content/posts";
import { SITE } from "@/content/site";
import { blogPosting, ldJson } from "@/seo/jsonld";

export const dynamicParams = false;
export const generateStaticParams = () => POSTS.map((p) => ({ slug: p.slug }));

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = postBySlug((await params).slug);
  if (!p) return {};
  return {
    title: { absolute: `${p.title} · Rizwan` },
    description: p.description,
    alternates: { canonical: `/writing/${p.slug}` },
    keywords: [...p.topics, "Syed Mohammad Rizwan", "Mohammad Rizwan"],
    authors: [{ name: SITE.name, url: SITE.url }],
    openGraph: { type: "article", title: p.title, description: p.description, url: `/writing/${p.slug}`, publishedTime: p.date, authors: [SITE.url] },
    twitter: { card: "summary_large_image", title: p.title, description: p.description },
  };
}

export default async function PostPage({ params }: Params) {
  const p = postBySlug((await params).slug);
  if (!p) notFound();
  const others = POSTS.filter((x) => x !== p);
  return (
    <div className="classic-page">
      <Header mode="work" />
      <main className="classic grid-bg" id="classic">
        <article className="wk writing post">
          <nav className="crumbs" aria-label="Breadcrumb"><a href="/">Syed Mohammad Rizwan</a> / <a href="/writing">Writing</a></nav>
          <h1>{p.title}</h1>
          <p className="when"><time dateTime={p.date}>{longDate(p.date)}</time> · {minutes(p)} min read</p>
          <p className="lede">{p.lede}</p>
          {p.sections.map((s) => (
            <section key={s.h}>
              <h2>{s.h}</h2>
              {s.p.map((t) => <p key={t}>{t}</p>)}
              {s.code && <pre tabIndex={0}><code>{s.code}</code></pre>}
            </section>
          ))}
          <p className="byline">Written by <a href="/" rel="author">Syed Mohammad Rizwan</a>, AI engineer in Bengaluru. The code is <a href="https://github.com/rizwan2004cs/portfolio" target="_blank" rel="noopener">on GitHub</a>, and you can <a href="/agent?new" rel="nofollow">try the agent</a>.</p>
          <nav className="related" aria-label="More writing"><h2>More writing</h2><ul>{others.map((o) => <li key={o.slug}><a href={`/writing/${o.slug}`}>{o.title}</a></li>)}</ul></nav>
        </article>
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(blogPosting(p)) }} />
      <ClassicIsland />
    </div>
  );
}
