# How Claude works: script (stage 2)

Written 2026-12-02. The owner asked for a stickman video that explains how Claude (the LLM) and its system work, completely, with the stickman's mouth moving word by word. Research first: reference videos for the script, reference animation for motion and positions.

## Facts used (read 2026-12-02 by a fetch agent; quotes as it reported them)

| Line in script | Source and quote |
|---|---|
| It read a mountain of text | platform.claude.com/docs/en/about-claude/glossary: "Pretraining is the initial process of training language models on a large unlabeled corpus of text." |
| One game: guess the next word | Glossary: pretrained "to predict the next word, given the previous context of text in the document." anthropic.com/research/tracing-thoughts-language-model: "Claude writes text one word at a time." |
| Chopped into tokens | Glossary: "Tokens are the smallest individual units of a language model, and can correspond to words, subwords, characters, or even bytes"; "a token represents approximately 3.5 English characters" (Claude 4.7 and later). On screen only, not said. |
| Guesses again from everything before it | Glossary quote above ("given the previous context"). |
| It plans: picks a rhyme first | Tracing page: "we found that Claude plans ahead"; "Before starting the second line, it began thinking of potential on-topic words that would rhyme with grab it." Example: "He saw a carrot and had to grab it, / His hunger was like a starving rabbit." |
| People graded its answers, so it learned to be helpful (and honest) | Glossary: RLHF trains a model "to behave in ways that are consistent with human preferences"; "Claude has been trained using RLHF to be a more helpful assistant." HHH: "helpful, honest, harmless". |
| (full version) Working memory is this chat | Glossary: the context window is a "working memory" for the model. platform.claude.com/docs/en/build-with-claude/context-windows: input "Contains all previous conversation history plus the current user message". |
| (full version) Missing facts: it looks them up with a tool | platform.claude.com/docs/en/agents-and-tools/tool-use/overview: Claude returns "a structured call that your application runs"; "Your code runs the operation and sends back a tool_result." |

Not claimed or dropped:
- "Rereads the whole chat for every token": not in the sources (they say each request carries the full history). Script says "from everything before it", which the glossary supports.
- Constitutional AI: the May 2023 page points to a new constitution (2026-01-21) that nobody read, and its quote says AI feedback applies the principles, not people. Dropped.
- Memory between chats: no direct source; claude.ai has its own memory feature. Not said.
- The hook "never looked the answer up" holds for the model on its own; the full version pays it off with the tool beat. The short version has no tool beat, so it relies on that reading.
- Search is not named as a tool (not in the fetched quotes).

## Viral research (yt-viral, 2026-12-02)

YouTube search, Shorts under 4 minutes, ten queries ("how chatgpt works", "how llm works", "how claude ai works", "what is a token in ai" ...). 20 channels, each one's 48 newest Shorts (about 900 videos), multiple = views over the channel's median. Read from public pages in the built-in browser. Fetching captions in bulk was blocked, so only two transcripts were read (auto captions, watched in the player).

| Short | Views | x median | Length | Note |
|---|---|---|---|---|
| "How Claude AI Works (in 30 Seconds!)" (@DariusLukas) | 356K | ~3000x | 28 s | Older than the 48-video sample; content is only the model lineup. Tiny channel, so the multiple is noisy. |
| "How LLMs Work - Basic Explanation by Maxi" (@askui4398) | 177K | 631x | 33 s | |
| "How LLM Works (Explained) ... Day 1: Tokenization" (@CuriousSteveOfficial) | 703K | ~540x | 114 s | Older than the sample. |
| "What is ChatGPT?" (@MikeNardiTV) | 500K | ~280x | 24 s | Older than the sample. |
| "How an LLM Works in 90 Seconds: Tokens to Text Generation" (@dsbrain) | 220K | 133x | 91 s | |
| "How LLMs Actually Work: Transformers, Tokens & Attention" (@thekernelcast) | 231K | 132x | 116 s | |
| "How Does An AI Like ChatGPT Learn" (@zackdfilms) | 18M | 3.4x | 64 s | Biggest by views, but only 3.4x its own channel. |

What they share, from titles and lengths only (not proof of why they worked): the title is the question "How does X work", often with a time box ("in 30 seconds"), and the body walks the pipeline in order (data, tokens, next-word guess). The zackdfilms transcript opens with a hypothetical ("If you checked out every book...") and every sentence gets its own literal picture (library, scanner, computer, pieces, a map of connections).

Motion and position references (two shorts, a few frames each, so thin): zackdfilms puts one big literal object per sentence in the middle of the frame, with a hard cut on each new step. @IfPortal-0 ("The Man Who Cut His Own Elevator Rope", a stickman explainer) uses wide establishing shots with the character small at one side and the set doing the explaining, plus one big kinetic word on screen. For our channel that means: one machine per step, the stickman beside it (not in front), a hard cut per step, captions at the top as usual.

Topic overlap: the AI mistakes video already says "every chatbot predicts the next word". This video goes further (training, tokens, planning, feedback, memory, tools), but the next-word beat repeats.

`/yt-shorts` finds Shorts inside a long video; there is no long video here, so it was not run. Its shape rules are already in the stage 2 reference.

## Hooks (hookscore.py, 2026-12-02)

Eleven hooks scored across The Question, The Direct Address, The List, The Mistake, The Impossible Claim and an Anthropic-research line. Most scored WEAK on stakes.

- A (used): "How does Claude answer your question, when it never looked the answer up?" 55 WORKABLE, The Question. Specificity 40, Address 76, Stakes 48, Curiosity 59, Brevity 100.
- B: "How does Claude answer you, if it never looks anything up and never studied your question?" 60 WORKABLE, The Question. Specificity 40, Address 96, Stakes 74, Curiosity 59, Brevity 100. Scores higher but "never studied your question" is clumsy to say.

The scorer separates bad hooks from good ones, not hits from misses.

On-screen text for the first 2 s: `IT NEVER LOOKED IT UP.`

## Style idea

The word factory: Claude drawn as a factory the stickman walks through in a hard hat. One machine per step, hard cut per step: a silo of books (training), a chopper that cuts a sentence into token blocks, a slot machine that rolls the next word and drops it on a conveyor, a rhyme board with "rabbit" pinned before the line is written, a grading desk with stamps (feedback), (full) a conveyor that carries the whole chat into the machine, (full) a hatch where a toolbox comes in. The factory is new to the channel (past sets: room, basement, cave, studio, rooftop, comic, ad studio, forge, kitchen, penthouse, bedroom).

## Script A, within 35 s (80 words, about 32 s)

```text
[curious] How does Claude answer your question, when it never looked the answer up?
[explaining] One: it read a mountain of text, playing one game. Guess the next word.
[explaining] Two: your words get chopped into tokens.
[explaining] Three: it guesses one token, adds it, and guesses again from everything before it.
[impressed] But it plans. Anthropic caught it choosing a rhyme before writing the line.
[warm] Four: people graded its answers, so it learned to be helpful.
[casual] Sources in the caption. Follow Stickman Ships, because...
```

## Script B, complete (119 words, about 48 s, over the 35 s rule)

```text
[curious] How does Claude answer your question, when it never looked the answer up?
[confident] Let's walk inside.
[explaining] One: it read a mountain of text, playing one game. Guess the next word.
[explaining] Two: your words get chopped into tokens, a few letters each.
[explaining] Three: it guesses one token, adds it, and guesses again from everything before it.
[impressed] But it plans. Anthropic caught it choosing a rhyme before writing the line.
[warm] Four: people graded its answers, so it learned to be helpful and honest.
[explaining] Five: its working memory is this chat. Every reply starts from the whole conversation.
[playful] Six: missing facts? Then it does look them up, with a tool.
[teasing] Next time: why it sometimes makes things up. Follow Stickman Ships, because...
```

Let the last line trail off so it loops into the hook.

## Lip-sync

`Stickman.tsx` draws the mouth as one curve (`smile`) and has no open-mouth shape yet. Nothing here can hear words. Plan: add an open-mouth amount to the stickman and drive it from the take's loudness per frame, which follows syllables. If the owner can export ElevenLabs timestamps (or VoiceStudio is running to transcribe), the mouth and captions can follow each word exactly; otherwise word timing inside a phrase is estimated.

2026-12-02: the owner replaced "Sources in the caption" in script B with a tease for the next video, so viewers wait for it instead of reading the caption. The tease promises a video on why Claude sometimes makes things up; that video has to be made next. Sources for it (hallucinations reduced, not removed) are already in `naskah/ai-mistakes.md`.

## Stop 7 insert: the chat's trip (owner asked 2026-12-02, "adegan baru + VO baru")

Goes between "...with a tool." and "Next time:". Record it as a separate take with the same ElevenLabs voice and settings; it is spliced into `voice-claude-inside.mp3` at 48.9 s and everything after moves later by its length.

```
[curious] Seven: where does all this actually happen?
[explaining] Your message travels over the internet to huge data centers.
[explaining] There, Claude runs on racks of AI chips, from Google, Amazon and NVIDIA.
[warm] And the reply streams back to your screen, one token at a time.
```

44 words, about 14 s. Sources, read 2026-12-02 by a fetch agent:
- Chips: anthropic.com/news/expanding-our-use-of-google-cloud-tpus-and-services (Oct 23, 2025): "efficiently uses three chip platforms–Google's TPUs, Amazon's Trainium, and NVIDIA's GPUs."
- Streaming: platform.claude.com/docs/en/build-with-claude/streaming: "to incrementally stream the response using server-sent events".
- "Over the internet" and "data centers" are general descriptions, not numbers; no counts of chips or buildings are claimed.

Planned scene (3D): a phone in his hand, the message as a glowing packet running along a cable out of the factory, across a night city to a data-center hall with rows of server racks and blinking lights, then the reply flying back as token tiles that land on the phone one by one. Tour board becomes 7 stops; header "7 DATA CENTER".
