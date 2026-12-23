"use client";

import { useState } from "react";
import { Button, Drawer, Link as ArcoLink, Modal, Switch } from "@arco-design/web-react";
import { IconPlus } from "@arco-design/web-react/icon";
import { AgentNameLink } from "@/components/agentos/shared/agent-fields";
import { DataTable } from "@/components/agentos/shared/data-table";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { FORM_DRAWER_WIDTH_MD } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { useAgents } from "@/lib/agentos/agent-store";
import { useModelConnections } from "@/lib/mock/agentos/model-connections";
import {
  canCall,
  getServiceStats,
  parseModelRef,
  removeModelRoute,
  ROUTE_CONDITION_LABEL,
  routeModels,
  setModelRouteEnabled,
  useModelAccessMap,
  useModelRoutes,
  type ModelRef,
  type ModelRoute,
} from "@/lib/mock/agentos/model-routes";
import { modelRefLabel, ServiceHealthDot } from "./model-fields";
import { ModelRouteDrawer } from "./model-route-drawer";

const HEADING = "mb-2 text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]";
const ROW = "flex items-center justify-between gap-4 border-t border-[color:var(--color-border-1)] py-2 text-[14px] leading-[22px] first:border-t-0";

function RouteDetail({ route }: { route: ModelRoute }) {
  const connections = useModelConnections();
  const access = useModelAccessMap();
  const agents = useAgents();
  const users = agents.filter((agent) => route.agentIds.includes(agent.id));
  const blocked = users.flatMap((agent) =>
    routeModels(route)
      .filter((ref) => !canCall(access[parseModelRef(ref).connectionId], agent.id))
      .map((ref) => `${agent.name} 没有 ${modelRefLabel(connections, ref)} 的调用权限，切到它时会跳过`)
  );
  const row = (note: string, ref: ModelRef) => {
    const connection = connections.find((item) => item.id === parseModelRef(ref).connectionId);
    return (
      <li key={note + ref} className={ROW}>
        <span className="w-[176px] shrink-0 text-[color:var(--color-text-3)]">{note}</span>
        <span className="min-w-0 flex-1 truncate">{modelRefLabel(connections, ref)}</span>
        {connection ? <ServiceHealthDot health={getServiceStats(connection).health} /> : null}
      </li>
    );
  };

  return (
    <div className="space-y-6">
      <section>
        <h3 className={HEADING}>选模型的顺序</h3>
        <ul>
          {route.rules.map((rule) => row(rule.condition === "long" ? `输入超过 ${rule.tokens?.toLocaleString("zh-CN")} Token` : ROUTE_CONDITION_LABEL[rule.condition], rule.model))}
          {row(route.rules.length ? "其他情况用首选" : "首选", route.primary)}
          {route.fallbacks.map((ref, index) => row(`备选 ${index + 1}`, ref))}
        </ul>
        <p className="mt-2 text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
          超过 {route.timeoutSec} 秒没响应，连续 {route.failTimes} 次后切到备选；之后每 {route.recoverMinutes} 分钟试一次能不能切回。
        </p>
      </section>
      <section>
        <h3 className={HEADING}>正在使用的智能体</h3>
        {users.length ? (
          <ul>
            {users.map((agent) => (
              <li key={agent.id} className={ROW}>
                <AgentNameLink agent={agent} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">还没有。在智能体的模型配置里选它的名称就能用。</p>
        )}
        {blocked.map((text) => (
          <p key={text} className="mt-2 text-[14px] leading-[22px] text-[color:rgb(var(--warning-6))]">
            {text}
          </p>
        ))}
      </section>
      <section>
        <h3 className={HEADING}>最近的切换</h3>
        {route.switches.length ? (
          <ul>
            {route.switches.map((item) => (
              <li key={item.at} className="border-t border-[color:var(--color-border-1)] py-2 text-[14px] leading-[22px] first:border-t-0">
                <p>
                  {item.reason}，从 {parseModelRef(item.from).modelId} 切到 {parseModelRef(item.to).modelId}
                </p>
                <p className="text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
                  {item.at}，{item.restoredAt ? `${item.restoredAt.slice(11)} 切回` : "还没切回"}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">最近 7 天没有切换过。</p>
        )}
      </section>
    </div>
  );
}

export function ModelRouteList() {
  const routes = useModelRoutes();
  const connections = useModelConnections();
  const [editing, setEditing] = useState<ModelRoute | "new">();
  const [viewingId, setViewingId] = useState<string>();
  const viewing = routes.find((route) => route.id === viewingId);

  const remove = (route: ModelRoute) => {
    if (route.agentIds.length) {
      Modal.warning({ title: `「${route.name}」还不能删除`, content: `有 ${route.agentIds.length} 个智能体在用它，请先给它们换一个模型。`, okText: "知道了" });
      return;
    }
    Modal.confirm({
      title: `确定要删除「${route.name}」吗？`,
      content: "删除后不能恢复。",
      okText: "删除",
      okButtonProps: { status: "danger" },
      cancelText: "取消",
      onOk: () => {
        removeModelRoute(route.id);
        globalMessage.ok("删除");
      },
    });
  };

  const toggle = (route: ModelRoute, enabled: boolean) => {
    if (enabled || !route.agentIds.length) {
      setModelRouteEnabled(route.id, enabled);
      return;
    }
    Modal.confirm({
      title: `确定要停用「${route.name}」吗？`,
      content: `有 ${route.agentIds.length} 个智能体在用它，停用后它们新的请求会失败。`,
      okText: "停用",
      cancelText: "取消",
      onOk: () => setModelRouteEnabled(route.id, false),
    });
  };

  return (
    <>
      <DataTable
        rows={routes}
        rowKey={(route) => route.id}
        searchPlaceholder="搜索路由名称"
        searchText={(route) => `${route.name} ${route.description}`}
        scrollX={1180}
        actions={
          <Button type="primary" icon={<IconPlus />} onClick={() => setEditing("new")}>
            创建模型路由
          </Button>
        }
        columns={[
          { title: "名称", width: 140, render: (_, route) => <ArcoLink onClick={() => setViewingId(route.id)}>{route.name}</ArcoLink> },
          { title: "描述", width: 200, render: (_, route) => <TableEllipsisCell tooltip={route.description}>{route.description || "—"}</TableEllipsisCell> },
          { title: "首选模型", width: 210, render: (_, route) => <TableEllipsisCell tooltip={modelRefLabel(connections, route.primary)}>{modelRefLabel(connections, route.primary)}</TableEllipsisCell> },
          {
            title: "备选模型",
            width: 200,
            render: (_, route) => {
              const names = route.fallbacks.map((ref) => parseModelRef(ref).modelId).join("、");
              return names ? <TableEllipsisCell tooltip={names}>{names}</TableEllipsisCell> : <span className="text-[color:rgb(var(--warning-6))]">没有备选</span>;
            },
          },
          { title: "正在使用", width: 90, render: (_, route) => `${route.agentIds.length} 个` },
          { title: "启用", width: 70, render: (_, route) => <Switch size="small" checked={route.enabled} aria-label={`启用 ${route.name}`} onChange={(enabled) => toggle(route, enabled)} /> },
          { title: "更新时间", width: 160, dataIndex: "updatedAt" },
          {
            title: "操作",
            width: 110,
            fixed: "right",
            render: (_, route) => (
              <span className="service-manage-actions inline-flex items-center gap-3">
                <ArcoLink onClick={() => setEditing(route)}>编辑</ArcoLink>
                <ArcoLink status="error" onClick={() => remove(route)}>
                  删除
                </ArcoLink>
              </span>
            ),
          },
        ]}
      />
      <ModelRouteDrawer key={editing === "new" ? "new" : editing?.id} visible={Boolean(editing)} route={editing === "new" ? undefined : editing} onClose={() => setEditing(undefined)} />
      <Drawer title={viewing?.name} visible={Boolean(viewing)} width={FORM_DRAWER_WIDTH_MD} footer={null} onCancel={() => setViewingId(undefined)}>
        {viewing ? <RouteDetail route={viewing} /> : null}
      </Drawer>
    </>
  );
}
