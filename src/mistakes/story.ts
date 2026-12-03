import { SPEECH_END, at, cue, lineEnd } from "./lines";

// Every story moment, in frames, read off the measured voice lines (see lines.ts).
const sendAfter = (end: number) => end + 3;
const S1_END = lineEnd("s1");
const S2_END = lineEnd("s2");
const S3_END = lineEnd("s3");
const S7_END = lineEnd("s7");

export const T = {
  s1: cue("s1"),
  send1: sendAfter(S1_END),
  s2: cue("s2"),
  landlord: cue("s2", 4.27),
  makeIt: cue("s2", 5.8),
  send2: sendAfter(S2_END),
  s3: cue("s3"),
  heater: cue("s3", 8.56),
  addHeater: cue("s3", 10.02),
  send3: sendAfter(S3_END),
  s4: cue("s4"),
  meant: cue("s4", 14.3),
  s4End: lineEnd("s4"),
  c1: cue("c1"),
  hi: cue("c1", 1.82),
  claude: cue("c1", 2.39),
  every: cue("c1", 3.58),
  included: cue("c1", 6.01),
  head: cue("c1", 7.36),
  c1End: lineEnd("c1"),
  s5: cue("s5"),
  c2: cue("c2"),
  what: cue("c2", 10.73),
  tone: cue("c2", 11.84),
  long: cue("c2", 13.13),
  s6: cue("s6"),
  free: cue("s6", 17.04),
  c3: cue("c3"),
  anyPlan: cue("c3", 14.75),
  anyBot: cue("c3", 15.93),
  s7: cue("s7"),
  broke: cue("s7", 20.1),
  polite: cue("s7", 21.39),
  under: cue("s7", 22.75),
  s7End: S7_END,
  send4: sendAfter(S7_END),
  s8: cue("s8"),
  c4: cue("c4"),
  s9: cue("s9"),
  follow: cue("s9", 27.0),
};
export const END = at(SPEECH_END + 0.8);

// What he types into the prompt bar, and when (frames of the first and last character).
export const TYPING: { text: string; from: number; to: number }[] = [
  { text: "write a nice email", from: T.s1 + 4, to: S1_END - 6 },
  { text: "make it for my landlord", from: T.makeIt, to: S2_END - 2 },
  { text: "add the heater", from: T.addHeater, to: S3_END - 2 },
  { text: "Email to my landlord. Heater broke Monday. Polite but firm. Under a hundred words.", from: T.s7 + 2, to: S7_END - 2 },
];

// The chat as it grows. The other chatbot never speaks; its replies stream onto the screen word by word.
// The three wrong replies are parody, written for the joke; the last one is what a clear prompt asks for.
export type Msg = { who: "me" | "ai"; text: string; at: number; done: number };
export const MESSAGES: Msg[] = [
  { who: "me", text: "write a nice email", at: T.send1, done: T.send1 },
  { who: "ai", text: "Dear Sir or Madam, I hope this email finds you well. I am writing to reach out regarding a matter of importance.", at: T.send1 + 7, done: T.send1 + 30 },
  { who: "me", text: "make it for my landlord", at: T.send2, done: T.send2 },
  { who: "ai", text: "Dear Landlord, thank you for being such a wonderful landlord!", at: T.send2 + 6, done: T.send2 + 26 },
  { who: "me", text: "add the heater", at: T.send3, done: T.send3 },
  { who: "ai", text: "Dear Landlord, thank you for being such a wonderful landlord, and for the wonderful heater!", at: T.send3 + 6, done: T.send3 + 30 },
  { who: "me", text: TYPING[3].text, at: T.send4, done: T.send4 },
  { who: "ai", text: "Hi, the heater in my flat stopped working on Monday. Could you please send someone to fix it this week? Thank you.", at: T.send4 + 6, done: T.send4 + 36 },
];
