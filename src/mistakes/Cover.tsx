import { AbsoluteFill, Still } from "remotion";
import { Stickman } from "../Stickman";
import { AMBER, CREAM } from "../theme";
import { END, T } from "./story";
import { GRAB_POSE, placeClaude, stillPose } from "./MistakesVideo";
import { Room3D, makeCamera, screenMatrix } from "./Room3D";
import { ChatScreen, ClaudeBot, INK, SCREEN_H, SCREEN_W, text } from "./Sets";

// The cover: the moment the third reply lands. He grabs his head in the 3D room, the wrong reply is pulled out
// large, Claude waits on the desk. Key text sits in the middle band so 3:4 grid crops keep it.
const COVER_CAM = makeCamera({ pos: [2.0, 1.05, 0.75], look: [0.72, 1.12, -1.4], fov: 54, push: [0, 0, 0] }, 0);
const shadow = { paintOrder: "stroke" as const, stroke: INK, strokeWidth: 14, strokeLinejoin: "round" as const };

const Cover: React.FC = () => {
  const man = stillPose(COVER_CAM, GRAB_POSE);
  const claude = placeClaude(COVER_CAM, END);
  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      <Room3D cam={COVER_CAM} lamp={1} glow={1} />
      <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <clipPath id="cover-screen">
            <rect width={SCREEN_W} height={SCREEN_H} />
          </clipPath>
          <linearGradient id="cover-scrim" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#080c14" stopOpacity={0.85} />
            <stop offset="1" stopColor="#080c14" stopOpacity={0} />
          </linearGradient>
        </defs>
        <g transform={screenMatrix(COVER_CAM, SCREEN_W, SCREEN_H)}>
          <g clipPath="url(#cover-screen)">
            <ChatScreen frame={T.send3 + 40} />
          </g>
        </g>
        <rect width={1080} height={1000} fill="url(#cover-scrim)" />
        <g transform={man.t}>
          <Stickman pose={man.pose} thumb={0} headFill="#1f2a3d" bendy eyes={1} />
        </g>
        <ClaudeBot x={claude.x} y={claude.y} s={claude.s} talk={0} look={-1} eyes={1} point={1} />

        {/* title */}
        <text x={540} y={330} textAnchor="middle" fontSize={132} fill={CREAM} {...text} {...shadow}>
          4 WORDS IN.
        </text>
        <rect x={70} y={378} width={940} height={128} rx={14} fill={AMBER} />
        <text x={540} y={470} textAnchor="middle" fontSize={84} fill={INK} {...text}>
          WRONG EMAIL OUT.
        </text>

        {/* the prompt and the wrong reply, pulled out of the screen */}
        <g transform="translate(540 700) rotate(-3)">
          <rect x={-420} y={-120} width={840} height={250} rx={28} fill="#f4f1ea" />
          <rect x={60} y={-96} width={330} height={60} rx={30} fill="#2b3442" />
          <text x={225} y={-56} textAnchor="middle" fontSize={34} fill="#f4f1ea" {...text} fontWeight={700}>
            write a nice email
          </text>
          <text x={-380} y={30} fontSize={40} fill="#1f2733" {...text} fontWeight={700}>
            ...and thank you for the
          </text>
          <text x={-380} y={86} fontSize={52} fill="#1f2733" {...text}>
            wonderful heater!
          </text>
          <rect x={-382} y={96} width={470} height={10} rx={5} fill={AMBER} />
        </g>
      </svg>
    </AbsoluteFill>
  );
};

export const CoverComposition = () => <Still id="AiMistakesCover" component={Cover} width={1080} height={1920} />;
