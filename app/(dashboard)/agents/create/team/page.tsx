import { Suspense } from "react";
import { TeamAgentForm } from "@/components/agentos/agents/team-agent-form";

export default function Page() {
  return (
    <Suspense>
      <TeamAgentForm />
    </Suspense>
  );
}
