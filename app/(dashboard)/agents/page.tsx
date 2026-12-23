import { Suspense } from "react";
import { AgentListPage } from "@/components/agentos/agents/agent-list-page";

export default function Page() {
  return (
    <Suspense>
      <AgentListPage />
    </Suspense>
  );
}
