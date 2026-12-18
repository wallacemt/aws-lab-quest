import { lazy, Suspense, useState } from "react";
import { useI18n } from "../i18n";
import { localizeFeature } from "../i18n/catalog";
import { Achievements, Certifications, Changelog, Levels } from "../sections/Collections";
import { Library, Mentor, Ranking, Review } from "../sections/Activities";
import { ReviewsMarquee } from "../sections/ReviewsMarquee";
import { Footer } from "../sections/Footer";
import { FinalCta } from "../sections/FinalCta";
import type { LandingData } from "../services/landing-api";
import { World } from "../components/World";
import { Chapter } from "./Chapter";

const Arena = lazy(() => import("../sections/Arena").then(({ Arena }) => ({ default: Arena })));
const Features = lazy(() => import("../sections/Features").then(({ Features }) => ({ default: Features })));
const Stats = lazy(() => import("../sections/Stats").then(({ Stats }) => ({ default: Stats })));

export function Journey({ data, hasData }: { data: LandingData; hasData: boolean }) {
  const [selectedCode, setSelectedCode] = useState<string>();
  const { lang } = useI18n();
  const features = data.features.map((item) => localizeFeature(item, lang));
  const feature = (key: string) => features.find((item) => item.key === key);
  const target = data.certifications.find((item) => item.code === selectedCode) ??
    data.certifications.find((item) => item.badgeImageUrl) ?? data.certifications[0];

  return (
    <>
      <div id="jornada">
        <World sky="day">
          <Chapter index={1}>
            {hasData && <Certifications items={data.certifications} selected={target} onSelect={setSelectedCode} />}
          </Chapter>
        </World>
        <World sky="study">
          <Suspense><Features features={features} questions={data.stats?.questions} /></Suspense>
        </World>
        <World sky="review">
          <Chapter index={3} demo={<Review features={features} />} />
          <Chapter index={4} demo={<Mentor feature={feature("mentor")} />} />
        </World>
        <World sky="arena"><Suspense><Arena feature={feature("arena")} /></Suspense></World>
        <World sky="levels">
          <Chapter index={6}>
            <Ranking feature={feature("leaderboard")} users={data.stats?.users} />
          </Chapter>
          <Levels items={data.levels} />
          <Achievements items={data.achievements} />
        </World>
        <World sky="dusk">
          <Library features={features} items={data.library} />
          {data.stats && <Suspense fallback={null}><Stats stats={data.stats} /></Suspense>}
          {hasData && <ReviewsMarquee reviews={data.reviews} summary={data.reviewsSummary} />}
          <Changelog releases={data.changelog} />
        </World>
      </div>
      <World sky="night">
        <FinalCta certification={target} />
        <Footer data={data} />
      </World>
    </>
  );
}
