import { GatewayKeyPage } from "@/components/agentos/resource-gateway/gateway-key-page";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <GatewayKeyPage id={id} />;
}
