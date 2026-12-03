// [start, length] in seconds of each phrase, MEASURED on the owner's take `stickman2.mp3` (ElevenLabs, 2026-12-02, 55.56 s):
//   node .claude/skills/stickman-ships-video/scripts/voice_stretches.mjs public/voice-claude-inside.mp3
// The take has 33 speech stretches (-35 dB, 0.12 s) and the script was split into the same 33 phrases, matched in order;
// every length fits its word count. "But it plans" came out as three stretches (but / it / plans).
// Word starts inside a phrase are estimates (spread by letters); the mouth follows the take itself (mouth.ts).
// Stop 7 (2026-12-02): the owner's second take `4.mp3` (18.68 s, 9 stretches matched in order to 9 phrases) was
// spliced in at 48.80 s by scripts/splice-voice.mjs (+0.52 dB to match, 0.25 s before, 0.3 s after) into
// voice-claude-inside-full.wav; its phrases start at 49.05 + their time in the take, and every line after it moved
// +19.15 s. "from Google" is inferred to sit at the end of stretch 6 (3.5 s), "Amazon and NVIDIA." is stretch 7.
export const VOICE = {
  file: "voice-claude-inside-full.wav",
  seconds: 74.71,
  lines: {
    how: [0.0, 1.9, "How does Claude answer your question,"],
    never: [2.06, 1.94, "when it never looked the answer up?"],
    walk: [4.63, 1.2, "Let's walk inside."],
    one: [6.48, 0.41, "One:"],
    read: [7.28, 2.1, "it read a mountain of text,"],
    game: [9.55, 1.28, "playing one game."],
    guess: [11.16, 1.35, "Guess the next word."],
    two: [13.19, 0.33, "Two:"],
    chopped: [13.96, 2.16, "your words get chopped into tokens,"],
    few: [16.25, 1.12, "a few letters each."],
    three: [17.96, 0.43, "Three:"],
    token: [18.82, 1.51, "it guesses one token,"],
    adds: [20.57, 0.45, "adds it,"],
    again: [21.27, 1.48, "and guesses again"],
    before: [22.96, 1.11, "from everything before it."],
    but: [24.48, 0.29, "But"],
    it: [24.9, 0.14, "it"],
    plans: [25.24, 0.75, "plans."],
    anthropic: [26.15, 0.75, "Anthropic"],
    rhyme: [27.03, 3.21, "caught it choosing a rhyme before writing the line."],
    four: [30.77, 0.47, "Four:"],
    graded: [31.67, 4.56, "people graded its answers, so it learned to be helpful and honest."],
    five: [36.75, 0.51, "Five:"],
    memory: [37.64, 2.39, "its working memory is this chat."],
    every: [40.4, 3.0, "Every reply starts from the whole conversation."],
    six: [43.93, 0.56, "Six:"],
    missing: [44.74, 1.03, "missing facts?"],
    then: [46.04, 1.5, "Then it does look them up,"],
    tool: [47.72, 0.84, "with a tool."],
    seven: [49.05, 0.55, "Seven:"],
    where: [49.93, 1.95, "where does all this actually happen?"],
    travels: [52.57, 1.13, "Your message travels"],
    internet: [53.82, 2.61, "over the internet to huge data centers."],
    there: [56.84, 0.43, "There,"],
    racks: [57.46, 3.51, "Claude runs on racks of AI chips, from Google,"],
    amazon: [61.1, 1.54, "Amazon and NVIDIA."],
    streams: [63.1, 2.61, "And the reply streams back to your screen,"],
    onetoken: [65.91, 1.63, "one token at a time."],
    next: [68.18, 0.73, "Next time:"],
    why: [69.14, 2.54, "why it sometimes makes things up."],
    follow: [72.17, 1.64, "Follow Stickman Ships,"],
    because: [73.93, 0.61, "because..."],
  },
} as const;
