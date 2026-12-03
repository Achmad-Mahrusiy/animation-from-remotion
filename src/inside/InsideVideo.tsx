import { AbsoluteFill, Audio, Composition, Easing, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { CLAMP, Caption, Sfx, cameraTransform, enter } from "../Composition";
import { Stickman, blendPoses, type Pose } from "../Stickman";
import { AMBER, FPS, GREEN, RED } from "../theme";
import { VOICE } from "./lines";
import { MOUTH } from "./mouth";
import { BASE, ChopperSet, DataCenterSet, GATE_Z, GateSet, GradingSet, JamSet, LibrarySet, MemorySet, NextSet, RhymeSet, Stage, ToolSet, type V3, layerMatrix, standMatrix } from "./Factory3D";
import { ChipCards, Chopper, chopLayout, GateSigns, Grading, HandPhone, HardHat, INK, Jam, Library, LockedBook, Memory, NextWord, PhoneChat, REPLY_TOKENS, RhymeBoard, STAMP_MARKS, STOPS, Stamp, Toolbay, TourMap } from "./Sets";

// How Claude works, told as a tour of "the word factory". Every cue comes from the measured take in lines.ts; hits sit
// on measured word gaps (seconds written next to them).
const at = (second: number) => Math.round(second * FPS);
const L = VOICE.lines;
const cue = (line: keyof typeof L, share = 0) => at(L[line][0] + L[line][1] * share);
const END = at(VOICE.seconds + 0.25);
const T = {
  never: cue("never"),
  book: at(2.39), // gap 2.31-2.39, after "when it"
  map: at(0.4),
  walk: cue("walk"),
  hat: cue("walk") + 2,
  one: cue("one"),
  read: cue("read"),
  game: cue("game"),
  guess: cue("guess"),
  time: cue("guess", 0.75),
  two: cue("two"),
  chopped: cue("chopped"),
  chop: at(14.85), // gap 14.73-14.85: "your words get | chopped"
  few: cue("few"),
  three: cue("three"),
  token: cue("token"),
  land1: cue("token", 0.75),
  adds: cue("adds"),
  again: cue("again"),
  land2: at(22.23), // gap 22.17-22.23, end of "guesses again"
  before: cue("before"),
  but: cue("but"),
  plans: cue("plans"),
  anthropic: cue("anthropic"),
  rhyme: cue("rhyme"),
  writing: at(28.61), // gap 28.49-28.61: "choosing a rhyme | before writing the line"
  lineEnd: at(30.12),
  four: cue("four"),
  graded: at(32.14), // gap 32.07-32.14, after "people"
  helpful: at(34.92), // gap 34.85-34.92, before "helpful"
  honest: at(35.7), // gap 35.62-35.70, before "honest"
  five: cue("five"),
  memory: cue("memory"),
  every: cue("every"),
  reply: at(41.72), // gap 41.67-41.72, before "the whole conversation"
  six: cue("six"),
  missing: cue("missing"),
  then: cue("then"),
  tool: cue("tool"),
  seven: cue("seven"),
  where: cue("where"),
  travels: cue("travels"),
  internet: cue("internet"),
  arrive: cue("internet", 1),
  there: cue("there"),
  racks: cue("racks"),
  google: at(60.3), // "from Google" closes the racks phrase (inferred, see lines.ts)
  amazon: cue("amazon"),
  nvidia: cue("amazon", 0.5),
  streams: cue("streams"),
  next: cue("next"),
  why: cue("why"),
  card: at(71.1), // gap 71.04-71.10, before "things up"
  follow: cue("follow"),
  because: cue("because"),
};

const stand = (o: Partial<Pose>): Pose => ({
  head: [195, 1040],
  sh: [190, 1130],
  hip: [190, 1370],
  kL: [162, 1510],
  fL: [150, 1650],
  kR: [218, 1510],
  fR: [230, 1650],
  eL: [130, 1230],
  hL: [120, 1340],
  eR: [250, 1230],
  hR: [262, 1340],
  look: 1,
  smile: 0.5,
  ...o,
});
const IDLE = stand({ smile: 0.8 });
const THINK = stand({ head: [205, 1044], eR: [285, 1200], hR: [268, 1122], eL: [150, 1240], hL: [230, 1260], smile: 0.2 });
const SHRUG = stand({ look: 0, eL: [110, 1215], hL: [52, 1170], eR: [272, 1215], hR: [330, 1170], smile: -0.4 });
const POINT = stand({ head: [212, 1040], sh: [200, 1130], eR: [300, 1150], hR: [400, 1100], smile: 1 });
const PROUD = stand({ eL: [110, 1240], hL: [160, 1345], eR: [272, 1240], hR: [222, 1345], smile: 1.2 });
const SHOCK = stand({ eL: [90, 1180], hL: [60, 1090], eR: [290, 1180], hR: [320, 1090], smile: -1 });
const CHEER = stand({ look: 0, head: [192, 1030], eL: [100, 1040], hL: [70, 910], eR: [300, 1040], hR: [330, 910], smile: 1.6 });
const LOOK_UP = stand({ head: [205, 1020], eR: [290, 1160], hR: [340, 1080], smile: 0.4 });
const WAVE = stand({ look: 0, eL: [90, 1050], hL: [60, 920], smile: 1.2 });
// Stop 7: phone up in his left hand, eyes on it (the 3D packet leaves from PHONE_AT, which sits on this hand).
const PHONE = stand({ head: [212, 1050], eL: [172, 1250], hL: [255, 1185], eR: [250, 1240], hR: [262, 1335], smile: 0.6 });
const TRIP_POINT = stand({ head: [212, 1040], sh: [200, 1130], eL: [172, 1250], hL: [215, 1215], eR: [300, 1150], hR: [400, 1100], smile: 1 });
// The reply's tokens leave the racks one after another and land on his phone 24 frames later.
const tokenLeave = (k: number) => T.streams + 10 + k * 16;
const tokenLand = (k: number) => tokenLeave(k) + 24;
// Grading: hand up with the stamp, then down onto each mark (STAMP_MARKS minus his tx of 260, stamp face 6 px under the hand).
const GRADE_TX = 260;
const STAMP_UP = stand({ head: [210, 1036], eR: [300, 1120], hR: [330, 1030], smile: 0.6 });
const stampDown = (k: number) =>
  stand({ head: [222, 1052], sh: [200, 1134], eR: [300, 1200], hR: [STAMP_MARKS[k][0] - GRADE_TX, STAMP_MARKS[k][1] - 6], smile: 1 });

type Scene = "gate" | "library" | "chopper" | "next" | "rhyme" | "grading" | "memory" | "tools" | "trip" | "jam" | "outro";
const CUTS: [number, Scene][] = [
  [0, "gate"],
  [T.one - 2, "library"],
  [T.two - 2, "chopper"],
  [T.three - 2, "next"],
  [T.but - 2, "rhyme"],
  [T.four - 2, "grading"],
  [T.five - 2, "memory"],
  [T.six - 2, "tools"],
  [T.seven - 2, "trip"],
  [T.next - 2, "jam"],
  [T.follow - 2, "outro"],
];
const sceneAt = (frame: number): Scene => CUTS.reduce<Scene>((scene, [from, next]) => (frame >= from ? next : scene), "gate");

// Where he stands: shift from x=190, mirrored, and how far in front of the z=0 plane (metres; the talking shots
// outside bring him closer, so he is bigger and his feet land lower on the pavement).
const PLACE: Record<Scene, { tx: number; flip?: boolean; z?: number }> = {
  gate: { tx: 90, z: 0.6 },
  library: { tx: -50 },
  chopper: { tx: -20 },
  next: { tx: 700, flip: true },
  rhyme: { tx: 0 },
  grading: { tx: GRADE_TX },
  memory: { tx: 370 },
  tools: { tx: 0 },
  trip: { tx: 40, z: 0.3 },
  jam: { tx: 0 },
  outro: { tx: 90, z: 0.6 },
};
// His head fill: one dark navy for every shot (the 3D wall behind him is lit unevenly, so no wall colour matches).
const HEAD = "#1f2a3d";

// Camera per scene: a slow move from the first position to the second over the scene (never a wobble). Most end on
// the base camera, which is the framing the sets were laid out in.
const B = BASE;
const SHOTS: Record<Scene, [V3, V3]> = {
  gate: [[0.2, 2.2, 7.3], [0, B[1], 6.6]],
  library: [[-0.25, B[1], 6.95], B],
  chopper: [[0.25, 2.12, 6.9], B],
  next: [[0.3, B[1], 6.9], B],
  rhyme: [[-0.2, 1.95, 6.9], B],
  grading: [[0.22, B[1], 6.9], B],
  memory: [[-0.22, 2.1, 6.95], B],
  tools: [[0, 1.92, 7.0], B],
  trip: [[0, B[1], 7.1], [0.1, 1.95, 6.2]],
  jam: [[0, B[1], 6.75], [0, B[1], 6.35]],
  outro: [[0, B[1], 6.6], [0.25, 2.15, 7.25]],
};
const camAt = (frame: number): V3 => {
  const i = CUTS.reduce((k, [from], j) => (frame >= from ? j : k), 0);
  const [start, scene] = CUTS[i];
  const end = CUTS[i + 1]?.[0] ?? END;
  const u = interpolate(frame, [start, end], [0, 1], { ...CLAMP, easing: Easing.inOut(Easing.quad) });
  const [a, b] = SHOTS[scene];
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
};
// cameraTransform gives an SVG transform; the same punch and shake move the whole picture (3D and overlays) as CSS.
const toCss = (t: string) => t.replace(/translate\(([^ )]+) ([^ )]+)\)/g, "translate($1px, $2px)");

const POSES = [
  { at: 0, pose: THINK },
  { at: T.book - 4, pose: SHRUG },
  { at: T.walk - 4, pose: POINT },
  { at: T.walk + 22, pose: PROUD },
  { at: T.one - 2, pose: POINT },
  { at: T.game, pose: THINK },
  { at: T.time - 2, pose: CHEER },
  { at: T.two - 2, pose: POINT },
  { at: T.chop - 2, pose: SHOCK },
  { at: T.chop + 16, pose: PROUD },
  { at: T.three - 2, pose: THINK },
  { at: T.land1, pose: POINT },
  { at: T.again, pose: THINK },
  { at: T.before, pose: POINT },
  { at: T.but - 2, pose: THINK },
  { at: T.plans, pose: POINT },
  { at: T.anthropic, pose: SHOCK },
  { at: T.writing, pose: POINT },
  { at: T.lineEnd, pose: CHEER },
  { at: T.four - 2, pose: STAMP_UP },
  { at: T.helpful - 5, pose: stampDown(0) },
  { at: T.helpful + 6, pose: STAMP_UP },
  { at: T.honest - 5, pose: stampDown(1) },
  { at: T.honest + 8, pose: PROUD },
  { at: T.five - 2, pose: THINK },
  { at: T.every, pose: POINT },
  { at: T.reply + 4, pose: PROUD },
  { at: T.six - 2, pose: THINK },
  { at: T.missing, pose: SHRUG },
  { at: T.then, pose: LOOK_UP },
  { at: T.tool + 8, pose: CHEER },
  { at: T.seven - 2, pose: IDLE },
  { at: T.where, pose: LOOK_UP },
  { at: T.travels - 8, pose: PHONE },
  { at: T.there - 2, pose: TRIP_POINT },
  { at: T.streams - 6, pose: PHONE },
  { at: tokenLand(REPLY_TOKENS - 1) + 2, pose: PROUD },
  { at: T.next - 2, pose: POINT },
  { at: T.why, pose: SHOCK },
  { at: T.follow - 2, pose: WAVE },
  { at: T.because, pose: IDLE },
];

const LOOSE = { damping: 9, stiffness: 120, mass: 0.8 };
type P2 = [number, number];
const mixP = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// Walks: he crosses to his mark (or, at the gate, away into the factory) with real steps. Offsets are in his own
// drawing pixels from the scene's mark (+x is the way he faces), plus depth for the gate walk.
type Walk = { from: number; to: number; x0: number; x1: number; z0?: number; z1?: number; ease?: "inout" | "in" };
const WALKS: Walk[] = [
  { from: T.hat + 14, to: T.one - 1, x0: 0, x1: 480, z0: 0, z1: -3.4, ease: "in" }, // into the factory doors
  { from: T.one - 2, to: T.one + 22, x0: -300, x1: 0 },
  { from: T.three - 2, to: T.three + 22, x0: -300, x1: 0 },
  { from: T.four - 2, to: T.four + 20, x0: -260, x1: 0 },
  { from: T.five - 2, to: T.five + 24, x0: -340, x1: 0 },
  { from: T.six - 2, to: T.six + 20, x0: -260, x1: 0 },
  { from: T.seven - 2, to: T.seven + 22, x0: -300, x1: 0 },
];
const STRIDE = 118; // px between footfalls
const walkAt = (frame: number) => {
  const w = WALKS.find((k) => frame >= k.from && frame < k.to + 8);
  if (!w) return { dx: 0, dz: 0, phi: 0, weight: 0 };
  const t = interpolate(frame, [w.from, w.to], [0, 1], { ...CLAMP, easing: w.ease === "in" ? Easing.in(Easing.quad) : Easing.inOut(Easing.sin) });
  const dx = w.x0 + (w.x1 - w.x0) * t;
  // Weight on the walk: full while moving, settling into the standing pose over the 8 frames after arriving.
  // A walk that starts mid-shot eases in over 6 frames; one that starts on a cut is already walking.
  const weight = w.ease === "in" ? interpolate(frame, [w.from, w.from + 6], [0, 1], CLAMP) : interpolate(frame, [w.to - 4, w.to + 8], [1, 0], CLAMP);
  return { dx, dz: (w.z0 ?? 0) + ((w.z1 ?? 0) - (w.z0 ?? 0)) * t, phi: Math.abs(dx - w.x0) / STRIDE, weight };
};
// Where a foot is, relative to the hip, and how high it is lifted: planted feet stay put on the floor while the body
// passes over them (they slide back), then swing forward in an arc. `shift` 1 is the other foot, half a cycle later.
const foot = (phi: number, shift: number): [number, number] => {
  const c = (phi + shift) / 2;
  const k = Math.floor(c);
  const r = c - k;
  const swing = r < 0.5 ? 0 : (r - 0.5) * 2;
  const fx = 2 * k + 1 + 2 * (swing <= 0 ? 0 : 0.5 - 0.5 * Math.cos(Math.PI * swing));
  return [(fx - (phi + shift) - 0.5) * STRIDE, swing > 0 ? Math.sin(Math.PI * swing) : 0];
};
// Knee from hip and foot with fixed bone lengths, bent forward (+x).
const THIGH = 143;
const SHIN = 141;
const kneeOf = (hip: P2, ft: P2): P2 => {
  const dx = ft[0] - hip[0];
  const dy = ft[1] - hip[1];
  const d = Math.min(Math.hypot(dx, dy), THIGH + SHIN - 2);
  const a = (THIGH * THIGH - SHIN * SHIN + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, THIGH * THIGH - a * a));
  const ux = dx / d;
  const uy = dy / d;
  return [hip[0] + ux * a + uy * h, hip[1] + uy * a - ux * h];
};

// Talk beats: where the voice jumps from quiet to loud (a stressed syllable after a pause), he nods and his free
// hands give a small push, like someone talking with their body. Found once from the take's envelope.
const ONSETS: number[] = [];
for (let f = 6; f < MOUTH.length; f++) {
  if (MOUTH[f] === "3" && Math.min(...[1, 2, 3, 4, 5].map((k) => Number(MOUTH[f - k]))) <= 1 && (ONSETS.length === 0 || f - ONSETS[ONSETS.length - 1] > 8)) ONSETS.push(f);
}
const beatAt = (frame: number) => ONSETS.reduce((m, o) => (frame >= o && frame < o + 12 ? Math.max(m, Math.sin((Math.PI * (frame - o)) / 12) * (1 - (frame - o) / 14)) : m), 0);

const animatePose = (frame: number): Pose => {
  // Elbows and head trail the body, hands trail the elbows.
  const body = blendPoses(frame, POSES, LOOSE);
  const mid = blendPoses(frame - 1.5, POSES, LOOSE);
  const tip = blendPoses(frame - 3.5, POSES, LOOSE);
  const breathe = Math.sin(frame / 14) * 4;
  // Slow weight shift from foot to foot: the hips swing out, the shoulders counter a little.
  const shift = Math.sin(frame / 43) * 7;
  const beat = beatAt(frame);
  const p: Pose = {
    ...body,
    head: [mid.head[0] - shift * 0.2, mid.head[1] + breathe + beat * 7],
    sh: [body.sh[0] - shift * 0.25, body.sh[1] + breathe * 0.6 + beat * 3],
    hip: [body.hip[0] + shift, body.hip[1] + Math.abs(shift) * 0.4],
    kL: [body.kL[0] + shift * 0.6, body.kL[1]],
    kR: [body.kR[0] + shift * 0.6, body.kR[1]],
    eL: [mid.eL[0] - shift * 0.2, mid.eL[1] + beat * 4],
    eR: [mid.eR[0] - shift * 0.2, mid.eR[1] + beat * 4],
    hL: [tip.hL[0], tip.hL[1] + Math.sin(frame / 11) * 4 - beat * 10],
    hR: [tip.hR[0], tip.hR[1] + Math.cos(frame / 11) * 4 - beat * 14],
  };
  // The stamp hand lands exactly on its mark, without the idle drift.
  for (const [k, hit] of [T.helpful, T.honest].entries()) {
    if (frame >= hit - 1 && frame < hit + 5) p.hR = stampDown(k).hR;
  }
  if (frame >= T.follow + 4 && frame < T.because) p.hL = [p.hL[0] + Math.sin(frame / 2.6) * 28, p.hL[1]];

  // Walking: legs from the footfalls, a hip bob (lowest when both feet are down), arms swinging against the legs.
  const walk = walkAt(frame);
  if (walk.weight > 0) {
    const wt = walk.weight;
    const hip: P2 = [190, 1370 + 10 * (1 - Math.abs(Math.sin(Math.PI * walk.phi)))];
    const [ax, al] = foot(walk.phi, 0);
    const [bx, bl] = foot(walk.phi, 1);
    const fL: P2 = [190 + ax, 1650 - al * 38];
    const fR: P2 = [190 + bx, 1650 - bl * 38];
    const lean = 10;
    const W: Pose = {
      ...p,
      hip,
      fL,
      fR,
      kL: kneeOf(hip, fL),
      kR: kneeOf(hip, fR),
      sh: [190 + lean, hip[1] - 240],
      head: [198 + lean * 1.4, hip[1] - 330],
      eL: [182 - bx * 0.45, hip[1] - 135],
      hL: [196 - bx * 0.95, hip[1] - 42 - Math.max(0, -bx) * 0.25],
      eR: [204 - ax * 0.45, hip[1] - 135],
      hR: [218 - ax * 0.95, hip[1] - 42 - Math.max(0, -ax) * 0.25],
    };
    for (const key of ["hip", "fL", "fR", "kL", "kR", "sh", "head", "eL", "hL", "eR", "hR"] as const) p[key] = mixP(p[key], W[key], wt);
  }
  return p;
};

const blink = (frame: number) => {
  const p = (frame + 17) % 87;
  return p < 2 ? 0.4 : p < 5 ? 0 : p < 7 ? 0.5 : 1;
};
// Mouth opening from the take's loudness (0-3 per frame, mouth.ts); past the take's end it stays shut.
const mouthAt = (frame: number) => Number(MOUTH[frame] ?? 0) / 3;

const pop = (frame: number, from: number, cfg?: { damping: number; stiffness: number }) => (frame >= from ? enter(frame - from, cfg) : 0);
const ramp = (frame: number, a: number, b: number) => interpolate(frame, [a, b], [0, 1], CLAMP);

const PUNCHES = CUTS.map(([from]) => from);
// Three hits: the blade, the first stamp, the jammed machine.
const SHAKES = [T.chop, T.helpful, T.why];
// The blade cuts the sentence at its four token boundaries, one after another, from "chopped" on.
const CHOP_AT = [0, 1, 2, 3].map((k) => T.chop + k * 13);
const header = (n: number, name: string, atFrame: number) => ({
  text: `${n} ${name}`,
  at: atFrame,
  size: name.length > 14 ? 76 : 96,
  boxes: { [`${n}`]: AMBER },
});

// Few and varied. Nothing on "because...", so the line runs into the hook on replay.
const Soundtrack: React.FC = () => (
  <>
    {VOICE.file ? <Audio src={staticFile(VOICE.file)} volume={VOICE_VOLUME} /> : null}
    <Audio src={staticFile("sfx/bgm-inside.wav")} volume={(f) => interpolate(f, [0, 8, END - 20, END], [0.6, 1, 1, 0.45], CLAMP) * BED_VOLUME} />
    <Sfx name="sweep" from={T.map} volume={0.22} />
    {STOPS.map((_, i) => (
      <Sfx key={`m${i}`} name="click" from={Math.round(interpolate(i, [0, STOPS.length], [T.map + 8, T.walk - 10]))} volume={0.16} />
    ))}
    <Sfx name="pop" from={T.book} volume={0.32} />
    <Sfx name="whoosh" from={T.hat - 4} volume={0.24} />
    <Sfx name="thud1" from={T.hat + 8} volume={0.36} />
    <Sfx name="sweep" from={T.hat + 6} volume={0.22} />
    <Sfx name="paper" from={T.read + 4} volume={0.3} />
    <Sfx name="ding" from={T.time} volume={0.36} />
    <Sfx name="whoosh" from={T.chopped - 18} volume={0.22} />
    <Sfx name="impact" from={T.chop} volume={0.3} />
    {CHOP_AT.map((f, k) => (
      <Sfx key={`ch${k}`} name="stamp" from={f} volume={k ? 0.3 : 0.42} />
    ))}
    {CHOP_AT.map((f, k) => (
      <Sfx key={`cp${k}`} name="pop" from={f + 4} volume={0.16} />
    ))}
    {[0, 1, 2, 3].map((k) => (
      <Sfx key={`a${k}`} name={`key${k}`} from={T.token + k * 7} volume={0.22} />
    ))}
    <Sfx name="ding" from={T.land1} volume={0.3} />
    <Sfx name="click" from={T.adds} volume={0.34} />
    <Sfx name="check" from={T.adds + 16} volume={0.26} />
    <Sfx name="check" from={T.land2 + 16} volume={0.26} />
    {[0, 1, 2].map((k) => (
      <Sfx key={`b${k}`} name={`key${k + 1}`} from={T.again + k * 7} volume={0.22} />
    ))}
    <Sfx name="sweep" from={T.before} volume={0.26} />
    <Sfx name="chime" from={T.plans + 2} volume={0.28} />
    <Sfx name="sparkle" from={T.anthropic} volume={0.24} />
    <Sfx name="check" from={T.lineEnd - 4} volume={0.36} />
    <Sfx name="paper" from={T.graded} volume={0.28} />
    <Sfx name="stamp" from={T.helpful} volume={0.46} />
    <Sfx name="impact" from={T.helpful} volume={0.28} />
    <Sfx name="stamp" from={T.honest} volume={0.4} />
    <Sfx name="whoosh" from={T.every} volume={0.24} />
    <Sfx name="ding" from={T.reply} volume={0.32} />
    <Sfx name="beep" from={T.missing} volume={0.26} />
    <Sfx name="sweep" from={T.then} volume={0.22} />
    <Sfx name="thud2" from={T.tool - 4} volume={0.36} />
    <Sfx name="check" from={T.tool + 6} volume={0.36} />
    <Sfx name="whoosh" from={T.travels} volume={0.26} />
    <Sfx name="sweep" from={T.internet} volume={0.22} />
    <Sfx name="beep" from={T.arrive} volume={0.2} />
    <Sfx name="sweep" from={T.racks + 15} volume={0.2} />
    {[T.google, T.amazon, T.nvidia].map((f, k) => (
      <Sfx key={`c${k}`} name="pop" from={f} volume={0.3} />
    ))}
    {Array.from({ length: REPLY_TOKENS }, (_, k) => (
      <Sfx key={`r${k}`} name={`key${k % 4}`} from={tokenLand(k)} volume={0.2} />
    ))}
    <Sfx name="ding" from={tokenLand(REPLY_TOKENS - 1) + 2} volume={0.3} />
    <Sfx name="womp" from={T.why} volume={0.3} />
    <Sfx name="impact" from={T.why} volume={0.26} />
    <Sequence from={T.why} durationInFrames={T.follow - T.why} layout="none">
      <Audio src={staticFile("sfx/crickets.wav")} volume={0.12} loop />
    </Sequence>
    <Sfx name="paper" from={T.card} volume={0.3} />
    <Sfx name="whoosh" from={T.follow - 4} volume={0.22} />
  </>
);
// Speech measures -22.9 dB RMS (peak -2.2 dB). Grill-me's take (-23.3 dB) plays at 1.2; 1.1 lands close to it and keeps
// the peak under -1 dB. The bed measures -17.5 dB; 0.105 puts it about 15 dB under the voice.
const VOICE_VOLUME = 1.1;
const BED_VOLUME = 0.105;

const NEXT_WORDS = ["THE", "SKY", "IS", "BLUE", "TODAY"];

// `bare` drops the sound and the captions, for the cover still.
export const InsideVideo: React.FC<{ bare?: boolean }> = ({ bare = false }) => {
  const frame = useCurrentFrame();
  const scene = sceneAt(frame);
  const place = PLACE[scene];
  const pose = animatePose(frame);
  const walk = walkAt(frame);
  const hatDrop = frame >= T.hat ? enter(frame - T.hat, { damping: 12, stiffness: 160 }) : 0;
  const shown = frame < T.adds ? 3 : frame < T.land2 ? 3 + ramp(frame, T.adds, T.adds + 8) : 4 + ramp(frame, T.land2, T.land2 + 8);
  const rolling = (frame >= T.token && frame < T.land1) || (frame >= T.again && frame < T.land2);

  const cam = camAt(frame);
  const outside = scene === "gate" || scene === "outro";
  const doors = scene === "outro" ? 1 : ramp(frame, T.hat + 6, T.hat + 26);
  // The board has done its job once the seven stops are listed; it folds away on "Let's walk inside" so the doors show.
  const board = pop(frame, T.map, { damping: 12, stiffness: 170 }) * interpolate(frame, [T.walk - 4, T.walk + 6], [1, 0], CLAMP);
  const feed = ramp(frame, T.read, T.game + 20);
  const prompt = ramp(frame, T.game, T.game + 8);
  const drop = Math.max(...CHOP_AT.map((f) => interpolate(frame, [f - 2, f, f + 1, f + 4], [0, 1, 1, 0], CLAMP)));
  const cuts = CHOP_AT.map((f) => (frame >= f ? enter(frame - f - 1, { damping: 11, stiffness: 160 }) : 0));
  const aim = interpolate(frame, CHOP_AT.slice(1).flatMap((f, k) => [CHOP_AT[k] + 4, f - 2]), [0, 1, 1, 2, 2, 3], { ...CLAMP, easing: Easing.inOut(Easing.quad) });
  const slide = enter(frame - (T.chopped - 18), { damping: 16, stiffness: 120 });
  const { lines: cutLines } = chopLayout(slide, cuts);
  const bladeX = cutLines[Math.min(2, Math.floor(aim))] + (cutLines[Math.min(3, Math.floor(aim) + 1)] - cutLines[Math.min(2, Math.floor(aim))]) * (aim - Math.min(2, Math.floor(aim)));
  // The new token's own scan: starts as it lands on the tray, 10 frames down it, then the green check.
  const checkAt = (start: number) => (frame >= start ? (frame - start) / 10 : 0);
  const checks = [0, 0, 0, checkAt(T.adds + 6), checkAt(T.land2 + 6)];
  const few = ramp(frame, T.few, T.few + 8);
  const study = ramp(frame, T.anthropic, T.anthropic + 10);
  const push = ramp(frame, T.every, T.reply - 2);
  const crane = ramp(frame, T.then, T.tool - 4);
  const result = ramp(frame, T.tool + 4, T.tool + 14);
  const sign = pop(frame, T.next, { damping: 10, stiffness: 180 });
  const jam = frame >= T.why ? 1 : 0;
  // Stop 7: the packet's progress along the route (past 1 it flashes inside the rack), the rack wave rolling from the
  // far end to the near one, the three chip cards, and each reply token's flight (0-1) and landing on the phone.
  const packet = frame >= T.travels ? (frame - T.travels) / (T.arrive - T.travels) : 0;
  const wave = frame >= T.racks + 15 ? interpolate(frame, [T.racks + 15, T.racks + 75], [17, -3], CLAMP) : -5;
  const chipsOut = interpolate(frame, [T.streams - 8, T.streams], [1, 0], CLAMP);
  const chips = [T.google, T.amazon, T.nvidia].map((f) => pop(frame, f, { damping: 11, stiffness: 200 }) * chipsOut);
  const flights = Array.from({ length: REPLY_TOKENS }, (_, k) => (frame - tokenLeave(k)) / 24);
  const landed = Array.from({ length: REPLY_TOKENS }, (_, k) => (frame >= tokenLand(k) ? Math.max(0.01, ramp(frame, tokenLand(k), tokenLand(k) + 10)) : 0));
  const glow = Math.max(interpolate(frame, [T.travels - 6, T.travels, T.arrive - 20, T.arrive], [0, 1, 1, 0], CLAMP), interpolate(frame, [tokenLand(0) - 2, tokenLand(0)], [0, 1], CLAMP));
  const world = outside ? "street" : scene === "trip" ? "dc" : "hall";

  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      {bare ? null : <Soundtrack />}
      <div style={{ position: "absolute", inset: 0, transformOrigin: "0 0", transform: toCss(cameraTransform(frame, PUNCHES, SHAKES, END)) }}>
        <Stage cam={cam} frame={frame} world={world}>
          {outside ? <GateSet frame={frame} doors={doors} board={scene === "gate" ? board : 0} /> : null}
          {scene === "library" ? <LibrarySet feed={feed} prompt={prompt} /> : null}
          {scene === "chopper" ? <ChopperSet few={few} chop={drop} bladeX={bladeX} /> : null}
          {scene === "next" ? <NextSet rolling={rolling} /> : null}
          {scene === "rhyme" ? <RhymeSet study={study} /> : null}
          {scene === "grading" ? <GradingSet /> : null}
          {scene === "memory" ? <MemorySet push={push} /> : null}
          {scene === "tools" ? <ToolSet crane={crane} alarm={frame >= T.missing && result < 1 ? 0.7 + 0.3 * Math.sin(frame / 2.5) : 0} /> : null}
          {scene === "trip" ? <DataCenterSet frame={frame} packet={packet} wave={wave} tokens={flights} /> : null}
          {scene === "jam" ? <JamSet frame={frame} jam={jam} sign={sign} /> : null}
        </Stage>
        <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          {/* The factory's sign sits behind the 3D directory board: cut the board's shape out of it. */}
          <mask id="behind-board" maskUnits="userSpaceOnUse" x={0} y={0} width={1080} height={1920}>
            <rect x={0} y={0} width={1080} height={1920} fill="#ffffff" />
            {scene === "gate" && board > 0.001 ? (
              <g transform={`${layerMatrix(cam)} translate(745 680) scale(${board}) translate(-745 -680)`}>
                <rect x={426} y={436} width={638} height={478} rx={18} fill="#000000" />
                <rect x={731} y={900} width={28} height={760} fill="#000000" />
              </g>
            ) : null}
          </mask>
          {outside ? (
            <g mask="url(#behind-board)">
              <g transform={layerMatrix(cam, GATE_Z)}>
                <GateSigns />
              </g>
            </g>
          ) : null}
          <g transform={layerMatrix(cam)}>
            {scene === "gate" ? <TourMap s={board} items={interpolate(frame, [T.map + 8, T.walk - 10], [0, STOPS.length], CLAMP)} /> : null}
            {scene === "gate" ? <LockedBook s={pop(frame, T.book, { damping: 10, stiffness: 200 }) * interpolate(frame, [T.walk - 6, T.walk], [1, 0], CLAMP)} /> : null}
            {scene === "library" ? <Library frame={frame} prompt={prompt} word={pop(frame, T.time, { damping: 10, stiffness: 200 })} /> : null}
            {scene === "chopper" ? (
              <Chopper slide={slide} cuts={cuts} aim={aim} drop={drop} few={few} />
            ) : null}
            {scene === "next" ? <NextWord frame={frame} words={NEXT_WORDS} shown={shown} rolling={rolling} scan={frame >= T.before ? (frame - T.before) / (cue("before", 1) - T.before) : 0} checks={checks} /> : null}
            {scene === "rhyme" ? (
              <RhymeBoard line1={ramp(frame, T.but - 2, T.plans)} think={ramp(frame, T.plans, T.plans + 8)} pin={pop(frame, T.plans + 2, { damping: 10, stiffness: 200 })} study={study} line2={ramp(frame, T.writing, T.lineEnd)} />
            ) : null}
            {scene === "grading" ? (
              <Grading judges={pop(frame, T.graded, { damping: 11, stiffness: 160 })} helpful={pop(frame, T.helpful, { damping: 12, stiffness: 300 })} honest={pop(frame, T.honest, { damping: 12, stiffness: 300 })} />
            ) : null}
            {scene === "memory" ? <Memory frame={frame} fill={ramp(frame, T.memory, T.memory + 50)} push={push} reply={pop(frame, T.reply, { damping: 11, stiffness: 180 })} /> : null}
            {scene === "tools" ? <Toolbay frame={frame} ask={frame >= T.missing ? 1 : 0} crane={crane} result={result} /> : null}
            {scene === "trip" ? <ChipCards shown={chips} /> : null}
            {scene === "trip" ? <PhoneChat s={pop(frame, T.streams - 4, { damping: 12, stiffness: 170 })} tokens={landed} /> : null}
            {scene === "jam" ? <Jam frame={frame} sign={sign} jam={jam} card={ramp(frame, T.card, T.card + 10)} /> : null}
          </g>

          <g transform={standMatrix(cam, (place.z ?? 0) + walk.dz)}>
            <g transform={`translate(${place.tx + (place.flip ? -walk.dx : walk.dx)} 0)${place.flip ? " translate(190 0) scale(-1 1) translate(-190 0)" : ""}`}>
              {/* Contact shadow on the 3D floor. */}
              <ellipse cx={190} cy={1652} rx={115} ry={16} fill="#000000" opacity={0.38} />
              <Stickman pose={pose} thumb={0} headFill={HEAD} bendy eyes={blink(frame)} mouth={mouthAt(frame)} />
              <HardHat head={pose.head} look={pose.look} drop={hatDrop} />
              {scene === "grading" ? <Stamp hand={pose.hR} /> : null}
              {scene === "trip" ? <HandPhone hand={pose.hL} glow={glow} /> : null}
            </g>
          </g>
        </svg>
      </div>

      {bare ? null : (
        <>
      {/* Opening: the topic first (different words from the spoken line), the seven stops on the board below it. */}
      <Caption
        plain
        from={0}
        to={T.walk}
        lines={[
          { text: "HOW CLAUDE WORKS", at: 0, size: 84, color: AMBER },
          { text: "IT NEVER LOOKED IT UP.", at: T.never, size: 56, boxes: { NEVER: RED } },
        ]}
      />
      <Caption plain from={T.walk} to={T.one - 2} lines={[{ text: "LET'S WALK INSIDE", at: T.walk, size: 96, color: AMBER }]} />
      <Caption
        plain
        from={T.one - 2}
        to={T.two - 2}
        lines={[header(1, STOPS[0], T.one - 2), { text: "A MOUNTAIN OF TEXT", at: T.read, size: 72 }, { text: "GAME: GUESS THE NEXT WORD", at: T.game, size: 62, boxes: { NEXT: AMBER } }]}
      />
      <Caption plain from={T.two - 2} to={T.three - 2} lines={[header(2, STOPS[1], T.two - 2), { text: "YOUR WORDS, CHOPPED", at: T.chop, size: 80, boxes: { CHOPPED: RED } }]} />
      <Caption
        plain
        from={T.three - 2}
        to={T.but - 2}
        lines={[header(3, STOPS[2], T.three - 2), { text: "GUESS, ADD, GUESS AGAIN", at: T.adds, size: 70 }, { text: "FROM EVERYTHING BEFORE IT", at: T.before, size: 62, color: AMBER }]}
      />
      <Caption plain from={T.but - 2} to={T.four - 2} lines={[{ text: "BUT IT PLANS", at: T.but - 2, size: 110, color: AMBER }, { text: "IT PICKS THE RHYME FIRST", at: T.rhyme, size: 68 }]} />
      <Caption
        plain
        from={T.four - 2}
        to={T.five - 2}
        lines={[header(4, STOPS[3], T.four - 2), { text: "HELPFUL. HONEST.", at: T.helpful, size: 90, color: GREEN }]}
      />
      <Caption
        plain
        from={T.five - 2}
        to={T.six - 2}
        lines={[header(5, STOPS[4], T.five - 2), { text: "= THIS CHAT", at: T.memory, size: 76 }, { text: "EVERY REPLY STARTS", at: T.every, size: 76 }, { text: "FROM ALL OF IT", at: T.reply, size: 76, color: AMBER }]}
      />
      <Caption plain from={T.six - 2} to={T.seven - 2} lines={[header(6, STOPS[5], T.six - 2), { text: "MISSING FACTS?", at: T.missing, size: 80 }, { text: "IT USES A TOOL", at: T.tool - 4, size: 90, color: GREEN }]} />
      <Caption
        plain
        from={T.seven - 2}
        to={T.next - 2}
        lines={[
          header(7, STOPS[6], T.seven - 2),
          { text: "WHERE DOES IT RUN?", at: T.where, size: 76 },
          { text: "RACKS OF AI CHIPS", at: T.racks, size: 76, color: AMBER },
          { text: "BACK ONE TOKEN AT A TIME", at: T.streams, size: 62, color: GREEN },
        ]}
      />
      <Caption plain from={T.next - 2} to={T.follow - 2} lines={[{ text: "NEXT TIME", at: T.next - 2, size: 120, color: AMBER }, { text: "WHY IT MAKES THINGS UP", at: T.why, size: 70, boxes: { UP: RED } }]} />
      <Caption
        plain
        from={T.follow - 2}
        to={END + 30}
        lines={[
          { text: "FOLLOW STICKMAN SHIPS", at: T.follow - 2, size: 66, boxes: { STICKMAN: AMBER, SHIPS: AMBER } },
          { text: "BECAUSE...", at: T.because, size: 100, color: AMBER },
        ]}
      />
        </>
      )}
    </AbsoluteFill>
  );
};

export const InsideComposition = () => <Composition id="ClaudeInside" component={InsideVideo} durationInFrames={END} fps={FPS} width={1080} height={1920} />;
