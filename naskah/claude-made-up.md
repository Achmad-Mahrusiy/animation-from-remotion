# Why Claude makes things up: script (stage 2)

Written 2026-12-02. This is the video the "How Claude works" ending promised ("Next time: why it sometimes makes things up"). First video under the feed rules agreed that day: the busiest moment and big centred text in the first second, at most 35 s, TikTok caption led by search words.

## Sources, read 2026-12-02 in the built-in browser (quotes copied from the pages)

- anthropic.com/research/tracing-thoughts-language-model, section "Hallucinations":
  - "language model training incentivizes hallucination: models are always supposed to give a guess for the next word."
  - "in Claude, refusal to answer is the default behavior: we find a circuit that is "on" by default and that causes the model to state that it has insufficient information to answer any given question."
  - "when the model is asked about something it knows well ... a competing feature representing "known entities" activates and inhibits this default circuit".
  - "such misfires can occur when Claude recognizes a name but doesn't know anything else about that person ... Once the model has decided that it needs to answer the question, it proceeds to confabulate".
- openai.com/index/why-language-models-hallucinate (2025-09-05), about language models in general:
  - "Think about it like a multiple-choice test ... Leaving it blank guarantees a zero."
  - "when models are graded only on accuracy ... they are encouraged to guess rather than say "I don't know.""
  - Hallucinations: "a model confidently generates an answer that isn't true".
- platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations:
  - "Allow Claude to say "I don't know""; "Verify with citations"; the techniques reduce hallucinations but "don't eliminate them entirely".

## Facts used

| Line | Source |
|---|---|
| it makes things up (with confidence) | OpenAI: "confidently generates an answer that isn't true" |
| One: it must always guess the next word | Anthropic: "always supposed to give a guess for the next word" |
| Two: graded like a quiz; a guess can score, "I don't know" scores zero | OpenAI, about how language models are graded in general ("multiple-choice test", "guarantees a zero") |
| Three: in Claude, "I don't know" is on by default; a name it knows turns it off | Anthropic, default "can't answer" circuit, inhibited by "known entities" |
| Knows the name, nothing else: the switch flips anyway and it invents the rest | Anthropic, "misfires" when it "recognizes a name but doesn't know anything else", then it "confabulate[s]" |
| Fix: let it say "I don't know", ask for sources | Claude docs, "Allow Claude to say "I don't know"", "Verify with citations" |

Not claimed: that the fix stops it every time (the docs say it reduces, not removes). The names on screen are invented for the illustration; Anthropic's own examples (Michael Jordan, the made-up "Michael Batkin") are not shown, because Batkin's chess answer was caused on purpose in the study.

Overlap: the AI mistakes video already said "let it say I don't know" (its point four). Here it is the fix after a new mechanism, so it is a short recap.

## Script (82 words, about 33 s at 2.5 words a second; the last take ran slower, so ask for a brisk read)

```text
[warning] Before you trust Claude's next fact, know the three reasons it makes things up.
[explaining] One: it must always guess the next word.
[playful] Two: it's graded like a quiz. Guesses can score. "I don't know" scores zero.
[explaining] Three: inside Claude, "I don't know" is on by default. A name it knows turns it off.
[deadpan] Knows the name, nothing else? The switch flips anyway, and it invents the rest.
[instructing] Fix: let it say "I don't know", and ask for sources.
[casual] Follow Stickman Ships, because...
```

Loop: "because..." runs into "Before you trust Claude's next fact" on replay; let the last line trail off.

## Hooks (hookscore.py, 2026-12-02)

1. "Before you trust ChatGPT or Claude again, know the 3 reasons they make things up." 58 WORKABLE (The Warning). Wider reach, but reason three is only shown for Claude.
2. "Before you trust Claude's next fact, know the 3 reasons it makes things up." 57 WORKABLE (The Warning). Keeps the last video's promise exactly. Used in the script.

Weakest on both: CURIOSITY 41. Earlier tries scored 34 to 48 (WEAK), all low on STAKES until the line warned about trusting the next fact. The scorer separates bad hooks from good ones, not hits from misses.

## First second and look (proposal)

- Style: a TV quiz show at night, built in three.js (studio, spotlights, podiums, buzzer, scoreboard). New for the channel. The stickman is the host; Claude's robot from the AI mistakes video is the contestant.
- 0.0 s, the busiest moment first: the contestant slams the buzzer, a big answer card flips up, "THE MOON IS MADE OF CHEESE" (the card the last video jammed out), a red MADE UP stamp lands, one shake. Big centred on-screen text: "IT SOUNDED SO SURE." (different words from the voice).
- One: a word reel with no blank slot. Two: the scoreboard, GUESS +1 sometimes, "I DON'T KNOW" 0. Three: inside the contestant, a big "I DON'T KNOW" switch lit ON; a famous-name card flips it off and the right answer lights; then a half-known name flips it off too and a made-up answer prints. Fix: the host hands over two cards, "YOU CAN SAY I DON'T KNOW" and "SOURCES?".
- 35 s cut: the script is written to fit; no separate cut needed if the take lands under 35 s.
