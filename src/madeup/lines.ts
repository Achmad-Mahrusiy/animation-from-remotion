// [start, length] in seconds of each phrase, MEASURED on the owner's take
// `ElevenLabs_2026-12-02T17_33_33_Odom - Upbeat, Energetic, Playful_pvc_s50_sim75_v4.mp3` (2026-12-02, 33.31 s):
//   node .claude/skills/stickman-ships-video/scripts/voice_stretches.mjs public/voice-made-up.mp3
// 21 speech stretches (-35 dB, 0.12 s) matched in order to the script's 21 phrases. Windows speech recognition,
// limited to the script's phrases, picked the matching phrase for 11 of them (1-4, 11, 12, 14, 17-20), all in order;
// the hook is the Claude-only one ("Before you trust Claude's next fact").
// Word starts inside a phrase are estimates; the mouth follows the take itself (mouth.ts).
export const VOICE = {
  file: "voice-made-up.mp3",
  seconds: 33.31,
  lines: {
    trust: [0.0, 2.3, "Before you trust Claude's next fact,"],
    know: [2.59, 2.38, "know the three reasons it makes things up."],
    one: [5.35, 0.36, "One:"],
    guess: [6.15, 2.22, "it must always guess the next word."],
    two: [8.81, 0.32, "Two:"],
    graded: [9.49, 1.45, "it's graded like a quiz."],
    score: [11.21, 1.15, "Guesses can score."],
    idk: [12.7, 0.69, "\"I don't know\""],
    zero: [13.55, 0.89, "scores zero."],
    three: [14.91, 0.36, "Three:"],
    inside: [15.68, 1.02, "inside Claude,"],
    default: [16.96, 1.95, "\"I don't know\" is on by default."],
    name: [19.28, 1.79, "A name it knows turns it off."],
    knows: [21.47, 0.86, "Knows the name,"],
    nothing: [22.52, 0.67, "nothing else?"],
    flips: [23.58, 1.17, "The switch flips anyway,"],
    invents: [24.93, 1.43, "and it invents the rest."],
    fix: [26.8, 0.46, "Fix:"],
    let: [27.64, 1.53, "let it say \"I don't know\","],
    sources: [29.34, 1.33, "and ask for sources."],
    follow: [31.14, 1.95, "Follow Stickman Ships, because..."],
  },
} as const;
