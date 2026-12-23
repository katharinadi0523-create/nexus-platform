"use client";

import { useMemo, useState } from "react";
import { Modal, Switch } from "@arco-design/web-react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import type { CredentialAuditLog, CredentialSecurityPolicy } from "@/lib/mock/credential-vault";
import type { CredentialVault } from "./credential-list";
import { CREDENTIAL_ACTION_TEXT } from "./credential-text";

const POLICIES: { key: keyof CredentialSecurityPolicy; title: string; description: string; offEffect: string }[] = [
  {
    key: "secretScrubbingEnabled",
    title: "输出里的密钥自动打码",
    description: "运行输出或回复里出现已保存的密钥时，换成占位符并记录。",
    offEffect: "关闭后，密钥可能出现在对话和运行日志里。",
  },
  {
    key: "scrubEncodedVariants",
    title: "编码过的密钥也打码",
    description: "同时识别 Base64、URL 编码后的密钥。需要先开启自动打码。",
    offEffect: "关闭后，编码过的密钥不会被识别。",
  },
  {
    key: "domainAllowlistEnabled",
    title: "只能访问凭证登记的域名",
    description: "用到凭证的请求只能发到它登记的域名，其他地址一律拦截。",
    offEffect: "关闭后，凭证可能被发到没有登记的地址。",
  },
];

const RESULT: Record<CredentialAuditLog["result"], { label: string; color: string }> = {
  success: { label: "成功", color: STATUS_DOT_COLOR.success },
  masked: { label: "已打码", color: STATUS_DOT_COLOR.processing },
  blocked: { label: "已拦截", color: STATUS_DOT_COLOR.failed },
  error: { label: "失败", color: STATUS_DOT_COLOR.failed },
};

const ACTION_OPTIONS = Object.entries(CREDENTIAL_ACTION_TEXT).map(([value, label]) => ({ value, label }));

export function CredentialUsagePanel({ vault }: { vault: CredentialVault }) {
  const { policy, auditLogs, updatePolicy } = vault;
  const [actionFilter, setActionFilter] = useState<string | null>(null);
  const rows = useMemo(
    () => auditLogs.filter((log) => !actionFilter || log.action === actionFilter),
    [auditLogs, actionFilter]
  );

  const toggle = ({ key, title, offEffect }: (typeof POLICIES)[number], enabled: boolean) => {
    if (enabled) {
      updatePolicy({ [key]: true });
      globalMessage.ok("开启");
      return;
    }
    Modal.confirm({
      title: `确定要关闭「${title}」吗？`,
      content: offEffect,
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        updatePolicy({ [key]: false });
        globalMessage.ok("关闭");
      },
    });
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <SectionCard title="保护设置">
        <ul className="divide-y divide-[color:var(--yb-border-2)]">
          {POLICIES.map((item) => (
            <li key={item.key} className="flex items-center justify-between gap-6 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <div className="text-[14px] leading-[22px] font-medium text-[color:var(--color-text-1)]">{item.title}</div>
                <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">{item.description}</p>
              </div>
              <Switch
                checked={policy[item.key] && (item.key !== "scrubEncodedVariants" || policy.secretScrubbingEnabled)}
                disabled={item.key === "scrubEncodedVariants" && !policy.secretScrubbingEnabled}
                aria-label={item.title}
                onChange={(enabled) => toggle(item, enabled)}
              />
            </li>
          ))}
        </ul>
      </SectionCard>
      <SectionCard title="使用记录">
        <DataTable<CredentialAuditLog>
          rows={rows}
          rowKey={(row) => row.id}
          searchPlaceholder="搜索凭证、智能体或内容"
          searchText={(row) => `${row.credentialName} ${row.clawName} ${row.skillName} ${row.detail}`}
          scrollX={1090}
          columns={[
            { title: "时间", width: 160, render: (_: unknown, row) => row.timestamp.slice(0, 16) },
            {
              title: "凭证",
              width: 200,
              render: (_: unknown, row) => (
                <TableEllipsisCell tooltip={row.credentialName}>{row.credentialName}</TableEllipsisCell>
              ),
            },
            {
              title: (
                <TableColumnFilterTitle title="操作类型" options={ACTION_OPTIONS} value={actionFilter} onChange={setActionFilter} />
              ),
              width: 120,
              render: (_: unknown, row) => CREDENTIAL_ACTION_TEXT[row.action],
            },
            { title: "使用方", width: 150, render: (_: unknown, row) => (row.clawName === "-" ? "—" : row.clawName) },
            {
              title: "结果",
              width: 100,
              render: (_: unknown, row) => <ListTableStatusDot color={RESULT[row.result].color} label={RESULT[row.result].label} />,
            },
            {
              title: "内容",
              width: 360,
              render: (_: unknown, row) => <TableEllipsisCell tooltip={row.detail}>{row.detail}</TableEllipsisCell>,
            },
          ]}
        />
      </SectionCard>
    </div>
  );
}
