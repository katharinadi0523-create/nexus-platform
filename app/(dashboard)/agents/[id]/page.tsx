import { Suspense } from "react";
import { AgentDetailPage } from "@/components/agentos/agents/agent-detail-page";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <AgentDetailPage id={decodeURIComponent(id)} />
    </Suspense>
  );
}
