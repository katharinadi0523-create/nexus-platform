import { DatabaseConfigPage } from "@/components/agentos/database/database-config-page";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DatabaseConfigPage id={id} />;
}
