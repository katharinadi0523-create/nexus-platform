import { redirect } from "next/navigation";

const MOVED: Record<string, string> = {
  usage: "/cost-analysis?metric=tokens",
  quota: "/quotas",
};

/** 旧地址，服务监控拆到了监控告警、成本分析和资源配额。单个服务的详情页还在这个目录下。 */
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  redirect(MOVED[tab ?? ""] ?? "/monitoring");
}
