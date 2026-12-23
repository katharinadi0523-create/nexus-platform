"use client";

import { useState } from "react";
import { Radio } from "@arco-design/web-react";
import { useSecurityControls } from "@/lib/mock/agentos/security-controls";
import { ApprovalRequestsPanel } from "./approval-requests-panel";
import { ApprovalRulesPanel } from "./approval-rules-panel";

type SubView = "requests" | "rules";

export function RiskApprovalTab() {
  const { approvalRequests, approvalRules } = useSecurityControls();
  const [subView, setSubView] = useState<SubView>("rules");
  const pending = approvalRequests.filter((request) => request.status === "pending").length;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4">
        <Radio.Group
          type="button"
          className="yb-radio-button-group shrink-0"
          value={subView}
          onChange={(next: SubView) => setSubView(next)}
          options={[
            { value: "rules", label: "审批规则" },
            { value: "requests", label: pending > 0 ? `审批记录（${pending} 条待处理）` : "审批记录" },
          ]}
        />
        <p className="min-w-0 flex-1 text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
          智能体运行中要做这些动作时先停下，审批通过后才继续。注册、发布和权限变更在“准入与审批”里处理。
        </p>
      </div>
      {subView === "rules" ? (
        <ApprovalRulesPanel rules={approvalRules} />
      ) : (
        <ApprovalRequestsPanel requests={approvalRequests} />
      )}
    </div>
  );
}
