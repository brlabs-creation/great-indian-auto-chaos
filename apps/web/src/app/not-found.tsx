import { Scene, Sign } from "@/components/Scene";
import { PlayLink } from "@/components/Track";

export default function NotFound() {
  return (
    <Scene art="lost">
      <Sign title="Wrong turn" lead="This road goes nowhere. The link may be old or cut off.">
        <PlayLink entry="not_found" className="btn btn-main w-full">
          Play now
        </PlayLink>
      </Sign>
    </Scene>
  );
}
