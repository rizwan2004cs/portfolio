/** Posts he writes about building this site's agent. Every technical claim is something the code in this repo does. */
export interface PostSection { h: string; p: string[]; code?: string }
export interface Post { slug: string; title: string; description: string; date: string; topics: string[]; lede: string; sections: PostSection[] }

export const POSTS: Post[] = [
  {
    slug: "stop-an-agent-making-things-up",
    title: "How I stop my portfolio agent making things up",
    description: "The checks that run on every sentence my portfolio agent writes: names, numbers, prizes and technologies must come from my real work, or the sentence is cut.",
    date: "2026-12-23",
    topics: ["AI agents", "Grounding", "Hallucination"],
    lede: "The agent on this site talks about me to people who have never met me. If it invents a job or a prize, I look like a liar. So no sentence reaches the screen until plain code has checked it.",
    sections: [
      { h: "A prompt is a request, not a guarantee", p: [
        "The model gets all my facts and clear instructions to stay inside them. Most of the time it does. The trouble is the rest of the time, because an invented sentence reads exactly as well as a true one.",
        "So I treat the model as a writer and put an editor after it. The editor is ordinary TypeScript. It splits the reply into sentences and checks each one against my facts and whatever the tools returned in that turn.",
      ] },
      { h: "What gets a sentence cut", p: [
        "The first check is simple: if most of the meaningful words in a sentence appear nowhere in my facts, it goes. That catches pure invention, but the harder mistakes use only true words in a false order. Those need their own rules.",
        "A number has to sit in the same fact as the thing it describes. I won $115 at one event and built a project at another, so a sentence that moves the money to the wrong event is cut, even though both halves are real.",
        "A technology has to belong to the project named next to it. A prize has to belong to the event named next to it. The duties of one job can’t be borrowed for another. A company or product that appears nowhere in my facts is an invention, however well the rest of the sentence reads.",
        "Praise is cut too. “Extensive experience” and “battle-tested” are not in my write-ups, so the agent doesn’t get to say them.",
      ], code: `"He won $115 at Monad Blitz."
 → the $115 belongs to a different event
 → sentence removed` },
      { h: "When the editor is wrong", p: [
        "Word matching is strict, and sometimes it cuts a true sentence that was only phrased differently. A sentence dropped for its wording alone gets a second reading: the closest facts are found by meaning, and a small model says whether they support it.",
        "Only wording gets that second chance. A sentence dropped for a number, a name or a prize stays dropped.",
        "I also tried a second model as a judge of long answers. It once decided that one of my real projects didn’t exist. Its doubts now show in the trace, and the rules keep the final say.",
      ] },
      { h: "If nothing survives", p: [
        "When every sentence is cut, the agent answers with the closest matching fact as I wrote it, or says my write-up doesn’t cover the question. A plain answer beats a confident wrong one.",
        "You can watch all of this happen. Open the agent, ask something, and the trace beside the chat shows each check and what it removed.",
      ] },
    ],
  },
  {
    slug: "when-the-model-goes-quiet",
    title: "What my agent does when a model goes quiet",
    description: "Free model endpoints stall and rate-limit. How my portfolio agent moves to the next model, and the bug where two models’ sentences were glued together.",
    date: "2026-12-23",
    topics: ["AI agents", "Reliability", "Streaming"],
    lede: "This site runs on free model endpoints. They rate-limit, stall and sometimes return nothing at all. A visitor should never have to know that.",
    sections: [
      { h: "A chain, ordered by health", p: [
        "The agent keeps a list of models from several providers. When one fails, the next picks up the same conversation, including any tool results so far, so the visitor doesn’t get a restarted answer. If some checked sentences are already on screen, the reply simply ends there.",
        "The order isn’t fixed. A key that was just rate-limited rests for as long as the provider asks, up to five minutes. A key that hangs rests for a minute. The ones that answered recently go first, so one slow endpoint doesn’t slow down everyone who arrives after it.",
        "If every model is down, a plain router with no AI in it answers from my facts. There is a button on the agent page that takes the model offline, so you can check that for yourself.",
      ] },
      { h: "Slow and stuck are different", p: [
        "I used to give each model six seconds for its whole reply. When I looked at the traces, about 96% of good replies had finished within three. Waiting six seconds for an endpoint that had sent nothing was wasted time.",
        "Now the clock measures silence. Three seconds without a single byte and the next model gets the turn. A model that is slow but still writing is left alone, up to the six-second limit.",
      ] },
      { h: "The sentence two models wrote", p: [
        "Replies stream one sentence at a time, and each sentence is checked before it is shown. Until a sentence is finished, it waits in a buffer.",
        "One day a test run came back with this:",
      ], code: `His agent has a ruleIt depends…` },
      { h: "What went wrong", p: [
        "The first model wrote “His agent has a rule” and stalled. The next model took over and started a fresh answer, but the half sentence was still in the buffer, so the new words were added to the end of it. The corrected text replaced it a moment later, so it was easy to miss.",
        "The fix was one line: clear the buffer when the turn moves on. The test took longer than the fix. It makes one model die in the middle of a sentence and checks that the next answer starts clean, and it fails if that line is ever removed.",
        "Handing over between models is easy to draw on a diagram. The bugs live in whatever the first one left behind.",
      ] },
    ],
  },
  {
    slug: "testing-an-agent-with-162-questions",
    title: "Testing an agent with 162 questions every Sunday",
    description: "How I test my portfolio agent: fast tests with scripted models on every change, and 162 realistic visitor messages sent to the live site every week.",
    date: "2026-12-23",
    topics: ["AI agents", "Evals", "Testing"],
    lede: "Normal tests tell me the code works. They don’t tell me what the agent says to a stranger on a Sunday morning. I need both.",
    sections: [
      { h: "On every change: no real model", p: [
        "Most tests replace the model with a scripted one. The script says exactly what I want to defend against: an invented prize, an empty reply, a stall in the middle of a sentence. The test checks what the visitor would see.",
        "These run in seconds, cost nothing and give the same result each time. Browser tests then click through the real page on a desktop and a phone size, with every model key removed.",
      ] },
      { h: "Every Sunday: the real thing", p: [
        "Once a week, 162 realistic messages go to the live site, sent the way the page sends them. Recruiter questions, follow-ups, small talk, attempts to break it.",
        "Code flags the replies I don’t want: a stock line where an answer was expected, an answer with no model behind it, the agent speaking as me or as its vendor, or anything slower than eight seconds. More than three dead ends, or a single leak, fails the run.",
        "It is weekly and not nightly for a dull reason. The site allows itself 1,500 model-backed turns a day, and visitors should get nearly all of them.",
      ] },
      { h: "The tests go stale too", p: [
        "I also replay whole conversations, and at one point only about two thirds of the turns passed. The agent hadn’t got worse. It had started answering in its own words where it used to read out a fixed line, and the tests still expected the fixed line.",
        "So I changed what they check. How the answer was produced can vary. The fact in it can’t.",
      ] },
      { h: "What it caught", p: [
        "The weekly run found a bug I’m glad I saw: a reply that began with half a sentence from a different model. No scripted test had thought of it, because I hadn’t.",
        "It has a scripted test now. That is the loop I trust: the live run finds something strange, I work out why, and it becomes a test that runs on every change.",
      ] },
    ],
  },
];
export const postBySlug = (slug: string) => POSTS.find((p) => p.slug === slug);
/** Minutes at 220 words a minute, never less than one. */
export const minutes = (p: Post) => Math.max(1, Math.round([p.lede, ...p.sections.flatMap((s) => [s.h, ...s.p])].join(" ").split(/\s+/).length / 220));
export const longDate = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
