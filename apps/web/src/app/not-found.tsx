import { PlayLink } from "@/components/Track";
import { Page, Title } from "@/components/site";

export default function NotFound() {
  return (
    <Page>
      <Title lead="This road goes nowhere. The link may be old or cut off.">Wrong turn</Title>
      <PlayLink entry="not_found" className="btn btn-main w-full sm:w-auto">
        Play now
      </PlayLink>
    </Page>
  );
}
