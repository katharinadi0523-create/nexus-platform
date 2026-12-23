"use client";

import { useState } from "react";
import { Button, InputNumber } from "@arco-design/web-react";
import { ScopeEditor } from "@/components/agentos/resource-gateway/scope-editor";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  findIncompleteScope,
  gatewayResourceKindLabel,
  saveGatewayKeyAccess,
  type GatewayKey,
} from "@/lib/mock/agentos/resource-gateway";

type Access = Pick<GatewayKey, "scopes" | "ratePerMinute" | "timeoutSec">;

export function KeyAccessTab({ gatewayKey }: { gatewayKey: GatewayKey }) {
  const [draft, setDraft] = useState<Access>();
  const [submitted, setSubmitted] = useState(false);
  const access: Access = draft ?? gatewayKey;
  const missing = findIncompleteScope(access.scopes);

  const patch = (next: Partial<Access>) =>
    setDraft({ scopes: access.scopes, ratePerMinute: access.ratePerMinute, timeoutSec: access.timeoutSec, ...next });

  const save = () => {
    setSubmitted(true);
    if (missing) return;
    saveGatewayKeyAccess(gatewayKey.id, access);
    setDraft(undefined);
    setSubmitted(false);
    globalMessage.ok("保存");
  };

  return (
    <div className="flex flex-col gap-4">
      <SectionCard
        title="能用哪些资源"
        description="只对这个 Key 生效，保存后下一次调用就按新的范围。凭证的值和数据库不通过网关提供。"
      >
        <div className="max-w-[800px]">
          <ScopeEditor value={access.scopes} onChange={(scopes) => patch({ scopes })} />
          {submitted && missing ? (
            <p role="alert" className="mt-2 text-[14px] leading-[22px] text-[color:rgb(var(--danger-6))]">
              请勾选要开放的{gatewayResourceKindLabel(missing)}
            </p>
          ) : null}
        </div>
      </SectionCard>
      <SectionCard title="限流">
        <div className="flex flex-wrap gap-6">
          <label className="flex flex-col gap-2">
            <span className="text-[14px] leading-[22px] text-[color:var(--color-text-2)]">每分钟最多请求数</span>
            <InputNumber
              min={1}
              max={10000}
              precision={0}
              value={access.ratePerMinute}
              onChange={(value) => patch({ ratePerMinute: value || 1 })}
              style={{ width: 200 }}
            />
          </label>
          <label className="flex flex-col gap-2">
            <span className="text-[14px] leading-[22px] text-[color:var(--color-text-2)]">单次超时</span>
            <InputNumber
              min={1}
              max={600}
              precision={0}
              suffix="秒"
              value={access.timeoutSec}
              onChange={(value) => patch({ timeoutSec: value || 1 })}
              style={{ width: 200 }}
            />
          </label>
        </div>
      </SectionCard>
      <div className="flex items-center gap-3">
        <Button type="primary" disabled={!draft} onClick={save}>
          保存
        </Button>
        {draft ? (
          <Button
            type="secondary"
            onClick={() => {
              setDraft(undefined);
              setSubmitted(false);
            }}
          >
            取消
          </Button>
        ) : null}
      </div>
    </div>
  );
}
