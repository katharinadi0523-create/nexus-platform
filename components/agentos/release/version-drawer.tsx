"use client";

import { useState } from "react";
import { Drawer, Select } from "@arco-design/web-react";
import { FieldList } from "@/components/agentos/shared/field-list";
import { FORM_DRAWER_ARCO_CLASS, FORM_DRAWER_WIDTH_MD } from "@/components/aiux/patterns/formPageLayout";
import { VERSION_STATUS_LABEL, type AgentVersion } from "@/lib/mock/agentos/releases";
import { ChangeTable } from "./change-table";
import { VersionEvaluationDot } from "./version-evaluation";

function VersionContent({ version, versions }: { version: AgentVersion; versions: AgentVersion[] }) {
  const others = versions.filter((item) => item.id !== version.id);
  const [baseId, setBaseId] = useState(() => (others.find((item) => item.status === "online") ?? others[0])?.id);
  const base = others.find((item) => item.id === baseId);
  const labels = Array.from(new Set([...version.config, ...(base?.config ?? [])].map((item) => item.label)));
  const valueOf = (source: AgentVersion, label: string) => source.config.find((item) => item.label === label)?.value ?? "无";
  const changes = base
    ? labels
        .map((label) => ({ label, before: valueOf(base, label), after: valueOf(version, label) }))
        .filter((item) => item.before !== item.after)
    : [];

  return (
    <div className="flex flex-col gap-6">
      <FieldList
        labelWidth={74}
        fields={[
          { label: "状态", value: VERSION_STATUS_LABEL[version.status] },
          { label: "评测", value: <VersionEvaluationDot agentId={version.agentId} version={version.version} /> },
          { label: "创建人", value: version.createdBy },
          { label: "创建时间", value: version.createdAt },
          { label: "版本说明", value: version.note, wide: true },
        ]}
      />
      {base ? (
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-[16px] leading-6 font-semibold text-[color:var(--color-text-1)]">和其他版本对比</h3>
            <Select
              value={baseId}
              onChange={setBaseId}
              style={{ width: 200 }}
              options={others.map((item) => ({ value: item.id, label: `${item.version}（${VERSION_STATUS_LABEL[item.status]}）` }))}
            />
          </div>
          {changes.length > 0 ? (
            <ChangeTable changes={changes} beforeTitle={base.version} afterTitle={version.version} />
          ) : (
            <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">配置和 {base.version} 完全一样。</p>
          )}
        </section>
      ) : null}
      <section className="flex flex-col gap-4">
        <h3 className="text-[16px] leading-6 font-semibold text-[color:var(--color-text-1)]">完整配置</h3>
        {version.config.length === 0 ? (
          <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">这个智能体没有可以展示的配置。</p>
        ) : null}
        <FieldList
          columns={1}
          labelWidth={74}
          fields={version.config.map((item) => ({
            label: item.label,
            value: <span className="whitespace-pre-line">{item.value}</span>,
          }))}
        />
      </section>
    </div>
  );
}

export function VersionDrawer({
  version,
  versions,
  agentName,
  onClose,
}: {
  version?: AgentVersion;
  versions: AgentVersion[];
  agentName: string;
  onClose: () => void;
}) {
  return (
    <Drawer
      className={FORM_DRAWER_ARCO_CLASS}
      width={FORM_DRAWER_WIDTH_MD}
      title={version ? `${agentName} ${version.version}` : ""}
      visible={Boolean(version)}
      onCancel={onClose}
      footer={null}
      unmountOnExit
    >
      {version ? <VersionContent key={version.id} version={version} versions={versions} /> : null}
    </Drawer>
  );
}
