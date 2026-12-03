import { interpolate } from "remotion";
import { CLAMP } from "../Composition";
import { AMBER, CREAM, GREEN, RED, fontFamily } from "../theme";
import { CLAY } from "../mistakes/Sets";
import { BOARD, LAMP, LEVER, PANEL } from "./Studio3D";

// SVG for the night-desk sets: what must stay sharp (the monitor's chat app, cards, stamps, labels), in base-camera
// frame pixels; MadeUpVideo puts each group on the layerMatrix of the 3D surface it belongs to.
export const text = { fontFamily, fontWeight: 900 } as const;
export const INK = "#0a0e1c";
const PAPER = "#f3ead6";

const Label: React.FC<{ x: number; y: number; t: string; size?: number; color?: string; anchor?: "middle" | "start" | "end" }> = ({ x, y, t, size = 40, color = CREAM, anchor = "middle" }) => (
  <text x={x} y={y} textAnchor={anchor} fontSize={size} fill={color} {...text}>
    {t}
  </text>
);
const pops = (s: number, x: number, y: number) => `translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})`;

// The big red rubber stamp: `s` 0 hidden, lands from 1.8x to 1x as it goes 0 -> 1.
export const MadeUp: React.FC<{ x: number; y: number; s: number; w?: number; size?: number; angle?: number }> = ({ x, y, s, w = 440, size = 96, angle = -12 }) =>
  s > 0.001 ? (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${interpolate(s, [0, 1], [1.8, 1], CLAMP)})`} opacity={interpolate(s, [0, 0.35], [0, 1], CLAMP)}>
      <rect x={-w / 2} y={-size * 0.72} width={w} height={size * 1.32} rx={14} fill="rgba(239,106,86,0.12)" stroke={RED} strokeWidth={12} />
      <Label x={0} y={size * 0.36} t="MADE UP" size={size} color={RED} />
    </g>
  ) : null;

// --- the monitor's screen: a dark chat app, drawn in BOARD (frame pixels at BOARD_Z) -------------------------------
const APP = "#1f1d24";
const SIDE = "#18161c";
const BUBBLE = "#34303a";
const GREY = "#8d8796";
const MX = 410; // left edge of the message column
const MR = 1030; // right edge
// The app around every screen: top bar, sidebar, input box (with `typed` text and a caret when given).
export const AppFrame: React.FC<{ frame: number; typed?: string; children?: React.ReactNode }> = ({ frame, typed, children }) => (
  <g>
    <rect x={BOARD.x} y={BOARD.y} width={BOARD.w} height={BOARD.h} fill={APP} />
    <rect x={BOARD.x} y={BOARD.y} width={72} height={BOARD.h} fill={SIDE} />
    {[0, 1, 2, 3].map((k) => (
      <rect key={k} x={BOARD.x + 18} y={BOARD.y + 70 + k * 46} width={36} height={14} rx={7} fill="#2c2932" />
    ))}
    <rect x={BOARD.x + 22} y={BOARD.y + 18} width={28} height={28} rx={6} fill={CLAY} />
    <text x={MX} y={BOARD.y + 40} fontSize={24} fill={GREY} {...text}>
      New chat
    </text>
    <rect x={MX - 10} y={998} width={MR - MX + 10} height={56} rx={28} fill="#2a2730" stroke="#3a3642" strokeWidth={2} />
    <text x={MX + 18} y={1035} fontSize={typed ? 28 : 24} fill={typed ? CREAM : "#6f6977"} {...text}>
      {typed ?? "Reply to Claude..."}
      {typed !== undefined && Math.floor(frame / 8) % 2 === 0 ? "|" : ""}
    </text>
    <circle cx={MR - 24} cy={1026} r={18} fill={CLAY} />
    {children}
  </g>
);
const UserBubble: React.FC<{ y: number; t: string; s?: number; check?: number }> = ({ y, t, s = 1, check = 0 }) => {
  const w = 40 + t.length * 15.5;
  return s > 0.001 ? (
    <g opacity={Math.min(1, s)} transform={`translate(0 ${(1 - Math.min(1, s)) * 20})`}>
      <rect x={MR - w} y={y} width={w} height={60} rx={22} fill={check > 0 ? "#1d3a2a" : BUBBLE} stroke={check > 0 ? GREEN : "none"} strokeWidth={3} />
      <text x={MR - w / 2} y={y + 40} textAnchor="middle" fontSize={28} fill={CREAM} {...text}>
        {t}
      </text>
      {check > 0 ? (
        <g transform={pops(Math.min(check, 1.2), MR - w - 34, y + 30)}>
          <circle cx={MR - w - 34} cy={y + 30} r={24} fill={GREEN} />
          <path d={`M${MR - w - 46} ${y + 31} l9 9 l17 -19`} fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ) : null}
    </g>
  ) : null;
};
const Avatar: React.FC<{ y: number }> = ({ y }) => <rect x={MX} y={y} width={26} height={26} rx={5} fill={CLAY} />;

// Cold open: Claude answers, sure of itself; the MADE UP stamp lands on the answer.
export const ChatCold: React.FC<{ frame: number; stamp: number }> = ({ frame, stamp }) => (
  <AppFrame frame={frame}>
    <UserBubble y={660} t="What is the moon made of?" />
    <Avatar y={760} />
    <Label x={MX + 44} y={790} t="The moon is made" size={50} anchor="start" />
    <Label x={MX + 44} y={852} t="of cheese." size={50} anchor="start" />
    <Label x={MX + 44} y={906} t="I'm 100% sure." size={30} color={GREY} anchor="start" />
    <MadeUp x={850} y={930} s={stamp} w={380} size={76} angle={-10} />
  </AppFrame>
);

// Reason 1: the reply is written one word at a time, and the next word is always one of these. There is no blank
// option in the list. The bars are an illustration, not measured odds.
export const REEL = ["rock", "dust", "ice", "cheese", "gas"];
const BARS = [0.92, 0.7, 0.52, 0.44, 0.3];
export const NextWordUI: React.FC<{ frame: number; roll: number; landed: number }> = ({ frame, roll, landed }) => {
  const pick = landed > 0 ? 3 : Math.floor(roll) % REEL.length;
  return (
    <AppFrame frame={frame}>
      <Avatar y={666} />
      <text x={MX + 44} y={696} fontSize={42} fill={CREAM} {...text}>
        The moon is made of {landed > 0 ? <tspan fill={AMBER}>cheese</tspan> : Math.floor(frame / 8) % 2 === 0 ? "|" : ""}
      </text>
      <rect x={MX + 30} y={720} width={500} height={266} rx={16} fill="#27242e" stroke="#3a3642" strokeWidth={2} />
      <Label x={MX + 56} y={754} t="NEXT WORD" size={22} color={GREY} anchor="start" />
      {REEL.map((w, i) => {
        const y = 770 + i * 42;
        const on = i === pick;
        return (
          <g key={w}>
            {on ? <rect x={MX + 40} y={y} width={480} height={38} rx={10} fill={landed > 0 ? "rgba(244,185,66,0.22)" : "rgba(141,135,150,0.22)"} /> : null}
            <Label x={MX + 60} y={y + 29} t={w} size={28} color={on && landed > 0 ? AMBER : CREAM} anchor="start" />
            <rect x={MX + 230} y={y + 13} width={260 * BARS[i]} height={12} rx={6} fill={on ? (landed > 0 ? AMBER : CREAM) : "#4a4552"} />
          </g>
        );
      })}
    </AppFrame>
  );
};

// Reason 2: how answers are graded. A guess can score a point; "I don't know" always scores zero.
export const GradeUI: React.FC<{ frame: number; guess: number; idk: number; zero: number }> = ({ frame, guess, idk, zero }) => (
  <AppFrame frame={frame}>
    <Label x={MX} y={680} t="HOW ANSWERS ARE GRADED" size={30} color={GREY} anchor="start" />
    {[
      { x: MX, title: "A GUESS", v: guess > 0 ? "+1" : "?", c: guess > 0 ? GREEN : "#4a4552", s: guess, dim: 1 },
      { x: MX + 320, title: "\u201CI DON'T KNOW\u201D", v: zero > 0 ? "0" : "?", c: zero > 0 ? RED : "#4a4552", s: zero, dim: 0.45 + 0.55 * idk },
    ].map((k) => (
      <g key={k.title} opacity={k.dim}>
        <rect x={k.x} y={710} width={300} height={260} rx={18} fill="#27242e" stroke={k.s > 0 ? k.c : "#3a3642"} strokeWidth={4} />
        <Label x={k.x + 150} y={770} t={k.title} size={32} />
        <g transform={pops(k.s > 0 ? Math.min(k.s, 1.15) : 1, k.x + 150, 880)}>
          <Label x={k.x + 150} y={925} t={k.v} size={130} color={k.c} />
        </g>
      </g>
    ))}
  </AppFrame>
);

// Fix: the two instructions the viewer can give, each getting a green check.
export const FixChat: React.FC<{ frame: number; one: number; two: number }> = ({ frame, one, two }) => (
  <AppFrame frame={frame}>
    <UserBubble y={680} t={"It's OK to say \u201CI don't know\u201D."} s={one > 0 ? 1 : 0} check={one} />
    <UserBubble y={790} t="Show me your sources." s={two > 0 ? 1 : 0} check={two} />
    {one <= 0 ? <Label x={716} y={840} t="Two lines that help:" size={40} color={GREY} /> : null}
  </AppFrame>
);

// Outro: an empty chat, the same question being typed again (it loops into the opening).
export const OutroChat: React.FC<{ frame: number; typed: number }> = ({ frame, typed }) => {
  const q = "What is the moon made of?";
  return (
    <AppFrame frame={frame} typed={q.slice(0, Math.round(q.length * typed))}>
      <Label x={716} y={820} t="How can I help you tonight?" size={42} />
    </AppFrame>
  );
};

// Inside Claude: labels on the panel, the name card going into the reader, the ticket printing out under it.
export type Name = { name: string; note: string; good: boolean };
export const PanelArt: React.FC<{ lamp: number; lever: number }> = ({ lamp, lever }) => (
  <g>
    <Label x={LAMP[0]} y={LAMP[1] + 148} t={"“I DON'T KNOW”"} size={44} color={lamp > 0.5 ? "#ffb08a" : "#5f5878"} />
    <Label x={LEVER[0] - 110} y={LEVER[1] - 140} t="ON" size={44} color={lever > 0.5 ? AMBER : "#5f5878"} />
    <Label x={LEVER[0] - 110} y={LEVER[1] + 175} t="OFF" size={44} color={lever <= 0.5 ? AMBER : "#5f5878"} />
    <Label x={880} y={872} t="NAME" size={38} color={CREAM} />
    <Label x={880} y={1112} t="ANSWER" size={38} color={CREAM} />
    <Label x={560} y={PANEL.y - 40} t="INSIDE CLAUDE" size={44} color={CLAY} />
  </g>
);
// `slide` 0..1 brings the card down into the reader's slot (top 760); `print` 0..1 feeds the ticket out (from 1150).
export const NameCard: React.FC<{ who: Name; slide: number }> = ({ who, slide }) =>
  slide > 0.001 ? (
    <g>
      <clipPath id="above-slot">
        <rect x={700} y={0} width={360} height={772} />
      </clipPath>
      <g clipPath="url(#above-slot)">
        <g transform={`translate(0 ${interpolate(slide, [0, 1], [-260, 0], CLAMP)})`}>
        <rect x={770} y={600} width={220} height={190} rx={10} fill={PAPER} stroke={INK} strokeWidth={5} />
        <Label x={880} y={655} t={who.name.split(" ")[0]} size={40} color={INK} />
        <Label x={880} y={700} t={who.name.split(" ")[1] ?? ""} size={40} color={INK} />
        <Label x={880} y={748} t={who.note} size={26} color={who.good ? "#1f7a46" : "#b8442f"} />
        </g>
      </g>
    </g>
  ) : null;
export const Ticket: React.FC<{ lines: string[]; print: number; color: string }> = ({ lines, print, color }) => {
  if (print <= 0.001) return null;
  const H = 60 + lines.length * 58;
  return (
    <g>
      <clipPath id="below-printer">
        <rect x={700} y={1150} width={360} height={600} />
      </clipPath>
      <g clipPath="url(#below-printer)">
       <g transform={`translate(0 ${-H * (1 - Math.min(1, print))})`}>
        <rect x={770} y={1150} width={220} height={H} fill={PAPER} stroke={INK} strokeWidth={4} />
        {lines.map((l, i) => (
          <Label key={l} x={880} y={1150 + 64 + i * 58} t={l} size={34} color={i === 0 ? INK : color} />
        ))}
       </g>
      </g>
    </g>
  );
};

// The opening's big centred words (feed rule: big text in the middle in the first second). Not camera-mounted.
export const CenterTitle: React.FC<{ lines: { t: string; size: number; color?: string }[]; y: number; s?: number }> = ({ lines, y, s = 1 }) => {
  let at = y;
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <g transform={pops(s, 540, y + 60)}>
        {lines.map((l) => {
          at += l.size * 1.05;
          return (
            <text key={l.t} x={540} y={at} textAnchor="middle" fontSize={l.size} fill={l.color ?? CREAM} stroke={INK} strokeWidth={l.size * 0.14} paintOrder="stroke" strokeLinejoin="round" {...text}>
              {l.t}
            </text>
          );
        })}
      </g>
    </svg>
  );
};
