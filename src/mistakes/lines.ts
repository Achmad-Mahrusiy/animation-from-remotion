import { FPS } from "../theme";

// Script v3, MEASURED on the owner's two takes (ElevenLabs v3, 2026-12-01, second set):
//   stickman: Downloads/stickman.mp3 -> public/voice-mistakes-stickman.mp3, 28.45 s, 19 stretches
//   claude:   Downloads/claude.mp3   -> public/voice-mistakes-claude.mp3,   18.91 s, 12 stretches
// Stretches at -35 dB / 0.12 s, word gaps at -30 dB / 0.05 s:
//   node .claude/skills/stickman-ships-video/scripts/voice_stretches.mjs public/voice-mistakes-<who>.mp3
// Stickman: 19 stretches = 19 phrases of the script, in order, with matching syllable peaks.
// Claude: stretches 1-9 match by syllables. "How it should sound" (11.84) counted 1 peak for 4 syllables, and
// 13.13-15.56 holds "How long", the laugh and "Any plan" in one block (split at the 14.00 and 14.63 word gaps).
// Those two cues are not confirmed by ear.
// [source start, source end] in seconds; `gap` is the silence placed before the line on the timeline.
type Who = "stickman" | "claude";
const RAW = [
  { id: "s1", who: "stickman", src: [0.0, 2.11], gap: 0.35 }, // Write a nice email.
  { id: "s2", who: "stickman", src: [2.59, 7.12], gap: 1.25 }, // Sir or Madam? It's for my landlord! Make it for my landlord.
  { id: "s3", who: "stickman", src: [7.51, 10.93], gap: 1.15 }, // Wonderful?! My heater's broken! Add the heater.
  { id: "s4", who: "stickman", src: [11.24, 14.73], gap: 1.35 }, // Why does your AI write what you asked, but never what you meant?!
  { id: "c1", who: "claude", src: [0.13, 9.07], gap: 0.75 }, // Because it's guessing. Hi, I'm Claude. Every chatbot ... head.
  { id: "s5", who: "stickman", src: [15.03, 16.2], gap: 0.3 }, // So what do I type?
  { id: "c2", who: "claude", src: [9.57, 14.0], gap: 0.3 }, // Who it's for. What happened. How it should sound. How long.
  { id: "s6", who: "stickman", src: [16.59, 18.1], gap: 0.3 }, // Wait, on the free plan?
  { id: "c3", who: "claude", src: [14.14, 16.78], gap: 0.25 }, // (laughs) Any plan. Any chatbot.
  { id: "s7", who: "stickman", src: [18.53, 23.83], gap: 0.4 }, // Email to my landlord. Heater broke Monday. Polite but firm. Under a hundred words.
  { id: "s8", who: "stickman", src: [24.09, 25.41], gap: 1.6 }, // That's exactly it!
  { id: "c4", who: "claude", src: [17.26, 18.7], gap: 0.3 }, // Now it's not guessing.
  { id: "s9", who: "stickman", src: [25.72, 28.25], gap: 0.4 }, // Prompts in the caption. Follow Stickman Ships.
] as const satisfies readonly { id: string; who: Who; src: readonly [number, number]; gap: number }[];

export type LineId = (typeof RAW)[number]["id"];
export const FILES: Record<Who, string> = { stickman: "voice-mistakes-stickman.mp3", claude: "voice-mistakes-claude.mp3" };
// Speech RMS (rms.mjs): stickman -21.3 dB (peak -1.6), claude -23.8 dB (peak -4.4). Both meet near -22.5 dB.
export const VOLUME: Record<Who, number> = { stickman: 0.87, claude: 1.15 };

// Lay the lines end to end. Each line plays its source range plus a little pad so no consonant is cut.
const PAD_IN = 0.05;
const PAD_OUT = 0.1;
let t = 0;
export const LINES = RAW.map((l) => {
  t += l.gap;
  const start = t; // timeline second where the first stretch of the line begins
  t += l.src[1] - l.src[0];
  return { ...l, start, end: t };
});
export const SPEECH_END = t;

const byId = (id: LineId) => LINES.find((l) => l.id === id)!;
export const at = (second: number) => Math.round(second * FPS);
// Frame on the timeline of a source second inside a line (a measured word start in that take).
export const cue = (id: LineId, srcSecond?: number) => {
  const l = byId(id);
  return at(l.start + ((srcSecond ?? l.src[0]) - l.src[0]));
};
export const lineEnd = (id: LineId) => at(byId(id).end);
// Audio window of a line, padded, in frames: where it starts on the timeline and where it starts in the file.
export const audioOf = (l: (typeof LINES)[number]) => ({
  from: at(l.start - PAD_IN),
  trimBefore: at(Math.max(0, l.src[0] - PAD_IN)),
  frames: at(l.end - l.start + PAD_IN + PAD_OUT),
});
export const speaking = (frame: number, who: Who) => LINES.some((l) => l.who === who && frame >= at(l.start) && frame < at(l.end));
