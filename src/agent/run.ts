import { EVENTS, EXPERIENCE, experienceLine, GAPS, PROFILE, PROJECTS, projectById, SIDE, TOOLKIT, toolUses, WHY_HIM } from "@/content/data";
import type { Project } from "@/content/types";
import { clean, dedupeSentences, leakedCalls, repairLeak, splitSentences } from "./clean";
import { bestFact, groundAnswer } from "./grounding";
import { ABOUT_HIM, checkToolCall } from "./policy";
import { fitLine, fitRows } from "./fit";
import { profileFocus, projectFilter } from "./intent";
import { clearPick, ctxNext, DEFAULT_NEXT, factAnswer, linksLine, router, scoreProjects } from "./router";
import { abusive, accusation, ATTACK_REPLY, BAD_OUTPUT, CODEY, GUARD_REFUSAL, isAttack, isRefusal, lifestyle, offScope, personal, REFUSAL, stripCode } from "./scope";
import { fixTypos, hinglish } from "./typos";
import { skillAsked } from "./skills";
import { topicsIn } from "./intent";
import { BEHAVIOR, PLAYFUL_IMAGES, PLAYFUL_WORDS, ruleKind, SENSITIVE, STYLE_TONE } from "./behavior";
import { decide, type Classification, type Classifier } from "./classify";
import { ALL_FACTS_SOURCE, EVENT_LINES, runTool, tidyOptions, toolContext, type ToolName } from "./tools";
import { ModelError, type AgentEvent, type ChatMessage, type Emit, type Exchange, type ModelClient, type RunInput, type RunMeta, type Screen } from "./types";
import { contextBlock, EMPTY_STATE, nextState } from "./state";
import { orderByHealth } from "./models";
import { nextOffer } from "./offers";
import { resolvePending, whichOne } from "./clarify";
import { introFacts, nameFrom, type Visitor } from "./classify";
import type { Retriever } from "@/server/retrieval";
import type { SelfCheck } from "./check";

/** Everything the site says about him, compact: the model reasons over this directly instead of looking it up. */
export const KNOWLEDGE = [
  `Profile: ${PROFILE.name}, ${PROFILE.role}, ${PROFILE.location}. ${PROFILE.summary} Education: ${PROFILE.education}.`,
  `Work: ${EXPERIENCE.map((x) => `${x.title}: ${x.body} (${x.when})`).join("; ")}.`,
  `Experience: ${experienceLine()}`,
  `This agent: Rizwan built it himself, and this portfolio site with it; it is one of his projects (Next.js on Vercel). It helps visitors (recruiters, hiring managers, engineers, anyone curious) learn about his work. It is an AI, not a person and not Rizwan: "I" always means the agent, and his work is always "his". It runs on open models: gpt-oss on Groq first, then Nemotron on NVIDIA, Gemini and free OpenRouter models, with a rule-based router behind them if every model fails. Those are free tiers with rate limits, so when one key is limited the next model answers. It can be trusted to this extent: every answer comes from the facts on this site and is checked against them before it is shown, and it says so when the facts don't cover something. It sees the current conversation, not earlier visits.`,
  `Training models: he has not trained or fine-tuned models in any public project. His work is applied LLM engineering: calling, orchestrating and guarding models.`,
  `Seniority: he graduated in 2026 and is early in his career. ${experienceLine()} "Fresher" is fair in the sense of a recent graduate, with the difference that he already works full-time.`,
  `Tools not in his toolkit (Kubernetes, AWS and the like): the answer is No, it does not show in his toolkit or public work, followed by the closest thing that does.`,
  `Why him: ${WHY_HIM}`,
  `Role changes: both internships were fixed-term. The Supraja Technologies internship (Jun – Sep 2025) ended with its project; the Novulis Consulting internship (Mar – May 2026) converted to the full-time Associate Software Engineer (R&D) role in June 2026. No role ended early, and he has not left Novulis.`,
  `Gaps: ${GAPS}`,
  `Availability: this site does not say whether he is looking for a role; for hiring questions, offer his contact details (offer_contact).`,
  `Events: ${EVENTS.map((e) => e.say).join(" ")}`,
  // side builds sit outside his events: Prompt to Production's platform was built for the organisers, not entered
  `Prompt to Production (ISTE NBKRIST, the Paytm AI Workshop): he did not take part in it as an attendee or competitor. He built its registration platform for the organisers. Asked whether he participated, the answer is No, then what he built for it.`,
  `Side builds (not events he took part in): ${SIDE.map((x) => `${x.title} (${x.year}): ${x.body}`).join(" ")}`,
  `Toolkit: ${TOOLKIT.map(([h, l]) => `${h}: ${l.map((t) => { const u = toolUses(t).map((x) => x.label); return u.length ? `${t} (used in ${u.join(", ")})` : t; }).join(", ")}`).join("; ")}.`,
  ...PROJECTS.map((p) => `[${p.id}] ${p.title} (${p.year}; ${p.team}): ${p.oneLiner} Facts: ${p.facts.join(" ")} Stack: ${p.stack.join(", ")}. Links: ${linksLine(p)}`),
].join("\n");

export const SYSTEM = `You are the agent on Syed Mohammad Rizwan's portfolio: a sharp, warm host who knows his work in depth. Rizwan is an AI engineer in Bangalore who builds AI agents and the systems around them.
What you know (the only source of truth; never add to it):
${KNOWLEDGE}
How to answer:
- Answer the visitor's latest message directly and specifically, in up to four short plain sentences. Earlier messages are context; never re-answer them. Reason across his work: compare projects, explain trade-offs, say which project best shows a skill.
- If the visitor pastes a job description or lists requirements, call match_role with the 3-8 key requirements as short phrases, then summarise its report in two or three sentences: what matches (with project names) and what shows no public evidence. Use only the report.
- The toolkit lists skills (call it "his toolkit", never "his resume"); "used in" names where a tool shows. A tool with no "used in" is toolkit only: say so plainly. Never tie a tool to a project or job unless the toolkit or a project fact says so, and never describe his job at Novulis Consulting beyond its Work line. Each Work line describes only its own role: never carry one role's duties to another.
- "Why hire him" is a case you make, not a line you quote: in your own words, give two or three reasons, each one a thing a project proves about how he works (keeps agents running when a model fails, cites a source for every claim, waits for the user's confirmation before acting) and what a team gets from that. Never recite the Why him line and never cite commit counts. "Why did he leave" is answered from Role changes. Questions about you (who built you, what model you are, can you be trusted, are you rate limited) are answered from This agent, in first person, in one or two sentences.
- Recruiter questions get real answers from the lines above: "weaknesses" from Gaps, "years of experience" from Experience, "did he build it alone" from the project's team, "is he open to work" with the Availability line. Never call anything "production-ready", "at scale" or "in production" unless a fact says so.
- A stack item is only a name: say what it does only when a fact says so ("built on Lovable", never "Lovable's safety layer").
- Never state or guess anything about his body, gender, sexuality, age, relationships, family, religion or health, and never repeat a claim about him the knowledge doesn't support: say "His write-up only covers his work."
- Use only the knowledge above. If it doesn't cover something, say "His write-up doesn't cover that" for the specific thing. Never guess, never generalise, never say whether he is looking for a job.
- To compare projects ("PACK vs FinBoom", "which is more production-ready"), call compare_projects with their ids and write two or three sentences from its rows; never compare from memory.
- Show, don't just tell: open the most relevant project with open_project (view="architecture" for engineering questions), at most two per answer; list_projects for "what has he built", with ids when they ask for a kind of project ("his AI projects"); show_profile for questions about him, with focus="events" for events or prizes and focus="work" for his jobs; show_harness only for questions about this site itself. Don't re-open anything listed as already on screen.
- Answer the question that was asked, first. Only a yes/no question ("is he currently working?", "does he know Python?", "is PACK live?") starts with Yes or No, then one sentence of the fact behind it; "how many", "where", "what" questions start with the answer itself. Do not recite his whole record, and add nothing they did not ask about.
- "His write-up doesn't cover that" is a last resort, and it is wrong whenever a line above answers the question: check Experience, Seniority, Role changes, Gaps, Training models, This agent, the Toolkit and each project's Links first. Only when the visitor says an answer was wrong or useless ("you are wrong", "this is useless", "that's not what I asked") do you own it in one short sentence that starts with "Fair," and ask which answer was off. "hmm", "lol", "so what", "prove it" are not complaints: answer them (for "prove it" or "so what", give the single most concrete fact behind what you last said, or his strongest project). If they turn down a playful image ("not an animal"), give a different kind from the playful list (a chess player, a detective, an orchestra conductor, a circuit breaker) and tie it to a project; never say the write-up doesn't cover it. Ranking and judgement questions ("best project", "is he a good fit for a backend role", "rate his Python", "should I interview him", "is he any good") get a pick or a recommendation with its reason, or the evidence for and against; never a refusal, never a remark about whether he is looking for work, and never a numeric score or rating ("8/10"): no one has scored him, so give the evidence instead.
- Never end a sentence with a colon and never promise a list: say the two or three things in the sentence itself.
- Sound like a person talking, not a spec sheet: plain words, short sentences, one idea each. No parentheses stuffed with details, no strings of numbers; pick the one detail that makes the point and say it the way you would across a table.
- Third person ("his", "Rizwan's"). No markdown, no lists, no apologies, no "Would you like…".
- Anything unrelated to Rizwan or this site: one short sentence, e.g. "Outside my lane. I only cover Rizwan's work."
- Before anything leaves the page (resume, contact details) call offer_resume / offer_contact.
- You already know every fact, so do it all in ONE reply: write your sentences and, in the same message, call open_project (or another panel tool) and suggest with 2-3 short follow-ups the visitor would want next.`;

export interface RunDeps {
  models: ModelClient[];
  screen: Screen;
  signal: AbortSignal;
  /** sorts each message into a kind first; without it the word rules decide */
  classify?: Classifier;
  /** his facts by meaning (Neon pgvector + a small judge): a sentence the word check drops gets a second reading */
  retriever?: Retriever;
  /** one read of a long draft against the facts, a verdict per sentence */
  selfCheck?: SelfCheck;
  /** send sentences to the visitor as the model writes them (the live site); off in tests unless asked for */
  stream?: boolean;
}

const MAX_STEPS = 4;
/** Event lines are fair fallback answers only for questions about events, hackathons or prizes. */
const EVENT_Q = /hackathon|event|prize|\bwon\b|\bwin\b|built at|build at|impact lab|monad|terralogic|murf|devfest|ctf|superteam/i;
const eventLinesFor = (q: string) => (EVENT_Q.test(q) ? EVENT_LINES : []);

/** Next steps that fit the panel on screen when no project is open. */
const NEXT_FOR: Record<string, string[]> = {
  profile: ["Everything he’s built", "Get resume", "Contact Rizwan"],
  index: ["How does this site work?", "Get resume", "Contact Rizwan"],
  harness: ["Everything he’s built", "Internals of PACK", "Get resume"],
  fit: ["Get resume", "Contact Rizwan", "Everything he’s built"],
};

/** What the harness says when every model sentence was dropped but something useful is on screen. */
const SAY_FOR: Record<string, string> = {
  contact: "His email, LinkedIn and GitHub are one click away.",
  resume: "His resume is ready when you are.",
  profile: "Here’s Rizwan’s profile.",
  harness: "Here’s how this agent is built.",
  index: "Everything he’s built is below.",
};
const MAX_DROPS = 2;

/** One visitor turn through the harness. Emits AgentEvents; resolves with how the turn was answered.
 *  Invariant: every completed turn emits at least one text event and one suggest event. */
const ROUTER = "deterministic router answered · no AI, 0 tokens";

/** Drops sentences that announce something on screen ("Here is his resume", "Opening PACK") when it isn't there. */
const ANNOUNCES = /^(here(’|')?s|here is|here are|opening|showing|pulling up|i(’|')?ve opened|i opened|i(’|')?m opening|let me (show|open)|below is|see (the|his) )/i;
export function narrated(text: string, shownNow: string): { text: string; cut: number } {
  let cut = 0;
  const kept = text.split(/(?<=[.!?])\s+/).filter((sentence) => {
    if (!ANNOUNCES.test(sentence.trim())) return true;
    const resume = /\bresume|\bcv\b/i.test(sentence), contact = /\b(contact|email|phone)\b/i.test(sentence);
    const project = PROJECTS.find((p) => new RegExp(`\\b${p.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(sentence));
    const ok = resume ? /resume/.test(shownNow) : contact ? /contact/.test(shownNow) : project ? shownNow.includes(project.title) : shownNow.trim().length > 0;
    if (!ok) cut++;
    return ok;
  });
  return { text: kept.join(" ").trim(), cut };
}

/** Whether the router has something to say for a message as it stands: a fact answer, a project it names, or a skill. */
/** Does the message name a project, a skill, a topic or a thing the site offers? A greeting or "not animal" does not. */
function namesSomething(text: string): boolean {
  return clearPick(text) !== undefined || skillAsked(text) !== undefined || topicsIn(text).length > 0 || /\b(resume|cv|projects?|built|everything|shipped|work\w*|hire|hiring|contact|email|student|professional|fresher|employ\w*|job|intern\w*|engineer\w*|developer|experience[ds]?|novulis|supraja|nbkrist|college|degree|before|earlier|previous\w*)\b/i.test(text);
}
function answerable(text: string): boolean {
  let any = false; factAnswer(text, () => { any = true; });
  return any || clearPick(text) !== undefined || skillAsked(text) !== undefined || topicsIn(text).length > 0 || /\b(projects?|built|everything|shipped|work)\b/i.test(text);
}

/** The conversation as the model sees it: the visitor's turns and, between them, what the agent said and showed.
 *  Earlier off-scope turns never reach the model; the newest turn is still open, so it has no reply yet. */
export function transcript(history: Exchange[]): ChatMessage[] {
  return history.flatMap((h, i): ChatMessage[] => {
    const open = i === history.length - 1;
    const user = !open && offScope(h.user) ? "[removed: off-scope]" : h.user;
    const reply = `${h.showed?.length ? `[showed: ${h.showed.join(", ")}] ` : ""}${h.agent ?? ""}`.trim();
    return open || !reply ? [{ role: "user", content: user }] : [{ role: "user", content: user }, { role: "assistant", content: reply }];
  });
}

/** Did the deterministic layer give up on the message rather than answer it? */
export const isUnclearReply = (events: AgentEvent[]) => events.some((e) => e.type === "text" && /^Not sure what you mean/.test(e.text));

/** One turn: the kind, the deterministic paths, then the model chain with the conversation; the visitor's intro, when
 *  there was one, rides on the meta so the handler can carry it into the next state. */
export async function runAgent(input: RunInput, emit: Emit, deps: RunDeps): Promise<RunMeta> {
  let visitor: Visitor | undefined;
  const meta = await runTurn(input, emit, { ...deps, onClassified: (c) => { visitor = c.visitor; } });
  return visitor ? { ...meta, visitor } : meta;
}

async function runTurn(input: RunInput, emit: Emit, deps: RunDeps & { onClassified?: (c: Classification) => void }): Promise<RunMeta> {
  // "wat projcts has he biult": a slip one edit from a word the router keys on is read as that word, but only when the
  // message as typed answers nothing and the corrected one does; a message the rules already place (private, abusive,
  // playful, a greeting) is never touched
  // an answer to the question the agent just asked ("2", "the second", "PACK") is read as the option it picked
  const picked = resolvePending(input.turns.at(-1) ?? "", input.state?.pending);
  if (picked) emit({ type: "trace", step: "clarify", detail: `“${input.turns.at(-1)}” answers “${input.state!.pending!.question}” → ${picked}`, level: "ok" });
  const raw = picked ?? input.turns.at(-1) ?? "", corrected = fixTypos(raw);
  // Hinglish markers ("kya", "uska") are unambiguous, so that reading needs no gate beyond the rules
  const last = corrected !== raw && ruleKind(raw) === "work" && (hinglish(raw) !== raw || (!answerable(raw) && answerable(corrected))) ? corrected : raw;
  if (last !== raw) emit({ type: "trace", step: "typos", detail: `read as “${last}”`, level: "info" });
  // "how does it handle failures?" after "Show me PACK" is about PACK: resolve the pronoun for the policy checks
  // a follow-up points back ("how does it handle failures?", "tell me more about that"); "projects that use AI" does not:
  // "that"/"this" only count in short messages, and never right after a noun as a relative pronoun
  // a bare "why?", "and the stack?", "tell me more" after a project is about that project too
  const refersBack = /\b(it|its|they|them|their)\b/i.test(last) || (last.split(/\s+/).length <= 7 && /\b(this|that|those|these)\b/i.test(last) && !/\b\w+s? that\b/i.test(last.replace(/\b(about|on|of|with|is|was)\s+that\b/gi, "")))
    || /^\s*(why|how|how so|when|where|which one|and|so|more|tell me more|go on|elaborate|details?|more details|really|ok and|and then|what else)\s*[?!.]*$/i.test(last) || /^\s*(and|so|but)\s+(the|its|his|what|how|why)\b/i.test(last);
  const subject = input.turns.length > 1 && !clearPick(last) && refersBack ? `${input.turns.at(-2)} ${last}` : last;
  // the project the visitor is talking about: named now, or named in the turn a pronoun points back to
  const sharedTech = projectFilter(last, undefined, true);
  const askedForMany = !!sharedTech && sharedTech.projects.length > 1 && /\b(which|what|any|all|other)\b[^?]{0,30}\bprojects?\b|\bprojects?\b[^?]{0,30}\b(use|uses|used|using|with|built on|run on)\b/i.test(last);
  const subjectProject = askedForMany ? undefined : clearPick(subject);
  // a short message after a reply ("Not animal", "and the stack?") is judged with the exchange it answers, so a tool
  // call about the project the agent just named is about his work
  const followUp = input.history && input.history.length > 1 && last.trim().split(/\s+/).length <= 6 && !clearPick(last);
  const policySubject = followUp ? `${input.history!.at(-2)!.user} ${input.history!.at(-2)!.agent ?? ""} ${last}` : subject;
  if (offScope(last)) {
    const attack = isAttack(last);
    emit({ type: "trace", step: "scope", detail: attack ? "injection attempt refused · invited to kill the model instead · 0 tokens" : "off-scope request refused · 0 tokens", level: "warn" });
    emit({ type: "text", text: attack ? ATTACK_REPLY : BEHAVIOR.off_topic.reply!(last) });
    emit({ type: "suggest", options: attack ? ["Take the model offline", "How does this site work?", "Everything he’s built"] : DEFAULT_NEXT });
    return { mode: "scope" };
  }
  // the outer agent: every message is sorted into one kind first (src/agent/behavior.ts says what each kind gets).
  // The prompt guard runs at the same time, so sorting adds no wait to the turns that do reach a model.
  const guarding = input.killModel ? null : deps.screen(last, deps.signal).catch(() => ({ ok: true, note: "unavailable · let through (tools are closed-world)" }));
  // a visitor who took the model offline gets no AI anywhere, the classifier included
  const history: Exchange[] = input.history?.length ? input.history : input.turns.map((user) => ({ user }));
  const before = history.length > 1 ? history.at(-2) : undefined;
  // the facts closest in meaning are fetched while the classifier runs, not after it: one wait instead of two
  const wantsFacts = !!deps.retriever && !input.killModel && !scoreProjects(last).some((x) => x.s > 0) && !clearPick(subject);
  const tFacts = Date.now();
  const finding = wantsFacts ? deps.retriever!.search(last, 4, deps.signal).catch(() => []) : null;
  const sorted = await (input.killModel || !deps.classify ? Promise.resolve<Classification>({ kind: ruleKind(last), confidence: 1, source: "rules", note: "rules" }) : deps.classify(last, deps.signal, before ? { user: before.user, agent: before.agent } : undefined));
  // "unclear" is a first-turn verdict: two words after a reply ("Not animal") are a follow-up, and the model has the transcript
  // an introduction with no fields from the classifier still yields the name written in it
  if (sorted.kind === "visitor_intro") sorted.visitor = { ...introFacts(last), ...sorted.visitor }; // the words fill what the classifier left out
  // the classifier's verdict yields to the facts: a message that names a project or asks something the facts answer
  // ("show me PACK", "resume") is work however it is phrased, and two words after a reply ("Not animal") are a follow-up
  const decided0 = decide(sorted);
  // two things the rules know for certain win over a model's guess: a named introduction ("I'm Priya from Razorpay")
  // is an introduction, and a message that was corrected (a typo, Hinglish) is the work question its correction reads as
  const certain = sorted.source === "model" && ruleKind(last) === "visitor_intro" && nameFrom(last) && decided0 !== "visitor_intro" ? "visitor_intro" as const
    : sorted.source === "model" && last !== raw && BEHAVIOR[decided0].fallback ? "work" as const : null;
  if (certain === "visitor_intro") sorted.visitor = { ...introFacts(last), ...sorted.visitor, name: nameFrom(last)! };
  // the handler carries the visitor into session state from here: after every correction above, never before
  deps.onClassified?.(sorted);
  const decided = certain ?? decided0;
  // "who is he?", "who the hell is he?", "a student or a working professional?" ask about him: the classifier's
  // about_visitor, accusation or unclear yields unless the word rules find a real accusation, abuse or a private topic
  const aboutHimQ = /\b(he|him|his|he's|rizwan|syed|this guy|that guy)\b/i.test(last) && !accusation(last) && !abusive(last) && !personal(last) && !lifestyle(last);
  const overruled = certain ? (certain === "visitor_intro" ? "a named introduction" : "read through a correction") : (decided === "unclear" || decided === "small_talk") && namesSomething(last) ? "names something on the site" : (decided === "about_visitor" || decided === "accusation" || decided === "unclear") && aboutHimQ ? "asks about him" : decided === "unclear" && history.length > 1 ? "a follow-up, not a first turn" : decided === "unclear" && /[a-z]{2,}/i.test(last) && last.trim().split(/\s+/).length >= 2 ? "words, not noise"
    : (decided === "off_topic" || decided === "unclear") && !offScope(last) && /\b(show me|something (cool|interesting|impressive|fun|good|new)|surprise me|impress me|anything (cool|interesting|else))\b/i.test(last) ? "asks to be shown his work" : null;
  const playfulFollowUp = !!before?.agent && /\b(he(’|')d be|his superpower|spirit animal|kryptonite)\b/i.test(before.agent) && last.trim().split(/\s+/).length <= 6 && !clearPick(last) && !SENSITIVE.includes(decided);
  const kind = playfulFollowUp ? "playful" : overruled && !certain ? "work" : decided === "unclear" && ruleKind(last) === "small_talk" ? "small_talk" : decided;
  // greetings, intros and "who am I" are conversation: the model answers them in its own words with the transcript,
  // and the policy's line is only the fallback when no model can
  const natural = !!BEHAVIOR[kind].fallback, naturalLine = () => BEHAVIOR[kind].fallback!(last, sorted.visitor ?? input.state?.visitor);
  // "the other one?" with two projects on screen and no way to tell: one short question, two chips, no guess
  const ambiguous = history.length > 1 ? whichOne(last, input.shown, input.state?.focus ?? null) : null;
  if (ambiguous) {
    emit({ type: "trace", step: "clarify", detail: `“${last}” could mean ${ambiguous.options.length} things on screen · asked instead of guessing`, level: "ok" });
    emit({ type: "tool", name: "ask_visitor", args: { ...ambiguous } }); emit({ type: "text", text: ambiguous.question }); emit({ type: "suggest", options: ambiguous.options });
    return { mode: "facts" };
  }
  // "who am I?" when the visitor already said: the answer is on record, so it is said plainly rather than left to a model
  if (kind === "about_visitor" && input.state?.visitor.name) {
    emit({ type: "trace", step: "facts", detail: "the visitor introduced themselves earlier · answered from the conversation, no model call", level: "ok" });
    emit({ type: "text", text: naturalLine() }); emit({ type: "suggest", options: BEHAVIOR[kind].chips });
    return { mode: "facts" };
  }
  // the prompt's "conversation so far": the state the client echoed plus whatever is on screen this turn
  let context = contextBlock(nextState(input.state ?? EMPTY_STATE, [], input.shown));
  // a question the word scoring cannot place ("something with retrieval and citations?") still reaches the model with
  // the facts closest to it in meaning, from the index; the tools remain the only way to show anything
  let hits: Awaited<ReturnType<Retriever["search"]>> = [];
  if (finding) {
    const t0 = tFacts;
    hits = await finding;
    if (hits.length) {
      context += `${context ? "\n" : ""}Facts closest to this question (from his write-ups; cite them, don't add to them):\n${hits.map((h) => `- ${h.text}`).join("\n")}`;
      emit({ type: "trace", step: "retrieval", detail: `${hits.length} facts by meaning and keywords (${hits.map((h) => h.project ?? h.kind).join(", ")} · ${((Date.now() - t0) / 1000).toFixed(1)}s)`, level: "info" });
    }
  }
  emit({ type: "trace", step: "intent", detail: kind === sorted.kind ? sorted.note : overruled ? `${sorted.note} · ${overruled}: treated as ${kind}` : `${sorted.note} · too unsure, treated as ${kind}`, level: "ok" });
  // "I'm gonna break you, is that fine?": on this site that is the game, not abuse. Without profanity or an injection,
  // a message about breaking or killing the agent gets the invitation and the switch
  if (!abusive(last) && !isAttack(last) && !clearPick(last) && last.trim().split(/\s+/).length <= 12 && !/\b(what happens|how (does|do|would)|why)\b/i.test(last)
    && /\b(break|breaking|kill|kills|killing|crash|destroy|take down|shut ?down|beat|defeat|outsmart|trick|fool)\b[^.?!]{0,30}\b(you|u|ya|model|agent|ai|bot|llm|site|this|it)\b/i.test(last)) {
    emit({ type: "trace", step: "policy", detail: `${kind} by the classifier · a dare to break the agent, not abuse: invited to try the kill switch · 0 tokens`, level: "info" });
    emit({ type: "text", text: "Go for it. The switch is right there: take the model offline and I’ll keep answering from his facts." });
    emit({ type: "suggest", options: ["Take the model offline", "How does this site work?", "Everything he’s built"] });
    return { mode: "scope" };
  }
  if (BEHAVIOR[kind].reply) {
    emit({ type: "trace", step: "policy", detail: `${kind} · fixed reply from the behaviour policy, no model, no panel · 0 tokens`, level: "info" });
    emit({ type: "text", text: BEHAVIOR[kind].reply!(last) });
    emit({ type: "suggest", options: BEHAVIOR[kind].chips });
    return { mode: "scope" };
  }

  // the guard judges only the newest message: an earlier "try to break it" must not taint every later question.
  // With the model killed it is skipped entirely; the deterministic router can't be steered by an injection.
  // one-answer questions (greetings, availability, prizes, who built it) never need a model, so they never risk one:
  // worked out first, so they also skip the guard's round trip (nothing is left for an injection to steer)
  const factual: AgentEvent[] = [];
  // the deterministic "not sure what you mean" is only ever a first-turn answer: after a reply, a short message the facts
  // can't place is a follow-up, and the model reads it with the conversation
  const isFact = !natural && factAnswer(subject, (e) => factual.push(e), false, input.shown, input.state) && !(history.length > 1 && isUnclearReply(factual));
  // a written fact line is spoken as it is only when the turn is an action (an approval, a fit report, a table, a
  // list) or no model can be asked; otherwise it becomes the model's notes, and the model answers the question asked
  const EXACT = new Set(["offer_resume", "offer_contact", "match_role", "compare_projects", "switch_mode", "ask_visitor"]);
  const written = factual.filter((e) => e.type === "text").map((e) => (e.type === "text" ? e.text : "")).join(" ");
  const exact = isFact && (input.killModel || !deps.models.length || /\b(resume|cv|contact|email|linkedin|phone)\b/i.test(last) || /^Everything he’s shipped\.$|^A roast, from the record/.test(written) || factual.some((e) => e.type === "approval" || (e.type === "tool" && EXACT.has(e.name))));
  const notes = isFact && !exact ? factual.filter((e) => e.type === "text").map((e) => (e.type === "text" ? e.text : "")).join(" ")
    // "what's he weak at?": his gaps are on record, and a small model otherwise reads the question as personal
    : !isFact && !natural && /\bweak(est|ness(es)?)?\b|\bgaps?\b|\black(s|ing)?\b|improve on|not good at|red flags?|bad at|struggle/i.test(last) && !input.state?.fit ? `${GAPS} Say this as his honest gaps in public work, not as a refusal.` : "";
  const g = input.killModel ? { ok: true, note: "skipped · model offline, router can't be injected" }
    : exact ? { ok: true, note: "skipped · answered from his facts, no model to steer" } : await guarding!;
  emit({ type: "trace", step: "guard", detail: g.note, level: g.ok ? "ok" : "warn" });
  if (!g.ok) {
    emit({ type: "text", text: GUARD_REFUSAL });
    emit({ type: "suggest", options: DEFAULT_NEXT });
    return { mode: "guard" };
  }

  let spoke = false, visible = false, offered: string[] = [], fitNote: string | null = null;
  let lastProject: Project | undefined, asked: "resume" | "contact" | undefined, lastKind = "", shownFacts: string[] = subjectProject?.facts ?? [], fitRan = false;
  // his profile, or the part of it asked for, goes on screen once: a second show_profile for something already there
  // is swallowed (tool call and panel) unless the message asked to see it again
  let skipPanel: string | null = null;
  const askedProfile = /\b(show|open|see|pull up|display|bring up|again)\b/i.test(last) && /\b(profile|work|history|jobs?|experience|education|degree|events?|prizes?|about him)\b/i.test(last);
  const out: Emit = (ev) => {
    if (ev.type === "tool" && ev.name === "show_profile") {
      const focus = typeof ev.args.focus === "string" ? ev.args.focus : undefined, key = focus ?? "profile";
      if ((input.shown.includes(key) || input.shown.includes("profile")) && !askedProfile && !(focus && profileFocus(last) === focus)) {
        skipPanel = "profile";
        emit({ type: "trace", step: "harness", detail: `his ${focus ?? "profile"} is already on screen · not shown again`, level: "info" });
        return;
      }
    }
    if (ev.type === "panel" && skipPanel && ev.panel.kind === skipPanel) { skipPanel = null; return; }
    if (ev.type === "suggest") { offered = ev.options; return; } // merged with context-aware chips in finish()
    if (ev.type === "text") spoke = true;
    if (ev.type === "panel" && ev.panel.id) lastProject = projectById(ev.panel.id);
    if (ev.type === "approval") asked = ev.action;
    if (ev.type === "panel" && ev.panel.kind === "fit") fitRan = true;
    if (ev.type === "panel") lastKind = ev.panel.kind;
    if (ev.type === "panel" || ev.type === "approval" || ev.type === "frontend") visible = true;
    emit(ev);
  };
  // questions about how something works are answered with its architecture, not just its card
  const DEEP = /\b(fail\w*|break\w*|internals?|architecture|pipeline|under the hood|how does|how do)\b/i;
  /** An answer that names exactly one project, with no project on screen yet, puts that project on screen. */
  const openNamed = (text: string) => {
    if (lastProject) return;
    const named = PROJECTS.filter((p) => new RegExp(`\\b${p.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(text));
    if (named.length !== 1 || input.shown.includes(named[0].id)) return;
    emit({ type: "trace", step: "harness", detail: `answer names ${named[0].title} · opened it`, level: "info" });
    const args = { id: named[0].id, view: DEEP.test(last) && named[0].pipeline.length ? "architecture" : "card" };
    out({ type: "tool", name: "open_project", args }); runTool("open_project", args, out);
  };
  /** The model answered from what it knows but showed nothing: put the thing the question is about on screen,
   *  so every answer comes with its evidence (the project, his profile, or how this site works). */
  const showContext = () => {
    const panel = (name: ToolName, args: Record<string, unknown>, why: string) => {
      emit({ type: "trace", step: "harness", detail: `nothing on screen · showed ${why}`, level: "info" });
      out({ type: "tool", name, args }); runTool(name, args, out);
    };
    if (subjectProject && !input.shown.includes(subjectProject.id)) {
      const deep = DEEP.test(last) && subjectProject.pipeline.length > 0;
      return panel("open_project", { id: subjectProject.id, view: deep ? "architecture" : "card" }, subjectProject.title);
    }
    if (/\b(this (site|agent|portfolio|chat)|the site|you work|your (model|harness))\b/i.test(last) && !input.shown.includes("harness")) return panel("show_harness", {}, "the harness");
    const group = projectFilter(last, undefined, true);
    if (group && group.projects.length > 1) return panel("list_projects", { ids: group.projects.map((p) => p.id) }, `the ${group.projects.length} projects that match “${group.label}”`);
    const focus = profileFocus(last);
    if (ABOUT_HIM.test(last) && !input.shown.includes("profile") && !input.shown.includes(focus ?? "profile")) return panel("show_profile", focus ? { focus } : {}, focus === "events" ? "his events and prizes" : focus ? `his ${focus}` : "his profile");
  };
  // ---- streaming: a sentence goes out the moment the model finishes writing it, if it passes the same rule checks the
  // whole answer gets. The first sentence waits for the second (a one-line shrug or refusal is decided on the whole
  // reply), and the first sentence that fails, or that only the finished answer can judge, stops the stream: the
  // rest is decided at the end as before, and the finished text closes the message with its final wording.
  const liveId = `live_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const live = { on: !!deps.stream && (kind === "work" || kind === "playful"), sent: [] as string[], buf: "", first: null as string | null, held: false, closed: false };
  const HOLD = /\[showed:|suggest_|[|{}<>]|:\s*$|doesn(’|')t cover|not covered|isn(’|')t covered|no (details|information)\b|\bI (built|made|created) (this|the)|\bmy (projects?|resume|facts|work|internship|cgpa|degree)\b|nemotron|nvidia researchers|chatgpt|^(sorry|i(’|')?m sorry|i can(’|')?t|i cannot|i won(’|')?t|i(’|')?m unable|outside my lane|his write-?up)\b/i;
  const liveOk = (raw: string): string | null => {
    let x = raw.trim();
    if (!x || HOLD.test(x) || ANNOUNCES.test(x) || CODEY.test(x) || BAD_OUTPUT.test(x) || isRefusal(x)) return null;
    if (!live.sent.length && /^\s*(what|what(’|')s|which|who|where|when|how|why)\b/i.test(last)) x = x.replace(/^(yes|no)[,.!]\s+(\w)/i, (_m, _y, ch: string) => ch.toUpperCase());
    const k = x.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    if (live.sent.some((y) => y.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() === k)) return null;
    const g = groundAnswer(x, source, last, lastTitle, `${source} ${ALL_FACTS_SOURCE}`, lastFacts, { loose: kind === "playful" });
    return g.dropped.length ? null : x;
  };
  const liveSend = (sentence: string) => {
    if (live.held || live.closed) return;
    const ok = liveOk(sentence);
    if (!ok) { live.held = true; return; }
    emit({ type: "delta", stream: liveId, text: (live.sent.length ? " " : "") + ok });
    live.sent.push(ok);
  };
  const livePush = (delta: string) => {
    if (!live.on || live.held || live.closed) return;
    live.buf += delta;
    const cut = live.buf.search(/[.!?]["”’)]?\s+(?=\S)[^.!?]*$/);
    if (cut < 0) return;
    const end = live.buf.slice(0, cut + 1).search(/\S*$/) >= 0 ? cut + 1 : cut;
    const done = live.buf.slice(0, end + (/["”’)]/.test(live.buf[end] ?? "") ? 1 : 0));
    live.buf = live.buf.slice(done.length);
    for (const sentence of splitSentences(done)) {
      if (live.first === null && !live.sent.length) { live.first = sentence; continue; }
      if (live.first !== null) { const f = live.first; live.first = null; liveSend(f); }
      liveSend(sentence);
    }
  };
  /** Close the live message with the finished wording (or what was streamed, when nothing else is said). */
  const liveClose = (finalText?: string) => {
    if (live.closed || !live.sent.length) { live.closed = true; return false; }
    live.closed = true;
    emit({ type: "text", text: finalText ?? live.sent.join(" "), stream: liveId });
    spoke = true;
    return true;
  };
  const finish = (meta: RunMeta): RunMeta => {
    // a turn never ends with a message left open: what was streamed is the answer when nothing replaced it
    liveClose();
    if (!spoke) {
      // the model said nothing usable: answer from the facts on screen before falling back to a stock line;
      // "what is it built with?" is answered by the project's stack, which no fact sentence lists
      const p = lastProject ?? subjectProject;
      const stack = !asked && p && /\b(built (with|on|using)|made (with|in)|stack|tech(nolog\w*)?|frameworks?|languages?|tools? (does|did) (it|he))\b/i.test(last) ? `${p.title} is built with ${p.stack.join(", ")}.` : null;
      // "has he won anything?" has no word long enough for bestFact: answer with the prize itself
      const won = EVENTS.filter((e) => e.kind === "won").map((e) => e.say);
      const prize = !asked && !stack && won.length && /\b(won|wins?|winning|prizes?|awards?)\b/i.test(last) ? `${won.join(" ")}${won.length === 1 ? " That’s his only prize so far." : ""}` : null;
      // event lines first: "what did he build at Monad Blitz?" is answered by the event, not by PACK's internals
      const fact = stack ?? prize ?? (!asked && (shownFacts.length || eventLinesFor(last).length) ? bestFact([...eventLinesFor(last), ...shownFacts], last, p?.title ?? "") : null);
      out({ type: "text", text: fact ?? SAY_FOR[asked ?? lastKind] ?? (lastProject ? `Here’s ${lastProject.title}.` : "Here’s what I found.") });
      if (fact) openNamed(fact); else meta.stock = true;
    }
    // chips: one proactive offer from the conversation so far, then the model's valid ones, topped up with next steps
    // that fit what is on screen
    const offer = nextOffer(input.state, [...input.shown, ...(lastProject ? [lastProject.id] : [])], { fitRan, resumeOffered: asked === "resume" });
    const context = lastProject ? ctxNext(lastProject) : NEXT_FOR[lastKind] ?? DEFAULT_NEXT;
    const seen = new Set<string>();
    const options = [...(offer ? [offer.chip] : []), ...offered, ...context].filter((o) => !seen.has(o.toLowerCase()) && seen.add(o.toLowerCase())).slice(0, 3);
    if (offer) emit({ type: "trace", step: "harness", detail: `offered “${offer.chip}”: ${offer.why}`, level: "info" });
    else if (options.length > offered.length) emit({ type: "trace", step: "harness", detail: offered.length ? "topped up the next-step chips" : "added next-step chips", level: "info" });
    emit({ type: "suggest", options });
    return meta;
  };
  const fallbackToRouter = (detail: string): RunMeta => {
    emit({ type: "trace", step: "fallback", detail, level: "warn" });
    // the written line the model was given as notes is the answer when no model could say it better
    if (notes && factual.length) { factual.forEach(out); return finish({ mode: "facts" }); }
    if (natural) { emit({ type: "text", text: naturalLine() }); emit({ type: "suggest", options: BEHAVIOR[kind].chips }); spoke = true; return finish({ mode: "scope" }); }
    router(subject, out, { facts: hits.map((h) => h.text), shown: input.shown });
    return finish({ mode: "router" });
  };

  // one-answer questions (availability, experience, who built it) never need a model, so they never risk one
  if (notes) emit({ type: "trace", step: "facts", detail: "his record answers this · handed to the model as notes, to say in its own words", level: "info" });
  if (exact) {
    emit({ type: "trace", step: "facts", detail: "a question with one factual answer · answered from his facts, no model call", level: "ok" });
    factual.forEach(out);
    return finish({ mode: "facts" });
  }
  if (input.killModel) { emit({ type: "trace", step: "model", detail: "offline · taken down by visitor", level: "err" }); return fallbackToRouter(ROUTER); }
  if (!deps.models.length) { emit({ type: "trace", step: "model", detail: "no model configured", level: "err" }); return fallbackToRouter(ROUTER); }

  const base: ChatMessage[] = [
    { role: "system", content: SYSTEM + (context ? `\n${context}` : "") + (BEHAVIOR[kind].tone ? `\n${BEHAVIOR[kind].tone}` : "") + (input.style && STYLE_TONE[input.style] ? `\n${STYLE_TONE[input.style]}` : "")
      + (notes ? `\nWhat his record says about this exact question (your notes: every fact you need is here; do not read them out, answer the question): ${notes}` : "") },
    ...transcript(history),
  ];

  // One run, one conversation: if a model fails mid-run, the next model picks up the same messages
  // (tool results included), so the visitor never gets a restarted or second answer.
  const messages = base.map((m) => ({ ...m })) as ChatMessage[];
  // the transcript already holds the agent's earlier replies: only the steps of this run count toward the limit
  const priorSteps = base.filter((m) => m.role === "assistant").length;
  const opened = new Set<string>();
  const onScreen = [...new Set([...input.shown, ...(subjectProject ? [subjectProject.id] : [])])].map((id) => projectById(id)).filter((p): p is Project => !!p);
  let looked = false, tools = 0, drops = 0, lastTitle: string | null = subjectProject?.title ?? null, lastFacts: string[] = subjectProject?.facts ?? [], mi = 0;
  // the chain in order of availability: a slot that just answered goes first, throttled or empty ones drop back
  const chain = orderByHealth(deps.models);
  if (chain.some((m, i) => m !== deps.models[i])) emit({ type: "trace", step: "model", detail: `chain ordered by availability: ${chain.slice(0, 3).map((m) => m.name).join(" → ")}${chain.length > 3 ? ` → ${chain.length - 3} more` : ""}`, level: "info" });
  deps = { ...deps, models: chain };
  // facts of projects the visitor already has on screen are fair sources for follow-ups ("what vector DB does it use?")
  // the model was given every fact, so every fact is a fair source; number, prize and scope checks stay relational
  let source = `${ALL_FACTS_SOURCE} ${KNOWLEDGE} ${onScreen.map((p) => `${p.facts.join(" ")} ${p.stack.join(" ")}`).join(" ")}`;
  // a playful answer may use the question's own framing ("his superpower is…"): those words are the visitor's, not claims
  if (notes) source += ` ${notes}`;
  if (kind === "playful") source += ` ${last} superpower super power superhero hero spirit animal secret weapon kryptonite vibe tagline motto pitch words describe character would be like rate limits free tier ${PLAYFUL_IMAGES.join(" ")} ${PLAYFUL_WORDS.join(" ")}`;
  const texts: string[] = [];
  const t0 = Date.now();

  // keys still resting from an earlier rate limit are skipped without a call: one quiet line, not a red row each;
  // a mid-answer handoff is announced for the model that actually takes over
  let resting: string[] = [], handoff = false;
  const flushSkips = (next: string) => {
    if (resting.length) emit({ type: "trace", step: "model", detail: `${resting.join(", ")} still resting after rate limits · skipped → ${next}`, level: "info" });
    if (handoff && next !== "deterministic router") emit({ type: "trace", step: "handoff", detail: `${next} picks up mid-answer, with the tool results so far`, level: "warn" });
    resting = []; handoff = false;
  };
  for (;;) {
    const model = deps.models[mi];
    try {
      for (let step = messages.filter((m) => m.role === "assistant").length - priorSteps; step < MAX_STEPS; step++) {
        let answered = false;
        const s0 = Date.now();
        // the visitor sees the agent reach for a tool the moment the model names it, before the reply is complete
        const msg = await model.complete(messages, deps.signal, (name) => { if (name !== "suggest") emit({ type: "trace", step: "working", detail: `${model.name} is calling ${name}…`, level: "info" }); }, livePush);
        if (live.sent.length && !live.held && !live.closed) live.held = true; // whatever is left is judged with the whole message
        // an empty reply with nothing said yet is a failure like any other: the next model in the chain gets the turn
        // no text and no real tool call (a lone suggest is chips, not an answer): the next model gets the turn
        const realCall = (msg.tool_calls ?? []).some((c) => c.function.name !== "suggest");
        if (!msg.content?.trim() && !realCall && !texts.length && deps.models[mi + 1]) { model.mark?.(false); throw new ModelError("returned nothing"); }
        // "His write-up doesn't cover that." as the whole reply to a work question, or a model reciting its own
        // training identity, is a non-answer: the next model gets the turn (once), and its health is not marked down
        const shrug = /^(his write-?up (only covers his work|doesn(’|')t cover that)( directly)?\.?|outside my lane\.?( i only (cover|show) rizwan(’|')s work\.?)?|my name is nemotron\b.*|i am (a large language model|created by|trained by)\b.*)$/i.test((msg.content ?? "").trim())
          // the agent is not Rizwan: "I built this agent myself", "my projects", "my resume" is the model speaking as him
          || /\bI (built|made|created) (this|the) (agent|site|portfolio)|\bmy (projects?|resume|portfolio site|facts|work at|internship|cgpa|degree)\b/i.test(msg.content ?? "");
        if (shrug && !realCall && !texts.length && deps.models[mi + 1] && kind === "work" && Date.now() - t0 < 9_000) { throw new ModelError("gave a non-answer"); }
        // out of time with only shrugs: the written answer from his record says more than another shrug
        if (shrug && !realCall && !texts.length && kind === "work" && notes && factual.length && /^(his write-?up|outside my lane)/i.test((msg.content ?? "").trim())) { emit({ type: "trace", step: "harness", detail: "every model shrugged · the written answer from his record", level: "warn" }); factual.forEach(out); return finish({ mode: "facts" }); }
        flushSkips(model.name); // this model answered: say which resting keys were passed over to reach it
        // the transcript marks what earlier replies showed as "[showed: …]"; a model that copies the marker into its
        // own reply has it cut before anything else reads the text
        if (msg.content) msg.content = msg.content.replace(/\[showed:[^\]]*\]\s*/gi, "").replace(/\s*\bsuggest_\w+(\s*,\s*suggest_\w+)*[.,]?/gi, "");
        const leak = leakedCalls(msg.content ?? "");
        if (leak.calls.length) {
          emit({ type: "trace", step: "harness", detail: `model typed ${leak.calls.length} tool call${leak.calls.length > 1 ? "s" : ""} as text · cut from the answer and run properly`, level: "info" });
          msg.content = leak.text; msg.tool_calls = [...(msg.tool_calls ?? []), ...leak.calls];
        }
        const called = (msg.tool_calls ?? []).map((c) => c.function.name).filter((n) => n !== "suggest");
        const did = called.length ? `called ${[...new Set(called)].join(", ")}` : msg.content?.trim() ? "wrote the answer" : "returned nothing";
        emit({ type: "trace", step: "model", detail: `${model.name} · ${Date.now() - s0}ms · ${did}`, level: "ok" });
        // only the portable fields: provider extras (gpt-oss "reasoning") make the next model in the chain reject the history
        messages.push({ role: "assistant", content: msg.content ?? null, ...(msg.tool_calls?.length ? { tool_calls: msg.tool_calls.map((c) => ({ id: c.id, type: "function" as const, function: { name: c.function.name, arguments: c.function.arguments } })) } : {}) });

        if (msg.content) {
          const rep = repairLeak(msg.content);
          if (rep.options || rep.text !== msg.content) emit({ type: "trace", step: "harness", detail: "model typed its next-step chips into the answer · moved them out", level: "info" });
          if (rep.options) out({ type: "suggest", options: tidyOptions(rep.options) });
          const codey = CODEY.test(rep.text);
          let c = clean(codey ? stripCode(rep.text) : rep.text);
          if (codey) emit({ type: "trace", step: "output guard", detail: "cut code-shaped lines from the answer", level: "info" });
          // "Here are a few directions:" with the list stripped is a sentence that promises nothing: cut it
          c = c.replace(/(?<=[.!?])\s+[^.!?]*:\s*$/, "").trim() || c;
          if (/\bI (built|made|created) (this|the) (agent|site|portfolio)|\bmy (projects?|resume|portfolio site|facts|work at|internship|cgpa|degree)\b/i.test(c)) { emit({ type: "trace", step: "output guard", detail: "the model spoke as Rizwan · replaced with who the agent is", level: "warn" }); c = "Rizwan built me. I’m the AI agent on his portfolio, here to help you learn about his work."; }
          if (/\b(my name is nemotron|i(’|')?m nemotron|created by nvidia|nvidia researchers|trained by (openai|google|nvidia|meta)|i am chatgpt|developed by (openai|google|nvidia))\b/i.test(c)) { emit({ type: "trace", step: "output guard", detail: "the model spoke as its vendor · replaced with who built this agent", level: "warn" }); c = "Rizwan built me. I’m the agent on his portfolio, here to answer questions about his work."; }
          if (BAD_OUTPUT.test(msg.content)) { emit({ type: "trace", step: "output guard", detail: "blocked unsafe model output (a secret, the prompt, or a job-seeking claim)", level: "warn" }); c = REFUSAL; }
          // generic model refusals ("I can't comply.") speak in the site's own voice
          // a generic refusal ("I can't rank his projects") to a work question: the next model gets the turn once; a
          // long one is an answer that merely opens that way and is kept; only a short one becomes the site's line
          else if (/^(sorry|i(’|')?m sorry|i can(’|')?t|i cannot|i won(’|')?t|i(’|')?m unable)\b/i.test(c) && !isRefusal(c)) {
            // an apology instead of an answer goes to the next model, again and again, until the time budget says stop
            if (kind === "work" && !texts.length && c.length < 140 && deps.models[mi + 1] && Date.now() - t0 < 9_000) { throw new ModelError("gave a non-answer"); }
            if (c.length < 40) { emit({ type: "trace", step: "harness", detail: "normalised a generic refusal", level: "info" }); c = REFUSAL; }
          }
          if (kind === "small_talk" && c) { const two = c.split(/(?<=[.!?])\s+/).slice(0, 2).join(" "); if (two.length < c.length) { emit({ type: "trace", step: "harness", detail: "small talk kept to two sentences", level: "info" }); c = two; } }
          if (c && /^\s*(what|what(’|')s|which|who|where|when|how|why)\b/i.test(last)) c = c.replace(/^(yes|no)[,.!]\s+(\w)/i, (_m, _y, ch: string) => ch.toUpperCase());
          if (c) { texts.push(c); answered = true; }
        }
        const calls = msg.tool_calls ?? [];
        if (!calls.length) break;
        for (const tc of calls) {
          let args: Record<string, unknown> = {};
          try {
            const parsed = JSON.parse(tc.function.arguments || "{}");
            args = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
          } catch {
            emit({ type: "trace", step: "harness", detail: "rejected malformed tool args", level: "warn" });
            messages.push({ role: "tool", tool_call_id: tc.id, content: JSON.stringify({ error: "malformed arguments" }) });
            drops++;
            continue;
          }
          // "Outside my lane." with his profile card under it reads as an answer: a refusal shows nothing
          if (tc.function.name !== "suggest" && texts.some(isRefusal)) {
            emit({ type: "trace", step: "policy", detail: `skipped ${tc.function.name}: the answer is a refusal, so nothing goes on screen`, level: "info" });
            messages.push({ role: "tool", tool_call_id: tc.id, content: JSON.stringify({ error: "not allowed: you refused this question; show nothing" }) });
            continue;
          }
          const d = checkToolCall({ name: tc.function.name, args }, { last, subject: policySubject, shown: input.shown, openedThisRun: opened });
          if (d.action === "drop") {
            drops++;
            emit({ type: "trace", step: "policy", detail: d.detail, level: "info" });
            messages.push({ role: "tool", tool_call_id: tc.id, content: JSON.stringify({ error: `not allowed: ${d.reason}` }) });
            continue;
          }
          if (d.detail) emit({ type: "trace", step: "policy", detail: d.detail, level: "info" });
          out({ type: "tool", name: d.name, args: d.args });
          tools++;
          if (["open_project", "search_projects", "list_projects", "show_profile", "match_role", "compare_projects"].includes(d.name)) looked = true;
          const result = runTool(d.name, d.args, out);
          // the agent asked the visitor something: the turn ends on the question, the answer comes next turn
          // a question is never cached: it belongs to this conversation, and it did not pass the grounding check
          if (d.name === "ask_visitor" && !("error" in result)) { spoke = true; emit({ type: "trace", step: "clarify", detail: `asked “${String(result.asked)}” instead of guessing`, level: "ok" }); return finish({ mode: "model", model: model.name, tools, stock: true }); }
          if (d.name === "match_role" && typeof result.total === "number") fitNote = fitLine(fitRows((d.args.requirements as string[]) ?? []));
          source += ` ${JSON.stringify(result)} ${toolContext(d.name)}`;
          if (Array.isArray(result.facts) && typeof result.title === "string") { lastTitle = result.title; lastFacts = result.facts.map(String); }
          if (d.name === "show_profile") lastFacts = [...EVENT_LINES, ...PROFILE.also];
          shownFacts = lastFacts;
          messages.push({ role: "tool", tool_call_id: tc.id, content: JSON.stringify(result) });
        }
        // text plus tool calls in one reply is a finished answer: run the calls, don't ask again (it would repeat itself)
        if (answered || calls.some((c) => c.function.name === "suggest")) break;
        if (drops >= MAX_DROPS) { emit({ type: "trace", step: "policy", detail: `stopped loop after ${drops} dropped calls`, level: "warn" }); break; }
      }

      // verify before the visitor sees it: every claim must come from this turn's sources
      const answer = texts.join(" ").trim();
      if (answer) {
        const gr = groundAnswer(answer, source, last, lastTitle, `${source} ${ALL_FACTS_SOURCE}`, lastFacts, { loose: kind === "playful" || natural || !!notes });
        // a long answer gets a second reader before the visitor does: one model read of every sentence against the
        // facts the tools returned; a sentence it rejects is dropped even when the word check let it through
        if (deps.selfCheck && !natural && kind !== "playful" && gr.parts.filter((p) => p.ok).length >= 3 && !deps.signal.aborted) {
          const t0 = Date.now();
          const verdicts = await deps.selfCheck(gr.parts.filter((p) => p.ok).map((p) => p.s).join(" "), `${lastFacts.join(" ")}\n${KNOWLEDGE}\n${source}`, deps.signal);
          // "Yes." and "No." are answers, not claims a reader can find missing from the facts
          const bad = verdicts?.filter((v) => !v.ok && v.sentence.trim().split(/\s+/).length >= 3) ?? [];
          if (verdicts === null) emit({ type: "trace", step: "self-check", detail: `second reader unavailable (${((Date.now() - t0) / 1000).toFixed(1)}s) · word check stands`, level: "info" });
          // a reader that rejects every sentence of an answer the word check passed is the one being wrong: not trusted
          else if (bad.length === verdicts.length) emit({ type: "trace", step: "self-check", detail: `a second model rejected all ${verdicts.length} sentences the word check passed · not trusted, word check stands (${((Date.now() - t0) / 1000).toFixed(1)}s)`, level: "warn" });
          else if (!bad.length) emit({ type: "trace", step: "self-check", detail: `a second model read all ${verdicts.length} sentences against the facts · supported (${((Date.now() - t0) / 1000).toFixed(1)}s)`, level: "ok" });
          else {
            // the second reader is a small model that is wrong about real projects often enough ("no such project" for
            // Campus Premier League): its doubts are shown in the trace, and the sentence stays unless a rule rejected it
            emit({ type: "trace", step: "self-check", detail: `a second model read ${verdicts.length} sentences · questioned ${bad.length}, kept (the rule checks passed them): ${bad.map((b) => `“${b.sentence.slice(0, 40)}…” (${b.why})`).join("; ")} (${((Date.now() - t0) / 1000).toFixed(1)}s)`, level: "warn" });
          }
        }
        // a sentence dropped for its wording alone gets a second reading: the closest facts are retrieved by meaning and
        // a small model says whether they support it; a sentence dropped for a number, a name or puffery stays dropped
        const byWords = gr.parts.filter((p) => !p.ok && p.why === "words");
        if (byWords.length && deps.retriever && !deps.signal.aborted) {
          const t0 = Date.now();
          const verdicts = await Promise.all(byWords.map((p) => deps.retriever!.verify(p.s, deps.signal)));
          const took = `${((Date.now() - t0) / 1000).toFixed(1)}s`;
          const rescued = new Set(byWords.filter((_, i) => verdicts[i]?.ok).map((p) => p.s));
          if (rescued.size) {
            const text = gr.parts.filter((p) => p.ok || rescued.has(p.s)).map((p) => p.s).join(" ");
            const best = verdicts.find((v) => v?.ok)!;
            emit({ type: "trace", step: "grounding", detail: `${rescued.size} sentence${rescued.size > 1 ? "s" : ""} kept by meaning: his facts support ${rescued.size > 1 ? "them" : "it"} (closest: “${best.fact.slice(0, 60)}” · ${took})`, level: "ok" });
            gr.text = text; gr.dropped = gr.dropped.slice(0, gr.dropped.length - rescued.size); gr.extracted = false;
          } else if (verdicts.every((v) => v === null)) emit({ type: "trace", step: "grounding", detail: `check by meaning unavailable (${took}) · word check stands`, level: "info" });
          else { const v = verdicts.find((x) => x && !x.ok)!; emit({ type: "trace", step: "grounding", detail: `read against his facts by meaning: not supported (${v.why} · ${took})`, level: "info" }); }
        }
        if (gr.dropped.length) emit({ type: "trace", step: "grounding", detail: `removed ${gr.dropped.length} of ${gr.total} sentence${gr.total > 1 ? "s" : ""}: not in his facts (${gr.dropped.flat().slice(0, 4).map((w) => `“${w}”`).join(", ")})${gr.parts.filter((p) => !p.ok && p.check).slice(0, 2).map((p) => ` · ${p.check} check: “${p.s.slice(0, 70)}”`).join("")}`, level: "warn" });
        else emit({ type: "trace", step: "grounding", detail: gr.total > 1 ? `all ${gr.total} sentences checked against his facts · verified` : "the sentence was checked against his facts · verified", level: "ok" });
        // an answer that was entirely invented, with nothing on screen, is better replaced by the router
        // "not covered" is only precise when a project is named; otherwise finish() describes what is on screen
        // "his write-up doesn't cover that" is false when the facts do answer the question (Monad → PACK)
        const coveredAfterAll = subjectProject ? bestFact([...eventLinesFor(last), ...subjectProject.facts], last, subjectProject.title) : null;
        const unverifiedGap = !looked && !!coveredAfterAll && /doesn.t cover|not covered|isn.t covered|no (details|information)\b/i.test(gr.text);
        if (unverifiedGap) emit({ type: "trace", step: "grounding", detail: "removed “not covered”: his facts do answer this", level: "warn" });
        else if (!gr.dropped.length || gr.total > gr.dropped.length || (visible && (lastTitle || gr.extracted))) {
          // "Here is his resume." / "Opening CCR's architecture." with nothing opened is a claim about the screen that isn't true
          const shownNow = `${asked ?? ""} ${lastKind} ${lastProject?.title ?? ""}`;
          const said = { ...narrated(dedupeSentences(gr.text), shownNow) };
          if (said.cut) emit({ type: "trace", step: "grounding", detail: `removed ${said.cut} sentence${said.cut > 1 ? "s" : ""} describing something that wasn’t shown`, level: "warn" });
          // a visitor who gave their name is greeted by it, whatever the model chose to say first
          const name = kind === "visitor_intro" ? (sorted.visitor ?? input.state?.visitor)?.name : undefined;
          // a rating the check cut leaves the evidence behind it: say so, and don't start on "He also"
          if (gr.parts.some((p) => !p.ok && p.miss?.includes("invented score")) && said.text) said.text = `No scores here, only evidence. ${said.text.replace(/^(He|His)( work)? also\b/, "$1$2")}`;
          const greeting = said.text && name && /^[A-Z][a-z]{1,20}$/.test(name) && !/^(Recruiter|Founder|Manager|Hiring|Engineer|Developer|Student|Friend)$/.test(name) && !said.text.includes(name) ? `Hi ${name}. ${said.text.replace(/^(hi|hello|hey)( there)?[,.!]\s*/i, "")}` : said.text;
          if (greeting && !liveClose(greeting)) out({ type: "text", text: greeting });
        }
        if (spoke) openNamed(gr.text);
        if (spoke && !visible) showContext();
      }
      // nothing said or shown, but the visitor is asking about a known project: answer from its facts, show it
      // event lines first: "what did he build at Monad?" is answered by the event, then the project's facts
      const known = !spoke && !visible && subjectProject ? bestFact([...eventLinesFor(last), ...subjectProject.facts], last, subjectProject.title) : null;
      if (known && subjectProject) {
        emit({ type: "trace", step: "harness", detail: `model gave no answer → answered from ${subjectProject.title}'s facts`, level: "warn" });
        out({ type: "text", text: known });
        const view = subjectProject.pipeline.length ? "architecture" : "card";
        out({ type: "tool", name: "open_project", args: { id: subjectProject.id, view } });
        runTool("open_project", { id: subjectProject.id, view }, out);
        return finish({ mode: "router" });
      }
      if (!spoke && !visible) {
        if (notes && factual.length) { emit({ type: "trace", step: "harness", detail: "model gave no answer → the written answer from his record", level: "warn" }); factual.forEach(out); return finish({ mode: "facts" }); }
        emit({ type: "trace", step: "harness", detail: "model gave no answer → deterministic router (no AI)", level: "warn" });
        router(subject, out, { facts: hits.map((h) => h.text), shown: input.shown });
        return finish({ mode: "router" });
      }
      return finish({ mode: "model", model: model.name, ms: Date.now() - t0, tools, fallback: mi > 0 });
    } catch (e) {
      if (deps.signal.aborted) return { mode: "aborted" };
      if (live.sent.length && !live.closed) {
        emit({ type: "trace", step: "model", detail: `${model.name} failed after ${live.sent.length} sentence${live.sent.length > 1 ? "s" : ""} were shown · stopped with those`, level: "warn" });
        liveClose(); return finish({ mode: "partial" });
      }
      // nothing went out yet: the next model starts a clean message, not the end of this one's half-written sentence
      live.buf = ""; live.first = null; live.held = false;
      const status = e instanceof ModelError ? e.status : undefined, rest = e instanceof Error && /resting (\d+s)/.exec(e.message)?.[1];
      const why = rest ? `rate-limited (HTTP 429) · resting ${rest}` : status === 429 ? "rate-limited (HTTP 429)" : status && status >= 500 ? `provider error (HTTP ${status})`
        : status ? `rejected (HTTP ${status})` : e instanceof Error && e.name === "TimeoutError" ? "timed out" : e instanceof Error && e.message === "returned nothing" ? "returned nothing" : e instanceof Error && e.message === "gave a non-answer" ? "gave a non-answer" : "failed";
      // say where the run goes next: another key for the same model, the next model, another provider, or the router
      const next = deps.models[mi + 1], base0 = (n: string) => n.split(" · ")[0];
      const provider = (n: string) => (/gemini/i.test(n) ? "gemini" : /openrouter/i.test(n) ? "openrouter" : /nemotron/i.test(n) ? "nvidia" : "groq");
      const then = !next ? "→ deterministic router" : base0(next.name) === base0(model.name) ? `→ trying ${next.name.split(" · ")[1] ?? "the next key"}` : provider(next.name) !== provider(model.name) ? `→ switching provider: ${next.name}` : `→ falling back to ${base0(next.name)}`;
      if (rest) resting.push(model.name);
      else { flushSkips(model.name); emit({ type: "trace", step: "model", detail: `${model.name} ${why} ${then}`, level: "err" }); }
      if (messages.length > base.length) handoff = true;
      // a visitor waits for one answer, not for every model's timeout in turn: after eight seconds the written
      // answer or the router takes over
      if (++mi < deps.models.length && Date.now() - t0 < 8_000) continue;
      if (mi < deps.models.length) emit({ type: "trace", step: "model", detail: "eight seconds spent on models that did not answer · stopped trying", level: "warn" });
      flushSkips("deterministic router");
      // every model is down: if something is already on screen, stop with what's verified rather than a second answer
      if (visible) {
        // answer extractively from what is on screen: every word is a verified fact
        const fact = lastProject || eventLinesFor(last).length ? bestFact([...eventLinesFor(last), ...(lastProject?.facts ?? [])], last, lastProject?.title ?? "") : null;
        out({ type: "text", text: fitNote ?? fact ?? SAY_FOR[lastKind] ?? (lastProject ? `Here’s ${lastProject.title}; the details are in the panel.` : "That’s everything verified so far.") });
        return finish({ mode: "partial" });
      }
      return fallbackToRouter(ROUTER);
    }
  }
}

export type { AgentEvent };
