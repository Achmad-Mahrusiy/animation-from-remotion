import { interpolate } from "remotion";
import { CLAMP } from "../Composition";
import { AMBER, fontFamily } from "../theme";
import { MESSAGES, TYPING, type Msg } from "./story";

// Design read: an everyday-chatbot explainer short, told as a skit in one bedroom at night.
// Dials ENERGY 3 / RHYTHM 4 (a cut on nearly every line) / MOTION 3 (motivated camera moves, no idle loops).
// Palette: navy night walls, warm wood, cream stickman and captions. The laptop screen is the light source.
// Clay belongs to Claude only. Amber is the one accent: key caption words and the "Free plan" ring.
// The opening is drawn flat (2D); when Claude arrives the same room is shown in 3D.
export const text = { fontFamily, fontWeight: 900 } as const;
const ui = { fontFamily, fontWeight: 700 } as const;
export const INK = "#0d1420";
export const CLAY = "#e58a63";
export const NIGHT = "#26344d";
const NIGHT_DARK = "#1c2740";
const WOOD = "#8a6243";
const WOOD_DARK = "#5a3f2b";
const ALU = "#b9c0ca";
const ALU_DARK = "#7d8692";
const PAPER = "#f4f1ea";

// --- the chat app ----------------------------------------------------------------------------------------
// Drawn on the laptop's 1600x1000 screen. The message column is x 650-1250; the 2D close-up and the 3D inserts
// frame that column.
export const SCREEN_W = 1600;
export const SCREEN_H = 1000;
export const COLUMN_X = 950;
const COL_L = 650;
const COL_R = 1250;
const FONT = 27;
const LINE = 40;
// Text width, measured with the loaded font in the render browser (for wrapping, bubbles and the word picker).
const measure = typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
const tw = (s: string, size = FONT) => {
  if (!measure) return s.length * size * 0.56;
  measure.font = `700 ${size}px ${fontFamily}`;
  // shortcut: the SVG text renders about 10% wider than the canvas measures it; measure inside the SVG if this drifts.
  return measure.measureText(s).width * 1.1;
};

const wrap = (s: string, width: number) => {
  const lines: string[] = [];
  let cur = "";
  for (const w of s.split(" ")) {
    if (tw((cur + " " + w).trim()) > width) {
      lines.push(cur);
      cur = w;
    } else cur = (cur + " " + w).trim();
  }
  if (cur) lines.push(cur);
  return lines;
};
const AI_W = COL_R - COL_L - 44;
const ME_W = 420;
const heightOf = (m: Msg) => (m.who === "me" ? wrap(m.text, ME_W - 40).length * LINE + 30 : wrap(m.text, AI_W).length * LINE + 10) + 34;

// How much of a streaming reply is on screen at `frame`: whole words, one at a time.
const shownWords = (m: Msg, frame: number) => {
  const words = m.text.split(" ");
  if (m.who === "me") return words.length;
  return Math.floor(interpolate(frame, [m.at, m.done], [0, words.length], CLAMP));
};

// "Next word" picker shown over the third reply while Claude explains: each word is one pick among a few.
const EXPLAIN_WORDS = ["thank", "you", "for", "being", "such", "a", "wonderful"];
const PICKS: Record<string, string[]> = {
  thank: ["thank", "please", "I"],
  you: ["you", "goodness", "u"],
  for: ["for", "so", "again"],
  being: ["being", "the", "your"],
  such: ["such", "a", "so"],
  a: ["a", "the", "my"],
  wonderful: ["wonderful", "great", "kind"],
};

export const ChatScreen: React.FC<{ frame: number; explain?: number; ring?: number }> = ({ frame, explain = -1, ring = 0 }) => {
  const visible = MESSAGES.filter((m) => frame >= m.at);
  // Messages slide up as new ones arrive; each new message eases its height in over 6 frames.
  const grow = (m: Msg) => interpolate(frame, [m.at, m.at + 6], [0, 1], CLAMP);
  const total = visible.reduce((h, m) => h + heightOf(m) * grow(m), 0);
  const scroll = Math.max(0, total - 740);
  const typing = TYPING.find((t) => frame >= t.from && !MESSAGES.some((m) => m.who === "me" && m.text === t.text && frame >= m.at));
  const typed = typing ? typing.text.slice(0, Math.round(interpolate(frame, [typing.from, typing.to], [0, typing.text.length], CLAMP))) : "";
  let y = 110 - scroll;
  return (
    <g>
      <rect width={SCREEN_W} height={SCREEN_H} fill={PAPER} />
      {/* sidebar: past chats as grey bars, no invented titles */}
      <rect width={300} height={SCREEN_H} fill="#e7e2d8" />
      <rect x={30} y={36} width={240} height={46} rx={12} fill="#d9d3c7" />
      <text x={56} y={67} fontSize={22} fill="#4a5260" {...ui}>
        + New chat
      </text>
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={36} y={130 + i * 52} width={150 + ((i * 47) % 70)} height={14} rx={7} fill="#d2ccc0" />
      ))}
      <rect x={300} y={79} width={SCREEN_W - 300} height={2} fill="#e2ddd2" />
      <text x={340} y={52} fontSize={28} fill="#2b3442" {...ui}>
        chatbot
      </text>
      <g transform="translate(1380 40)">
        <rect x={-70} y={-22} width={140} height={44} rx={22} fill="#e2ddd2" />
        <text x={0} y={9} textAnchor="middle" fontSize={22} fill="#4a5260" {...ui}>
          Free plan
        </text>
        {ring > 0 ? (
          <ellipse cx={0} cy={0} rx={96} ry={40} fill="none" stroke={AMBER} strokeWidth={7} strokeDasharray={430} strokeDashoffset={430 * (1 - Math.min(ring, 1))} transform="rotate(-6)" />
        ) : null}
      </g>
      <defs>
        <clipPath id="chat-area">
          <rect x={300} y={84} width={SCREEN_W - 300} height={780} />
        </clipPath>
      </defs>
      <g clipPath="url(#chat-area)">
        {visible.map((m, i) => {
          const top = y;
          y += heightOf(m) * grow(m);
          // While the third reply is being explained, everything else steps back.
          const fade = grow(m) * (explain >= 0 && i !== 5 ? 0.18 : 1);
          if (m.who === "me") {
            const lines = wrap(m.text, ME_W - 40);
            const w = Math.min(ME_W, Math.max(...lines.map((l) => tw(l))) + 44);
            return (
              <g key={i} opacity={fade} transform={`translate(0 ${(1 - fade) * 20})`}>
                <rect x={COL_R - w} y={top} width={w} height={lines.length * LINE + 30} rx={24} fill="#2b3442" />
                {lines.map((l, j) => (
                  <text key={j} x={COL_R - w + 22} y={top + 44 + j * LINE} fontSize={FONT} fill={PAPER} {...ui}>
                    {l}
                  </text>
                ))}
              </g>
            );
          }
          const all = m.text.split(" ").length;
          const n = shownWords(m, frame);
          const lines = wrap(m.text, AI_W);
          const explaining = explain >= 0 && i === 5;
          let left = n;
          return (
            <g key={i} opacity={explain >= 0 && i !== 5 ? 0.18 : 1}>
              <rect x={COL_L} y={top + 6} width={30} height={30} rx={8} fill="#9aa3ae" />
              {lines.map((l, j) => {
                const words = l.split(" ");
                const shown = words.slice(0, Math.max(0, left));
                const lastLine = left > 0 && left <= words.length;
                left -= words.length;
                const step = Math.floor(explain);
                // While Claude explains, the first line lights up one pick at a time and the rest waits, dimmed.
                const state = (w: string, k: number) => {
                  if (!explaining) return "plain";
                  const pick = j === 0 ? EXPLAIN_WORDS.indexOf(w.replace(/[^a-zA-Z]/g, "").toLowerCase()) : -1;
                  if (j === 0 && k < 2) return "plain";
                  if (pick >= 0 && pick === step) return "active";
                  if (pick >= 0 && pick < step) return "plain";
                  return "dim";
                };
                const activeK = shown.findIndex((w, k) => state(w, k) === "active");
                const activeX = COL_L + 44 + tw(shown.slice(0, Math.max(0, activeK)).join(" ") + (activeK > 0 ? " " : ""));
                const activeWord = activeK >= 0 ? shown[activeK].replace(/[^a-zA-Z]/g, "").toLowerCase() : "";
                return (
                  <g key={j}>
                    {activeK >= 0 ? <rect x={activeX - 6} y={top + 6 + j * LINE} width={tw(shown[activeK]) + 12} height={LINE - 2} rx={6} fill="#f4d9c8" /> : null}
                    <text x={COL_L + 44} y={top + 34 + j * LINE} fontSize={FONT} fill="#1f2733" {...ui}>
                      {shown.map((w, k) => (
                        <tspan key={k} opacity={state(w, k) === "dim" ? 0.16 : 1}>
                          {(k ? " " : "") + w}
                        </tspan>
                      ))}
                    </text>
                    {activeK >= 0
                      ? PICKS[activeWord].map((alt, a) => (
                          <g key={alt} transform={`translate(${activeX} ${top + j * LINE - 26 - a * 46})`}>
                            <rect x={-8} y={-30} width={tw(alt, 24) + 26} height={40} rx={8} fill={a === 0 ? "#2b3442" : "#ffffff"} stroke="#cfc8ba" strokeWidth={a === 0 ? 0 : 2} />
                            <text x={5} y={0} fontSize={24} fill={a === 0 ? PAPER : "#7d8692"} {...ui}>
                              {alt}
                            </text>
                          </g>
                        ))
                      : null}
                    {lastLine && n < all ? <rect x={COL_L + 50 + tw(shown.join(" "))} y={top + 12 + j * LINE} width={14} height={28} fill="#1f2733" /> : null}
                  </g>
                );
              })}
            </g>
          );
        })}
      </g>
      {/* prompt bar */}
      <rect x={600} y={878} width={700} height={78} rx={39} fill="#ffffff" stroke="#d6d0c4" strokeWidth={3} />
      {typing ? (
        <text x={636} y={927} fontSize={24} fill="#1f2733" {...ui}>
          {typed.length > 46 ? "…" + typed.slice(-45) : typed}
          {Math.floor(frame / 5) % 2 ? "|" : ""}
        </text>
      ) : (
        <text x={636} y={927} fontSize={24} fill="#a3a9b2" {...ui}>
          Message chatbot
        </text>
      )}
      <circle cx={1258} cy={917} r={24} fill={typing ? "#2b3442" : "#d6d0c4"} />
      <path d="M1258 929 V905 M1248 915 L1258 905 L1268 915" stroke={PAPER} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
};

// --- the flat (2D) sets -----------------------------------------------------------------------------------
// Side view of his desk, drawn in the same coordinates as the seated stickman (hip 195,1375; hands on the keys
// near 405,1286). Flat fills, no shading: the 2D half of the video.
export const FLAT_KEYS: [number, number] = [405, 1286];
export const FlatDesk: React.FC<{ glow: number }> = ({ glow }) => (
  <g>
    <rect x={-400} y={-400} width={2000} height={2800} fill={NIGHT} />
    {/* window with the night city, clay curtains */}
    <rect x={620} y={640} width={380} height={400} fill="#3a4a64" />
    <rect x={640} y={660} width={340} height={360} fill="#0e1a33" />
    <circle cx={900} cy={730} r={26} fill="#f3ead8" />
    {[
      [650, 120],
      [720, 190],
      [800, 90],
      [870, 160],
      [930, 120],
    ].map(([x, h]) => (
      <rect key={x} x={x} y={1020 - h} width={66} height={h} fill="#0a1222" />
    ))}
    {[662, 690, 740, 760, 820, 890, 950].map((x, i) => (
      <rect key={x} x={x} y={900 + ((i * 37) % 90)} width={10} height={12} fill="#f2c230" />
    ))}
    <rect x={808} y={660} width={6} height={360} fill="#3a4a64" />
    <rect x={590} y={620} width={70} height={460} fill="#b8664a" />
    <rect x={960} y={620} width={70} height={460} fill="#b8664a" />
    {/* floor */}
    <rect x={-400} y={1650} width={2000} height={800} fill="#3b2a1e" />
    <rect x={-400} y={1646} width={2000} height={10} fill={WOOD_DARK} />
    {/* stool */}
    <rect x={110} y={1396} width={190} height={22} rx={6} fill="#2a3140" />
    <rect x={194} y={1418} width={22} height={232} fill="#1b2230" />
    <rect x={140} y={1636} width={130} height={14} rx={6} fill="#1b2230" />
    {/* desk */}
    <rect x={330} y={1298} width={900} height={30} fill={WOOD} />
    <rect x={360} y={1328} width={26} height={322} fill={WOOD_DARK} />
    <rect x={1100} y={1328} width={26} height={322} fill={WOOD_DARK} />
    {/* lamp and mug */}
    <rect x={860} y={1286} width={90} height={12} rx={4} fill="#1b2230" />
    <path d="M905 1288 L880 1150 L950 1080" stroke="#1b2230" strokeWidth={12} fill="none" strokeLinecap="round" />
    <path d="M915 1052 L1000 1052 L985 1110 L930 1110 Z" fill="#f2c230" transform="rotate(25 957 1080)" />
    <rect x={770} y={1240} width={48} height={58} rx={6} fill="#a8553a" />
    {/* laptop: base on the desk, lid hinged at the back edge, screen facing him */}
    <rect x={350} y={1286} width={290} height={12} rx={4} fill={ALU} />
    <path d="M636 1290 L690 1010" stroke={ALU_DARK} strokeWidth={18} strokeLinecap="round" />
    {/* the lit screen edge faces him */}
    <path d="M626 1290 L680 1010" stroke="#dfe6f0" strokeWidth={6} strokeLinecap="round" opacity={0.5 + 0.5 * glow} />
  </g>
);

// Front view from the laptop's camera: his face lit by the screen. The desk edge hides his legs.
export const FlatFaceBack: React.FC<{ glow: number }> = ({ glow }) => (
  <g>
    <rect x={-400} y={-400} width={2000} height={2800} fill={NIGHT} />
    {/* behind him: the bed and the door, flat */}
    <rect x={-60} y={1240} width={520} height={260} fill="#3b2c25" />
    <rect x={-60} y={1200} width={500} height={70} fill="#e9e2d3" />
    <rect x={-60} y={1250} width={420} height={70} fill="#c86f4f" />
    <rect x={720} y={760} width={260} height={760} fill={NIGHT_DARK} />
    <circle cx={950} cy={1160} r={12} fill="#c9a86a" />
    <rect x={820} y={520} width={170} height={130} fill="#f2c230" />
    <rect x={838} y={538} width={134} height={94} fill={NIGHT} />
    <rect x={-400} y={1500} width={2000} height={900} fill="#3b2a1e" />
    {/* screen light from below */}
    <defs>
      <linearGradient id="face-glow" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#bcd7ff" stopOpacity={0.3 * glow} />
        <stop offset="0.6" stopColor="#bcd7ff" stopOpacity={0} />
      </linearGradient>
    </defs>
    <rect x={-400} y={700} width={2000} height={1700} fill="url(#face-glow)" />
  </g>
);
export const FlatFaceFront: React.FC = () => (
  <g>
    {/* the desk edge and the laptop's keyboard deck, in front of him */}
    <rect x={-400} y={1690} width={2000} height={700} fill={WOOD} />
    <rect x={-400} y={1690} width={2000} height={16} fill="#a77a55" />
    <path d="M150 1700 L930 1700 L990 1760 L90 1760 Z" fill={ALU} />
  </g>
);

// --- Claude ------------------------------------------------------------------------------------------------
// Claude, drawn from the owner's reference: a flat clay pixel creature, wide block body, two square black eyes,
// a stub arm on each side and four legs. Hard pixel edges (crispEdges). (x, y) is the centre of the body;
// at s = 1 it is 440 px wide and its feet are 188 px below the centre. `talk` 0..1 bounces the body while he
// speaks (he has no mouth); `wave` lifts the right arm, `point` lifts the left arm.
export const CLAUDE_WIDTH = 440;
export const CLAUDE_FEET = 188;
export const ClaudeBot: React.FC<{ x: number; y: number; s?: number; talk: number; look?: number; eyes?: number; wave?: number; point?: number }> = ({
  x,
  y,
  s = 1,
  talk,
  look = 0,
  eyes = 1,
  wave = 0,
  point = 0,
}) => {
  const squash = 1 - talk * 0.05;
  const lift = -talk * 10;
  const ex = Math.round(look * 10);
  const eyeH = eyes > 0.3 ? 36 : 8;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} shapeRendering="crispEdges">
      <ellipse cx={0} cy={188} rx={150} ry={14} fill="#000" opacity={0.25} shapeRendering="auto" />
      {[-146, -74, 38, 110].map((lx) => (
        <rect key={lx} x={lx} y={100} width={36} height={88} fill={CLAY} />
      ))}
      <g transform={`translate(0 ${lift}) scale(1 ${squash})`}>
        {point > 0 ? <rect x={-214} y={-150} width={64} height={114} fill={CLAY} /> : <rect x={-214} y={-36} width={64} height={72} fill={CLAY} />}
        {wave > 0 ? <rect x={150} y={-150} width={64} height={114} fill={CLAY} /> : <rect x={150} y={-36} width={64} height={72} fill={CLAY} />}
        <rect x={-150} y={-108} width={300} height={216} fill={CLAY} />
        <rect x={-110 + ex} y={-72 + (36 - eyeH) / 2} width={36} height={eyeH} fill={INK} />
        <rect x={74 + ex} y={-72 + (36 - eyeH) / 2} width={36} height={eyeH} fill={INK} />
      </g>
    </g>
  );
};

// --- overlays used in 3D shots -----------------------------------------------------------------------------
// What he means vs what he typed: a thought bubble with the broken heater in his cold flat.
export const ThoughtBubble: React.FC<{ x: number; y: number; s: number; u: number }> = ({ x, y, s, u }) => (
  <g transform={`translate(${x} ${y}) scale(${s * Math.min(u, 1.08)})`} opacity={Math.min(1, u * 2)}>
    <circle cx={-150} cy={250} r={18} fill={PAPER} />
    <circle cx={-105} cy={185} r={30} fill={PAPER} />
    <rect x={-190} y={-200} width={380} height={340} rx={150} fill={PAPER} />
    <rect x={-100} y={-90} width={200} height={130} rx={14} fill="#c9ced6" />
    {[-70, -30, 10, 50].map((rx) => (
      <rect key={rx} x={rx} y={-78} width={26} height={106} rx={8} fill="#a7afba" />
    ))}
    <path d="M10 -96 L-6 -50 L18 -30 L0 10" stroke={INK} strokeWidth={8} fill="none" strokeLinejoin="round" />
    {[
      [-130, -140],
      [120, -150],
      [140, 60],
    ].map(([fx, fy]) => (
      <path key={fx} transform={`translate(${fx} ${fy})`} d="M-18 0 H18 M0 -18 V18 M-12 -12 L12 12 M12 -12 L-12 12" stroke="#6fa3d8" strokeWidth={7} strokeLinecap="round" />
    ))}
    <text x={0} y={110} textAnchor="middle" fontSize={44} fill={INK} {...text}>
      FIX IT!
    </text>
  </g>
);

// A sticky note slapped on the wall: `m` is the SVG matrix that maps a 300x300 note onto the wall plane.
export const Note: React.FC<{ m: string; label: string; u: number; color: string }> = ({ m, label, u, color }) => (
  <g transform={m} opacity={u > 0.02 ? 1 : 0}>
    <g transform={`translate(150 150) scale(${Math.min(u, 1.1)}) translate(-150 -150)`}>
      <rect x={10} y={12} width={300} height={300} fill="#000" opacity={0.25} />
      <rect width={300} height={300} fill={color} />
      <rect width={300} height={44} fill="#000" opacity={0.08} />
      {label.split(" ").map((w, i, all) => (
        <text key={w} x={150} y={176 + (i - (all.length - 1) / 2) * 70} textAnchor="middle" fontSize={w.length > 6 ? 48 : w.length > 4 ? 60 : 72} fill={INK} {...text}>
          {w}
        </text>
      ))}
    </g>
  </g>
);
