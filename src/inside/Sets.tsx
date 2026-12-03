import { interpolate } from "remotion";
import { CLAMP } from "../Composition";
import { AMBER, CREAM, GREEN, RED, fontFamily } from "../theme";

// "The word factory": SVG overlays for the three.js sets in Factory3D.tsx. The 3D draws the volumes (machines, floor,
// boards, desk, tank); these draw what must stay sharp or moves like a card: screens, labels, tokens, stamps. All in
// base-camera frame pixels on the z=0 plane, so InsideVideo puts them on `layerMatrix`. Palette: steel, amber safety
// paint (the hazard stripe is the motif), cream; green and red only mean right and wrong.
export const text = { fontFamily, fontWeight: 900 } as const;
export const INK = "#11181c";
const MACHINE_DARK = "#36505c";
const SCREEN = "#0f1a1f";
const PAPER = "#efe6d2";
const SCAN = "#5dffa0";

// Hazard stripes in a clipped band: the factory's one repeated mark.
export const Hazard: React.FC<{ x: number; y: number; w: number; h: number; id: string }> = ({ x, y, w, h, id }) => (
  <g>
    <clipPath id={id}>
      <rect x={x} y={y} width={w} height={h} rx={4} />
    </clipPath>
    <rect x={x} y={y} width={w} height={h} fill={AMBER} />
    <g clipPath={`url(#${id})`}>
      {Array.from({ length: Math.ceil(w / 56) + 2 }, (_, i) => (
        <path key={i} d={`M${x + i * 56 - h} ${y + h} L${x + i * 56} ${y} L${x + i * 56 + 26} ${y} L${x + i * 56 + 26 - h} ${y + h} Z`} fill={INK} />
      ))}
    </g>
  </g>
);

const Bolt: React.FC<{ x: number; y: number }> = ({ x, y }) => <circle cx={x} cy={y} r={7} fill={MACHINE_DARK} stroke={CREAM} strokeWidth={3} />;

// The face plate of a 3D machine: its four bolts, and whatever sits on it.
export const Box: React.FC<{ x: number; y: number; w: number; h: number; children?: React.ReactNode }> = ({ x, y, w, h, children }) => (
  <g>
    {[
      [x + 22, y + 22],
      [x + w - 22, y + 22],
      [x + 22, y + h - 22],
      [x + w - 22, y + h - 22],
    ].map(([bx, by]) => (
      <Bolt key={`${bx}-${by}`} x={bx} y={by} />
    ))}
    {children}
  </g>
);

const Label: React.FC<{ x: number; y: number; t: string; size?: number; color?: string }> = ({ x, y, t, size = 40, color = CREAM }) => (
  <text x={x} y={y} textAnchor="middle" fontSize={size} fill={color} {...text}>
    {t}
  </text>
);

// The factory's sign and the stripe over its doors (drawn on the building front, GATE_Z).
export const GateSigns: React.FC = () => (
  <g>
    <rect x={470} y={600} width={600} height={110} rx={14} fill="none" stroke={AMBER} strokeWidth={8} />
    <Label x={770} y={674} t="THE WORD FACTORY" size={56} color={AMBER} />
    <Hazard x={600} y={764} w={340} h={26} id="gate-stripe" />
  </g>
);

// The six stops of the tour, in the order the video visits them. The scene headers use the same names.
export const STOPS = ["TRAINING", "TOKENS", "ONE TOKEN AT A TIME", "PEOPLE GRADED IT", "MEMORY", "TOOLS", "DATA CENTER"];

// Opening: the directory board (3D) lists the seven stops, so the viewer knows what is coming. `items` 0-6 reveals them.
export const TourMap: React.FC<{ s: number; items: number }> = ({ s, items }) => (
  <g opacity={Math.min(1, s)} transform={`translate(745 680) scale(${s}) translate(-745 -680)`}>
    <rect x={430} y={440} width={630} height={470} rx={18} fill="none" stroke={AMBER} strokeWidth={8} />
    <Hazard x={430} y={440} w={630} h={22} id="map-stripe" />
    <Label x={745} y={516} t={`TOUR: ${STOPS.length} STOPS`} size={44} color={AMBER} />
    {STOPS.map((stop, i) => {
      const v = Math.max(0, Math.min(1, items - i));
      const y = 574 + i * 51;
      return (
        <g key={stop} opacity={v} transform={`translate(${(1 - v) * 40} 0)`}>
          <rect x={464} y={y - 33} width={42} height={42} rx={8} fill={AMBER} />
          <text x={485} y={y} textAnchor="middle" fontSize={33} fill={INK} {...text}>
            {i + 1}
          </text>
          <text x={526} y={y} fontSize={37} fill={CREAM} {...text}>
            {stop}
          </text>
        </g>
      );
    })}
  </g>
);

// A closed book with a padlock: "it never looked the answer up".
export const LockedBook: React.FC<{ s: number }> = ({ s }) => (
  <g transform={`translate(330 1500) scale(${s}) translate(-330 -1500)`} opacity={Math.min(1, s)}>
    <rect x={250} y={1420} width={170} height={210} rx={12} fill="#7a4b8c" stroke={CREAM} strokeWidth={7} />
    <rect x={262} y={1432} width={20} height={186} fill="#5b3768" />
    <Label x={346} y={1488} t="ANSWERS" size={26} />
    <path d="M250 1530 H420" stroke="#9aa5ad" strokeWidth={14} />
    <rect x={318} y={1520} width={50} height={46} rx={8} fill={AMBER} stroke={INK} strokeWidth={5} />
    <path d="M328 1520 v-14 a15 15 0 0 1 30 0 v14" fill="none" stroke={AMBER} strokeWidth={8} />
  </g>
);

// Hard hat drawn on his head; `drop` falls it in from above.
export const HardHat: React.FC<{ head: [number, number]; look: number; drop: number }> = ({ head, look, drop }) => {
  if (drop <= 0) return null;
  const y = head[1] - 52 - (1 - Math.min(drop, 1)) * 420;
  const x = head[0] + look * 6;
  return (
    <g opacity={Math.min(1, drop * 3)}>
      <path d={`M${x - 82} ${y + 12} H${x + 82}`} stroke={AMBER} strokeWidth={18} strokeLinecap="round" />
      <path d={`M${x - 66} ${y + 6} A66 62 0 0 1 ${x + 66} ${y + 6} Z`} fill={AMBER} stroke={INK} strokeWidth={6} />
      <path d={`M${x} ${y - 54} V${y + 4}`} stroke="#d99a22" strokeWidth={14} strokeLinecap="round" />
    </g>
  );
};

// Step one: the guess machine's face (the book mountain and belt are 3D). `word` pops the answer.
export const Library: React.FC<{ frame: number; prompt: number; word: number }> = ({ frame, prompt, word }) => (
  <Box x={680} y={900} w={370} h={560}>
    <rect x={715} y={960} width={300} height={220} rx={12} fill={SCREEN} stroke={CREAM} strokeWidth={5} />
    <g opacity={prompt}>
      <Label x={865} y={1030} t="ONCE UPON A" size={40} />
      <rect x={765} y={1066} width={200} height={70} rx={10} fill="none" stroke={AMBER} strokeWidth={5} strokeDasharray="14 10" />
    </g>
    <g transform={`translate(865 1101) scale(${word}) translate(-865 -1101)`}>
      <Label x={865} y={1120} t="TIME" size={54} color={GREEN} />
    </g>
    <Label x={865} y={1250} t="GUESS THE" size={36} color={AMBER} />
    <Label x={865} y={1296} t="NEXT WORD" size={36} color={AMBER} />
    {[0, 1, 2].map((k) => (
      <circle key={k} cx={805 + k * 60} cy={1380} r={16} fill={k === Math.floor(frame / 8) % 3 ? GREEN : MACHINE_DARK} stroke={CREAM} strokeWidth={4} />
    ))}
  </Box>
);

const CHUNKS = ["your", " words", " get", " chop", "ped"];
const CHUNK_W = CHUNKS.map((c) => 30 + c.trim().length * 23);

// Where the chunks and the four cut lines are: the strip rides in from the right and stays centred on x=620 while
// each cut opens a 24 px gap. `cuts` is how far each cut has opened (0-1).
export const chopLayout = (slide: number, cuts: number[]) => {
  const gaps = cuts.map((v) => v * 24);
  const total = CHUNK_W.reduce((a, b) => a + b, 0) + gaps.reduce((a, b) => a + b, 0);
  const xs: number[] = [];
  let x = 1100 - slide * (1100 - (620 - total / 2));
  CHUNK_W.forEach((w, i) => {
    xs.push(x);
    x += w + (gaps[i] ?? 0);
  });
  const lines = gaps.map((g, j) => xs[j] + CHUNK_W[j] + g / 2);
  return { xs, lines };
};

// Step two: a sentence rides in on the 3D conveyor; a blade carriage runs along the gantry beam and chops it at each
// token boundary, one cut after another. `aim` is which cut line the blade is over (fractional while it travels),
// `drop` how far the blade is down (0-1).
export const Chopper: React.FC<{ slide: number; cuts: number[]; aim: number; drop: number; few: number }> = ({ slide, cuts, aim, drop, few }) => {
  const { xs, lines } = chopLayout(slide, cuts);
  const j = Math.min(lines.length - 2, Math.floor(aim));
  const bx = lines[j] + (lines[j + 1] - lines[j]) * (aim - j);
  const dy = drop * 300;
  return (
    <g>
      {CHUNKS.map((c, i) => {
        // A chunk is a token once both of its sides are cut; it hops and takes its colour.
        const free = Math.min(cuts[i - 1] ?? 1, cuts[i] ?? 1);
        const hop = -Math.sin(Math.PI * Math.min(1, free)) * 26;
        return (
          <g key={c} transform={`translate(0 ${hop})`}>
            <rect x={xs[i]} y={1300} width={CHUNK_W[i]} height={110} rx={Math.min(1, free) * 14} fill={free > 0 ? [AMBER, GREEN, "#8fc7e8", AMBER, GREEN][i] : PAPER} stroke={INK} strokeWidth={6} />
            <text x={xs[i] + CHUNK_W[i] / 2} y={1372} textAnchor="middle" fontSize={44} fill={INK} {...text}>
              {c.trim()}
            </text>
          </g>
        );
      })}
      {/* The blade carriage under the beam, its piston, and the blade (slanted edge, bright line along it). */}
      <rect x={bx - 48} y={892} width={96} height={42} rx={8} fill={MACHINE_DARK} stroke={CREAM} strokeWidth={5} />
      <rect x={bx - 8} y={934} width={16} height={16 + dy} fill="#9aa5ad" stroke={INK} strokeWidth={3} />
      <path d={`M${bx - 44} ${950 + dy} H${bx + 44} V${1010 + dy} L${bx - 44} ${1040 + dy} Z`} fill="#c7d0d6" stroke={CREAM} strokeWidth={5} />
      <path d={`M${bx - 36} ${1030 + dy} L${bx + 36} ${1012 + dy}`} stroke="#ffffff" strokeWidth={4} opacity={0.8} />
      <g opacity={few}>
        <Label x={628} y={1574} t="TOKEN = A FEW LETTERS" size={44} color={AMBER} />
        <Label x={628} y={1614} t="ABOUT 3.5 CHARACTERS (CLAUDE 4.7+)" size={26} />
      </g>
    </g>
  );
};

// Step three: the guess machine rolls one token at a time onto the growing line on the 3D tray.
export const NextWord: React.FC<{
  frame: number;
  words: string[];
  shown: number;
  rolling: boolean;
  scan: number;
  checks: number[];
}> = ({ frame, words, shown, rolling, scan, checks }) => {
  const sizes = words.map((w) => 36 + w.length * 26);
  const xs = sizes.map((_, i) => 80 + sizes.slice(0, i).reduce((a, b) => a + b + 16, 0));
  const end = xs[xs.length - 1] + sizes[sizes.length - 1];
  // "From everything before it": a green scan bar sweeps the whole line; what it has passed counts as read.
  const barX = 70 + Math.min(scan, 1) * (end - 60);
  const sweep = scan > 0 ? interpolate(scan, [0, 0.1, 1, 1.15], [0, 1, 1, 0], CLAMP) : 0;
  const SLOT: [number, number] = [420, 1240];
  return (
    <g>
      <Box x={140} y={880} w={560} h={360}>
        <Label x={420} y={950} t="NEXT TOKEN?" size={44} color={AMBER} />
        <rect x={250} y={980} width={340} height={150} rx={14} fill={SCREEN} stroke={CREAM} strokeWidth={5} />
        <clipPath id="reel">
          <rect x={250} y={980} width={340} height={150} rx={14} />
        </clipPath>
        <g clipPath="url(#reel)">
          {rolling ? (
            ["SKY", "CAT", "BLUE", "RAIN", "SUN"].map((w, k) => <Label key={w} x={420} y={1080 + (((frame * 34 + k * 70) % 350) - 175)} t={w} size={58} color={CREAM} />)
          ) : (
            <Label x={420} y={1080} t={words[Math.max(0, Math.ceil(shown) - 1)]} size={66} color={GREEN} />
          )}
        </g>
        {/* The scanner's lens under the machine. */}
        <rect x={SLOT[0] - 44} y={1222} width={88} height={18} rx={6} fill="#0b2a1c" stroke={CREAM} strokeWidth={4} />
        <rect x={SLOT[0] - 34} y={1227} width={68} height={8} rx={3} fill={SCAN} opacity={0.35 + 0.65 * Math.max(sweep, ...checks.map((p) => (p > 0 && p < 1 ? 1 : 0)))} />
      </Box>
      {words.map((w, i) => {
        const s = Math.max(0, Math.min(1, shown - i));
        const bx = xs[i];
        const p = checks[i] ?? 0;
        const read = p >= 1 || (scan > 0 && barX > bx + sizes[i] / 2);
        const badge = p >= 1 ? Math.min(1, (p - 1) * 3) : 0;
        return (
          <g key={`${w}-${i}`} transform={`translate(${bx + sizes[i] / 2} 1405) scale(${s}) translate(${-bx - sizes[i] / 2} -1405)`}>
            {/* Its own scan when it is added: a beam from the lens, a bright line running down it, then green. */}
            {p > 0 && p < 1.2 ? (
              <polygon points={`${SLOT[0] - 30},1240 ${SLOT[0] + 30},1240 ${bx + sizes[i]},1350 ${bx},1350`} fill={SCAN} opacity={0.22 * interpolate(p, [0, 0.1, 1, 1.2], [0, 1, 1, 0], CLAMP)} />
            ) : null}
            <rect x={bx} y={1350} width={sizes[i]} height={110} rx={12} fill={read ? GREEN : PAPER} stroke={INK} strokeWidth={5} />
            <text x={bx + sizes[i] / 2} y={1422} textAnchor="middle" fontSize={44} fill={INK} {...text}>
              {w}
            </text>
            {p > 0 && p < 1 ? (
              <g>
                <rect x={bx + 3} y={1353} width={sizes[i] - 6} height={p * 104} rx={9} fill={SCAN} opacity={0.45} />
                <rect x={bx - 6} y={1342 + p * 110} width={sizes[i] + 12} height={18} rx={9} fill={SCAN} opacity={0.4} />
                <rect x={bx - 6} y={1348 + p * 110} width={sizes[i] + 12} height={6} rx={3} fill="#eafff2" />
              </g>
            ) : null}
            {badge > 0 ? (
              <g transform={`translate(${bx + sizes[i] - 6} 1352) scale(${badge})`}>
                <circle r={20} fill={GREEN} stroke={INK} strokeWidth={5} />
                <path d="M-9 0 L-2 7 L10 -7" stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            ) : null}
          </g>
        );
      })}
      {sweep > 0 ? (
        <g opacity={sweep}>
          <polygon points={`${SLOT[0] - 30},1240 ${SLOT[0] + 30},1240 ${barX + 4},1470 ${barX - 4},1340`} fill={SCAN} opacity={0.2} />
          <rect x={barX - 14} y={1332} width={28} height={146} rx={10} fill={SCAN} opacity={0.3} />
          <rect x={barX - 4} y={1336} width={8} height={138} rx={4} fill="#eafff2" />
        </g>
      ) : null}
    </g>
  );
};

// Our own couplet (not Anthropic's): the rhyme word is pinned before line two is written. Chalk on the 3D board.
const LINE1 = "MY ROBOT IS RED,";
const LINE2 = "IT NAPS IN ITS BED";
export const RhymeBoard: React.FC<{ line1: number; think: number; pin: number; line2: number; study: number }> = ({ line1, think, pin, line2, study }) => (
  <g>
    <text x={420} y={1010} fontSize={48} fill={CREAM} {...text}>
      {LINE1.slice(0, Math.round(line1 * LINE1.length))}
    </text>
    <text x={420} y={1110} fontSize={48} fill={CREAM} {...text}>
      {LINE2.slice(0, Math.round(line2 * (LINE2.length - 3)))}
    </text>
    {/* The rhyme waits low on the board, then rises into the end of line two. */}
    <g opacity={pin} transform={`translate(0 ${interpolate(line2, [0.85, 1], [200, 0], CLAMP)})`}>
      <rect x={850} y={1058} width={140} height={72} rx={10} fill={AMBER} stroke={INK} strokeWidth={5} />
      <Label x={920} y={1112} t="BED" size={48} color={INK} />
      <circle cx={920} cy={1058} r={11} fill={RED} stroke={INK} strokeWidth={3} />
    </g>
    <g opacity={think}>
      <Label x={600} y={1250} t="RHYME PICKED FIRST" size={40} color={AMBER} />
    </g>
    {/* Magnifier: Anthropic's interpretability study looking at the board. */}
    <g opacity={study} transform={`translate(560 1380) scale(${0.6 + study * 0.4}) translate(-560 -1380)`}>
      <circle cx={560} cy={1380} r={60} fill="rgba(246,239,226,0.15)" stroke={CREAM} strokeWidth={10} />
      <path d="M602 1422 L650 1470" stroke={CREAM} strokeWidth={18} strokeLinecap="round" />
      <Label x={800} y={1400} t="ANTHROPIC STUDY" size={32} color={CREAM} />
    </g>
  </g>
);

// A person behind the desk holding a card up: plus or minus. Clipped at the desk top (y 1380), since the 3D desk
// sits under the overlay and cannot hide their legs.
const Judge: React.FC<{ x: number; up: boolean; lift: number }> = ({ x, up, lift }) => {
  const hy = 1190 - lift * 110;
  return (
    <g stroke={CREAM} strokeWidth={12} strokeLinecap="round" fill="none">
      <path d={`M${x} 1330 V1480`} />
      <path d={`M${x} 1350 L${x - 44} ${hy + 40} M${x} 1350 L${x + 44} ${hy + 40}`} />
      <circle cx={x} cy={1290} r={38} fill="#1f2a3d" />
      <rect x={x - 70} y={hy - 70} width={140} height={110} rx={10} fill={PAPER} stroke={INK} strokeWidth={6} />
      <text x={x} y={hy + 10} textAnchor="middle" fontSize={60} fill={up ? GREEN : RED} stroke="none" {...text}>
        {up ? "+" : "-"}
      </text>
    </g>
  );
};

// Step four: people grade its answers; his stamps land on the answer sheet where his hand comes down.
export const STAMP_MARKS: [number, number][] = [
  [600, 1292],
  [600, 1352],
];
export const Grading: React.FC<{ judges: number; helpful: number; honest: number }> = ({ judges, helpful, honest }) => (
  <g>
    <clipPath id="desk-top">
      <rect x={0} y={0} width={1080} height={1380} />
    </clipPath>
    <g clipPath="url(#desk-top)">
      <Judge x={850} up lift={judges} />
      <Judge x={990} up={false} lift={Math.max(0, judges - 0.2)} />
    </g>
    <rect x={480} y={1180} width={300} height={200} rx={6} fill={PAPER} stroke={INK} strokeWidth={5} />
    <Label x={630} y={1222} t="ANSWER" size={28} color={INK} />
    <path d="M510 1250 H750" stroke="#b8ad98" strokeWidth={8} strokeLinecap="round" />
    {(
      [
        ["HELPFUL", helpful],
        ["HONEST", honest],
      ] as const
    ).map(([word, v], i) => {
      const [mx, my] = STAMP_MARKS[i];
      return (
        <g key={word} opacity={Math.min(1, v)} transform={`translate(${mx} ${my}) scale(${v ? 2 - Math.min(v, 1) : 0}) rotate(${i ? 5 : -5}) translate(${-mx} ${-my})`}>
          <rect x={mx - 92} y={my - 26} width={184} height={52} rx={8} fill="none" stroke={GREEN} strokeWidth={7} />
          <Label x={mx} y={my + 13} t={word} size={34} color={GREEN} />
        </g>
      );
    })}
  </g>
);

// The rubber stamp in his hand.
export const Stamp: React.FC<{ hand: [number, number] }> = ({ hand }) => (
  <g>
    <rect x={hand[0] - 14} y={hand[1] - 70} width={28} height={60} rx={10} fill="#8a5a3a" stroke={CREAM} strokeWidth={4} />
    <rect x={hand[0] - 40} y={hand[1] - 14} width={80} height={34} rx={6} fill={GREEN} stroke={CREAM} strokeWidth={4} />
  </g>
);

const BUBBLES: [boolean, number][] = [
  [true, 240],
  [false, 300],
  [true, 200],
  [false, 280],
];
// Step five: the chat sits in the glass tank; every reply, the whole stack goes through the machine again.
export const Memory: React.FC<{ frame: number; fill: number; push: number; reply: number }> = ({ frame, fill, push, reply }) => (
  <g>
    <Label x={240} y={960} t="WORKING MEMORY" size={36} color={AMBER} />
    {BUBBLES.map(([user, w], i) => {
      const s = Math.max(0, Math.min(1, fill * BUBBLES.length - i));
      const y = 1380 - i * 110;
      const dx = push * 640;
      return (
        <g key={i} opacity={s * (1 - Math.max(0, push - 0.8) * 5)} transform={`translate(${dx} 0)`}>
          <rect x={user ? 410 - w : 70} y={y - 40} width={w} height={80} rx={30} fill={user ? "#8fc7e8" : PAPER} stroke={INK} strokeWidth={5} />
          {[0, 1].map((k) => (
            <path key={k} d={`M${(user ? 410 - w : 70) + 26} ${y - 14 + k * 28} H${(user ? 410 - w : 70) + w - 30 - k * 60}`} stroke="#5d6b74" strokeWidth={8} strokeLinecap="round" />
          ))}
        </g>
      );
    })}
    {/* The server rack (3D cabinet and unit fronts): name plate, status screen, and two LEDs per unit. */}
    <Label x={865} y={884} t="CLAUDE" size={40} />
    <rect x={745} y={905} width={240} height={70} rx={10} fill={SCREEN} stroke={CREAM} strokeWidth={4} />
    <Label x={865} y={952} t={push > 0 && push < 1 ? "READING ALL" : "READY"} size={28} color={GREEN} />
    {Array.from({ length: 16 }, (_, u) =>
      [0, 1].map((k) => {
        const reading = push > 0 && push < 1;
        const on = reading ? (frame + u * 3 + k * 5) % 6 < 3 : (u * 7 + k * 11 + Math.floor(frame / (4 + ((u + k) % 3)))) % 5 > 1;
        return <rect key={`${u}${k}`} x={958 + k * 18} y={1005 + u * 39} width={10} height={8} rx={2} fill={k ? "#4db6ff" : "#4dff9a"} opacity={on ? 1 : 0.2} />;
      }),
    )}
    <g opacity={Math.min(1, reply)} transform={`translate(865 1560) scale(${Math.min(reply, 1.1)}) translate(-865 -1560)`}>
      <rect x={725} y={1515} width={280} height={86} rx={30} fill={PAPER} stroke={INK} strokeWidth={5} />
      <Label x={865} y={1572} t="NEW REPLY" size={34} color={INK} />
    </g>
  </g>
);

// Step six: a red "?" light, then the crane (3D) lowers the tool box and a result slides out.
export const Toolbay: React.FC<{ frame: number; ask: number; crane: number; result: number }> = ({ frame, ask, crane, result }) => (
  <g>
    <path d={`M560 876 V${960 + crane * 220}`} stroke={CREAM} strokeWidth={6} />
    <g transform={`translate(0 ${crane * 220})`} opacity={crane > 0 ? 1 : 0}>
      <rect x={520} y={940} width={80} height={30} rx={8} fill="none" stroke={CREAM} strokeWidth={8} />
      <Label x={560} y={1030} t="TOOL" size={40} />
    </g>
    <Box x={700} y={1180} w={320} h={360}>
      <circle cx={860} cy={1290} r={58} fill={ask > 0 && result < 1 ? RED : MACHINE_DARK} stroke={CREAM} strokeWidth={6} opacity={ask > 0 && result < 1 ? 0.7 + 0.3 * Math.sin(frame / 2.5) : 1} />
      <Label x={860} y={1312} t={result >= 1 ? "OK" : "?"} size={66} color={CREAM} />
      <Label x={860} y={1420} t="MISSING FACT" size={30} color={ask > 0 && result < 1 ? AMBER : CREAM} />
    </Box>
    <g opacity={Math.min(1, result)} transform={`translate(${interpolate(result, [0, 1], [120, 0], CLAMP)} 0)`}>
      <rect x={430} y={1470} width={240} height={150} rx={8} fill={PAPER} stroke={INK} strokeWidth={5} />
      <Label x={550} y={1515} t="RESULT" size={30} color={INK} />
      <path d="M470 1560 l26 26 l54 -60" fill="none" stroke={GREEN} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  </g>
);

// Next time: the guess machine (3D, shaking) jams and spits out a card that is plainly made up.
export const Jam: React.FC<{ frame: number; sign: number; jam: number; card: number }> = ({ frame, sign, jam, card }) => (
  <g>
    <g transform={`translate(${jam > 0 ? Math.sin(frame * 2.2) * 6 * Math.min(jam, 1) : 0} 0)`}>
      <Box x={420} y={1000} w={520} h={440}>
        <Label x={680} y={1080} t="NEXT TOKEN?" size={42} color={AMBER} />
        <rect x={520} y={1110} width={320} height={140} rx={14} fill={SCREEN} stroke={CREAM} strokeWidth={5} />
        <Label x={680} y={1205} t={jam > 0 ? "???" : "..."} size={66} color={jam > 0 ? RED : CREAM} />
      </Box>
    </g>
    <g opacity={Math.min(1, card)} transform={`translate(0 ${interpolate(card, [0, 1], [-140, 0], CLAMP)}) rotate(${card * -6} 680 1540)`}>
      <rect x={520} y={1450} width={320} height={170} rx={10} fill={PAPER} stroke={INK} strokeWidth={6} />
      <Label x={680} y={1515} t="THE MOON IS" size={34} color={INK} />
      <Label x={680} y={1570} t="MADE OF CHEESE" size={34} color={RED} />
    </g>
    <g opacity={Math.min(1, sign)} transform={`translate(680 860) scale(${0.7 + 0.3 * Math.min(sign, 1)}) translate(-680 -860)`}>
      <rect x={520} y={800} width={320} height={110} rx={14} fill="none" stroke={AMBER} strokeWidth={8} />
      <Label x={680} y={875} t="NEXT TIME" size={56} color={AMBER} />
    </g>
  </g>
);

// Stop 7: the phone in his hand (drawn at the hand, screen lit while the chat travels).
export const HandPhone: React.FC<{ hand: [number, number]; glow: number }> = ({ hand, glow }) => (
  <g transform={`translate(${hand[0]} ${hand[1]}) rotate(-8)`}>
    <rect x={-26} y={-78} width={52} height={92} rx={9} fill="#0d1217" stroke={CREAM} strokeWidth={5} />
    <rect x={-19} y={-70} width={38} height={72} rx={4} fill="#3fb6ff" opacity={0.25 + 0.6 * glow} />
  </g>
);

// Stop 7: the three chip families Anthropic says it uses (names only, no logos).
const CHIPS = [
  ["GOOGLE", "TPU"],
  ["AMAZON", "TRAINIUM"],
  ["NVIDIA", "GPU"],
];
export const ChipCards: React.FC<{ shown: number[] }> = ({ shown }) => (
  <g>
    {CHIPS.map(([maker, chip], i) => {
      const v = shown[i];
      if (v <= 0) return null;
      const y = 760 + i * 150;
      return (
        <g key={chip} opacity={Math.min(1, v)} transform={`translate(830 ${y + 60}) scale(${v}) translate(-830 ${-y - 60})`}>
          <rect x={640} y={y} width={380} height={120} rx={16} fill="rgba(13,18,23,0.92)" stroke="#3fb6ff" strokeWidth={5} />
          {/* A chip: a square die with pins on every side. */}
          <rect x={668} y={y + 28} width={64} height={64} rx={8} fill="#1d2730" stroke={CREAM} strokeWidth={4} />
          <rect x={686} y={y + 46} width={28} height={28} rx={4} fill="#3fb6ff" />
          {[0, 1, 2, 3].map((k) => (
            <g key={k} stroke={CREAM} strokeWidth={4} strokeLinecap="round">
              <path d={`M${678 + k * 15} ${y + 28} v-10 M${678 + k * 15} ${y + 92} v10 M668 ${y + 38 + k * 15} h-10 M732 ${y + 38 + k * 15} h10`} />
            </g>
          ))}
          <text x={760} y={y + 54} fontSize={30} fill="#8fc7e8" {...text}>
            {maker}
          </text>
          <text x={760} y={y + 96} fontSize={40} fill={CREAM} {...text}>
            {chip}
          </text>
        </g>
      );
    })}
  </g>
);

// Stop 7: the chat on a phone, close up. The reply lands one token at a time (each flashes amber as it arrives).
const REPLY: [string, number, number][] = [
  ["ON", 672, 1150],
  ["AI", 738, 1150],
  ["CHIPS", 798, 1150],
  ["IN", 924, 1150],
  ["BIG", 672, 1200],
  ["DATA", 752, 1200],
  ["CENTERS.", 672, 1250],
];
export const REPLY_TOKENS = REPLY.length;
export const PhoneChat: React.FC<{ s: number; tokens: number[] }> = ({ s, tokens }) =>
  s <= 0.001 ? null : (
    <g opacity={Math.min(1, s)} transform={`translate(810 1050) scale(${s}) translate(-810 -1050)`}>
      <rect x={610} y={700} width={400} height={720} rx={48} fill="#0d1217" stroke={CREAM} strokeWidth={8} />
      <rect x={630} y={740} width={360} height={640} rx={26} fill="#f4efe4" />
      <rect x={770} y={714} width={80} height={14} rx={7} fill="#2a333d" />
      <text x={810} y={790} textAnchor="middle" fontSize={26} fill="#5d6b74" {...text}>
        CLAUDE
      </text>
      <path d="M650 806 H970" stroke="#d8d0c0" strokeWidth={3} />
      <rect x={660} y={840} width={310} height={70} rx={26} fill="#8fc7e8" />
      <text x={815} y={885} textAnchor="middle" fontSize={26} fill={INK} {...text}>
        WHERE DO YOU RUN?
      </text>
      <rect x={650} y={1105} width={320} height={170} rx={26} fill="#ffffff" stroke="#d8d0c0" strokeWidth={3} opacity={tokens[0] > 0 ? 1 : 0} />
      {REPLY.map(([w, x, y], k) => {
        const v = tokens[k];
        if (v <= 0) return null;
        const flash = Math.max(0, 1 - v);
        return (
          <g key={w} transform={`translate(${x} ${y}) scale(${0.6 + 0.4 * Math.min(1, v * 3)}) translate(${-x} ${-y})`}>
            {flash > 0 ? <rect x={x - 6} y={y - 34} width={w.length * 22 + 12} height={44} rx={8} fill={AMBER} opacity={flash} /> : null}
            <text x={x} y={y} fontSize={34} fill={INK} {...text}>
              {w}
            </text>
          </g>
        );
      })}
    </g>
  );
