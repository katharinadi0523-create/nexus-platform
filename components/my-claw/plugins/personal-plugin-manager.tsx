"use client";

import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { ArrowLeft, Grid2X2, List, PlugZap, Search, Server, ShieldCheck, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ExternalServiceAuthModeSelector, ExternalServiceFieldHelp } from "@/components/external-services/auth-mode-selector";
import { Switch } from "@/components/ui/switch";
import { DEMO_USER_WORKSPACE_IDS, EXTERNAL_SERVICE_WORKSPACES, PRESET_SERVICE_IDS, getExternalServiceAuthModes, getExternalServiceConnectionState, useExternalServicesDemo, type ExternalServiceConnection } from "@/lib/external-services-demo";
import { useAuthorizationCredentialsDemo } from "@/lib/authorization-credentials-demo";
import { checkPluginConnection, currentLocalTime } from "@/lib/mock/my-claw/plugin-connection-check";
import type { MinePluginItem } from "@/lib/mock/my-claw/plugins";
import { cn } from "@/lib/utils";
import { PersonalPluginDetailDialog } from "./personal-plugin-detail-dialog";
import { PersonalOpenApiWorkbench } from "./personal-openapi-workbench";
import type { PersonalPluginDraft } from "./personal-plugin-editor";
import { PluginConnectionStatus, PluginRuntimeStatus } from "./plugin-connection-status";

function sourceOf(plugin: MinePluginItem): "platform" | "personal" {
  return plugin.personalCreated ? "personal" : "platform";
}

function presetServiceId(plugin: MinePluginItem) {
  return PRESET_SERVICE_IDS[plugin.marketplaceId ?? plugin.id];
}

function enterpriseConnection(plugin: MinePluginItem, connections: ExternalServiceConnection[]) {
  const source = plugin.selectedConnectionSource;
  if (source?.kind !== "workspace") return undefined;
  return connections.find((connection) => connection.ownerScope === "workspace" &&
    connection.serviceId === presetServiceId(plugin) &&
    connection.workspaceId === source.workspaceId);
}

function afPersonalConnection(plugin: MinePluginItem, connections: ExternalServiceConnection[]) {
  return connections.find((connection) => connection.ownerScope === "personal" && connection.serviceId === presetServiceId(plugin));
}

function personalConnectionState(plugin: MinePluginItem, connections: ExternalServiceConnection[]) {
  const connection = afPersonalConnection(plugin, connections);
  if (connection?.credentialConfigured) return connection.enabled ? "已配置" : "已停用";
  return plugin.personalConnectionConfigured ? "已配置" : "未配置";
}

function personalConnectionDisplayState(plugin: MinePluginItem, connections: ExternalServiceConnection[]) {
  if (personalConnectionState(plugin, connections) === "已停用") return "已停用";
  if (plugin.selectedConnectionSource?.kind !== "personal") return personalConnectionState(plugin, connections);
  if (!plugin.enabled) return "已停用";
  if (plugin.connectionStatus === "checking") return "正在检测";
  if (plugin.connectionStatus === "failed") return "连接失败";
  return "连接正常";
}

function sourceLabel(plugin: MinePluginItem) {
  const source = plugin.selectedConnectionSource;
  if (!source) return "";
  return source.kind === "workspace" ? "企业连接" : "个人连接";
}

function getDisplayedStatus(plugin: MinePluginItem, connections: ExternalServiceConnection[]) {
  if (plugin.origin === "builtin") return <PluginRuntimeStatus status={plugin.runtimeStatus} />;
  if (plugin.personalCreated && plugin.kind === "plugin") {
    const tools = plugin.personalOpenApiTools ?? [];
    const hasReadyTool = tools.some((tool) => tool.debugStatus === "success" && tool.enabled);
    const hasDebuggedTool = tools.some((tool) => tool.debugStatus === "success");
    const label = !tools.length ? "待添加工具" : !hasDebuggedTool ? "待调试" : !hasReadyTool ? "待启用工具" : plugin.enabled ? "可用" : "待启用";
    return <span className={cn("text-xs", plugin.enabled && hasReadyTool ? "text-emerald-700" : "text-amber-700")}>{label}</span>;
  }
  if (presetServiceId(plugin)) {
    const source = plugin.selectedConnectionSource;
    const connection = source?.kind === "workspace"
      ? enterpriseConnection(plugin, connections)
      : source?.kind === "personal" ? afPersonalConnection(plugin, connections) : undefined;
    if (source && plugin.enabled && connection?.enabled) {
      return <PluginConnectionStatus status={plugin.connectionStatus ?? "connected"} />;
    }
    if (source && !plugin.enabled) return <span className="text-xs text-slate-500">已停用</span>;
    const status = personalConnectionState(plugin, connections);
    return <span className={cn("text-xs", status === "已配置" ? "text-emerald-700" : status === "已停用" ? "text-amber-700" : "text-slate-500")}>{status}</span>;
  }
  if (!plugin.enabled && plugin.connectionStatus !== "checking") return null;
  return <PluginConnectionStatus status={plugin.connectionStatus} />;
}

export function PersonalPluginManager({ plugins, onPluginsChange, onBack, onEdit, onSaveBasic, openApiWorkbenchId, onOpenApiWorkbenchChange, openApiWorkbenchSuspended }: {
  plugins: MinePluginItem[];
  onPluginsChange: Dispatch<SetStateAction<MinePluginItem[]>>;
  onBack: () => void;
  onEdit: (plugin: MinePluginItem) => void;
  onSaveBasic: (draft: PersonalPluginDraft, editingId?: string) => void;
  openApiWorkbenchId: string | null;
  onOpenApiWorkbenchChange: (pluginId: string | null) => void;
  openApiWorkbenchSuspended: boolean;
}) {
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "grid">("grid");
  const [viewing, setViewing] = useState<MinePluginItem | null>(null);
  const [openApiReturnToDetailId, setOpenApiReturnToDetailId] = useState<string | null>(null);
  const [removing, setRemoving] = useState<MinePluginItem | null>(null);
  const [blockedRemoval, setBlockedRemoval] = useState<MinePluginItem | null>(null);
  const [sourceTargetId, setSourceTargetId] = useState<string | null>(null);
  const [personalSetupExpanded, setPersonalSetupExpanded] = useState(false);
  const [personalAuthModeId, setPersonalAuthModeId] = useState("");
  const [personalCredential, setPersonalCredential] = useState("");
  const [personalEndpoint, setPersonalEndpoint] = useState("");
  const [showPersonalCredential, setShowPersonalCredential] = useState(false);
  const [sourceConnecting, setSourceConnecting] = useState(false);
  const [sourceError, setSourceError] = useState("");
  const { state: externalServicesState, update: updateExternalServices } = useExternalServicesDemo();
  const { credentials: authorizationCredentials, setCredentials } = useAuthorizationCredentialsDemo();
  const sharedPersonalConnections: ExternalServiceConnection[] = authorizationCredentials
    .filter((credential) => credential.scope === "personal")
    .map((credential) => ({
      serviceId: credential.mcpId,
      workspaceId: "",
      ownerScope: "personal",
      authModeId: credential.authModeId,
      endpoint: credential.endpoint,
      enabled: credential.enabled,
      credentialConfigured: true,
      maskedCredential: credential.maskedValue,
      updatedAt: credential.updatedAt,
      lastCheckAt: credential.lastTestAt,
      lastCheckResult: credential.lastTestResult === "success" ? "passed" : credential.lastTestResult === "failed" ? "failed" : undefined,
    }));
  const connections = [
    ...externalServicesState.connections.filter((connection) => connection.ownerScope !== "personal" || !sharedPersonalConnections.some((shared) => shared.serviceId === connection.serviceId)),
    ...sharedPersonalConnections,
  ];
  const sourceTarget = plugins.find((plugin) => plugin.id === sourceTargetId) ?? null;
  const openApiPlugin = plugins.find((plugin) => plugin.id === openApiWorkbenchId && plugin.personalCreated && plugin.kind === "plugin") ?? null;
  const sourceOptions = sourceTarget ? connections.filter((connection) => connection.ownerScope === "workspace" && DEMO_USER_WORKSPACE_IDS.includes(connection.workspaceId) && connection.serviceId === presetServiceId(sourceTarget)) : [];
  const sourceAuthModes = sourceTarget ? getExternalServiceAuthModes(presetServiceId(sourceTarget)) : [];
  const sourceAuthMode = sourceAuthModes.find((mode) => mode.id === personalAuthModeId) ?? sourceAuthModes[0];

  const updatePlugin = (pluginId: string, patch: Partial<MinePluginItem>) => {
    onPluginsChange((current) => current.map((item) => item.id === pluginId ? { ...item, ...patch } : item));
    setViewing((current) => current?.id === pluginId ? { ...current, ...patch } : current);
  };
  const openSourceDialog = (pluginId: string) => {
    const target = plugins.find((plugin) => plugin.id === pluginId);
    const serviceId = target ? presetServiceId(target) : undefined;
    const existingPersonalConnection = serviceId
      ? connections.find((connection) => connection.ownerScope === "personal" && connection.serviceId === serviceId)
      : undefined;
    setPersonalSetupExpanded(false);
    setPersonalAuthModeId(existingPersonalConnection?.authModeId ?? (serviceId ? getExternalServiceAuthModes(serviceId)[0]?.id ?? "" : ""));
    setPersonalCredential("");
    setPersonalEndpoint("");
    setSourceError("");
    setSourceTargetId(pluginId);
  };
  const openPluginDetail = (plugin: MinePluginItem) => {
    setOpenApiReturnToDetailId(null);
    setViewing(plugin);
    if (!(plugin.personalCreated && plugin.kind === "plugin") && plugin.origin !== "builtin" && plugin.enabled && plugin.connectionStatus !== "checking" && plugin.selectedConnectionSource?.kind !== "workspace" && (personalConnectionState(plugin, connections) === "已配置" || !presetServiceId(plugin))) void runCheck(plugin);
  };

  const filteredRows = useMemo(() => plugins.filter((plugin) => {
    const matchesQuery = `${plugin.name} ${plugin.description}`.toLowerCase().includes(query.trim().toLowerCase());
    return matchesQuery;
  }).sort((a, b) => {
    const timestamp = (plugin: MinePluginItem) => Date.parse(plugin.addedAt ?? plugin.updatedAt) || 0;
    return timestamp(b) - timestamp(a);
  }), [plugins, query]);
  const platformRows = filteredRows.filter((plugin) => sourceOf(plugin) === "platform");
  const personalRows = filteredRows.filter((plugin) => sourceOf(plugin) === "personal");
  const hasPersonalPlugins = plugins.some((plugin) => plugin.personalCreated);

  const runCheck = async (plugin: MinePluginItem, enabling = false) => {
    if (plugin.selectedConnectionSource?.kind === "workspace") {
      toast.info("企业连接由所属工作空间管理；此处仅显示其启停状态");
      return;
    }
    if (presetServiceId(plugin) && plugin.selectedConnectionSource?.kind === "personal" && personalConnectionState(plugin, connections) !== "已配置") {
      toast.info("个人连接当前不可用，请先在任一端完成配置或启用");
      return;
    }
    const previousStatus = plugin.lastValidConnectionStatus;
    updatePlugin(plugin.id, { connectionStatus: "checking", lastConnectionCheckTimedOut: false });
    const outcome = await checkPluginConnection(plugin);
    const isCustomOpenApi = plugin.personalCreated && plugin.kind === "plugin";
    if (outcome === "timeout") {
      updatePlugin(plugin.id, {
        enabled: enabling ? false : plugin.enabled,
        connectionStatus: previousStatus,
        lastConnectionCheckTimedOut: true,
      });
      toast.error(isCustomOpenApi ? "模拟连接检测超时，请稍后重试" : "状态检测超时，请稍后重试");
      return;
    }
    updatePlugin(plugin.id, {
      enabled: enabling ? outcome === "connected" : plugin.enabled,
      connectionStatus: outcome,
      lastValidConnectionStatus: outcome,
      lastConnectionCheckAt: currentLocalTime(),
      lastConnectionCheckTimedOut: false,
    });
    toast[outcome === "connected" ? "success" : "error"](isCustomOpenApi
      ? outcome === "connected" ? "模拟连接检测通过" : "模拟连接检测失败，请检查基础配置"
      : outcome === "connected" ? `「${plugin.name}」连接正常` : `「${plugin.name}」连接失败`);
  };

  const toggle = (plugin: MinePluginItem, enabled: boolean) => {
    if (plugin.personalCreated && plugin.kind === "plugin") {
      if (enabled && !(plugin.personalOpenApiTools ?? []).some((tool) => tool.debugStatus === "success" && tool.enabled)) {
        toast.info("请先添加并调试成功至少一个工具");
        return;
      }
      updatePlugin(plugin.id, { enabled });
      toast.success(enabled ? `已启用「${plugin.name}」` : `已停用「${plugin.name}」`);
      return;
    }
    if (!enabled) {
      updatePlugin(plugin.id, { enabled: false, connectionStatus: undefined, lastConnectionCheckTimedOut: false });
      toast.success(`已停用「${plugin.name}」`);
      return;
    }
    if (plugin.origin === "builtin") {
      updatePlugin(plugin.id, { enabled: true });
      toast.success(`已启用「${plugin.name}」`);
      return;
    }
    if (plugin.selectedConnectionSource?.kind === "workspace") {
      if (!enterpriseConnection(plugin, connections)?.enabled) {
        toast.error("所选企业连接不可用，请切换连接来源");
        return;
      }
      updatePlugin(plugin.id, { enabled: true });
      toast.success(`已在 Claw 中启用「${plugin.name}」`);
      return;
    }
    if (presetServiceId(plugin) && personalConnectionState(plugin, connections) !== "已配置") {
      if (!afPersonalConnection(plugin, connections)?.enabled) {
        toast.error("个人连接不可用，请切换连接来源");
        return;
      }
      updatePlugin(plugin.id, { enabled: true });
      toast.success(`已在 Claw 中启用「${plugin.name}」`);
      return;
    }
    void runCheck({ ...plugin, enabled: false }, true);
  };

  const testConnection = (plugin: MinePluginItem) => { void runCheck(plugin); };

  const chooseSource = (source: NonNullable<MinePluginItem["selectedConnectionSource"]>) => {
    if (!sourceTarget) return;
    if (source.kind === "personal" && personalConnectionState(sourceTarget, connections) !== "已配置") {
      toast.error("个人连接当前不可用，请先完成配置或切换来源");
      return;
    }
    if (source.kind === "workspace" && getExternalServiceConnectionState(connections.find((connection) => connection.ownerScope === "workspace" && connection.serviceId === presetServiceId(sourceTarget) && connection.workspaceId === source.workspaceId)) !== "已启用") {
      toast.error("该工作空间连接当前未启用，请选择其他来源");
      return;
    }
    updatePlugin(sourceTarget.id, {
      selectedConnectionSource: source,
      enabled: true,
      connectionStatus: source.kind === "personal" ? sourceTarget.lastValidConnectionStatus : undefined,
    });
    toast.success(`「${sourceTarget.name}」已使用${source.kind === "personal" ? "个人连接" : `${EXTERNAL_SERVICE_WORKSPACES.find((item) => item.id === source.workspaceId)?.name ?? "工作空间"}提供的连接`}`);
    setSourceTargetId(null);
  };

  const connectAndSwitchToPersonal = async () => {
    if (!sourceTarget || !sourceAuthMode || sourceConnecting) return;
    setSourceError("");
    if (sourceAuthMode.type === "credential" && !personalCredential.trim()) {
      setSourceError(`请输入${sourceAuthMode.credentialLabel ?? "服务凭据"}。`);
      return;
    }
    if (sourceAuthMode.type === "credential" && sourceAuthMode.endpointLabel && !personalEndpoint.trim()) {
      setSourceError(`请输入${sourceAuthMode.endpointLabel}。`);
      return;
    }
    setSourceConnecting(true);
    await new Promise((resolve) => window.setTimeout(resolve, 600));
    if (sourceAuthMode.type === "credential" && /timeout|超时/i.test(personalCredential)) {
      setSourceError("连接超时，请稍后重试。个人连接和当前来源均未改变。");
      setSourceConnecting(false);
      return;
    }
    if (sourceAuthMode.type === "credential" && /invalid|无效|错误|fail/i.test(personalCredential)) {
      setSourceError("服务商未通过凭证校验，请检查凭证后重试。当前来源未改变。");
      setSourceConnecting(false);
      return;
    }
    const serviceId = presetServiceId(sourceTarget);
    if (!serviceId) {
      setSourceError("暂不支持为此插件配置个人连接。");
      setSourceConnecting(false);
      return;
    }
    const now = new Date().toISOString();
    const suffix = personalCredential.trim().slice(-4) || "8A3F";
    const personalConnection: ExternalServiceConnection = {
      serviceId,
      workspaceId: "",
      ownerScope: "personal",
      authModeId: sourceAuthMode.id,
      enabled: true,
      credentialConfigured: true,
      maskedCredential: `••••••••${suffix}`,
      updatedAt: now,
      lastCheckAt: now,
      lastCheckResult: "passed",
    };
    updateExternalServices({
      connections: [personalConnection, ...externalServicesState.connections.filter((connection) => !(connection.ownerScope === "personal" && connection.serviceId === serviceId))],
    });
    const credentialSuffix = personalCredential.trim().slice(-4).toUpperCase();
    const sharedCredential = {
      id: `cred-claw-${serviceId}`,
      mcpId: serviceId,
      scope: "personal" as const,
      authMode: sourceAuthMode.label,
      authModeId: sourceAuthMode.id,
      endpoint: personalEndpoint || undefined,
      maskedValue: sourceAuthMode.type === "oauth" ? "OAuth 已授权" : `••••••••${credentialSuffix || "8A3F"}`,
      enabled: true,
      updatedAt: now,
      lastTestResult: "success" as const,
      lastTestAt: now,
    };
    setCredentials([sharedCredential, ...authorizationCredentials.filter((row) => !(row.scope === "personal" && row.mcpId === serviceId))]);
    updatePlugin(sourceTarget.id, {
      selectedConnectionSource: { kind: "personal" },
      personalConnectionConfigured: true,
      enabled: true,
      connectionStatus: "connected",
      lastValidConnectionStatus: "connected",
      lastConnectionCheckAt: currentLocalTime(),
      lastConnectionCheckTimedOut: false,
    });
    toast.success(`「${sourceTarget.name}」已连接并切换到个人连接`);
    setSourceConnecting(false);
    setSourceTargetId(null);
  };

  const requestRemove = (plugin: MinePluginItem) => {
    if (plugin.origin === "builtin") return;
    if ((plugin.activeToolCalls ?? 0) > 0) setBlockedRemoval(plugin);
    else setRemoving(plugin);
  };

  const remove = () => {
    if (!removing || removing.origin === "builtin") return;
    onPluginsChange((current) => current.filter((item) => item.id !== removing.id));
    setViewing((current) => current?.id === removing.id ? null : current);
    setOpenApiReturnToDetailId((current) => current === removing.id ? null : current);
    toast.success(removing.personalCreated ? `已删除「${removing.name}」` : `已从当前账号移除「${removing.name}」`);
    setRemoving(null);
  };

  const renderEmpty = () => <div className="rounded-md border border-dashed border-slate-200 bg-white px-5 py-10 text-center text-sm text-slate-500">没有匹配的插件。</div>;
  const renderCards = (items: MinePluginItem[]) => items.length ? <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
    {items.map((plugin) => <article key={plugin.id} className="group relative flex min-h-[190px] flex-col rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 focus-within:border-blue-300">
      <button type="button" onClick={() => openPluginDetail(plugin)} aria-label={`查看插件「${plugin.name}」`} className="absolute inset-0 z-0 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500" />
      <div className="pointer-events-none relative flex items-start gap-3">
        <div className={cn("grid size-11 shrink-0 place-items-center rounded-lg", plugin.kind === "mcp" ? "bg-amber-50 text-amber-500" : "bg-blue-50 text-blue-600")}>{plugin.kind === "mcp" ? <Server className="size-5" /> : <PlugZap className="size-5" />}</div>
        <div className="min-w-0 flex-1"><h3 className="flex min-w-0 items-center gap-2 text-sm font-semibold leading-6 text-slate-900"><span className="truncate">{plugin.name}</span>{presetServiceId(plugin) && plugin.selectedConnectionSource ? <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">{sourceLabel(plugin)}</span> : null}</h3><p className="truncate text-xs text-slate-400">{plugin.personalCreated ? `添加于 ${(plugin.addedAt ?? plugin.updatedAt).split(" ")[0]}` : <>{plugin.creator} <span className="mx-1 text-slate-300">|</span>{plugin.updatedAt.split(" ")[0]} 更新</>}</p></div>
        <div className="pointer-events-auto relative z-10 shrink-0"><Switch checked={plugin.enabled} disabled={plugin.connectionStatus === "checking"} onCheckedChange={(checked) => toggle(plugin, checked)} aria-label={`${plugin.name} 启用开关`} className="data-[state=checked]:bg-blue-600" /></div>
      </div>
      <p className="pointer-events-none relative mt-4 line-clamp-2 min-h-10 text-sm leading-5 text-slate-600">{plugin.description || "暂无描述"}</p>
      <div className="pointer-events-none relative mt-auto flex min-h-8 items-end justify-between gap-3 pt-3"><div className="flex flex-wrap items-center gap-3">{!["租户配置", "Claw配置"].includes(plugin.badge) ? <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">{plugin.badge || (plugin.kind === "mcp" ? "MCP" : "OpenAPI")}</span> : null}{getDisplayedStatus(plugin, connections)}</div><div className="pointer-events-none relative z-10 flex gap-2 opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100"><Button type="button" variant="outline" size="sm" onClick={() => openPluginDetail(plugin)} className="h-8 border-slate-300 bg-white px-3 text-xs text-slate-700">查看</Button>{plugin.origin !== "builtin" ? <Button type="button" variant="outline" size="sm" onClick={() => requestRemove(plugin)} className="h-8 border-slate-300 bg-white px-3 text-xs text-slate-700">{plugin.personalCreated ? "删除" : "移除"}</Button> : null}</div></div>
    </article>)}
  </div> : renderEmpty();

  const renderList = (items: MinePluginItem[]) => items.length ? <div className="overflow-hidden rounded-md border border-slate-200 bg-white"><div className="overflow-x-auto"><table className="w-full min-w-[980px] text-left text-sm"><thead className="bg-slate-50 text-slate-700"><tr><th className="h-10 px-4 font-medium">名称</th><th className="h-10 px-4 font-medium">启用状态</th><th className="h-10 px-4 font-medium">连接状态</th><th className="h-10 px-4 font-medium">描述</th><th className="h-10 px-4 font-medium">创建人</th><th className="h-10 px-4 font-medium">操作</th></tr></thead><tbody>{items.map((plugin, index) => <tr key={plugin.id} className={cn("border-t border-slate-200 transition-colors hover:bg-slate-50", index % 2 === 1 && "bg-slate-50/60")}>
    <td className="max-w-[280px] px-4 py-3 align-middle"><button type="button" onClick={() => openPluginDetail(plugin)} aria-label={`查看插件「${plugin.name}」`} className="flex w-full flex-wrap items-center gap-1.5 text-left"><span className="font-medium text-slate-900 hover:text-blue-700">{plugin.name}</span><span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">{plugin.kind === "mcp" ? "MCP" : "OpenAPI"}</span>{presetServiceId(plugin) && plugin.selectedConnectionSource ? <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">{sourceLabel(plugin)}</span> : null}</button></td>
    <td className="px-4 py-3 align-middle"><Switch checked={plugin.enabled} disabled={plugin.connectionStatus === "checking"} onCheckedChange={(checked) => toggle(plugin, checked)} aria-label={`${plugin.name} 启用开关`} className="data-[state=checked]:bg-blue-600" /></td><td className="px-4 py-3 align-middle">{getDisplayedStatus(plugin, connections)}</td><td className="max-w-[420px] px-4 py-3 align-middle text-slate-600"><p className="line-clamp-2 leading-6">{plugin.description || "暂无描述"}</p></td><td className="whitespace-nowrap px-4 py-3 align-middle text-slate-700">{plugin.personalCreated ? "—" : plugin.creator}</td><td className="whitespace-nowrap px-4 py-3 align-middle"><div className="flex items-center gap-3">{plugin.personalCreated ? <button type="button" onClick={() => { if (plugin.kind === "plugin") { setOpenApiReturnToDetailId(null); onOpenApiWorkbenchChange(plugin.id); } else onEdit(plugin); }} className="text-blue-600 hover:text-blue-700">编辑</button> : null}{plugin.origin !== "builtin" ? <button type="button" onClick={() => requestRemove(plugin)} className="text-blue-600 hover:text-red-600">{plugin.personalCreated ? "删除" : "移除"}</button> : null}</div></td>
    </tr>)}</tbody></table></div></div> : renderEmpty();

  const renderSection = (title: string, items: MinePluginItem[]) => <section className="mb-7 space-y-3"><h2 className="text-sm font-semibold text-slate-800">{title}</h2>{viewMode === "grid" ? renderCards(items) : renderList(items)}</section>;

  return <div className="mx-auto w-full max-w-[1440px] px-4 py-5 md:px-6">
    <header className="mb-5 flex items-start gap-3"><Button variant="outline" size="icon" aria-label="返回插件发现" onClick={onBack} className="h-9 w-9 shrink-0 rounded-md border-slate-200 bg-white"><ArrowLeft className="size-4" /></Button><div><h1 className="text-[20px] font-medium leading-9 text-slate-900">我的插件</h1><p className="text-xs text-slate-500">管理已添加插件、工具配置和连接状态。</p></div></header>
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="relative w-full min-w-[220px] sm:max-w-[300px]"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索插件名称" className="h-8 rounded border-slate-200 bg-white pl-9 text-sm shadow-none" aria-label="搜索已添加插件" /></div><div className="inline-flex h-8 shrink-0 self-end items-center rounded border border-slate-200 bg-white p-0.5"><Button type="button" variant="ghost" size="icon" aria-label="表格展示" title="表格展示" aria-pressed={viewMode === "list"} onClick={() => setViewMode("list")} className={cn("h-7 w-7 rounded-sm", viewMode === "list" && "bg-blue-50 text-blue-600")}><List className="size-4" /></Button><Button type="button" variant="ghost" size="icon" aria-label="卡片展示" title="卡片展示" aria-pressed={viewMode === "grid"} onClick={() => setViewMode("grid")} className={cn("h-7 w-7 rounded-sm", viewMode === "grid" && "bg-blue-50 text-blue-600")}><Grid2X2 className="size-4" /></Button></div></div>
    {hasPersonalPlugins ? renderSection("自定义", personalRows) : null}{renderSection("平台与组织", platformRows)}
    <p className="mt-3 text-right text-xs text-slate-500">当前 Demo 中的变更仅保存在页面状态</p>
    {openApiPlugin ? <PersonalOpenApiWorkbench
      key={openApiPlugin.id}
      plugin={openApiPlugin}
      open={!openApiWorkbenchSuspended}
      backLabel={openApiReturnToDetailId === openApiPlugin.id ? "返回插件详情" : "返回我的插件"}
      existingPlugins={plugins}
      onBack={() => {
        onOpenApiWorkbenchChange(null);
        if (openApiReturnToDetailId === openApiPlugin.id) setViewing(plugins.find((item) => item.id === openApiPlugin.id) ?? null);
        setOpenApiReturnToDetailId(null);
      }}
      onChange={(patch) => updatePlugin(openApiPlugin.id, patch)}
      onSaveBasic={onSaveBasic}
    /> : null}
    {viewing ? <PersonalPluginDetailDialog key={viewing.id} plugin={viewing} existingPlugins={plugins} onChangePlugin={(patch) => updatePlugin(viewing.id, patch)} onSaveBasic={onSaveBasic} connectionSourceLabel={presetServiceId(viewing) ? sourceLabel(viewing) : undefined} enterpriseConnectionState={getExternalServiceConnectionState(enterpriseConnection(viewing, connections))} afPersonalConnectionState={getExternalServiceConnectionState(afPersonalConnection(viewing, connections))} onChangeConnectionSource={() => { setViewing(null); openSourceDialog(viewing.id); }} onClose={() => setViewing(null)} onEdit={(plugin) => { if (plugin.personalCreated && plugin.kind === "plugin") { setOpenApiReturnToDetailId(plugin.id); onOpenApiWorkbenchChange(plugin.id); } else onEdit(plugin); }} onToggle={(enabled) => toggle(viewing, enabled)} onTestConnection={() => testConnection(viewing)} onDelete={() => requestRemove(viewing)} /> : null}
    <Dialog open={!!sourceTarget} onOpenChange={(open) => { if (!open && !sourceConnecting) setSourceTargetId(null); }}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>选择「{sourceTarget?.name}」的连接</DialogTitle>
          <DialogDescription>切换只影响这个插件在 Claw 中使用的来源，不会切换整个 Claw 的工作空间。</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          {sourceTarget ? <section className={cn("rounded-lg border p-3", personalSetupExpanded ? "border-blue-500 bg-blue-50/40" : "border-slate-200")}>
            <button type="button" disabled={sourceConnecting} onClick={() => {
              setSourceError("");
              if (personalConnectionState(sourceTarget, connections) === "已配置") chooseSource({ kind: "personal" });
              else setPersonalSetupExpanded(true);
            }} className="flex w-full items-center justify-between gap-3 text-left">
              <span><span className="block text-sm font-medium text-slate-800">个人连接</span><span className="mt-1 block text-xs text-slate-500">{personalConnectionDisplayState(sourceTarget, connections)} · 仅本人使用，费用由本人供应商账号承担</span></span>
              {sourceTarget.selectedConnectionSource?.kind === "personal" ? <span className="shrink-0 text-xs text-blue-600">当前使用</span> : null}
            </button>
            {personalSetupExpanded ? <div className="mt-4 space-y-4 border-t border-slate-200 pt-4">
              {sourceAuthModes.length > 1 ? <ExternalServiceAuthModeSelector modes={sourceAuthModes} value={sourceAuthMode?.id ?? ""} disabled={sourceConnecting} onValueChange={(value) => { setPersonalAuthModeId(value); setPersonalCredential(""); setPersonalEndpoint(""); setSourceError(""); }} /> : null}
              {sourceAuthMode?.type === "oauth" ? <div className="rounded-md bg-violet-50 p-4"><p className="flex items-center gap-2 text-sm font-semibold text-violet-900"><ShieldCheck className="size-4" />使用服务商账号授权</p><p className="mt-1 text-xs leading-5 text-violet-800">连接时将跳转到服务商完成授权；此 Demo 模拟授权成功。</p><ul className="mt-3 space-y-2">{(sourceAuthMode.oauthPermissions ?? []).map((permission) => <li key={permission} className="text-xs leading-5 text-violet-900">· {permission}</li>)}</ul></div> : <>
                {sourceAuthMode?.endpointLabel ? <label className="block space-y-2 text-sm font-medium text-slate-700"><span className="inline-flex items-center gap-1">{sourceAuthMode.endpointLabel}{sourceAuthMode.endpointHelp ? <ExternalServiceFieldHelp content={sourceAuthMode.endpointHelp} /> : null}<span className="text-red-500">*</span></span><Input type="url" value={personalEndpoint} onChange={(event) => { setPersonalEndpoint(event.target.value); setSourceError(""); }} placeholder="填写服务商提供的专属地址" className="h-10" disabled={sourceConnecting} /></label> : null}
                <label className="block space-y-2 text-sm font-medium text-slate-700"><span className="inline-flex items-center gap-1">{sourceAuthMode?.credentialLabel ?? "服务凭据"}{sourceAuthMode?.credentialHelp ? <ExternalServiceFieldHelp content={sourceAuthMode.credentialHelp} /> : null}<span className="text-red-500">*</span></span><span className="relative block"><Input type={showPersonalCredential ? "text" : "password"} value={personalCredential} onChange={(event) => { setPersonalCredential(event.target.value); setSourceError(""); }} placeholder={`请输入${sourceAuthMode?.credentialLabel ?? "服务凭据"}`} className="h-10 pr-10" disabled={sourceConnecting} /><button type="button" aria-label={showPersonalCredential ? "隐藏凭据" : "显示凭据"} onClick={() => setShowPersonalCredential((visible) => !visible)} className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-400 hover:text-slate-700">{showPersonalCredential ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></span></label>
              </>}
              {sourceError ? <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{sourceError}</p> : null}
            </div> : null}
          </section> : null}
          {sourceOptions.map((connection) => <button key={connection.workspaceId} type="button" disabled={sourceConnecting || getExternalServiceConnectionState(connection) !== "已启用"} onClick={() => chooseSource({ kind: "workspace", workspaceId: connection.workspaceId })} className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-left text-sm hover:border-blue-300 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"><span><span className="block font-medium text-slate-800">{EXTERNAL_SERVICE_WORKSPACES.find((item) => item.id === connection.workspaceId)?.name ?? "工作空间"}提供</span><span className="mt-1 block text-xs text-slate-500">{getExternalServiceConnectionState(connection)} · 由该连接对应的供应商账号承担费用</span></span>{sourceTarget?.selectedConnectionSource?.kind === "workspace" && sourceTarget.selectedConnectionSource.workspaceId === connection.workspaceId ? <span className="text-xs text-blue-600">当前使用</span> : null}</button>)}
          {sourceOptions.length === 0 ? <p className="text-xs text-slate-500">暂无可用的企业连接。</p> : null}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setSourceTargetId(null)} disabled={sourceConnecting}>取消</Button>
          {personalSetupExpanded ? <Button onClick={() => void connectAndSwitchToPersonal()} disabled={sourceConnecting || !sourceAuthMode} className="bg-[#2773ff] text-white hover:bg-blue-700">{sourceConnecting ? "正在连接" : "连接并切换"}</Button> : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <Dialog open={!!blockedRemoval} onOpenChange={(open) => { if (!open) setBlockedRemoval(null); }}><DialogContent className="sm:max-w-[420px]"><DialogHeader><DialogTitle>暂时无法删除</DialogTitle><DialogDescription>「{blockedRemoval?.name}」正在处理请求，请等待执行完成后删除。</DialogDescription></DialogHeader><DialogFooter><Button onClick={() => setBlockedRemoval(null)}>我知道了</Button></DialogFooter></DialogContent></Dialog>
    <Dialog open={!!removing} onOpenChange={(open) => { if (!open) setRemoving(null); }}><DialogContent className="sm:max-w-[420px]"><DialogHeader><DialogTitle>{removing?.personalCreated ? "删除插件" : "移除插件"}</DialogTitle><DialogDescription>{removing?.personalCreated ? `确定删除自定义插件「${removing.name}」吗？` : `确定从当前账号移除「${removing?.name}」吗？插件广场中的资源不会受影响。`}</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" onClick={() => setRemoving(null)}>取消</Button><Button variant="destructive" onClick={remove}>{removing?.personalCreated ? "删除" : "移除"}</Button></DialogFooter></DialogContent></Dialog>
  </div>;
}
