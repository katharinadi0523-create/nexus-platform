"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Button, Link as ArcoLink, Modal } from "@arco-design/web-react";
import { IconPlus } from "@arco-design/web-react/icon";
import { DataTable } from "@/components/agentos/shared/data-table";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { LIST_TABLE_NAME_LINK_CLASSNAME } from "@/components/aiux/patterns/listTableNameLink";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { useAgents } from "@/lib/agentos/agent-store";
import {
  addModelConnection,
  CONNECTION_STATUS_LABEL,
  findModelProvider,
  markModelConnectionTest,
  MODEL_KIND_LABEL,
  removeModelConnection,
  updateModelConnection,
  useModelConnections,
  type ConnectionStatus,
  type ModelConnection,
  type ModelKind,
} from "@/lib/mock/agentos/model-connections";
import { agentsUsing, getServiceStats, routesUsing, useModelAccessMap, useModelRoutes } from "@/lib/mock/agentos/model-routes";
import { ModelConnectionDrawer } from "./model-connection-drawer";
import { ServiceHealthDot } from "./model-fields";

const STATUS_COLOR: Record<ConnectionStatus, string> = {
  ok: STATUS_DOT_COLOR.success,
  failed: STATUS_DOT_COLOR.failed,
  untested: STATUS_DOT_COLOR.stopped,
};

function kindSummary(record: ModelConnection) {
  const kinds = [...new Set(record.models.map((item) => item.kind))];
  return kinds.map((kind) => MODEL_KIND_LABEL[kind]).join("、");
}

/** 接进来的模型服务：连得上吗、现在好不好用、谁能用。 */
export function ModelServiceList() {
  const agents = useAgents();
  const routes = useModelRoutes();
  const access = useModelAccessMap();
  const rows = useModelConnections();
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [kindFilter, setKindFilter] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<ModelConnection | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      rows.filter((row) => {
        if (statusFilter && row.status !== statusFilter) return false;
        if (kindFilter && !row.models.some((item) => item.kind === kindFilter)) return false;
        return true;
      }),
    [rows, statusFilter, kindFilter]
  );

  const openCreate = () => {
    setEditing(null);
    setDrawerOpen(true);
  };

  const openEdit = (row: ModelConnection) => {
    setEditing(row);
    setDrawerOpen(true);
  };

  const testRow = (row: ModelConnection) => {
    setTestingId(row.id);
    window.setTimeout(() => {
      const ok = row.status !== "failed";
      markModelConnectionTest(row.id, ok, row.failReason);
      setTestingId(null);
      if (ok) globalMessage.ok("测试");
      else {
        Modal.info({
          title: "连接失败",
          content: row.failReason ?? "连接未通过，请核对地址和凭证后重试。",
        });
      }
    }, 600);
  };

  const showReason = (row: ModelConnection) => {
    Modal.info({
      title: "连接失败原因",
      content: row.failReason ?? "连接未通过，请核对地址和凭证后重试。",
    });
  };

  const confirmDelete = (row: ModelConnection) => {
    const names = agentsUsing(row, routes).flatMap((id) => agents.find((agent) => agent.id === id)?.name ?? []);
    const inRoutes = routesUsing(routes, row.id);
    if (inRoutes.length) {
      Modal.warning({
        title: `「${row.name}」还不能删除`,
        content: `这些路由正在用它的模型：${inRoutes.map((route) => route.name).join("、")}。请先在路由里换成别的模型。`,
        okText: "知道了",
      });
      return;
    }
    Modal.confirm({
      title: `确定要删除「${row.name}」吗？`,
      content:
        names.length > 0
          ? `删除后不可恢复。以下智能体正在使用该连接：${names.join("、")}。`
          : "删除后不可恢复，该连接当前没有被智能体使用。",
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        removeModelConnection(row.id);
        globalMessage.ok("删除");
      },
    });
  };

  return (
    <>
        <DataTable
          rows={filtered}
          rowKey={(row) => row.id}
          searchPlaceholder="搜索名称或服务商"
          searchText={(row) => `${row.name} ${findModelProvider(row.providerId)?.name ?? ""}`}
          scrollX={1130}
          actions={
            <Button type="primary" icon={<IconPlus />} onClick={openCreate}>
              接入模型
            </Button>
          }
          columns={[
            {
              title: "名称",
              width: 160,
              render: (_: unknown, row: ModelConnection) => (
                <Link href={`/model-connections/${row.id}`} className={LIST_TABLE_NAME_LINK_CLASSNAME}>
                  {row.name}
                </Link>
              ),
            },
            {
              title: "服务商",
              width: 190,
              render: (_: unknown, row: ModelConnection) => findModelProvider(row.providerId)?.name ?? "—",
            },
            {
              title: (
                <TableColumnFilterTitle
                  title="类型"
                  options={(Object.keys(MODEL_KIND_LABEL) as ModelKind[]).map((kind) => ({
                    label: MODEL_KIND_LABEL[kind],
                    value: kind,
                  }))}
                  value={kindFilter}
                  onChange={setKindFilter}
                />
              ),
              width: 98,
              render: (_: unknown, row: ModelConnection) => kindSummary(row),
            },
            { title: "模型数", width: 74, render: (_: unknown, row: ModelConnection) => row.models.length },
            {
              title: (
                <TableColumnFilterTitle
                  title="连接"
                  options={(Object.keys(CONNECTION_STATUS_LABEL) as ConnectionStatus[]).map((status) => ({
                    label: CONNECTION_STATUS_LABEL[status],
                    value: status,
                  }))}
                  value={statusFilter}
                  onChange={setStatusFilter}
                />
              ),
              width: 172,
              render: (_: unknown, row: ModelConnection) => (
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <ListTableStatusDot color={STATUS_COLOR[row.status]} label={CONNECTION_STATUS_LABEL[row.status]} />
                  {row.status === "failed" ? (
                    <ArcoLink onClick={() => showReason(row)}>查看原因</ArcoLink>
                  ) : null}
                </span>
              ),
            },
            {
              title: "服务状态",
              width: 120,
              render: (_: unknown, row: ModelConnection) => <ServiceHealthDot health={getServiceStats(row).health} />,
            },
            {
              title: "谁能调用",
              width: 120,
              render: (_: unknown, row: ModelConnection) => {
                const rule = access[row.id];
                return !rule || rule.scope === "all" ? "全部智能体" : `${rule.agentIds.length} 个智能体`;
              },
            },
            {
              title: "正在使用",
              width: 100,
              render: (_: unknown, row: ModelConnection) => `${agentsUsing(row, routes).length} 个`,
            },
            {
              title: "操作",
              width: 160,
              fixed: "right",
              render: (_: unknown, row: ModelConnection) => (
                <span className="service-manage-actions inline-flex items-center gap-3">
                  <ArcoLink disabled={testingId === row.id} onClick={() => testRow(row)}>
                    {testingId === row.id ? "测试中" : "测试连接"}
                  </ArcoLink>
                  <ArcoLink onClick={() => openEdit(row)}>编辑</ArcoLink>
                  <ArcoLink status="error" onClick={() => confirmDelete(row)}>
                    删除
                  </ArcoLink>
                </span>
              ),
            },
          ]}
        />
      <ModelConnectionDrawer
        visible={drawerOpen}
        record={editing}
        onClose={() => setDrawerOpen(false)}
        onSubmit={(input) => {
          if (editing) {
            updateModelConnection(editing.id, input);
            globalMessage.ok("保存");
          } else {
            addModelConnection(input);
            globalMessage.ok("创建");
          }
        }}
      />
    </>
  );
}
