"use client";

import { useState } from "react";
import { Button, Modal, Radio, Table } from "@arco-design/web-react";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { promoteCanary, setCanaryPercent, stopCanary, type AgentRelease } from "@/lib/agentos/release-store";
import { CANARY_COMPARISONS, type AgentVersion, type CanaryComparison } from "@/lib/mock/agentos/releases";
import { ReasonModal } from "./reason-modal";
import { CANARY_PERCENTS } from "./release-drawer";

/** 灰度中的版本：看两个版本的表现，再决定扩大、全量或终止。 */
export function CanaryCard({ release, canary }: { release: AgentRelease; canary: AgentVersion }) {
  const { agent, online } = release;
  const [stopping, setStopping] = useState(false);
  const comparison = CANARY_COMPARISONS[canary.id];
  const onlineName = online?.version ?? "线上版本";

  const promote = () =>
    Modal.confirm({
      title: `确定要全量发布 ${canary.version} 吗？`,
      content: `之后的新会话都使用 ${canary.version}，${onlineName} 退为历史版本，需要时可以回滚。`,
      okText: "全量发布",
      cancelText: "取消",
      onOk: () => {
        promoteCanary(agent, canary);
        globalMessage.ok("发布");
      },
    });

  return (
    <SectionCard
      title={`${canary.version} 灰度中`}
      description={`${canary.releasedAt} 开始，${canary.canaryPercent}% 的新会话使用 ${canary.version}，其余使用 ${onlineName}`}
      extra={
        <div className="flex items-center gap-2">
          <Button type="secondary" onClick={() => setStopping(true)}>
            终止灰度
          </Button>
          <Button type="primary" onClick={promote}>
            全量发布
          </Button>
        </div>
      }
    >
      <div className="mb-4 flex items-center gap-4">
        <span className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">灰度比例</span>
        <Radio.Group
          type="button"
          value={canary.canaryPercent}
          options={CANARY_PERCENTS.map((value) => ({ value, label: `${value}%` }))}
          onChange={(value: number) => {
            setCanaryPercent(agent, canary, value);
            globalMessage.ok("调整");
          }}
        />
      </div>
      {comparison ? (
        <Table<CanaryComparison>
          className="service-detail-table"
          border={false}
          pagination={false}
          rowKey="label"
          data={comparison}
          columns={[
            { title: "灰度期间表现", dataIndex: "label" },
            { title: `${canary.version}（灰度）`, dataIndex: "canary" },
            { title: `${onlineName}（线上）`, dataIndex: "online" },
          ]}
        />
      ) : (
        <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">刚开始灰度，还没有会话数据。</p>
      )}
      <ReasonModal
        title={`确定要终止 ${canary.version} 的灰度吗？`}
        description={`所有新会话改回使用 ${onlineName}，已经开始的会话不受影响。`}
        placeholder="例如：灰度期间成功率下降"
        okText="终止灰度"
        visible={stopping}
        onClose={() => setStopping(false)}
        onSubmit={(reason) => {
          stopCanary(agent, canary, reason);
          globalMessage.ok("终止");
        }}
      />
    </SectionCard>
  );
}
