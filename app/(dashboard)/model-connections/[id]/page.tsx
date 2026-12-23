import { ModelServiceDetail } from "@/components/agentos/model-connections/model-service-detail";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ModelServiceDetail id={decodeURIComponent(id)} />;
}
