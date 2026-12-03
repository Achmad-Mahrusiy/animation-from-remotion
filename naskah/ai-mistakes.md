# Why free AI misses what you meant: script (stage 2)

Written 2026-12-01. Replaces the first draft (`claude-loop.md`, Claude Code only): the owner asked for a video about all AI, the free versions first, so every viewer learns what they do wrong when the answer misses.

Sources read that day by a fetch agent; quotes are as it reported them, not re-read by hand:

- openai.com/index/why-language-models-hallucinate (2025-09-05)
- help.openai.com/en/articles/7842364-how-chatgpt-and-our-language-models-are-developed
- aistudio.google.com/docs/prompting-strategies (Gemini; ai.google.dev redirects there)
- developers.openai.com/api/docs/guides/prompt-engineering
- anthropic.com/research/tracing-thoughts-language-model (2025-03-27)
- platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations

## Facts used

| Line in script | Source |
|---|---|
| They all predict the next word, one at a time | OpenAI help: "predict the next most likely word ... one word at a time". Anthropic: "Claude writes text one word at a time." Google: models "work like an advanced auto completion tool", choosing tokens. ("Word" simplifies "token".) |
| They can't see your goal, so they guess | Google "Add context": include the information the model needs. OpenAI: training "rewards guessing over acknowledging uncertainty". Anthropic: models "are always supposed to give a guess for the next word". |
| One: vague. Say who, how long, what good looks like | Google "Clear and specific instructions" (input, constraints, response format). OpenAI: GPT models "benefit from more explicit instructions". |
| Two: no context. Paste the text, the error | Google "Add context". OpenAI "Include relevant context information". |
| Three: all at once. Go step by step | Google "Break down prompts into components": break down instructions, chain prompts. |
| Four: you never let it say "I don't know" | Anthropic: "Allow Claude to say 'I don't know'". OpenAI: graded on accuracy only, models are "encouraged to guess rather than say 'I don't know.'" |

Not claimed: that the AI is always right after this. OpenAI says accuracy "will never reach 100%"; Anthropic says these techniques reduce hallucinations but do not remove them. The video says the misses are partly on the user's side, not all of them.

Left out: Claude Cowork. Anthropic's support article (support.claude.com/en/articles/13345190, seen in search results, not fetched) says it needs a paid plan, and this video is for free users. Few-shot examples (Google: "always include few-shot examples") were cut for length; they can go in the caption.

## Script v3 (2026-12-01, built from viral Shorts; replaces v2)

The owner asked to base the script on videos that went viral. Research, 2026-12-01: YouTube Shorts search (sorted by views) for ChatGPT skits, prompt mistakes and AI tips; 12 channels, 48 recent Shorts each (584 videos), ranked with `yt-viral/swipe.py` by views over the channel's own median. Read from public pages in the built-in browser; transcripts are YouTube's auto captions.

| Short | Views | x channel median | Length |
|---|---|---|---|
| "ChatGPT, Show Me Rice" (@teddywang86) | 43M | 4300x | 35 s |
| "99% People Are Stuck on Level 1 of Claude AI" (@TechHook) | 1.2M | 156x | 65 s |
| "ChatGPT is SO BAD" (@TaylorNikolai) | 4.8M | 112x | 21 s |
| "ChatGBT Be Like..." (@livswearingen) | 18M | 28x | 32 s |
| "When chat GPT won't stop agreeing with you" (@iAmJordi) | 2.9M | 26x | 31 s |
| "Am I just writing bad prompts?" (@nathandoancomedy) | 23M | 23x | 64 s |

What the skits share (from their captions): the first words are the prompt itself ("ChatGPT, show me rice." / "Can you cut it in half, please?"), with no intro. The AI answers short and literal ("Image created." "Of course."). Then four to eight fast rounds, each result a little more wrong, the human more fed up ("Why does my rice look like corn?", "Are you dumb?"). None of them teach; the teaching outlier (Level 1 of Claude) teaches in levels. The multiple says the video beat its channel; it does not say why.

v3 keeps that shape and adds our turn: three rounds of wrong emails, Claude steps in with one fast fix, he retries and it works. The taxi story is gone: the rounds themselves show the guessing, and the stickman stays at his laptop. The wrong replies are on-screen jokes (parody), not claims about a real chatbot's output.

Beat by beat (the other chatbot never speaks; its replies are text on the monitor with a "ding"):

```text
[ON SCREEN: bedroom, stickman typing. Prompt bar: "write a nice email"]
STICKMAN: [typing] Write a nice email.
[ON SCREEN: reply pops: "Dear Sir or Madam, I hope this email finds you well..."]
STICKMAN: [confused] Sir or Madam? It's for my landlord! Make it for my landlord.
[ON SCREEN: reply: "Dear Landlord, thank you for being such a wonderful landlord!"]
STICKMAN: [annoyed] Wonderful?! My heater's broken! Add the heater.
[ON SCREEN: reply: "...and thank you for the wonderful heater!" He grabs his head.]
STICKMAN: [losing it, to camera] Why does your AI write what you asked, but never what you meant?!
[ON SCREEN: Claude climbs out of the monitor]
CLAUDE: [warm] Because it's guessing. Hi, I'm Claude. Every chatbot predicts the next word, me included. We can't see what's in your head.
STICKMAN: [desperate] So what do I type?
[ON SCREEN: four cards pop one by one: WHO / WHAT HAPPENED / TONE / LENGTH]
CLAUDE: [confident] Who it's for. What happened. How it should sound. How long.
STICKMAN: [suspicious] Wait, on the free plan?
CLAUDE: [laughs] Any plan. Any chatbot.
[ON SCREEN: he types the long prompt]
STICKMAN: [focused, typing] Email to my landlord. Heater broke Monday. Polite but firm. Under a hundred words.
[ON SCREEN: reply: "Hi, the heater in my flat stopped working on Monday. Please send someone to fix it this week. Thanks."]
STICKMAN: [delighted] That's exactly it!
CLAUDE: [pleased] Now it's not guessing.
STICKMAN: [casual, to camera] Prompts in the caption. Follow Stickman Ships.
```

109 words, about 44 s at 150 words a minute (v1 takes ran at about the same pace). Over the channel's 35 s; the viral skits ran 21 to 65 s.

Hooks (hookscore.py): the opening is the prompt itself, like the outliers; the scorer cannot judge that kind of opening. The scored line is his outburst at about 8 s: "Why does your AI write what you asked, but never what you meant?" 63 WORKABLE (The Question). Runner-up: the same with "free AI", also 63. "Your AI heard 'nice email' and thanked your landlord for the broken heater. Why?" 48 WEAK. The scorer separates bad hooks from good ones, not hits from misses.

On-screen text for the first 2 s: `4 WORDS. WHAT COULD GO WRONG?`

Facts: "predicts the next word" (OpenAI help, Anthropic, Google, see the table above). The four cards are Google's "clear and specific instructions" and "add context". "Any plan": prompt writing works the same on every plan; not a claim about features.

### Voice takes v3

Order on the timeline: S1 S2 S3 S4 C1 S5 C2 S6 C3 S7 S8 C4 S9. His first four lines come back to back and have pauses inside them, so generate each of those four as its own clip (four short files). The rest of his lines are one take; Claude is one take.

STICKMAN, four separate clips:

```text
[typing] Write a nice email.
```
```text
[confused] Sir or Madam? It's for my landlord! Make it for my landlord.
```
```text
[annoyed] Wonderful?! My heater's broken! Add the heater.
```
```text
[losing it] Why does your AI write what you asked, but never what you meant?!
```

STICKMAN, one take, 5 lines:

```text
[desperate] So what do I type?
[suspicious] Wait, on the free plan?
[focused] Email to my landlord. Heater broke Monday. Polite but firm. Under a hundred words.
[delighted] That's exactly it!
[casual] Prompts in the caption. Follow Stickman Ships.
```

CLAUDE, one take, 4 lines:

```text
[warm] Because it's guessing. Hi, I'm Claude. Every chatbot predicts the next word, me included. We can't see what's in your head.
[confident] Who it's for. What happened. How it should sound. How long.
[laughs] Any plan. Any chatbot.
[pleased] Now it's not guessing.
```

## Script v2 (2026-12-01, replaced by v3 above)

The owner's notes on the first render: the start had no spoken line saying what was happening, so a viewer could not tell what the video was about. The opening must show the stickman at his laptop, typing a prompt, and the answer not being what he wanted. So v2 opens cold on that scene: he says the prompt as he types it, reads the bad answer out loud, then asks the camera why. Claude appears after that question. The end now pays the opening off: he types a better prompt, reads the good answer, and it is what he wanted.

The wrong answer is a generic, polite template ("Dear Sir or Madam, I hope this email finds you well"). That is what a chatbot plausibly writes for "write a nice email"; no invented failure.

```text
STICKMAN: [muttering, typing] Write a nice email.
STICKMAN: [reading, confused] "Dear Sir or Madam"? I needed my landlord to fix the heater!
STICKMAN: [frustrated, to camera] Why does your AI write what you asked, but never what you meant?
CLAUDE: [warm] Hi, I'm Claude. "A nice email" is like telling a taxi: take me somewhere nice.
STICKMAN: [shocked] A swamp?!
CLAUDE: [explaining] Every chatbot works like this, me included. We predict the next word, one at a time. We never saw your map, so we guess.
STICKMAN: [sighs] So how do I get what I actually want?
CLAUDE: [confident] Four rules. One: the full address. Who it's for, how long, what good looks like. Two: hand over the map. Paste the text, the error. Three: one stop at a time. Four: say "if you're not sure, tell me."
STICKMAN: [suspicious] Wait. Only on paid plans?
CLAUDE: [laughs] Nope. Free plans too. Any chatbot.
STICKMAN: [focused, typing] Email to my landlord. Heater's broken. Polite, firm, under a hundred words.
STICKMAN: [reading, delighted] "The heater in my flat has stopped working..." Yes! That's it!
CLAUDE: [pleased] Now that's an address.
STICKMAN: [casual, to camera] Prompts in the caption. Follow Stickman Ships.
```

On-screen text for the first 2 s, while he types (different words from the voice): `4 WORDS. WHAT COULD GO WRONG?`

Hook (hookscore.py, 2026-12-01): the to-camera question "Why does your AI write what you asked, but never what you meant?" scores 63 WORKABLE, The Question (specificity 40, address 100, stakes 48, curiosity 100, brevity 100). Runner-up: the same line plus "and cost you the afternoon?", 66 WORKABLE, but it is long for the third line of a cold open. "Why does AI never get what I mean?" scored 45 WEAK (no "you"). The scorer separates bad hooks from good ones, not hits from misses.

Dropped from v1: "Training taught us to guess, not to say I don't know" (rule four still covers it), and "Same rules" (the stickman's good result shows it instead).

### Voice takes v2, split by speaker

Order on the timeline: S1 S2 S3 C1 S4 C2 S5 C3 S6 C4 S7 S8 C5 S9. In v1 the stickman's first lines had pauses inside them, so the take could not be split by its silences and lines s1 to s5 were placed by guesswork. To avoid that in v2:

- No "..." pauses inside the opening lines.
- The stickman comes as two takes: take A is his three opening lines only, take B is the other six. Each line on its own line in ElevenLabs.
- Claude is one take, as before.

STICKMAN take A (Lucan Rook), 3 lines:

```text
[muttering] Write a nice email.
[confused] "Dear Sir or Madam"? I needed my landlord to fix the heater!
[frustrated] Why does your AI write what you asked, but never what you meant?
```

STICKMAN take B, 6 lines:

```text
[shocked] A swamp?!
[sighs] So how do I get what I actually want?
[suspicious] Wait. Only on paid plans?
[focused] Email to my landlord. Heater's broken. Polite, firm, under a hundred words.
[delighted] "The heater in my flat has stopped working..." Yes! That's it!
[casual] Prompts in the caption. Follow Stickman Ships.
```

CLAUDE (second voice, the same one as v1), 5 lines:

```text
[warm] Hi, I'm Claude. "A nice email" is like telling a taxi: take me somewhere nice.
[explaining] Every chatbot works like this, me included. We predict the next word, one at a time. We never saw your map, so we guess.
[confident] Four rules. One: the full address. Who it's for, how long, what good looks like. Two: hand over the map. Paste the text, the error. Three: one stop at a time. Four: say "if you're not sure, tell me."
[laughs] Nope. Free plans too. Any chatbot.
[pleased] Now that's an address.
```

## Script, dialogue version 1 (2026-12-01, replaced by v2 above; rendered once)

The owner sent an example on 2026-12-01 (TikTok @vibecodingiseasy, "Why Your AI Keeps Failing", 99 s): a frustrated user and a small AI character talk it out, one metaphor runs through the whole video, a "Is this free?" beat near the end, a real app shown once. Nothing is copied from it but the format. Our metaphor is our own: the AI is a taxi that has never seen your map and guesses the next turn.

2026-12-01, second change from the owner: the AI who explains is Claude (a character in the video), and the stickman is someone using another AI. So Claude is the guide, like the small character in the example, and the taxi is Claude's picture of how any chatbot works. Claude says "me included": it does not claim to be better than the others.

Two voices (ElevenLabs v3 dialogue): STICKMAN (Lucan Rook, as before) and CLAUDE (a second, warmer voice; the owner picks it). 171 words, about 65 to 70 s. That is over the channel's 35 s rule; the owner decides. The Claude character is our own drawing, not Anthropic's logo.

```text
STICKMAN: [frustrated, to camera] You asked your AI for one simple email and lost the whole afternoon fixing what it gave you. Why?
CLAUDE: [warm] Hi, I'm Claude. Show me what you typed.
STICKMAN: [reading] "Write a nice email."
CLAUDE: [amused] That's like telling a taxi: somewhere nice.
STICKMAN: [shocked] A swamp?!
CLAUDE: [explaining] Every chatbot works this way, me included. We predict the next word, one at a time, from everything we learned. But we never saw your map.
STICKMAN: [slowly] So when I'm vague...
CLAUDE: We fill the gap with a guess. Training taught us to guess, not to say "I don't know."
STICKMAN: [sighs] So how do I get the right answer?
CLAUDE: [confident] Four rules. One: the full address. Who it's for, how long, what good looks like.
Two: hand over the map. Paste the text, the error.
Three: one stop at a time.
Four: say "if you're not sure, tell me."
STICKMAN: [suspicious] Wait. Only on paid plans?
CLAUDE: [laughs] Nope. Free plans too. Any chatbot. Same rules.
STICKMAN: [typing] Email to my landlord. Heater's broken. Polite, firm, under a hundred words.
CLAUDE: [pleased] Now that's an address.
STICKMAN: [casual, to camera] Prompts in the caption. Follow Stickman Ships.
```

On-screen title for the first 2 s (different words from the voice): `WHY AI GUESSES`.

Metaphor map: map = your context; full address = a specific prompt; one stop at a time = step by step; "if you're not sure, tell me" = allowing "I don't know". "Same rules" on free plans is about how you write prompts, which every plan accepts; it is not a claim about features. "Training taught us to guess": OpenAI (training and grading reward guessing) and Anthropic ("language model training incentivizes hallucination").

### Voice takes, split by speaker (2026-12-01)

The owner generates the two voices separately. Each block is one take; leave a clear pause between lines (each line on its own line in ElevenLabs). The lines alternate in this order: S1 C1 S2 C2 S3 C3 S4 C4 S5 C5 S6 C6 S7 C7 S8. Tags `[reading]` and `[typing]` became `[flatly]` and `[focused]` so the voice does not act them out.

STICKMAN (Lucan Rook), 8 lines:

```text
[frustrated] You asked your AI for one simple email and lost the whole afternoon fixing what it gave you. Why?
[flatly] "Write a nice email."
[shocked] A swamp?!
[slowly] So when I'm vague...
[sighs] So how do I get the right answer?
[suspicious] Wait. Only on paid plans?
[focused] Email to my landlord. Heater's broken. Polite, firm, under a hundred words.
[casual] Prompts in the caption. Follow Stickman Ships.
```

CLAUDE (second voice), 7 lines:

```text
[warm] Hi, I'm Claude. Show me what you typed.
[amused] That's like telling a taxi: somewhere nice.
[explaining] Every chatbot works this way, me included. We predict the next word, one at a time, from everything we learned. But we never saw your map.
[gently] We fill the gap with a guess. Training taught us to guess, not to say "I don't know."
[confident] Four rules. One: the full address. Who it's for, how long, what good looks like. Two: hand over the map. Paste the text, the error. Three: one stop at a time. Four: say "if you're not sure, tell me."
[laughs] Nope. Free plans too. Any chatbot. Same rules.
[pleased] Now that's an address.
```

## Hooks (hookscore.py, 2026-12-01)

39 hooks scored in all. Every WORKABLE result is The Question. First-person lines ("I asked...") score WEAK because they do not address the viewer, so the stickman opens to camera with "you". The scorer separates bad hooks from good ones, not hits from misses.

- Dialogue hook, used: "You asked your AI for one simple email and lost the whole afternoon fixing what it gave you. Why?" The Question, 63 WORKABLE (specificity 46, address 100, stakes 48, curiosity 76). "Your AI" instead of "ChatGPT", so no other product is named as the one that fails.
- Narrator hook from the 82-word version: "Why does your free ChatGPT, Gemini or Claude miss what you meant and cost you the whole afternoon?" 64 WORKABLE. That version is kept below in case the owner wants 35 s.

### 35 s narrator version (kept as a fallback)

```text
[curious] Why does your free ChatGPT, Gemini or Claude miss what you meant and cost you the whole afternoon?
[instructing] They all predict the next word, one at a time.
[warning] They can't see your goal, so they guess.
[confident] Your four mistakes:
One: vague. Say who, how long, what good looks like.
Two: no context. Paste the text, the error.
Three: all at once. Go step by step.
Four: you never let it say "I don't know."
[casual] Prompts in the caption. Follow Stickman Ships, because...
```

## Caption prompts (draft, for stage 6)

1. "Write a 100-word email to my landlord. Polite, firm. Good means: he replies this week."
2. "Here is the text / the error: ... Fix only this."
3. "First give me an outline. Wait for my OK before the next step."
4. "If you're not sure, say I don't know."
5. Bonus: "Here is one example I like: ..."

## Overlap with earlier and planned videos

- Schedule #9 "How to give AI an error so it gets fixed fast": close to tip Two.
- Schedule #8 "AI says 'done', but it isn't": related to the "it guesses" line.
- The channel's niche is AI coding; this video is for every chatbot user, not only coders. The owner asked for that on 2026-12-01.
- New to the channel: how a chatbot makes text (next word), and the four user-side mistakes.

## Style ideas for stage 4 (not chosen)

- Taxi ride (fits the dialogue script): the stickman at his laptop with Claude beside him as a small character; Claude's explanation plays as a cutaway where the stickman rides a small yellow cab with eyes and a grin (any chatbot). "Somewhere nice" ends in a swamp (camera shake). Each rule is a prop: a written address card, a paper map he hands over, a route with one stop pin at a time, a "DON'T KNOW? SAY SO" sticker on the dashboard. Last scene: the right blue door, so the ride lands. Night city to day.
