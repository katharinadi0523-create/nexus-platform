"use client";

import { useMemo, useState } from "react";
import { Button, Link as ArcoLink, Modal } from "@arco-design/web-react";
import { IconPlus } from "@arco-design/web-react/icon";
import { DataTable } from "@/components/agentos/shared/data-table";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { LIST_TABLE_NAME_LINK_CLASSNAME } from "@/components/aiux/patterns/listTableNameLink";
import { getClawName, type ServiceCredentialItem, type useCredentialVault } from "@/lib/mock/credential-vault";
import { CreateCredentialDrawer, RotateCredentialDrawer, ScopeCredentialDrawer } from "./credential-drawers";
import { CredentialDetailDrawer } from "./credential-detail-drawer";
import { CREDENTIAL_USAGE_TEXT } from "./credential-text";

export type CredentialVault = ReturnType<typeof useCredentialVault>;

type CredentialState = "valid" | "untested" | "error" | "disabled";

const STATE_LABEL: Record<CredentialState, string> = {
  valid: "正常",
  untested: "未检测",
  error: "连接异常",
  disabled: "已停用",
};

const STATE_COLOR: Record<CredentialState, string> = {
  valid: STATUS_DOT_COLOR.running,
  untested: STATUS_DOT_COLOR.warning,
  error: STATUS_DOT_COLOR.failed,
  disabled: STATUS_DOT_COLOR.stopped,
};

function stateOf(item: ServiceCredentialItem): CredentialState {
  return item.status === "disabled" ? "disabled" : item.healthStatus;
}

export function CredentialStateDot({ item }: { item: ServiceCredentialItem }) {
  const state = stateOf(item);
  return <ListTableStatusDot color={STATE_COLOR[state]} label={STATE_LABEL[state]} />;
}

export function credentialScopeText(item: ServiceCredentialItem) {
  return item.scope === "workspace_public" ? "全空间可用" : item.boundClawIds.map(getClawName).join("、");
}

const toOptions = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }));
const USAGE_OPTIONS = toOptions(CREDENTIAL_USAGE_TEXT);
const STATE_OPTIONS = toOptions(STATE_LABEL);
const SCOPE_OPTIONS = [
  { value: "workspace_public", label: "全空间可用" },
  { value: "claw_specific", label: "指定智能体" },
];

type DrawerKind = "detail" | "rotate" | "scope";

export function CredentialList({ vault }: { vault: CredentialVault }) {
  const { credentials } = vault;
  const [usageFilter, setUsageFilter] = useState<string | null>(null);
  const [scopeFilter, setScopeFilter] = useState<string | null>(null);
  const [stateFilter, setStateFilter] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [opened, setOpened] = useState<{ kind: DrawerKind; id: string } | null>(null);

  const rows = useMemo(
    () =>
      credentials.filter(
        (item) =>
          (!usageFilter || (item.usage ?? "skill") === usageFilter) &&
          (!scopeFilter || item.scope === scopeFilter) &&
          (!stateFilter || stateOf(item) === stateFilter)
      ),
    [credentials, usageFilter, scopeFilter, stateFilter]
  );

  const target = (kind: DrawerKind) =>
    opened?.kind === kind ? (credentials.find((item) => item.id === opened.id) ?? null) : null;

  const testConnection = (item: ServiceCredentialItem) => {
    const { ok, message } = vault.testCredentialConnection(item.id);
    if (ok) globalMessage.ok("检测");
    else globalMessage.warning(message);
  };

  const toggle = (item: ServiceCredentialItem) => {
    if (item.status === "disabled") {
      vault.toggleCredentialStatus(item.id);
      globalMessage.ok("启用");
      return;
    }
    Modal.confirm({
      title: `确定要停用「${item.name}」吗？`,
      content: `停用后「${item.skillName}」不能再用它访问${item.serviceName}，之后可以重新启用。`,
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        vault.toggleCredentialStatus(item.id);
        globalMessage.ok("停用");
      },
    });
  };

  const confirmDelete = (item: ServiceCredentialItem) =>
    Modal.confirm({
      title: `确定要删除「${item.name}」吗？`,
      content: `删除后不能恢复，「${item.skillName}」会失去访问权限。`,
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        vault.deleteCredential(item.id);
        setOpened(null);
        globalMessage.ok("删除");
      },
    });

  return (
    <>
      <DataTable<ServiceCredentialItem>
        rows={rows}
        rowKey={(row) => row.id}
        searchPlaceholder="搜索名称、服务或使用方"
        searchText={(row) => `${row.name} ${row.serviceName} ${row.skillName} ${row.allowedDomain}`}
        scrollX={1210}
        actions={
          <Button type="primary" icon={<IconPlus />} onClick={() => setCreating(true)}>
            创建凭证
          </Button>
        }
        columns={[
          {
            title: "凭证名称",
            width: 210,
            render: (_: unknown, row) => (
              <button
                type="button"
                title={row.name}
                className={`${LIST_TABLE_NAME_LINK_CLASSNAME} max-w-full cursor-pointer text-left`}
                onClick={() => setOpened({ kind: "detail", id: row.id })}
              >
                {row.name}
              </button>
            ),
          },
          {
            title: <TableColumnFilterTitle title="用途" options={USAGE_OPTIONS} value={usageFilter} onChange={setUsageFilter} />,
            width: 100,
            render: (_: unknown, row) => CREDENTIAL_USAGE_TEXT[row.usage ?? "skill"],
          },
          {
            title: "使用方",
            width: 180,
            render: (_: unknown, row) => <TableEllipsisCell tooltip={row.skillName}>{row.skillName}</TableEllipsisCell>,
          },
          {
            title: "能访问的域名",
            width: 190,
            render: (_: unknown, row) => <TableEllipsisCell tooltip={row.allowedDomain}>{row.allowedDomain}</TableEllipsisCell>,
          },
          {
            title: (
              <TableColumnFilterTitle title="可用范围" options={SCOPE_OPTIONS} value={scopeFilter} onChange={setScopeFilter} />
            ),
            width: 160,
            render: (_: unknown, row) => (
              <TableEllipsisCell tooltip={credentialScopeText(row)}>{credentialScopeText(row)}</TableEllipsisCell>
            ),
          },
          {
            title: <TableColumnFilterTitle title="状态" options={STATE_OPTIONS} value={stateFilter} onChange={setStateFilter} />,
            width: 110,
            render: (_: unknown, row) => <CredentialStateDot item={row} />,
          },
          {
            title: "操作",
            width: 260,
            fixed: "right",
            render: (_: unknown, row) => (
              <span className="service-manage-actions inline-flex items-center gap-3">
                <ArcoLink disabled={row.status === "disabled"} onClick={() => testConnection(row)}>
                  检测
                </ArcoLink>
                <ArcoLink onClick={() => setOpened({ kind: "rotate", id: row.id })}>更换</ArcoLink>
                <ArcoLink onClick={() => setOpened({ kind: "scope", id: row.id })}>范围</ArcoLink>
                <ArcoLink onClick={() => toggle(row)}>{row.status === "enabled" ? "停用" : "启用"}</ArcoLink>
                <ArcoLink status="error" onClick={() => confirmDelete(row)}>
                  删除
                </ArcoLink>
              </span>
            ),
          },
        ]}
      />
      <CreateCredentialDrawer visible={creating} vault={vault} onClose={() => setCreating(false)} />
      <RotateCredentialDrawer credential={target("rotate")} vault={vault} onClose={() => setOpened(null)} />
      <ScopeCredentialDrawer credential={target("scope")} vault={vault} onClose={() => setOpened(null)} />
      <CredentialDetailDrawer credential={target("detail")} auditLogs={vault.auditLogs} onClose={() => setOpened(null)} />
    </>
  );
}
