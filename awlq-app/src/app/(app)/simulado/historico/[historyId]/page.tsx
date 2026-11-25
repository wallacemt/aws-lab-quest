import { StudyReviewScreen } from "@/features/study/review/screens/StudyReviewScreen";

type PageProps = {
  params: Promise<{
    historyId: string;
  }>;
};

export default async function SimuladoHistoryReviewPage({ params }: PageProps) {
  const resolvedParams = await params;
  return <StudyReviewScreen historyId={resolvedParams.historyId} />;
}
