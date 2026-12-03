import { AbsoluteFill, Composition } from "remotion";
import { FPS } from "../theme";
import { AMBER, CREAM } from "../theme";
import { InsideVideo } from "./InsideVideo";
import { INK, text } from "./Sets";

// The cover: stop 7, the data center, as the three chip cards stand (he points down the lit aisle, phone in hand),
// title above it, inside the band a 3:4 grid crop keeps (y 240-1680). A composition, not a Still, so the video runs
// to the cover frame: npx remotion still ClaudeInsideCover out/claude-inside-cover.png --frame=1880 --gl=angle
// (owner, 2026-12-02: the first cover, the factory gate at frame 128, was swapped for this one).
export const COVER_FRAME = 1880;
const shadow = { paintOrder: "stroke" as const, stroke: INK, strokeWidth: 16, strokeLinejoin: "round" as const };

const Cover: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: INK }}>
    <InsideVideo bare />
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <linearGradient id="cover-scrim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#060a10" stopOpacity={0.9} />
          <stop offset="1" stopColor="#060a10" stopOpacity={0} />
        </linearGradient>
      </defs>
      <rect width={1080} height={460} fill="url(#cover-scrim)" />
      <text x={540} y={340} textAnchor="middle" fontSize={104} fill={CREAM} {...text} {...shadow}>
        HOW CLAUDE
      </text>
      <rect x={170} y={358} width={740} height={84} rx={12} fill={AMBER} />
      <text x={540} y={423} textAnchor="middle" fontSize={68} fill={INK} {...text}>
        ACTUALLY WORKS
      </text>
    </svg>
  </AbsoluteFill>
);

export const InsideCoverComposition = () => (
  <Composition id="ClaudeInsideCover" component={Cover} durationInFrames={COVER_FRAME + 1} fps={FPS} width={1080} height={1920} />
);
