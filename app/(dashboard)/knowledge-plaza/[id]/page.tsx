import { KnowledgeDetailPage } from "@/components/agentos/plaza/knowledge/knowledge-detail-page";

export default async function KnowledgeDetailRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <KnowledgeDetailPage id={id} />;
}
