import { AgentConfigPage } from "@/components/agentos/agents/agent-config-page";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AgentConfigPage id={id} />;
}
