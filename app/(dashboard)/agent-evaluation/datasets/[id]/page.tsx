import { DatasetDetailPage } from "@/components/agentos/evaluation/dataset-detail-page";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DatasetDetailPage datasetId={id} />;
}
