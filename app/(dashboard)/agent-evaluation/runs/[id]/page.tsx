import { RunDetailPage } from "@/components/agentos/evaluation/run-detail-page";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RunDetailPage runId={id} />;
}
