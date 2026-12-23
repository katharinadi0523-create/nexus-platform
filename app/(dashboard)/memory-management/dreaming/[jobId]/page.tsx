import { DreamDetailPage } from "@/components/agentos/memory/dream-detail-page";

export default async function DreamingJobDetailPage({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  return <DreamDetailPage id={jobId} />;
}
