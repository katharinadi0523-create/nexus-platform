"use client";

import Link from "next/link";
import { Drawer, Timeline } from "@arco-design/web-react";
import { ChangeTable } from "@/components/agentos/release/change-table";
import { AgentNameLink } from "@/components/agentos/shared/agent-fields";
import { FieldList } from "@/components/agentos/shared/field-list";
import { FORM_DRAWER_ARCO_CLASS, FORM_DRAWER_WIDTH } from "@/components/aiux/patterns/formPageLayout";
import { useAgents } from "@/lib/agentos/agent-store";
import { useReleaseState } from "@/lib/agentos/release-store";
import { AUDIT_CATEGORY_LABEL, SPACE_PEOPLE, type AuditRecord } from "@/lib/mock/agentos/releases";
import { AuditResultDot } from "./audit-result-dot";

const RELATED_LIMIT = 8;
const linkClass = "text-[color:rgb(var(--primary-6))] no-underline";

/** 前后发生了什么：优先看同一个审批，其次看同一个智能体，最后看同一个对象。 */
function findRelated(audits: AuditRecord[], record: AuditRecord) {
  if (record.approvalId) {
    return { title: "同一个申请的全部操作", records: audits.filter((item) => item.approvalId === record.approvalId) };
  }
  if (record.agentId) {
    return { title: "这个智能体的前后操作", records: audits.filter((item) => item.agentId === record.agentId) };
  }
  return { title: "这个对象的前后操作", records: audits.filter((item) => item.object === record.object) };
}

/** 记录多时，取当前这条前后各几条。 */
function around(records: AuditRecord[], id: string) {
  const index = records.findIndex((item) => item.id === id);
  const start = Math.max(0, Math.min(index - RELATED_LIMIT / 2, records.length - RELATED_LIMIT));
  return records.slice(start, start + RELATED_LIMIT);
}

function AuditContent({ record, onSelect }: { record: AuditRecord; onSelect: (record: AuditRecord) => void }) {
  const { audits } = useReleaseState();
  const agent = useAgents().find((item) => item.id === record.agentId);
  const role = SPACE_PEOPLE.find((person) => person.name === record.user)?.role;
  const related = findRelated(audits, record);

  return (
    <div className="flex flex-col gap-6">
      <FieldList
        labelWidth={74}
        fields={[
          { label: "操作人", value: role ? `${record.user}（${role}）` : record.user },
          { label: "时间", value: record.time },
          { label: "操作类型", value: AUDIT_CATEGORY_LABEL[record.category] },
          { label: "结果", value: <AuditResultDot result={record.result} /> },
          { label: "来源", value: record.source },
          { label: "IP 地址", value: record.ip },
          { label: "对象", value: record.object, wide: true },
          ...(agent ? [{ label: "智能体", value: <AgentNameLink agent={agent} />, wide: true }] : []),
          { label: "说明", value: record.detail, wide: true },
          ...(record.approvalId
            ? [
                {
                  label: "审批单",
                  value: (
                    <Link href={`/approvals/${record.approvalId}`} className={linkClass}>
                      {record.approvalId}
                    </Link>
                  ),
                },
              ]
            : []),
          { label: "记录编号", value: record.id },
        ]}
      />
      {record.changes?.length ? (
        <section className="flex flex-col gap-4">
          <h3 className="text-[16px] leading-6 font-semibold text-[color:var(--color-text-1)]">改动内容</h3>
          <ChangeTable changes={record.changes} />
        </section>
      ) : null}
      {related.records.length > 1 ? (
        <section className="flex flex-col gap-4">
          <h3 className="text-[16px] leading-6 font-semibold text-[color:var(--color-text-1)]">{related.title}</h3>
          <Timeline>
            {around(related.records, record.id).map((item) => {
              const current = item.id === record.id;
              return (
                <Timeline.Item key={item.id} label={item.time} dotColor={current ? undefined : "var(--color-text-4)"}>
                  {current ? (
                    <span className="font-semibold">
                      {item.user} {item.action}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelect(item)}
                      className="cursor-pointer border-0 bg-transparent p-0 text-left text-[14px] leading-[22px] text-[color:var(--color-text-1)] hover:text-[color:rgb(var(--primary-6))]"
                    >
                      {item.user} {item.action}
                    </button>
                  )}
                  <span className="ml-2 text-[color:var(--color-text-3)]">{item.object}</span>
                </Timeline.Item>
              );
            })}
          </Timeline>
        </section>
      ) : null}
    </div>
  );
}

export function AuditDrawer({
  record,
  onSelect,
  onClose,
}: {
  record?: AuditRecord;
  onSelect: (record: AuditRecord) => void;
  onClose: () => void;
}) {
  return (
    <Drawer
      className={FORM_DRAWER_ARCO_CLASS}
      width={FORM_DRAWER_WIDTH}
      title={record?.action ?? ""}
      visible={Boolean(record)}
      onCancel={onClose}
      footer={null}
      unmountOnExit
    >
      {record ? <AuditContent record={record} onSelect={onSelect} /> : null}
    </Drawer>
  );
}
