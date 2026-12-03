import { AbsoluteFill, Audio, Composition, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { CLAMP, Caption, Sfx, enter } from "../Composition";
import { SIT, Stickman, blendPoses, type Pose } from "../Stickman";
import { AMBER, FPS } from "../theme";
import { FILES, LINES, VOLUME, audioOf, cue, speaking } from "./lines";
import { CLAUDE_SPOT, FOOT_L, FOOT_R, HIP, KEYS_L, KEYS_R, Room3D, SCREEN_NORMAL, type Shot, makeCamera, planeMatrix, project, screenMatrix, screenPoint } from "./Room3D";
import { CLAUDE_FEET, CLAUDE_WIDTH, CLAY, COLUMN_X, ChatScreen, ClaudeBot, FlatDesk, FlatFaceBack, FlatFaceFront, INK, NIGHT, Note, SCREEN_H, SCREEN_W, ThoughtBubble } from "./Sets";
import { END, T, TYPING } from "./story";

// Why free AI misses what you meant (script v3). The opening is a flat 2D skit at his laptop: three prompts,
// three wrong emails, one outburst. Claude climbs out of the screen and the same room turns 3D for the fix.
type V3 = [number, number, number];
type V2 = [number, number];

// --- shots ------------------------------------------------------------------------------------------------
// Screen close-ups stay flat in both halves: a screen seen square-on is flat anyway, and it keeps the text sharp.
type Flat2D = "fside" | "fscreen" | "fface" | "insert" | "insertHead" | "insertBar";
type Cam3D = "pull" | "side" | "wide" | "claude" | "react" | "notes";
type ShotName = Flat2D | Cam3D;
const FLAT_SHOTS: ShotName[] = ["fside", "fscreen", "fface", "insert", "insertHead", "insertBar"];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
// A camera square to the laptop screen, looking at screen point (u, v) from `dist` metres.
const insert = (u: number, v: number, dist: number, fov: number): Shot => {
  const target = screenPoint(u, v, 0);
  return { pos: add(target, SCREEN_NORMAL, dist), look: target, fov, push: [-SCREEN_NORMAL[0] * 0.04, -SCREEN_NORMAL[1] * 0.04, -SCREEN_NORMAL[2] * 0.04] };
};
export const SHOTS: Record<Exclude<Cam3D, "pull">, Shot> = {
  side: { pos: [2.05, 1.35, 0.55], look: [0.72, 1.02, -1.4], fov: 53, push: [-0.12, 0, -0.15] },
  wide: { pos: [1.9, 1.75, 1.6], look: [0.5, 0.95, -1.4], fov: 52, push: [-0.05, -0.03, -0.2] },
  claude: { pos: [1.55, 1.05, -0.75], look: [1.0, 0.95, -1.7], fov: 42, push: [-0.05, 0, -0.08] },
  react: { pos: [1.45, 1.25, 0.2], look: [0.62, 1.02, -1.15], fov: 44, push: [-0.06, 0, -0.1] },
  notes: { pos: [1.4, 1.38, -0.75], look: [0.6, 1.55, -2.19], fov: 50, push: [-0.04, 0, -0.08] },
};
// The 3D half opens square on the whole screen, then pulls back into the room.
const PULL_FROM = insert(0.5, 0.5, 0.62, 40);

const CLAUDE_OUT = T.s4End + 2; // his 2D block starts pushing out of the flat screen
const PULL = CLAUDE_OUT + 10; // cut to 3D: the camera starts at the screen and pulls back into the room
const LAND = PULL + 20; // Claude lands on the desk
const PULL_END = T.hi - 4;

const CUTS: [number, ShotName][] = [
  [0, "fside"],
  [T.send1 - 3, "fscreen"],
  [T.landlord - 4, "fface"],
  [T.makeIt - 3, "fside"],
  [T.send2 - 3, "fscreen"],
  [T.heater - 4, "fface"],
  [T.addHeater - 3, "fside"],
  [T.send3 - 3, "fscreen"],
  [T.s4 - 3, "fface"],
  [CLAUDE_OUT, "fscreen"],
  [PULL, "pull"],
  [PULL_END, "claude"],
  [T.every - 4, "insert"],
  [T.included - 3, "claude"],
  [T.head - 4, "side"],
  [T.s5 - 3, "react"],
  [T.c2 - 3, "notes"],
  [T.s6 - 3, "react"],
  [T.free - 2, "insertHead"],
  [T.c3 - 2, "claude"],
  [T.s7 - 3, "side"],
  [T.polite - 3, "insertBar"],
  [T.s8 - 2, "react"],
  [T.c4 - 3, "claude"],
  [T.s9 - 3, "wide"],
];
const cutIndex = (frame: number) => CUTS.reduce((idx, [from], i) => (frame >= from ? i : idx), 0);

// The pull-back: from square on the screen to the wide room, easing out.
const pullCamera = (frame: number) => {
  const u = interpolate(frame, [PULL, PULL_END], [0, 1], { ...CLAMP, easing: (x) => 1 - Math.pow(1 - x, 3) });
  const a = PULL_FROM;
  const b = SHOTS.wide;
  // The path swings out to the right of him (a curve through `via`), so the camera never passes through his head.
  const via: V3 = [1.4, 1.25, -0.85];
  const curve = (i: number) => (1 - u) * (1 - u) * a.pos[i] + 2 * (1 - u) * u * via[i] + u * u * b.pos[i];
  const mix = (p: V3, q: V3): V3 => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u];
  return makeCamera({ pos: [curve(0), curve(1), curve(2)], look: mix(a.look, b.look), fov: a.fov + (b.fov - a.fov) * u, push: [0, 0, 0] }, 0);
};

// --- the stickman ----------------------------------------------------------------------------------------
// Acting poses in the seated drawing space (hip 195,1375, facing right toward the laptop). `keys` says how much
// the hands rest on the keyboard: in 3D the hands then go to the projected keys, not to a fixed pixel.
type Act = { pose: Pose; keys: number };
const seat = (o: Partial<Pose>, keys: number): Act => ({ pose: { ...SIT, ...o }, keys });
const thighs = { eL: [250, 1250] as V2, hL: [300, 1362] as V2, eR: [270, 1255] as V2, hR: [322, 1366] as V2 };
const TYPE = seat({ smile: 0.1 }, 1);
const READ = seat({ head: [262, 1015], sh: [228, 1100], smile: 0 }, 1);
const HUH = seat({ head: [218, 996], sh: [208, 1094], eL: [270, 1230], hL: [330, 1230], eR: [285, 1225], hR: [350, 1215], smile: -0.7 }, 0);
const ANNOY = seat({ head: [244, 1010], smile: -1.1 }, 1);
const GRAB = seat({ head: [222, 1012], hL: [178, 955], eL: [108, 1045], hR: [270, 958], eR: [336, 1045], smile: -1.4 }, 0);
const LISTEN = seat({ head: [236, 1000], smile: 0.1, ...thighs }, 0);
const THINK = seat({ head: [234, 1008], smile: -0.3, ...thighs, hR: [262, 1062], eR: [305, 1172] }, 0);
const ASK = seat({ head: [226, 1000], hL: [330, 1210], eL: [265, 1242], hR: [366, 1195], eR: [288, 1236], smile: -0.6 }, 0);
const DOUBT = seat({ head: [205, 1008], sh: [205, 1098], hL: [275, 1180], eL: [160, 1236], hR: [190, 1190], eR: [300, 1240], smile: -0.5 }, 0);
const GLAD = seat({ head: [215, 990], look: 0.6, hL: [150, 860], eL: [150, 990], hR: [300, 850], eR: [300, 985], smile: 1.6 }, 0);
const WAVE = seat({ head: [210, 1000], look: 0, ...thighs, hR: [340, 900], eR: [322, 1015], smile: 1.3 }, 0);

const ACTS: { at: number; act: Act }[] = [
  { at: 0, act: TYPE },
  { at: T.send1 - 2, act: READ },
  { at: T.s2, act: HUH },
  { at: T.makeIt - 4, act: TYPE },
  { at: T.send2, act: READ },
  { at: T.s3, act: HUH },
  { at: T.heater, act: ANNOY },
  { at: T.addHeater - 4, act: TYPE },
  { at: T.send3, act: READ },
  { at: T.send3 + 26, act: GRAB },
  { at: CLAUDE_OUT, act: HUH },
  { at: LAND + 6, act: LISTEN },
  { at: T.head - 4, act: THINK },
  { at: T.s5 - 4, act: ASK },
  { at: T.c2, act: LISTEN },
  { at: T.s6 - 4, act: DOUBT },
  { at: T.c3 + 10, act: LISTEN },
  { at: T.s7 - 4, act: TYPE },
  { at: T.send4, act: READ },
  { at: T.s8 - 4, act: GLAD },
  { at: T.c4, act: LISTEN },
  { at: T.s9 + 10, act: WAVE },
];
const LOOSE = { damping: 10, stiffness: 120, mass: 0.8 };
const POSE_KEYS = ACTS.map((a) => ({ at: a.at, pose: a.act.pose }));
const keysWeight = (frame: number) =>
  ACTS.slice(1).reduce((w, a) => {
    const k = enter(frame - a.at, { damping: 14, stiffness: 140 });
    return frame < a.at ? w : w + (a.act.keys - w) * Math.min(1, k);
  }, ACTS[0].act.keys);

// Two-bone reach in the drawing space: the joint is placed so the limb keeps its length, on the side of `pole`.
const reach = (root: V2, target: V2, l1: number, l2: number, pole: V2): { joint: V2; tip: V2 } => {
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const d = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / d;
  const uy = dy / d;
  if (d >= l1 + l2 - 1) {
    const k = (l1 + l2 - 1) / d;
    return { joint: [root[0] + dx * k * (l1 / (l1 + l2)), root[1] + dy * k * (l1 / (l1 + l2))], tip: [root[0] + dx * k, root[1] + dy * k] };
  }
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  const a: V2 = [root[0] + ux * along - uy * h, root[1] + uy * along + ux * h];
  const b: V2 = [root[0] + ux * along + uy * h, root[1] + uy * along - ux * h];
  const da = Math.hypot(a[0] - pole[0], a[1] - pole[1]);
  const db = Math.hypot(b[0] - pole[0], b[1] - pole[1]);
  return { joint: da < db ? a : b, tip: target };
};
const UPPER = 147;
const FORE = 124;
const THIGH = 157;
const SHIN = 240;

const typingNow = (frame: number) => TYPING.some((t) => frame >= t.from && frame <= t.to);
const mixV = (a: V2, b: V2, k: number): V2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

// The pose for this frame. `keyL/keyR/footL/footR` are contact points in the drawing space (2D: fixed on the
// flat laptop; 3D: projected from the world).
const actPose = (frame: number, contacts: { keyL: V2; keyR: V2; footL: V2; footR: V2 }): Pose => {
  const body = blendPoses(frame, POSE_KEYS, LOOSE);
  const lag = blendPoses(frame - 2, POSE_KEYS, LOOSE);
  const w = keysWeight(frame);
  const talk = speaking(frame, "stickman") ? Math.sin(frame / 2.4) * 4 : 0;
  const breathe = Math.sin(frame / 16) * 3;
  const head: V2 = [lag.head[0], lag.head[1] + talk + breathe];
  const sh: V2 = [body.sh[0], body.sh[1] + breathe * 0.6];
  // Fingers tap while he types; the hands stay on the keys otherwise.
  const tap = typingNow(frame) && w > 0.6;
  const lift = (phase: number) => (tap ? Math.max(0, Math.sin(frame * 1.3 + phase)) * 12 : 0);
  const handL = mixV(lag.hL, [contacts.keyL[0], contacts.keyL[1] - lift(0)], w);
  const handR = mixV(lag.hR, [contacts.keyR[0], contacts.keyR[1] - lift(2.1)], w);
  const armL = reach(sh, handL, UPPER, FORE, lag.eL);
  const armR = reach(sh, handR, UPPER, FORE, lag.eR);
  const legL = reach(body.hip, contacts.footL, THIGH, SHIN, [body.kL[0] + 60, body.kL[1] - 40]);
  const legR = reach(body.hip, contacts.footR, THIGH, SHIN, [body.kR[0] + 60, body.kR[1] - 40]);
  return { ...body, head, sh, eL: armL.joint, hL: armL.tip, eR: armR.joint, hR: armR.tip, kL: legL.joint, fL: legL.tip, kR: legR.joint, fR: legR.tip };
};

// One frozen pose for a still (the cover): the act's body, hands off the keys, limbs solved to the projected contacts.
export const stillPose = (cam: THREE.PerspectiveCamera, act: Pose) => {
  const at = placeSeated(cam)!;
  const c = at.contacts;
  const armL = reach(act.sh, act.hL, UPPER, FORE, act.eL);
  const armR = reach(act.sh, act.hR, UPPER, FORE, act.eR);
  const legL = reach(act.hip, c.footL, THIGH, SHIN, [act.kL[0] + 60, act.kL[1] - 40]);
  const legR = reach(act.hip, c.footR, THIGH, SHIN, [act.kR[0] + 60, act.kR[1] - 40]);
  const pose: Pose = { ...act, eL: armL.joint, hL: armL.tip, eR: armR.joint, hR: armR.tip, kL: legL.joint, fL: legL.tip, kR: legR.joint, fR: legR.tip };
  return { t: at.t, pose };
};
export const GRAB_POSE = GRAB.pose;

const FLAT_CONTACTS ={ keyL: [395, 1280] as V2, keyR: [425, 1284] as V2, footL: SIT.fL, footR: SIT.fR };

// In 3D: the hip sits on the stool; the scale comes from the projected torso (0.5 m = 280 px of drawing).
const inFront = (cam: THREE.PerspectiveCamera, p: V3, margin: number) => new THREE.Vector3(...p).applyMatrix4(cam.matrixWorldInverse).z < -margin;
const placeSeated = (cam: THREE.PerspectiveCamera) => {
  if (!inFront(cam, [HIP[0], HIP[1] + 0.5, HIP[2]], 0.6)) return null; // the camera is at, past or right on him
  const hip = project(cam, HIP);
  const up = project(cam, [HIP[0], HIP[1] + 0.5, HIP[2]]);
  const s = Math.hypot(up[0] - hip[0], up[1] - hip[1]) / 280;
  const local = (p: V3): V2 => {
    const q = project(cam, p);
    return [(q[0] - hip[0]) / s + 195, (q[1] - hip[1]) / s + 1375];
  };
  // He fades in over the last few centimetres as a moving camera backs away from him, instead of popping in.
  const depth = -new THREE.Vector3(HIP[0], HIP[1] + 0.5, HIP[2]).applyMatrix4(cam.matrixWorldInverse).z;
  const fade = interpolate(depth, [0.6, 0.95], [0, 1], CLAMP);
  return { t: `translate(${hip[0]} ${hip[1]}) scale(${s}) translate(-195 -1375)`, contacts: { keyL: local(KEYS_L), keyR: local(KEYS_R), footL: local(FOOT_L), footR: local(FOOT_R) }, s, fade };
};

// Front view (2D close-up from the laptop camera). Same acting beats, drawn facing the viewer.
const front = (o: Partial<Pose>): Pose => ({
  head: [540, 1000],
  sh: [540, 1095],
  hip: [540, 1375],
  kL: [480, 1420],
  fL: [470, 1650],
  kR: [600, 1420],
  fR: [610, 1650],
  eL: [430, 1215],
  hL: [470, 1330],
  eR: [650, 1215],
  hR: [610, 1330],
  look: 0,
  smile: 0,
  ...o,
});
const FRONT = [
  { at: 0, pose: front({}) },
  { at: T.landlord - 2, pose: front({ head: [530, 996], smile: -0.9, hL: [400, 1180], eL: [400, 1240], hR: [690, 1170], eR: [680, 1240] }) },
  { at: T.heater - 2, pose: front({ head: [548, 1004], smile: -1.2, hR: [700, 1120], eR: [700, 1220] }) },
  { at: T.s4 - 2, pose: front({ head: [540, 992], smile: -1.4, hL: [440, 930], eL: [380, 1060], hR: [640, 930], eR: [700, 1060] }) },
  { at: cue("s4", 12.6), pose: front({ head: [540, 996], smile: -1.5, hL: [300, 1110], eL: [400, 1150], hR: [780, 1110], eR: [680, 1150] }) },
  { at: T.meant - 4, pose: front({ head: [540, 985], smile: -1.7, hL: [330, 1010], eL: [410, 1110], hR: [750, 1010], eR: [670, 1110] }) },
];

const blink = (frame: number) => {
  const p = (frame + 17) % 87;
  return p < 2 ? 0.4 : p < 5 ? 0 : p < 7 ? 0.5 : 1;
};
const claudeBlink = (frame: number) => ((frame + 40) % 101 < 4 ? 0 : 1);
const pop = (frame: number, from: number, cfg?: { damping: number; stiffness: number }) => (frame >= from ? enter(frame - from, cfg) : 0);

// Three hits shake the frame: his outburst, Claude landing on the desk, the right email.
const SHAKES = [T.meant, LAND, T.s8 + 2];
const shakeAt = (frame: number) =>
  SHAKES.reduce((sum, hit) => (frame >= hit && frame < hit + 10 ? sum + Math.sin((frame - hit) * 2.4) * (10 - (frame - hit)) * 0.9 : sum), 0);

// --- Claude in the room ------------------------------------------------------------------------------------
const CLAUDE_W = 0.28; // world width, arms included
const CLAUDE_H = (CLAUDE_W * (108 + CLAUDE_FEET)) / CLAUDE_WIDTH;
// Feet position: out of the middle of the screen in an arc, onto the desk at LAND.
const claudeFeet = (frame: number): { p: V3; grow: number } => {
  if (frame >= LAND) return { p: CLAUDE_SPOT, grow: 1 };
  const u = interpolate(frame, [PULL, LAND], [0, 1], CLAMP);
  const from = screenPoint(0.5, 0.55, 0.02);
  const p: V3 = [from[0] + (CLAUDE_SPOT[0] - from[0]) * u, from[1] + (CLAUDE_SPOT[1] - from[1]) * u + Math.sin(u * Math.PI) * 0.12, from[2] + (CLAUDE_SPOT[2] - from[2]) * u];
  return { p, grow: interpolate(u, [0, 0.6], [0.15, 1], CLAMP) };
};
export const placeClaude = (cam: THREE.PerspectiveCamera, frame: number) => {
  const { p, grow } = claudeFeet(frame);
  const feet = project(cam, p);
  const top = project(cam, [p[0], p[1] + CLAUDE_H, p[2]]);
  const s = (Math.hypot(feet[0] - top[0], feet[1] - top[1]) / (108 + CLAUDE_FEET)) * grow;
  return { x: feet[0], y: feet[1] - CLAUDE_FEET * s, s, dist: cam.position.distanceTo(new THREE.Vector3(...p)) };
};

// Sticky notes on the wall above the laptop, slapped up one per phrase.
const NOTES: { label: string; at: number; c: V3; rot: number; color: string }[] = [
  { label: "WHO IT'S FOR", at: T.c2, c: [0.42, 1.62, -2.19], rot: -0.06, color: "#f2c230" },
  { label: "WHAT HAPPENED", at: T.what, c: [0.7, 1.64, -2.19], rot: 0.05, color: "#f4f1ea" },
  { label: "TONE", at: T.tone, c: [0.44, 1.36, -2.19], rot: 0.04, color: "#9fd3c7" },
  { label: "LENGTH", at: T.long, c: [0.72, 1.34, -2.19], rot: -0.05, color: "#f2a07b" },
];
const NOTE = 0.2;
const noteCorner = (c: V3, rot: number, x: number, y: number): V3 => [c[0] + x * Math.cos(rot) - y * Math.sin(rot), c[1] + x * Math.sin(rot) + y * Math.cos(rot), c[2]];

// --- sound ------------------------------------------------------------------------------------------------
const Voices: React.FC = () => (
  <>
    {LINES.map((l) => {
      const a = audioOf(l);
      return (
        <Sequence key={l.id} from={a.from} durationInFrames={a.frames} layout="none">
          {/* 2-frame ramps so a trimmed edge never clicks */}
          <Audio src={staticFile(FILES[l.who])} trimBefore={a.trimBefore} volume={(f) => VOLUME[l.who] * interpolate(f, [0, 2, a.frames - 2, a.frames], [0, 1, 1, 0], CLAMP)} />
        </Sequence>
      );
    })}
  </>
);

// One sound per real action: keys while he types, a click on send, the hits, the notes. Nothing on loop.
const KEY_TICKS = TYPING.flatMap((t) => Array.from({ length: Math.floor((t.to - t.from) / 4) }, (_, i) => t.from + i * 4));
const SENDS = [T.send1, T.send2, T.send3, T.send4];
const EXPLAIN_FROM = T.every + 4;
const EXPLAIN_TO = T.included - 6;
const Soundtrack: React.FC = () => (
  <>
    <Audio src={staticFile("sfx/bgm-mistakes.wav")} volume={(f) => interpolate(f, [0, 10, END - 30, END], [0.04, 0.09, 0.09, 0], CLAMP)} />
    {KEY_TICKS.map((f, i) => (
      <Sfx key={f} name={`key${i % 4}`} from={f} volume={0.1} />
    ))}
    {SENDS.map((f) => (
      <Sfx key={f} name="click" from={f} volume={0.16} />
    ))}
    <Sfx name="womp" from={T.send3 + 28} volume={0.14} />
    <Sfx name="impact" from={T.meant} volume={0.22} />
    <Sfx name="sweep" from={CLAUDE_OUT} volume={0.18} />
    <Sfx name="pop" from={PULL} volume={0.24} />
    <Sfx name="whoosh" from={PULL + 2} volume={0.14} />
    <Sfx name="thud3" from={LAND} volume={0.26} />
    {Array.from({ length: 7 }, (_, i) => Math.round(EXPLAIN_FROM + ((EXPLAIN_TO - EXPLAIN_FROM) * i) / 7)).map((f) => (
      <Sfx key={f} name="click" from={f} volume={0.08} />
    ))}
    <Sfx name="pop" from={T.head} volume={0.16} />
    {NOTES.map((n) => (
      <Sfx key={n.at} name="paper" from={n.at} volume={0.22} />
    ))}
    <Sfx name="sweep" from={T.free} volume={0.12} />
    <Sfx name="chime" from={T.s8} volume={0.24} />
    <Sfx name="impact" from={T.s8 + 2} volume={0.16} />
    <Sfx name="pop" from={T.s9} volume={0.16} />
  </>
);

// --- the 2D shots ------------------------------------------------------------------------------------------
// A close-up of the screen. `cx` is the content x put at the frame centre; content y `ay` lands on frame y `fy`;
// the zoom creeps from k0 to k1 over the shot.
const FRAMING: Record<"fscreen" | "insert" | "insertHead" | "insertBar", { cx: number; ay: number; fy: number; k0: number; k1: number }> = {
  fscreen: { cx: COLUMN_X, ay: 956, fy: 1850, k0: 1.4, k1: 1.45 },
  insert: { cx: COLUMN_X, ay: 956, fy: 1850, k0: 1.4, k1: 1.44 },
  insertHead: { cx: 1300, ay: 40, fy: 900, k0: 2.3, k1: 2.45 },
  insertBar: { cx: COLUMN_X, ay: 956, fy: 1850, k0: 1.4, k1: 1.45 },
};
const FlatScreen: React.FC<{ frame: number; from: number; next: number; shot: keyof typeof FRAMING; explain: number; ring: number }> = ({ frame, from, next, shot, explain, ring }) => {
  const f = FRAMING[shot];
  const k = interpolate(frame, [from, next], [f.k0, f.k1], CLAMP);
  const top = f.fy - f.ay * k;
  const out = shot === "fscreen" ? pop(frame, CLAUDE_OUT, { damping: 12, stiffness: 160 }) : 0;
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <rect width={1080} height={1920} fill="#10151d" />
      <g transform={`translate(540 ${top}) scale(${k}) translate(${-f.cx} 0)`}>
        <ChatScreen frame={frame} explain={explain} ring={ring} />
      </g>
      <circle cx={540 + (SCREEN_W / 2 - f.cx) * k} cy={top - 24} r={6} fill="#2a3140" />
      {/* Claude pushes out of the flat screen, right before the room turns 3D */}
      {out > 0.01 ? <ClaudeBot x={540} y={1120} s={0.9 * out} talk={0} eyes={1} wave={1} point={1} /> : null}
    </svg>
  );
};
const FlatSide: React.FC<{ frame: number; from: number; next: number; pose: Pose }> = ({ frame, from, next, pose }) => {
  const k = interpolate(frame, [from, next], [1.32, 1.38], CLAMP);
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <g transform={`translate(540 1230) scale(${k}) translate(-420 -1250)`}>
        <FlatDesk glow={1} />
        <Stickman pose={pose} thumb={0} headFill={NIGHT} bendy eyes={blink(frame)} />
      </g>
    </svg>
  );
};
const FlatFace: React.FC<{ frame: number; from: number; next: number }> = ({ frame, from, next }) => {
  const k = interpolate(frame, [from, next], [1.85, 1.95], CLAMP);
  const pose = blendPoses(frame, FRONT, LOOSE);
  const talk = speaking(frame, "stickman") ? Math.sin(frame / 2.4) * 4 : 0;
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <FlatFaceBack glow={1} />
      <g transform={`translate(540 1000) scale(${k}) translate(-540 -1000)`}>
        <Stickman pose={{ ...pose, head: [pose.head[0], pose.head[1] + talk] }} thumb={0} headFill={NIGHT} bendy eyes={blink(frame)} />
      </g>
      <FlatFaceFront />
    </svg>
  );
};

// --- the video --------------------------------------------------------------------------------------------
const CAPTIONS: { from: number; lines: { text: string; at: number; size: number; color?: string; boxes?: Record<string, string> }[] }[] = [
  { from: 0, lines: [{ text: "WRITE A NICE EMAIL.", at: T.s1, size: 84 }] },
  { from: T.send1 - 3, lines: [{ text: "“SIR OR MADAM”?", at: T.s2, size: 100 }] },
  { from: T.landlord - 4, lines: [{ text: "IT'S FOR MY LANDLORD!", at: T.landlord, size: 80 }] },
  { from: T.makeIt - 3, lines: [{ text: "MAKE IT FOR MY LANDLORD.", at: T.makeIt, size: 70 }] },
  { from: T.send2 - 3, lines: [{ text: "WONDERFUL?!", at: T.s3, size: 130, color: AMBER }] },
  { from: T.heater - 4, lines: [{ text: "MY HEATER'S BROKEN!", at: T.heater, size: 84 }] },
  { from: T.addHeater - 3, lines: [{ text: "ADD THE HEATER.", at: T.addHeater, size: 90 }] },
  { from: T.send3 - 3, lines: [] },
  {
    from: T.s4 - 3,
    lines: [
      { text: "WHY DOES YOUR AI WRITE", at: T.s4, size: 72 },
      { text: "WHAT YOU ASKED,", at: cue("s4", 12.6), size: 72 },
      { text: "NOT WHAT YOU MEANT?!", at: cue("s4", 13.3), size: 80, boxes: { "MEANT?!": AMBER } },
    ],
  },
  { from: CLAUDE_OUT, lines: [{ text: "BECAUSE IT'S GUESSING.", at: T.c1, size: 84, color: CLAY }] },
  { from: PULL_END, lines: [{ text: "HI, I'M CLAUDE.", at: T.hi, size: 110, color: CLAY }] },
  {
    from: T.every - 4,
    lines: [
      { text: "EVERY CHATBOT PREDICTS", at: T.every, size: 72, color: CLAY },
      { text: "THE NEXT WORD", at: cue("c1", 4.7), size: 100, color: AMBER },
    ],
  },
  { from: T.included - 3, lines: [{ text: "ME INCLUDED.", at: T.included, size: 110, color: CLAY }] },
  {
    from: T.head - 4,
    lines: [
      { text: "WE CAN'T SEE", at: T.head, size: 90, color: CLAY },
      { text: "WHAT'S IN YOUR HEAD.", at: cue("c1", 8.0), size: 80, color: CLAY },
    ],
  },
  { from: T.s5 - 3, lines: [{ text: "SO WHAT DO I TYPE?", at: T.s5, size: 90 }] },
  { from: T.c2 - 3, lines: [] },
  { from: T.s6 - 3, lines: [{ text: "WAIT,", at: T.s6, size: 130 }] },
  { from: T.free - 2, lines: [{ text: "ON THE FREE PLAN?", at: T.free, size: 90 }] },
  {
    from: T.c3 - 2,
    lines: [
      { text: "ANY PLAN.", at: T.anyPlan, size: 120, color: CLAY },
      { text: "ANY CHATBOT.", at: T.anyBot, size: 96, color: CLAY },
    ],
  },
  {
    from: T.s7 - 3,
    lines: [
      { text: "EMAIL TO MY LANDLORD.", at: T.s7, size: 76 },
      { text: "HEATER BROKE MONDAY.", at: T.broke, size: 76 },
    ],
  },
  {
    from: T.polite - 3,
    lines: [
      { text: "POLITE BUT FIRM.", at: T.polite, size: 84 },
      { text: "UNDER 100 WORDS.", at: T.under, size: 84, boxes: { "100": AMBER } },
    ],
  },
  { from: T.s8 - 2, lines: [{ text: "THAT'S EXACTLY IT!", at: T.s8, size: 96, boxes: { "EXACTLY": AMBER } }] },
  { from: T.c4 - 3, lines: [{ text: "NOW IT'S NOT GUESSING.", at: T.c4, size: 84, color: CLAY }] },
  {
    from: T.s9 - 3,
    lines: [
      { text: "PROMPTS IN THE CAPTION", at: T.s9, size: 80, color: AMBER },
      { text: "FOLLOW STICKMAN SHIPS", at: T.follow, size: 66, boxes: { STICKMAN: AMBER, SHIPS: AMBER } },
    ],
  },
];

export const MistakesVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const idx = cutIndex(frame);
  const [from, shot] = CUTS[idx];
  const next = CUTS[idx + 1]?.[0] ?? END;
  const flat = FLAT_SHOTS.includes(shot);
  const cam = flat ? null : shot === "pull" ? pullCamera(frame) : makeCamera(SHOTS[shot as Exclude<Cam3D, "pull">], interpolate(frame, [from, next], [0, 1], CLAMP));
  const shake = shakeAt(frame);

  let man: { t: string; pose: Pose; dist: number; o: number } | null = null;
  let claude: { x: number; y: number; s: number; dist: number } | null = null;
  let bubble: { x: number; y: number; s: number } | null = null;
  let screen: string | null = null;
  let notes: { m: string; n: (typeof NOTES)[number] }[] = [];
  if (cam) {
    const seatAt = placeSeated(cam);
    if (seatAt) man = { t: seatAt.t, pose: actPose(frame, seatAt.contacts), dist: cam.position.distanceTo(new THREE.Vector3(...HIP)), o: seatAt.fade };
    if (frame >= PULL) claude = placeClaude(cam, frame);
    screen = screenMatrix(cam, SCREEN_W, SCREEN_H);
    if (seatAt && shot === "side" && frame < T.s5) {
      // above the laptop, between his head and the screen
      const h = project(cam, [0.9, 1.36, -1.6]);
      bubble = { x: h[0], y: h[1], s: seatAt.s * 0.65 };
    }
    if (shot === "notes" || frame >= T.c2) {
      notes = NOTES.map((n) => ({
        n,
        m: planeMatrix(cam, 300, 300, noteCorner(n.c, n.rot, -NOTE / 2, NOTE / 2), noteCorner(n.c, n.rot, NOTE / 2, NOTE / 2), noteCorner(n.c, n.rot, -NOTE / 2, -NOTE / 2)),
      }));
    }
  }
  const talkC = speaking(frame, "claude") ? 0.5 + 0.5 * Math.abs(Math.sin(frame / 2.2)) : 0;
  const explain = shot === "insert" ? interpolate(frame, [EXPLAIN_FROM, EXPLAIN_TO], [0, 6.99], CLAMP) : -1;
  const ring = interpolate(frame, [T.free + 4, T.free + 22], [0, 1], CLAMP);
  const claudePoint = NOTES.some((n) => frame >= n.at - 2 && frame < n.at + 10);

  const manEl = man ? (
    <g key="man" transform={man.t} opacity={man.o}>
      <Stickman pose={man.pose} thumb={0} headFill="#1f2a3d" bendy eyes={blink(frame)} />
    </g>
  ) : null;
  const claudeEl = claude ? (
    <ClaudeBot
      key="claude"
      x={claude.x}
      y={claude.y}
      s={claude.s}
      talk={frame < LAND ? 0 : talkC}
      look={shot === "insert" ? 0 : -1}
      eyes={claudeBlink(frame)}
      wave={(frame >= T.hi && frame < T.hi + 26) || frame >= T.follow ? 1 : 0}
      point={claudePoint || frame < LAND ? 1 : 0}
    />
  ) : null;
  // Draw the nearer figure last.
  const figures = man && claude && claude.dist > man.dist ? [claudeEl, manEl] : [manEl, claudeEl];

  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      <Voices />
      <Soundtrack />
      <AbsoluteFill style={{ transform: `translate(${shake}px, ${shake * 0.5}px)` }}>
        {shot === "fside" ? <FlatSide frame={frame} from={from} next={next} pose={actPose(frame, FLAT_CONTACTS)} /> : null}
        {shot === "fscreen" || shot === "insert" || shot === "insertHead" || shot === "insertBar" ? <FlatScreen frame={frame} from={from} next={next} shot={shot} explain={explain} ring={shot === "insertHead" ? ring : 0} /> : null}
        {shot === "fface" ? <FlatFace frame={frame} from={from} next={next} /> : null}
        {cam ? <Room3D cam={cam} lamp={1} glow={1} /> : null}
        {cam ? (
          <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
            <defs>
              <clipPath id="screen-clip">
                <rect width={SCREEN_W} height={SCREEN_H} />
              </clipPath>
              <linearGradient id="scrim" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#080c14" stopOpacity={0.75} />
                <stop offset="1" stopColor="#080c14" stopOpacity={0} />
              </linearGradient>
            </defs>
            {screen ? (
              <g transform={screen}>
                <g clipPath="url(#screen-clip)">
                  <ChatScreen frame={frame} />
                </g>
              </g>
            ) : null}
            {notes.map(({ m, n }) => (
              <Note key={n.label} m={m} label={n.label} u={pop(frame, n.at, { damping: 11, stiffness: 220 })} color={n.color} />
            ))}
            {/* a soft scrim behind the captions; the 2D shots are dark up there already */}
            <rect x={-20} y={-20} width={1120} height={620} fill="url(#scrim)" />
            {figures}
            {bubble ? <ThoughtBubble x={bubble.x} y={bubble.y} s={bubble.s} u={pop(frame, T.head, { damping: 12, stiffness: 170 })} /> : null}
          </svg>
        ) : null}
      </AbsoluteFill>
      {/* Stickman lines in cream, Claude's in clay: the caption colour says who talks. */}
      {CAPTIONS.map((c, i) => (
        <Caption key={c.from} plain from={c.from} to={CAPTIONS[i + 1]?.from ?? END + 30} lines={c.lines} />
      ))}
    </AbsoluteFill>
  );
};

export const MistakesComposition = () => <Composition id="AiMistakes" component={MistakesVideo} durationInFrames={END} fps={FPS} width={1080} height={1920} />;