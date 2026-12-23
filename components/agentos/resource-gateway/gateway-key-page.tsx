"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Alert, Button } from "@arco-design/web-react";
import { confirmDeleteKey, confirmRegenerateKey, toggleKey } from "@/components/agentos/resource-gateway/key-actions";
import { KeyAccessTab } from "@/components/agentos/resource-gateway/key-access-tab";
import { KeyCallsTab } from "@/components/agentos/resource-gateway/key-calls-tab";
import { KeyOverviewTab } from "@/components/agentos/resource-gateway/key-overview-tab";
import { KeySecretModal } from "@/components/agentos/resource-gateway/key-secret-modal";
import { KeyStatusDot } from "@/components/agentos/resource-gateway/key-status-dot";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { gatewayKeyHref, useGatewayEnabled, useGatewayKey } from "@/lib/mock/agentos/resource-gateway";

const LIST_PATH = "/resource-gateway";

const TABS = [
  { key: "overview", title: "概览" },
  { key: "access", title: "能用的资源" },
  { key: "calls", title: "调用记录" },
];

export function GatewayKeyPage({ id }: { id: string }) {
  const router = useRouter();
  const requestedTab = useSearchParams().get("tab");
  const gatewayEnabled = useGatewayEnabled();
  const gatewayKey = useGatewayKey(id);
  const [secret, setSecret] = useState<string>();

  if (!gatewayKey) {
    return (
      <div className="flex h-full flex-col bg-[color:var(--color-bg-2)]">
        <PageHeader title="资源网关" backHref={LIST_PATH} />
        <PageLevelEmpty description="没有找到这个 Key，可能已经被删除" />
      </div>
    );
  }

  const tab = TABS.some((item) => item.key === requestedTab) ? requestedTab : "overview";

  return (
    <div className="flex h-full min-h-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title={gatewayKey.name}
        status={<KeyStatusDot enabled={gatewayKey.enabled} />}
        backHref={LIST_PATH}
        tabs={TABS}
        activeTab={tab ?? undefined}
        onTabChange={(key) => router.replace(gatewayKeyHref(gatewayKey.id, key))}
        extra={
          <>
            {gatewayKey.type === "gateway" ? (
              <>
                <Button type="secondary" onClick={() => confirmDeleteKey(gatewayKey, () => router.push(LIST_PATH))}>
                  删除
                </Button>
                <Button type="secondary" onClick={() => confirmRegenerateKey(gatewayKey, setSecret)}>
                  重新生成
                </Button>
              </>
            ) : null}
            <Button type="secondary" onClick={() => toggleKey(gatewayKey)}>
              {gatewayKey.enabled ? "停用" : "启用"}
            </Button>
          </>
        }
      />
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto p-6">
        {gatewayEnabled ? null : <Alert className="shrink-0" type="warning" content="资源网关已关闭，这个 Key 现在不能调用资源。" />}
        {tab === "overview" ? <KeyOverviewTab gatewayKey={gatewayKey} /> : null}
        {tab === "access" ? <KeyAccessTab key={gatewayKey.id} gatewayKey={gatewayKey} /> : null}
        {tab === "calls" ? <KeyCallsTab gatewayKey={gatewayKey} /> : null}
      </div>
      <KeySecretModal secret={secret} onClose={() => setSecret(undefined)} />
    </div>
  );
}
