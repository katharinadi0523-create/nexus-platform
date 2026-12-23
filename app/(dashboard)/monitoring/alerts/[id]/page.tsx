import { AlertDetailPage } from "@/components/agentos/monitoring/alert-detail-page";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AlertDetailPage id={id} />;
}
