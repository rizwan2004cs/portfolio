import type { Metadata } from "next";
import { ClassicIsland } from "@/components/ClassicIsland";
import { Header } from "@/components/Header";
import { longDate, minutes, POSTS } from "@/content/posts";

const TITLE = "Writing on AI agents · Syed Mohammad Rizwan";
const DESCRIPTION = "Notes by Syed Mohammad Rizwan, AI engineer in Bengaluru, on building AI agents that stay truthful, survive model failures and get tested properly.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/writing" },
  openGraph: { type: "website", title: TITLE, description: DESCRIPTION, url: "/writing" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function WritingPage() {
  return (
    <div className="classic-page">
      <Header mode="work" />
      <main className="classic grid-bg" id="classic">
        <div className="wk writing">
          <nav className="crumbs" aria-label="Breadcrumb"><a href="/">Syed Mohammad Rizwan</a> / Writing</nav>
          <h1>Writing</h1>
          <p className="lede">What I learned building the agent on this site.</p>
          <ul className="posts">
            {POSTS.map((p) => (
              <li key={p.slug}>
                <h2><a href={`/writing/${p.slug}`}>{p.title}</a></h2>
                <p>{p.lede}</p>
                <small><time dateTime={p.date}>{longDate(p.date)}</time> · {minutes(p)} min read</small>
              </li>
            ))}
          </ul>
        </div>
      </main>
      <ClassicIsland />
    </div>
  );
}
