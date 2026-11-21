import { StudyReviewScreen } from "@/features/study/review/screens/StudyReviewScreen";

export default async function StudyHistoryReviewPage({ params }: { params: Promise<{ historyId: string }> }) {
  const { historyId } = await params;
  return <StudyReviewScreen historyId={historyId} />;
}
