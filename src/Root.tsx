import { Still } from "remotion";
import { MyComposition } from "./Composition";
import { ProfilePicture } from "./ProfilePicture";
import { AotCompositions } from "./aot/AotShorts";
import { CavemanComposition } from "./caveman/CavemanVideo";
import { CompactComposition } from "./compact/CompactVideo";
import { GrillComposition } from "./grill/GrillVideo";
import { LeaksComposition } from "./leaks/LeaksVideo";
import { MotionComposition } from "./motion/MotionVideo";
import { PonytailComposition } from "./ponytail/PonytailVideo";
import { SuperpowersComposition } from "./superpowers/SuperpowersVideo";
import { StarterComposition } from "./starter/StarterVideo";
import { PenthouseComposition } from "./penthouse/PenthouseVideo";
import { PenthouseV2Composition } from "./penthouse2/PenthouseV2";
import { EccComposition } from "./ecc/EccVideo";
import { MistakesComposition } from "./mistakes/MistakesVideo";
import { CoverComposition as MistakesCover } from "./mistakes/Cover";
import { UiuxComposition } from "./uiux/UiuxVideo";
import { InsideComposition } from "./inside/InsideVideo";
import { InsideCoverComposition } from "./inside/Cover";
import { MadeUpComposition } from "./madeup/MadeUpVideo";
import { MadeUpCoverComposition } from "./madeup/Cover";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <MyComposition />
      <PonytailComposition />
      <CavemanComposition />
      <MotionComposition />
      <SuperpowersComposition />
      <LeaksComposition />
      <UiuxComposition />
      <CompactComposition />
      <GrillComposition />
      <StarterComposition />
      <PenthouseComposition />
      <PenthouseV2Composition />
      <EccComposition />
      <MistakesComposition />
      <MistakesCover />
      <InsideComposition />
      <InsideCoverComposition />
      <MadeUpComposition />
      <MadeUpCoverComposition />
      <AotCompositions />
      <Still
        id="ProfilePicture"
        component={ProfilePicture}
        width={1080}
        height={1080}
      />
    </>
  );
};
