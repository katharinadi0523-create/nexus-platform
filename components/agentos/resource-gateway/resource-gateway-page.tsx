"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, Button, Link as ArcoLink, Modal, Switch } from "@arco-design/web-react";
import { IconPlus } from "@arco-design/web-react/icon";
import { CreateKeyDrawer } from "@/components/agentos/resource-gateway/create-key-drawer";
import { confirmDeleteKey, toggleKey } from "@/components/agentos/resource-gateway/key-actions";
import { KeySecretModal } from "@/components/agentos/resource-gateway/key-secret-modal";
import { KeyStatusDot } from "@/components/agentos/resource-gateway/key-status-dot";
import { CopyBlock } from "@/components/agentos/shared/copy-block";
import { DataTable } from "@/components/agentos/shared/data-table";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { LIST_TABLE_NAME_LINK_CLASSNAME } from "@/components/aiux/patterns/listTableNameLink";
import {
  createGatewayKey,
  GATEWAY_KEY_TYPE_LABEL,
  GATEWAY_URL,
  gatewayKeyHref,
  setGatewayEnabled,
  summarizeGatewayScopes,
  useGatewayEnabled,
  useGatewayKeys,
  type GatewayKey,
  type GatewayKeyType,
} from "@/lib/mock/agentos/resource-gateway";

const TYPE_OPTIONS = (Object.keys(GATEWAY_KEY_TYPE_LABEL) as GatewayKeyType[]).map((value) => ({
  value,
  label: GATEWAY_KEY_TYPE_LABEL[value],
}));

const STATUS_OPTIONS = [
  { value: "enabled", label: "启用中" },
  { value: "disabled", label: "已停用" },
];

export function ResourceGatewayPage() {
  const router = useRouter();
  const enabled = useGatewayEnabled();
  const keys = useGatewayKeys();
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [secret, setSecret] = useState<string>();

  const rows = useMemo(
    () =>
      keys.filter(
        (key) =>
          (!typeFilter || key.type === typeFilter) &&
          (!statusFilter || (key.enabled ? "enabled" : "disabled") === statusFilter)
      ),
    [keys, typeFilter, statusFilter]
  );

  const toggleGateway = (next: boolean) => {
    if (next) {
      setGatewayEnabled(true);
      globalMessage.ok("开启");
      return;
    }
    const online = keys.reduce((sum, key) => sum + key.clients.length, 0);
    Modal.confirm({
      title: "确定要关闭资源网关吗？",
      content: `关闭后所有 Key 都不能调用本空间的资源，当前 ${online} 个在线连接会断开。各个 Key 的设置会保留。`,
      okText: "关闭",
      cancelText: "取消",
      onOk: () => {
        setGatewayEnabled(false);
        globalMessage.ok("关闭");
      },
    });
  };

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title="资源网关"
        extra={
          <label className="flex items-center gap-2 text-[14px] leading-[22px] text-[color:var(--color-text-2)]">
            {enabled ? "已开启" : "已关闭"}
            <Switch checked={enabled} onChange={toggleGateway} aria-label="资源网关开关" />
          </label>
        }
      />
      <div className="flex min-w-0 flex-1 flex-col gap-4 p-6">
        <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
          平台外的 Agent 和系统从这里使用本空间的技能、连接器和知识库。每个人、每个系统各建一个 Key，能用什么、用了多少都分开算。
        </p>
        <div className="flex min-w-0 items-center gap-4">
          <span className="shrink-0 text-[14px] leading-[22px] text-[color:var(--color-text-3)]">网关地址</span>
          <div className="w-full max-w-[640px] min-w-0">
            <CopyBlock text={GATEWAY_URL} label="网关地址" />
          </div>
        </div>
        {enabled ? null : <Alert type="warning" content="资源网关已关闭，下面的 Key 都不能调用资源。" />}
        <DataTable
          rows={rows}
          rowKey={(row) => row.id}
          searchPlaceholder="搜索 Key 名称或创建人"
          searchText={(row) => `${row.name} ${row.owner}`}
          scrollX={1164}
          actions={
            <Button type="primary" icon={<IconPlus />} onClick={() => setCreating(true)}>
              创建 Key
            </Button>
          }
          columns={[
            {
              title: "Key 名称",
              width: 160,
              render: (_: unknown, row: GatewayKey) => (
                <Link href={gatewayKeyHref(row.id)} className={LIST_TABLE_NAME_LINK_CLASSNAME}>
                  {row.name}
                </Link>
              ),
            },
            {
              title: <TableColumnFilterTitle title="类型" options={TYPE_OPTIONS} value={typeFilter} onChange={setTypeFilter} />,
              width: 132,
              render: (_: unknown, row: GatewayKey) => GATEWAY_KEY_TYPE_LABEL[row.type],
            },
            { title: "创建人", dataIndex: "owner", width: 80 },
            {
              title: "能用的资源",
              width: 176,
              render: (_: unknown, row: GatewayKey) => {
                const summary = summarizeGatewayScopes(row.scopes);
                return <TableEllipsisCell tooltip={summary}>{summary}</TableEllipsisCell>;
              },
            },
            { title: "在线连接", width: 100, render: (_: unknown, row: GatewayKey) => row.clients.length },
            { title: "今日调用", width: 100, render: (_: unknown, row: GatewayKey) => row.todayCalls },
            { title: "最近使用", width: 156, render: (_: unknown, row: GatewayKey) => row.lastUsedAt ?? "—" },
            {
              title: (
                <TableColumnFilterTitle title="状态" options={STATUS_OPTIONS} value={statusFilter} onChange={setStatusFilter} />
              ),
              width: 96,
              render: (_: unknown, row: GatewayKey) => <KeyStatusDot enabled={row.enabled} />,
            },
            {
              title: "操作",
              width: 164,
              fixed: "right",
              render: (_: unknown, row: GatewayKey) => (
                <span className="service-manage-actions inline-flex items-center gap-3">
                  <ArcoLink onClick={() => router.push(gatewayKeyHref(row.id, "access"))}>设置资源</ArcoLink>
                  <ArcoLink onClick={() => toggleKey(row)}>{row.enabled ? "停用" : "启用"}</ArcoLink>
                  {row.type === "gateway" ? (
                    <ArcoLink status="error" onClick={() => confirmDeleteKey(row)}>
                      删除
                    </ArcoLink>
                  ) : null}
                </span>
              ),
            },
          ]}
        />
      </div>
      <CreateKeyDrawer
        visible={creating}
        existingNames={keys.map((key) => key.name)}
        onClose={() => setCreating(false)}
        onSubmit={({ name, scopes, ratePerMinute }) => setSecret(createGatewayKey(name, { scopes, ratePerMinute }))}
      />
      <KeySecretModal secret={secret} onClose={() => setSecret(undefined)} />
    </div>
  );
}
