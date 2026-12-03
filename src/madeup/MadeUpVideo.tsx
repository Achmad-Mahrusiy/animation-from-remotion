import { AbsoluteFill, Audio, Composition, Easing, Freeze, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { CLAMP, Caption, cameraTransform, enter } from "../Composition";
import { Stickman, blendPoses, type Pose } from "../Stickman";
import { AMBER, FPS, GREEN, RED } from "../theme";
import { BASE, type V3, layerMatrix, standMatrix } from "../inside/Factory3D";
import { VOICE } from "./lines";
import { MOUTH } from "./mouth";
import { BOARD_Z, PANEL_Z, Stage } from "./Studio3D";
import { CenterTitle, ChatCold, FixChat, GradeUI, INK, MadeUp, NameCard, NextWordUI, OutroChat, PanelArt, REEL, Ticket } from "./Sets";

// "Why Claude makes things up", at a desk at night: the stickman explains, Claude (3D, on the desk) answers on the
// monitor. Every cue comes from the measured take in lines.ts; hits sit
// on measured word gaps (seconds written next to them). Feed rules: the busiest moment (the sure answer on screen, MADE UP
// stamp, shake) and big centred words are on screen at frame 0; the whole video is under 35 s.
const at = (second: number) => Math.round(second * FPS);
const L = VOICE.lines;
const cue = (line: keyof typeof L, share = 0) => at(L[line][0] + L[line][1] * share);
const END = at(VOICE.seconds + 0.25);
const T = {
  stamp: 4,
  know: cue("know"),
  three3: at(3.16), // gap 3.04-3.16: "know the | three reasons"
  one: cue("one"),
  guess: at(7.23), // gap 7.14-7.23, before "guess"
  land: at(8.29), // gap 8.22-8.29, the end of "word"
  two: cue("two"),
  quiz: at(10.45), // gap 10.39-10.45: "like a | quiz"
  score: cue("score"),
  plus: at(12.03), // gap 11.98-12.03: "guesses can | score"
  idk: cue("idk"),
  zero: cue("zero", 0.5),
  three: cue("three"),
  inside: cue("inside"),
  default: cue("default"),
  on: at(17.95), // gap 17.87-17.95: "I don't know | is on by default"
  name: cue("name"),
  off: at(20.36), // gap 20.25-20.36: "a name it knows | turns it off"
  knows: cue("knows"),
  nothing: cue("nothing"),
  flips: cue("flips"),
  flip: at(24.05), // "the switch | flips anyway" (inferred inside the phrase, no gap)
  invents: cue("invents"),
  rest: at(25.88), // gap 25.82-25.88: "and it invents | the rest"
  fix: cue("fix"),
  let: cue("let"),
  idkCard: at(28.4), // gap 28.29-28.40: "let it say | I don't know"
  sources: at(30.0), // gap 29.81-29.94 then "for sources"
  follow: cue("follow"),
  because: at(32.27), // gap 32.18-32.27, before "because"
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
const POINT_UP = stand({ head: [210, 1028], sh: [198, 1128], eR: [290, 1120], hR: [372, 1010], smile: 0.8 });
const PROUD = stand({ eL: [110, 1240], hL: [160, 1345], eR: [272, 1240], hR: [222, 1345], smile: 1.2 });
const SHOCK = stand({ eL: [90, 1180], hL: [60, 1090], eR: [290, 1180], hR: [320, 1090], smile: -1 });
const CHEER = stand({ look: 0, head: [192, 1030], eL: [100, 1040], hL: [70, 910], eR: [300, 1040], hR: [330, 910], smile: 1.6 });
const FACEPALM = stand({ head: [200, 1050], eR: [292, 1170], hR: [228, 1060], eL: [130, 1240], hL: [120, 1340], smile: -0.8 });
const WAVE = stand({ look: 0, eL: [90, 1050], hL: [60, 920], smile: 1.2 });

type Scene = "cold" | "reel" | "score" | "switch" | "invent" | "fix" | "outro";
const CUTS: [number, Scene][] = [
  [0, "cold"],
  [T.one - 2, "reel"],
  [T.two - 2, "score"],
  [T.three - 2, "switch"],
  [T.knows - 2, "invent"],
  [T.fix - 2, "fix"],
  [T.follow - 2, "outro"],
];
const sceneAt = (frame: number): Scene => CUTS.reduce<Scene>((scene, [from, next]) => (frame >= from ? next : scene), "cold");
// Where the host stands (shift from x=190). He stays left; the board, the podium and the panel fill the right.
const TX: Record<Scene, number> = { cold: -10, reel: -10, score: -10, switch: -20, invent: -20, fix: -10, outro: -10 };
// Head fill: the navy of the studio wall, the dark clay of the room inside Claude.
const HEAD: Record<"room" | "inside", string> = { room: "#1b1834", inside: "#1d1830" };

const B = BASE;
const SHOTS: Record<Scene, [V3, V3]> = {
  cold: [[0.18, 2.12, 7.1], [0.05, B[1], 6.6]],
  reel: [[0.05, 2.08, 6.45], [0.08, 2.1, 6.2]],
  score: [[-0.22, B[1], 6.95], B],
  switch: [[0, 2.1, 7.0], B],
  invent: [[0.08, 2.05, 6.4], [0.06, 2.0, 6.1]],
  fix: [[0.22, B[1], 6.9], B],
  outro: [[0, B[1], 6.6], [0.22, 2.15, 7.3]],
};
const camAt = (frame: number): V3 => {
  const i = CUTS.reduce((k, [from], j) => (frame >= from ? j : k), 0);
  const [start, scene] = CUTS[i];
  const end = CUTS[i + 1]?.[0] ?? END;
  const u = interpolate(frame, [start, end], [0, 1], { ...CLAMP, easing: Easing.inOut(Easing.quad) });
  const [a, b] = SHOTS[scene];
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
};
const toCss = (t: string) => t.replace(/translate\(([^ )]+) ([^ )]+)\)/g, "translate($1px, $2px)");

const POSES = [
  { at: 0, pose: SHOCK },
  { at: T.know, pose: POINT },
  { at: T.one - 2, pose: POINT },
  { at: T.guess, pose: THINK },
  { at: T.land - 2, pose: SHRUG },
  { at: T.two - 2, pose: POINT },
  { at: T.plus - 2, pose: CHEER },
  { at: T.idk, pose: THINK },
  { at: T.zero - 2, pose: SHRUG },
  { at: T.three - 2, pose: POINT_UP },
  { at: T.name, pose: POINT },
  { at: T.off - 1, pose: CHEER },
  { at: T.off + 22, pose: PROUD },
  { at: T.knows - 2, pose: THINK },
  { at: T.nothing, pose: SHRUG },
  { at: T.flip - 3, pose: SHOCK },
  { at: T.invents + 4, pose: POINT },
  { at: T.rest, pose: FACEPALM },
  { at: T.fix - 2, pose: PROUD },
  { at: T.idkCard - 3, pose: POINT },
  { at: T.sources - 3, pose: CHEER },
  { at: T.follow - 2, pose: WAVE },
  { at: T.because, pose: IDLE },
];

const LOOSE = { damping: 9, stiffness: 120, mass: 0.8 };
// Talk beats: where the voice jumps from quiet to loud, he nods and his hands give a small push.
const ONSETS: number[] = [];
for (let f = 6; f < MOUTH.length; f++) {
  if (MOUTH[f] === "3" && Math.min(...[1, 2, 3, 4, 5].map((k) => Number(MOUTH[f - k]))) <= 1 && (ONSETS.length === 0 || f - ONSETS[ONSETS.length - 1] > 8)) ONSETS.push(f);
}
const beatAt = (frame: number) => ONSETS.reduce((m, o) => (frame >= o && frame < o + 12 ? Math.max(m, Math.sin((Math.PI * (frame - o)) / 12) * (1 - (frame - o) / 14)) : m), 0);

const animatePose = (frame: number): Pose => {
  const body = blendPoses(frame, POSES, LOOSE);
  const mid = blendPoses(frame - 1.5, POSES, LOOSE);
  const tip = blendPoses(frame - 3.5, POSES, LOOSE);
  const breathe = Math.sin(frame / 14) * 4;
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
  if (frame >= T.follow + 4 && frame < T.because) p.hL = [p.hL[0] + Math.sin(frame / 2.6) * 28, p.hL[1]];
  return p;
};
const blink = (frame: number) => {
  const p = (frame + 17) % 87;
  return p < 2 ? 0.4 : p < 5 ? 0 : p < 7 ? 0.5 : 1;
};
// Mouth opening from the take's loudness (0-3 per 30 fps frame, mouth.ts), blended between frames at 60 fps.
const mouthAt = (frame: number) => {
  const k = Math.floor(frame);
  const u = frame - k;
  return (Number(MOUTH[k] ?? 0) * (1 - u) + Number(MOUTH[k + 1] ?? 0) * u) / 3;
};
const pop = (frame: number, from: number, cfg?: { damping: number; stiffness: number }) => (frame >= from ? enter(frame - from, cfg) : 0);
const ramp = (frame: number, a: number, b: number) => interpolate(frame, [a, b], [0, 1], CLAMP);
// A short hop of Claude's body (his `talk` bounce), decaying over 10 frames.
const bump = (frame: number, f: number) => (frame >= f && frame < f + 10 ? Math.sin((Math.PI * (frame - f)) / 10) : 0);

// Rendered at 60 fps for smoother motion (owner, 2026-12-03). The timeline stays in 30 fps frames (every cue, spring
// and pose here): the picture is frozen at the in-between time frame / 2, so each spring and move is drawn twice as
// often. Sound sits outside the freeze, on the real 60 fps clock.
const R = 2;
const PUNCHES = CUTS.map(([from]) => from);
// Three hits: the opening stamp, the switch flipping for the half-known name, the MADE UP stamp on the ticket.
const SHAKES = [T.stamp, T.flip, T.rest];
const header = (n: number, name: string, atFrame: number) => ({
  text: `${n} ${name}`,
  at: atFrame,
  size: name.length > 14 ? 76 : 96,
  boxes: { [`${n}`]: AMBER },
});
const KNOWN = { name: "ALBERT EINSTEIN", note: "KNOWN NAME", good: true };
const HALF = { name: "MAYA VOSS", note: "FACTS: NONE", good: false };

// Few and varied; one sound on each shake. Nothing on "because...", so the line runs into the hook on replay.
// Sound cues are written in the timeline's 30 fps frames; Cue places them on the 60 fps composition.
const Cue: React.FC<{ name: string; from: number; volume?: number }> = ({ name, from, volume = 0.5 }) => (
  <Sequence from={Math.round(from * R)} layout="none">
    <Audio src={staticFile(`sfx/${name}.wav`)} volume={volume} />
  </Sequence>
);
const Soundtrack: React.FC = () => (
  <>
    <Audio src={staticFile(VOICE.file)} volume={VOICE_VOLUME} />
    <Audio src={staticFile("sfx/bgm-madeup.wav")} volume={(f) => interpolate(f / R, [0, 8, END - 20, END], [0.6, 1, 1, 0.45], CLAMP) * BED_VOLUME} />
    <Cue name="ding" from={0} volume={0.28} />
    <Cue name="stamp" from={T.stamp - 1} volume={0.5} />
    <Cue name="impact" from={T.stamp} volume={0.3} />
    <Cue name="pop" from={T.three3} volume={0.3} />
    <Cue name="sweep" from={T.one - 2} volume={0.24} />
    <Cue name="ding" from={T.land} volume={0.32} />
    <Cue name="click" from={T.quiz} volume={0.3} />
    <Cue name="chime" from={T.plus} volume={0.3} />
    <Cue name="womp" from={T.zero} volume={0.32} />
    <Cue name="whoosh" from={T.three - 4} volume={0.24} />
    <Cue name="beep" from={T.on} volume={0.2} />
    <Cue name="paper" from={T.name} volume={0.3} />
    <Cue name="thud1" from={T.off} volume={0.4} />
    <Cue name="check" from={T.off + 12} volume={0.32} />
    <Cue name="paper" from={T.knows} volume={0.28} />
    <Cue name="thud2" from={T.flip} volume={0.42} />
    <Cue name="impact" from={T.flip} volume={0.26} />
    {[0, 1, 2, 3].map((k) => (
      <Cue key={`k${k}`} name={`key${k}`} from={T.invents + 4 + k * 5} volume={0.2} />
    ))}
    <Cue name="stamp" from={T.rest - 1} volume={0.48} />
    <Cue name="impact" from={T.rest} volume={0.28} />
    <Cue name="check" from={T.idkCard} volume={0.34} />
    <Cue name="sparkle" from={T.sources} volume={0.26} />
    <Cue name="whoosh" from={T.follow - 4} volume={0.22} />
  </>
);
// Speech measures -23.2 dB RMS (peak -3.6 dB), the same as grill-me's take, which plays at 1.2. The bed measures
// -17.8 dB; 0.115 puts it about 15 dB under the voice.
const VOICE_VOLUME = 1.2;
const BED_VOLUME = 0.115;

export const MadeUpVideo: React.FC<{ bare?: boolean }> = ({ bare = false }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      {bare ? null : <Soundtrack />}
      <Freeze frame={frame / R}>
        <MadeUpPicture bare={bare} />
      </Freeze>
    </AbsoluteFill>
  );
};

const MadeUpPicture: React.FC<{ bare: boolean }> = ({ bare }) => {
  const frame = useCurrentFrame();
  const scene = sceneAt(frame);
  const world = scene === "switch" || scene === "invent" ? "inside" : "room";
  const pose = animatePose(frame);
  const cam = camAt(frame);

  // Cold open: Claude's sure answer is on the screen at frame 0, his arms up; the stamp lands on frame 4.
  const stamp = scene === "cold" ? interpolate(frame, [-2, T.stamp], [0, 1], CLAMP) : 0;
  // The monitor's glow flashes on each hit, in the hit's colour: red for made up, green for a
  // point or a good rule, amber for the reel landing. The outro keeps them chasing.
  const HITS: [number, string][] = [[0, "#ff4a3a"], [T.land, "#ffb347"], [T.plus, "#3dff9a"], [T.zero, "#ff4a3a"], [T.idkCard, "#3dff9a"], [T.sources, "#3dff9a"]];
  const pulse = (f: number) => (f === 0 ? interpolate(frame, [0, T.stamp, 18], [0.8, 1, 0], CLAMP) : interpolate(frame, [f - 1, f + 1, f + 16], [0, 1, 0], CLAMP));
  const hit = HITS.reduce((best, h) => (pulse(h[0]) > pulse(best[0]) ? h : best), HITS[0]);
  const burst = world !== "room" || scene === "outro" ? 0 : pulse(hit[0]);
  const glow = burst > 0.05 ? hit[1] : "#8a9cff";
  // Reason 1: the reel spins from the cut and slows onto CHEESE (index 5) two turns later.
  const roll = interpolate(frame, [T.one - 2, T.land], [0, 3 + REEL.length * 3], { ...CLAMP, easing: Easing.out(Easing.cubic) });
  // Inside Claude: the lever is up (I DON'T KNOW on) until a name flips it; the second scene starts up again.
  const flipAt = scene === "invent" ? T.flip : T.off;
  const lever = interpolate(1 - pop(frame, flipAt, { damping: 9, stiffness: 240 }), [-0.3, 1], [-0.15, 1]);
  const lamp = frame >= flipAt ? (frame < flipAt + 4 && frame % 2 ? 0.6 : 0) : 1;
  const card = scene === "switch" ? pop(frame, T.name, { damping: 14, stiffness: 140 }) : pop(frame, T.knows, { damping: 14, stiffness: 140 });
  const print = scene === "switch" ? ramp(frame, T.off + 4, T.off + 14) : ramp(frame, T.invents + 4, T.invents + 24);
  const talkRaw = Math.max(bump(frame, 6), bump(frame, T.land), bump(frame, T.plus), bump(frame, T.zero), bump(frame, T.idkCard), bump(frame, T.sources), scene === "outro" ? Math.abs(Math.sin(frame / 5)) * 0.5 : 0);
  // Claude on the desk: arms up and proud while the made-up answer stands, then they drop as the stamp lands; he turns
  // a little toward the host after the opening; waves in the outro.
  const proud = scene === "cold" ? interpolate(frame, [0, T.stamp + 4, T.stamp + 14], [1, 1, 0.1], CLAMP) : 0;
  const claude = {
    hop: talkRaw * 0.05,
    squash: talkRaw * 0.6,
    armL: Math.max(proud, scene === "fix" ? pop(frame, T.sources, { damping: 10, stiffness: 160 }) * 0.8 : 0),
    armR: Math.max(proud, scene === "outro" ? 0.55 + 0.35 * Math.sin(frame / 3) : 0),
    look: scene === "cold" ? 0 : -1,
    eyes: frame >= T.stamp && frame < T.stamp + 10 ? 1.4 : blink(frame + 30),
    turn: scene === "cold" ? 0 : -0.28,
  };

  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: "0 0", transform: toCss(cameraTransform(frame, PUNCHES, SHAKES, END)) }}>
        <Stage cam={cam} frame={frame} world={world} glow={glow} burst={burst} claude={claude} lever={lever} lamp={lamp} />
        <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          {world === "room" ? (
            <g transform={layerMatrix(cam, BOARD_Z)}>
              {scene === "cold" ? <ChatCold frame={frame} stamp={stamp} /> : null}
              {scene === "reel" ? <NextWordUI frame={frame} roll={roll} landed={frame >= T.land ? 1 : 0} /> : null}
              {scene === "score" ? <GradeUI frame={frame} guess={pop(frame, T.plus, { damping: 10, stiffness: 220 })} idk={ramp(frame, T.idk, T.idk + 6)} zero={pop(frame, T.zero, { damping: 10, stiffness: 220 })} /> : null}
              {scene === "fix" ? <FixChat frame={frame} one={pop(frame, T.idkCard, { damping: 11, stiffness: 220 })} two={pop(frame, T.sources, { damping: 11, stiffness: 220 })} /> : null}
              {scene === "outro" ? <OutroChat frame={frame} typed={ramp(frame, T.follow + 10, T.because + 20)} /> : null}
            </g>
          ) : (
            <g transform={layerMatrix(cam, PANEL_Z)}>
              <PanelArt lamp={lamp} lever={lever} />
              <NameCard who={scene === "switch" ? KNOWN : HALF} slide={card} />
              {scene === "switch" ? (
                <Ticket lines={["EINSTEIN:", "PHYSICIST"]} print={print} color="#1f7a46" />
              ) : (
                <Ticket lines={["MAYA VOSS:", "WON 3", "NOBEL", "PRIZES"]} print={print} color={INK} />
              )}
              {scene === "invent" ? <MadeUp x={895} y={1482} s={interpolate(frame, [T.rest - 4, T.rest], [0, 1], CLAMP)} w={300} size={62} angle={-14} /> : null}
            </g>
          )}

          <g transform={standMatrix(cam, 0)}>
            <g transform={`translate(${TX[scene]} 0)`}>
              <ellipse cx={190} cy={1652} rx={115} ry={16} fill="#000000" opacity={0.38} />
              <Stickman pose={pose} thumb={0} headFill={HEAD[world]} bendy eyes={blink(frame)} mouth={mouthAt(frame)} />
            </g>
          </g>
        </svg>
      </div>

      {/* The LED wall is bright: a dark fade at the top keeps the captions readable over it. */}
      {world === "room" && !bare ? <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 700, background: "linear-gradient(rgba(8,7,20,0.6), rgba(8,7,20,0.3) 60%, rgba(8,7,20,0))" }} /> : null}
      {bare ? null : (
        <>
          {scene === "cold" && frame < T.know ? <CenterTitle y={250} lines={[{ t: "IT SOUNDED", size: 124 }, { t: "SO SURE.", size: 150, color: AMBER }]} /> : null}
          {scene === "cold" && frame >= T.know ? (
            <CenterTitle y={250} s={interpolate(pop(frame, T.know, { damping: 11, stiffness: 220 }), [0, 1], [0.6, 1])} lines={[{ t: "3 REASONS", size: 150, color: AMBER }, { t: "IT MAKES THINGS UP", size: 84 }]} />
          ) : null}
          <Caption plain from={T.one - 2} to={T.two - 2} lines={[header(1, "IT MUST GUESS", T.one - 2), { text: "THERE'S ALWAYS A NEXT WORD", at: T.guess, size: 60 }]} />
          <Caption
            plain
            from={T.two - 2}
            to={T.three - 2}
            lines={[header(2, "GRADED LIKE A QUIZ", T.two - 2), { text: "A GUESS CAN SCORE", at: T.plus, size: 66, boxes: { SCORE: GREEN } }, { text: "“I DON'T KNOW” = 0", at: T.zero - 6, size: 66, boxes: { "0": RED } }]}
          />
          <Caption
            plain
            from={T.three - 2}
            to={T.knows - 2}
            lines={[header(3, "THE SWITCH", T.three - 2), { text: "“I DON'T KNOW”: ON", at: T.on, size: 64 }, { text: "A KNOWN NAME TURNS IT OFF", at: T.name, size: 56, color: AMBER }]}
          />
          <Caption
            plain
            from={T.knows - 2}
            to={T.fix - 2}
            lines={[{ text: "KNOWS THE NAME.", at: T.knows - 2, size: 80 }, { text: "NOTHING ELSE.", at: T.nothing, size: 80, color: AMBER }, { text: "IT INVENTS THE REST", at: T.invents, size: 70, boxes: { INVENTS: RED } }]}
          />
          <Caption
            plain
            from={T.fix - 2}
            to={T.follow - 2}
            lines={[{ text: "THE FIX", at: T.fix - 2, size: 110, color: GREEN }, { text: "ALLOW “I DON'T KNOW”", at: T.idkCard, size: 64 }, { text: "ASK FOR SOURCES", at: T.sources, size: 64, color: AMBER }]}
          />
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

export const MadeUpComposition = () => <Composition id="ClaudeMadeUp" component={MadeUpVideo} durationInFrames={END * R} fps={FPS * R} width={1080} height={1920} />;
