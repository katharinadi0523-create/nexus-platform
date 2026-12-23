import { Suspense } from "react";
import { ConnectAgentPage } from "@/components/agentos/agents/connect-agent-page";

export default function Page() {
  return (
    <Suspense>
      <ConnectAgentPage />
    </Suspense>
  );
}
