/** The longer write-up on each project's own page: how it works, what was hard, where it stops. Every technical claim is
 *  something the project's repo does (DUO has no repo: its page keeps to the prototype photo and the design sheet). */
export interface StorySection { h: string; p: string[] }

export const STORIES: Record<string, StorySection[]> = {
  ccr: [
    { h: "Why search alone isn’t enough", p: [
      "The California Code of Regulations is spread over tens of thousands of web pages. Someone running a restaurant or a cinema doesn’t know which section number they need. They know their question: how often do I test the backup generator, what do the exit doors need?",
      "So the advisor takes the question in plain words, finds the closest sections by meaning, and answers from those. The sections it used sit in a panel above the answer, so a reader can check the source instead of trusting the summary.",
    ] },
    { h: "Collecting 74,975 sections", p: [
      "I split the crawl into two jobs. The first only finds addresses: a breadth-first walk through the site’s browse pages, three at a time with a pause between requests, which turned up 74,997 section links. The second opens each section and pulls out its number, title, citation, text and place in the hierarchy.",
      "A crawl that long will be interrupted, so both jobs save their state as they go. The discovery job stores its queue and the pages it has seen. The extraction job counts the records already written and carries on from the next one. Pages that failed went on a recovery list and were run again, which is how the final set reached 74,975.",
      "Title 24, the building code, is the gap. The state’s site sends those pages to an outside publisher, so the crawler marks them as external instead of pretending it has the text.",
    ] },
    { h: "Answering from the source", p: [
      "Each section is embedded with its title, citation and position in the code, then stored in Pinecone. A question brings back the eight closest sections. The model is told to use only those, to cite one for every claim, and to ask a follow-up question when they aren’t enough.",
      "Hosted models get retired, so the model name is a setting and there is a second one behind it. If both fail, the visitor still gets the sections that were found, with a plain message that the advice is unavailable.",
    ] },
    { h: "Where it stops", p: [
      "The index keeps the first 1,000 characters of each section, and just over half of the sections are longer than that. An answer that depends on the end of a long section can miss it. Splitting long sections into overlapping pieces is the fix I would make first.",
      "It is a research aid, not legal advice, and the page says so.",
    ] },
  ],
  voice: [
    { h: "One agent a day", p: [
      "Murf AI’s challenge set a new voice agent task every day for ten days. Every day used the same base: LiveKit carries the audio, Deepgram turns speech into text, Gemini decides what to say, and Murf Falcon speaks it. With the plumbing fixed, each day was about one question: what does this conversation need to remember, and what is it allowed to do?",
    ] },
    { h: "State beats a long prompt", p: [
      "The barista was the first to show it. The order is an object with a drink, a size, milk, extras and a name, and each tool fills in one field. The agent can ask what is still missing, and the tool that finishes the order refuses to run until nothing is. The model can’t declare an order complete because it feels complete.",
      "The same shape returned all week. The wellness companion needs a mood, an energy level and at least one goal before a check-in counts. The sales agent saves the lead after every answer, so a dropped call doesn’t lose it. The game master keeps the player’s health, inventory, quests and characters in a world state, and rolls dice in code.",
    ] },
    { h: "The fraud desk", p: [
      "The fraud-alert agent for a made-up bank had the strictest rules. It must read the security question exactly as stored, and it never asks for card numbers, PINs or passwords.",
      "The check that matters is in code, not in the prompt. If the caller hasn’t passed the security question, the tool that records their answer marks the case as failed verification, whatever the model was about to do. If a yes or no is unclear, the case is left for a person to review.",
    ] },
    { h: "Voices as a signal", p: [
      "The tutor has three modes: it explains, it quizzes you, or it asks you to teach the idea back. Each mode has its own Murf voice, so you hear the switch without being told. Teaching something back is the hardest of the three, and the agent scores the explanation and remembers which concepts are weak.",
    ] },
    { h: "Where it stops", p: [
      "These are day-long builds, kept one branch per day. Orders, leads and fraud cases are saved in local files with sample data, not connected to a real shop, sales system or bank.",
    ] },
  ],
  cpl: [
    { h: "The night it is for", p: [
      "A college cricket league picks its teams in an auction, the way the IPL does. One organiser runs it from a laptop that is also on the big screen, and everyone else watches on their phones. Every sale has to show up everywhere at once, and the numbers have to be right, because seven teams are watching their money.",
    ] },
    { h: "The bug that shaped the design", p: [
      "In the first version, the browser did a sale in steps: read the team’s purse, write the new purse, update the player, add them to the squad. Two quick bids, or one dropped request, could leave the purse and the squad telling different stories.",
      "Now a sale is one database function. It locks the player and the team, refunds the previous owner if there was one, and checks the base price, the money left and the limit for that type of player. Then it moves everything together. If any check fails, nothing changes. Releasing a player works the same way.",
      "The rebuild turned up a second problem. The app was listening for live changes on tables that had never been switched on for live updates, so the screens were waiting for messages that could not arrive. The same migration fixed that.",
    ] },
    { h: "Commentary that never holds up the auction", p: [
      "Every sale gets a line of Telugu commentary. Plain code picks the meme first, using what happened and the price: a bargain and a 20-crore signing draw from different lists. The model only works the names and the amount into it, which keeps the joke intact.",
      "Each model gets eight seconds. If the first fails, a second tries, and if both fail the screen shows a simple line such as who bought whom and for how much. The auction itself never waits for a joke.",
    ] },
    { h: "Run your own", p: [
      "The repo has the database schema, the 87 starting players and the seven franchises, so another college can deploy its own copy. A small scheduled job touches the database every three days so a free project isn’t paused between seasons.",
    ] },
  ],
  duo: [
    { h: "The idea", p: [
      "Rehab exercises are repetitive, and doing them alone is easy to put off. DUO is meant to be company: something about four feet tall that moves with you and turns the exercise into a game.",
      "We built it as a team at Impact Lab Bengaluru, over two days with hardware on the table.",
    ] },
    { h: "A phone for a head", p: [
      "The main decision was to use a phone as the head. A phone already has a screen for the face, a speaker and microphone for the voice, a camera, and enough computing power for games. Building those separately in two days wasn’t realistic.",
      "The rest follows from that. A light PVC pipe lifts the phone to about four feet, and a LEGO base gives it wheels. The face is just a pair of eyes, and the design sheet gives it six moods, from happy and focused to cheering and surprised.",
    ] },
    { h: "Exercise as play", p: [
      "Each activity on the design sheet hides a movement inside a game. Follow-me is a walk. Air piano is reaching. The boxing partner is punching at targets. Catch-the-light and the reaction game are about reaching quickly, and the memory challenge is for attention.",
    ] },
    { h: "What was real at the demo", p: [
      "The prototype stood, showed its face and drove around. The base was driven by remote control for the demo, not by the robot’s own decisions.",
      "The design goes further than we got in two days: ultrasonic and motion sensors feeding an ESP32, which drives the base and head motors and talks to the phone over Wi-Fi or Bluetooth. That link, from sensing a person to moving safely near them, is the next piece of work. DUO hasn’t been tested with patients, and it isn’t a medical device.",
    ] },
  ],
  kerala: [
    { h: "Start from what you already know", p: [
      "Most language apps teach every learner the same way. A Tamil speaker learning Malayalam or Kannada isn’t starting from zero, because the languages are related. Rain is mazhai in Tamil and mazha in Malayalam.",
      "So every entry in the app carries its Tamil equivalent beside the new word, along with the script, a transliteration, an example sentence and a score for how close the two words are. The first module teaches the script, because reading it makes everything after it easier.",
    ] },
    { h: "Scoring speech with simple parts", p: [
      "In the pronunciation studio you hear the word, record yourself and get a score. Whisper writes down what it heard, in the script of the language you are learning. The app then counts how many characters would have to change to turn that into the target word.",
      "It is a small trick, but it gives credit for being close. A word with one wrong sound scores well, and a different word doesn’t. The comparison runs on the phone, so the only thing sent away is the recording for transcription.",
    ] },
    { h: "Two languages, one course", p: [
      "Malayalam and Kannada share the same eight modules, from script and greetings to travel, food and verbs. Switching language changes the lessons, quizzes, spoken voice, transcription and tutor together.",
      "The tutor is named after the thinnai, the verandah at the front of a South Indian house where people sit and talk. It keeps replies short, always shows the Tamil beside the new word, and is told never to mix the two languages in one sentence, because that gets hard to read.",
      "There is also a cooking mode that teaches action verbs through recipes from Kerala and Karnataka.",
    ] },
    { h: "Where it stops", p: [
      "The score measures whether Whisper recognised the word, not how good your accent is. Whisper can also be generous and write the right word for a rough attempt. Treat the number as encouragement: it never drops below 35, even for silence. Judging individual sounds would need a model trained for pronunciation.",
    ] },
  ],
  verseyou: [
    { h: "Why verse", p: [
      "Chatbots answer sadness with advice and a list. I wanted something that answers the way I would, in a couple of lines of verse, and then stays quiet.",
      "VerseYou takes whatever you type and replies with two or three short lines in the language you choose, with an English translation underneath when it needs one.",
    ] },
    { h: "Read the feeling first", p: [
      "One prompt can’t be right for grief, a good day and a half-remembered dream. So the work is split. The first model call only decides what kind of moment this is, from 12 modes: letting go, mixed feelings, an old memory, quiet happiness and so on. The second call writes the verse, with instructions made for that mode.",
      "The two calls run at very different settings. The one that sorts is kept steady, so the same message tends to land in the same place. The one that writes is allowed to wander, because a poem that plays safe reads like a greeting card.",
    ] },
    { h: "When someone says they’re fine", p: [
      "The rule I care about most is about the word “fine”. Said flatly, with nothing after it, it is treated as someone who isn’t. When the mode is unclear, or the model returns something unexpected, the app falls back to Safeguard, the gentlest mode. If it’s going to be wrong, it should be wrong in the kind direction.",
    ] },
    { h: "Not sounding like a machine", p: [
      "Left alone, the model kept reaching for the same comforting phrases. The prompt now bans the worst repeats by name, asks for fresh images, and holds every reply to a few lines. Signed-in visitors keep a history of their verses, and recent ones can shape the next reply.",
    ] },
    { h: "Where it stops", p: [
      "It writes poems. It isn’t a counsellor and can’t help in an emergency. The app was built on Lovable, an AI app builder. The code is public, including the function that sorts the message and writes the verse.",
    ] },
  ],
  pulsevo: [
    { h: "Twelve hours in Nellore", p: [
      "PULSEVO was my first hackathon: Terralogic’s Hackathon 2025, twelve hours, as a team. The idea was a dashboard that tells a team lead not just what happened, but what is likely to happen next. I built the frontend and part of the backend.",
    ] },
    { h: "Data that moves", p: [
      "A dashboard with frozen numbers makes a dull demo, and we had no company’s data to use. So a scheduled job played the part of an organisation, creating tasks and moving them along in a Neon Postgres database. The screens had something real to react to, even though the company was invented.",
    ] },
    { h: "Two kinds of prediction", p: [
      "The Insights page looks ahead in two ways. One is a forecast of the week’s task trend. The other is about a single task: choose its type, priority, team and start time, and it estimates either the chance of it closing within 24 hours or how many hours it will take.",
      "There is also a page where you ask about the team’s work in plain English instead of hunting for the right chart.",
    ] },
    { h: "Designing for a slow service", p: [
      "The prediction service ran on free hosting, which goes to sleep and takes time to wake up. An empty chart looks like a broken one, so the page shows a sample forecast while the live one loads, says that it is a sample, and swaps in the real data when it arrives.",
    ] },
    { h: "What is left of it today", p: [
      "The interface is still online, but the hackathon’s dashboard backend no longer answers, so the team numbers on the live link are sample data. The weekly forecast service still wakes up if you give it a minute.",
      "That also shows what I would change. On some screens the sample numbers appear without a label when a request fails. In a hackathon that keeps a demo alive. In a real product it would be misleading: a fallback should always say that it is one.",
    ] },
  ],
  ngo: [
    { h: "The problem", p: [
      "People want to give, but don’t know which organisations nearby are real or what they need this week. NGOs get the wrong things, or too much of one thing. This was our final-year team project: a map of verified NGOs, each with a short list of exact needs, where a donor pledges a quantity and then delivers it.",
    ] },
    { h: "Two donors, one last blanket", p: [
      "The interesting part of a pledge is what happens when two people make one at the same moment. If an NGO needs ten blankets and nine are promised, both donors could see one left and both could take it.",
      "So a pledge locks the need while it is being made. The second donor waits a moment, sees the true number and is told how many remain. A need can also be shared: several donors can each cover part of it.",
    ] },
    { h: "Pledges that expire", p: [
      "A promise nobody keeps is worse than none, because it hides the need from other donors. Each pledge lasts 48 hours. An hourly job returns expired quantities to the list and emails the donor, and a nightly job warns NGOs about needs that close in three days.",
      "An NGO can have five active needs at a time, which keeps lists honest. Once someone has pledged, that need can’t be edited underneath them.",
    ] },
    { h: "Trust you can explain", p: [
      "The trust score uses simple rules, so anyone can see where it comes from: 40 points for being approved by an admin, up to 20 for a complete profile, up to 30 for needs that were fulfilled, and 10 off after 60 days without activity.",
      "Finding NGOs nearby is a distance calculation in the database, nearest first. It depends on every address having coordinates, and Indian addresses often don’t match a map exactly. When the full address isn’t found, the lookup tries again with broader parts of it, down to the town.",
    ] },
    { h: "Where it stops", p: [
      "The trust score is recalculated when a profile is saved or an admin approves the NGO, not the moment a donation arrives, so it can lag behind. I would recalculate it on every completed pledge.",
    ] },
  ],
};
