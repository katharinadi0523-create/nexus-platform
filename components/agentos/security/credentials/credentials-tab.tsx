"use client";

import { useState } from "react";
import { Radio } from "@arco-design/web-react";
import { useCredentialVault } from "@/lib/mock/credential-vault";
import { CredentialList } from "./credential-list";
import { CredentialUsagePanel } from "./credential-usage-panel";

type SubView = "list" | "usage";

export function CredentialsTab() {
  const vault = useCredentialVault();
  const [subView, setSubView] = useState<SubView>("list");

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4">
        <Radio.Group
          type="button"
          className="yb-radio-button-group shrink-0"
          value={subView}
          onChange={(next: SubView) => setSubView(next)}
          options={[
            { value: "list", label: "凭证列表" },
            { value: "usage", label: "保护设置和使用记录" },
          ]}
        />
        <p className="min-w-0 flex-1 text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
          访问外部服务用的账号和密钥在这里存一次，模型、数据库、MCP、Skill 和智能体直接选用。别人调用本平台用的 Key 在“API Key 管理”。
        </p>
      </div>
      {subView === "list" ? <CredentialList vault={vault} /> : <CredentialUsagePanel vault={vault} />}
    </div>
  );
}
