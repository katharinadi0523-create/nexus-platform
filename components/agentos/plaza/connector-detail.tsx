"use client";

import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { toast } from "sonner";
import { ConnectorLogo } from "@/components/agentos/plaza/plaza-logos";
import { CredentialSelect } from "@/components/agentos/shared/credential-select";
import { Button } from "@/components/ui/button";
import {
  addConnectorToSpace,
  useAddedConnectors,
  type PlazaConnector,
} from "@/lib/mock/agentos/plaza";

export function ConnectorDetail({
  connector,
  onBack,
}: {
  connector: PlazaConnector;
  onBack: () => void;
}) {
  const addedIds = useAddedConnectors();
  const added = addedIds.includes(connector.id);
  const [credentialId, setCredentialId] = useState<string | undefined>();
  const needsCredential = Boolean(connector.credential);

  const handleAdd = () => {
    if (needsCredential && !credentialId) {
      toast.error("请先选择凭证");
      return;
    }
    addConnectorToSpace(connector.id);
    toast.success(`已将「${connector.name}」添加到空间`);
  };

  return (
    <section className="relative min-h-[calc(100vh-56px)] bg-white">
      <div className="flex h-[56px] items-center justify-between border-b border-[#ebeef5] px-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-[16px] font-semibold text-[#0f131f] transition-colors hover:text-[#184ff2]"
        >
          <span className="inline-flex size-7 items-center justify-center rounded-[4px] border border-[#dfe2eb] bg-white text-[#292f42]">
            <ChevronLeft className="size-4" />
          </span>
          <span>返回</span>
        </button>
        <Button
          type="button"
          disabled={added}
          className="h-8 rounded-[4px] bg-[#184ff2] px-4 text-[14px] font-normal text-white shadow-none hover:bg-[#1340cc] disabled:bg-[#eefaf3] disabled:text-[#009a29]"
          onClick={handleAdd}
        >
          {added ? "已添加" : "添加到空间"}
        </Button>
      </div>

      <div className="mx-auto max-w-[820px] space-y-6 px-6 py-8">
        <div className="flex items-start gap-4">
          <ConnectorLogo />
          <div className="min-w-0 flex-1">
            <h1 className="text-[24px] font-semibold leading-8 text-[#0f131f]">{connector.name}</h1>
            <p className="mt-2 text-[14px] leading-[22px] text-[#4e5969]">{connector.description}</p>
            <p className="mt-2 text-[13px] text-[#646c85]">由 {connector.publisher} 发布 · {connector.publishedAt}</p>
          </div>
        </div>

        <div>
          <h2 className="mb-3 text-[16px] font-semibold text-[#0f131f]">能做什么</h2>
          {connector.tools.length > 0 ? (
            <ul className="divide-y divide-[#ebeef5] rounded-[8px] border border-[#e2e8f0]">
              {connector.tools.map((tool) => (
                <li key={tool.name} className="px-4 py-3">
                  <p className="text-[14px] font-medium text-[#0f131f]">{tool.name}</p>
                  <p className="mt-1 text-[13px] leading-5 text-[#646c85]">{tool.description}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-[#646c85]">暂未列出工具。</p>
          )}
        </div>

        <div>
          <h2 className="mb-3 text-[16px] font-semibold text-[#0f131f]">需要的凭证</h2>
          {connector.credential ? (
            <div className="space-y-3 rounded-[8px] border border-[#e2e8f0] p-4">
              <p className="text-[13px] leading-5 text-[#4e5969]">
                变量名 {connector.credential.envKey}，允许访问 {connector.credential.allowedDomain}。
              </p>
              {!added ? (
                <CredentialSelect
                  value={credentialId}
                  onChange={setCredentialId}
                  usedFor={connector.name}
                  defaults={{
                    name: connector.credential.label,
                    envKey: connector.credential.envKey,
                    allowedDomain: connector.credential.allowedDomain,
                  }}
                />
              ) : (
                <p className="text-[13px] text-[#009a29]">已添加到空间。</p>
              )}
            </div>
          ) : (
            <p className="text-[13px] text-[#646c85]">这个连接器不需要凭证。</p>
          )}
        </div>
      </div>
    </section>
  );
}
