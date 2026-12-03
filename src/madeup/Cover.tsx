import { AbsoluteFill, Composition } from "remotion";
import { AMBER, CREAM, FPS } from "../theme";
import { MadeUpVideo } from "./MadeUpVideo";
import { INK, text } from "./Sets";

// The cover: the cold open just after the MADE UP stamp lands, Claude's arms still up, title above the monitor.
// The video runs at 60 fps, so COVER_FRAME is a 60 fps frame (30 fps frame 8):
// npx remotion still ClaudeMadeUpCover out/claude-made-up-cover.png --frame=16 --gl=angle
export const COVER_FRAME = 16;
const shadow = { paintOrder: "stroke" as const, stroke: INK, strokeWidth: 16, strokeLinejoin: "round" as const };

const Cover: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: INK }}>
    <MadeUpVideo bare />
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <linearGradient id="cover-scrim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#080714" stopOpacity={0.9} />
          <stop offset="1" stopColor="#080714" stopOpacity={0} />
        </linearGradient>
      </defs>
      <rect width={1080} height={520} fill="url(#cover-scrim)" />
      <text x={540} y={340} textAnchor="middle" fontSize={104} fill={CREAM} {...text} {...shadow}>
        WHY CLAUDE
      </text>
      <rect x={150} y={358} width={780} height={84} rx={12} fill={AMBER} />
      <text x={540} y={423} textAnchor="middle" fontSize={68} fill={INK} {...text}>
        MAKES THINGS UP
      </text>
    </svg>
  </AbsoluteFill>
);

export const MadeUpCoverComposition = () => (
  <Composition id="ClaudeMadeUpCover" component={Cover} durationInFrames={COVER_FRAME + 1} fps={FPS * 2} width={1080} height={1920} />
);
