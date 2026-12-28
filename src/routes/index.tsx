import { createFileRoute } from "@tanstack/react-router";
import { Landing } from "@/components/landing/Landing";
import { NicheFinderTest, useNicheTestFlag } from "@/components/waitlist/NicheFinderTest";
import { EvalReview, QuickTagReview, useEvalReviewFlag } from "@/components/waitlist/EvalReview";
import { QuickWatchReview, useQuickWatchFlag } from "@/components/waitlist/QuickWatchReview";
import { ShotListPreview, useShotListFlag } from "@/components/waitlist/ShotListPreview";

const TITLE = "Riyaz.ai — Know what to film next";
const ABOUT = "Type your Instagram handle and get 3 Reel ideas made from what already works on your page. Free, no login.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: ABOUT },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: ABOUT },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  const nicheTest = useNicheTestFlag();
  const evalFlag = useEvalReviewFlag();
  const quickWatchKey = useQuickWatchFlag();
  const shotList = useShotListFlag();
  if (shotList) return <ShotListPreview id={shotList.id} reviewKey={shotList.key} />;
  if (quickWatchKey !== null) return <QuickWatchReview reviewKey={quickWatchKey} />;
  if (evalFlag) return evalFlag.set.startsWith("qt-") ? <QuickTagReview reviewKey={evalFlag.key} setId={evalFlag.set} /> : <EvalReview reviewKey={evalFlag.key} />;
  return (
    <>
      {nicheTest && <NicheFinderTest initialJob={nicheTest.job} />}
      <Landing />
    </>
  );
}
