"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Link2,
  Search,
  Settings2,
  Unplug,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ServiceLogo } from "@/components/external-services/service-logo";
import { ExternalServiceAuthModeSelector, ExternalServiceFieldHelp } from "@/components/external-services/auth-mode-selector";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import {
  EXTERNAL_SERVICE_CATALOG,
  EXTERNAL_SERVICE_WORKSPACES,
  PRESET_SERVICE_IDS,
  getExternalServiceCheckLabel,
  getExternalServiceConnectionState,
  useExternalServicesDemo,
  type ExternalServiceConnection,
} from "@/lib/external-services-demo";
import { PLUGIN_MARKETPLACE_ITEMS } from "@/lib/mock/my-claw/plugins";

type View = "catalog" | "connected";
type ServiceDialogView = "details" | "config";

export function ExternalServicesWorkbench({ embedded = false }: { embedded?: boolean }) {
  const { state, update, activeWorkspaceId } = useExternalServicesDemo();
  const [view, setView] = useState<View>("catalog");
  const [query, setQuery] = useState("");
  const [activeServiceId, setActiveServiceId] = useState<string | null>(null);
  const [dialogView, setDialogView] = useState<ServiceDialogView>("details");
  const [credential, setCredential] = useState("");
  const [authEndpoint, setAuthEndpoint] = useState("");
  const [authModeId, setAuthModeId] = useState("");
  const [oauthAuthorized, setOauthAuthorized] = useState(false);
  const [credentialEditMode, setCredentialEditMode] = useState(false);
  const [authorizing, setAuthorizing] = useState(false);
  const [testFeedback, setTestFeedback] = useState<{ result: "passed" | "failed" | "timeout"; message: string } | null>(null);
  const [testingServiceId, setTestingServiceId] = useState<string | null>(null);
  const [connectionToDelete, setConnectionToDelete] = useState<ExternalServiceConnection | null>(null);
  const [connectionToDisable, setConnectionToDisable] = useState<ExternalServiceConnection | null>(null);
  const [discardTarget, setDiscardTarget] = useState<"connection" | "credential" | null>(null);
  const ownerScope = "workspace" as const;

  const activeService = EXTERNAL_SERVICE_CATALOG.find((item) => item.id === activeServiceId);
  const activeMarketplacePlugin = PLUGIN_MARKETPLACE_ITEMS.find((plugin) => PRESET_SERVICE_IDS[plugin.id] === activeServiceId);
  const activeServiceTools = activeMarketplacePlugin?.presetTools ?? [];
  const activeWorkspace = EXTERNAL_SERVICE_WORKSPACES.find((workspace) => workspace.id === activeWorkspaceId);
  const currentWorkspaceConnections = state.connections.filter((connection) => connection.ownerScope === "workspace" && connection.workspaceId === activeWorkspaceId);
  const filteredWorkspaceConnections = currentWorkspaceConnections.filter((connection) => connection.credentialConfigured).filter((connection) => {
    const service = EXTERNAL_SERVICE_CATALOG.find((item) => item.id === connection.serviceId);
    return service && `${service.name} ${service.description}`.toLowerCase().includes(query.toLowerCase());
  });
  const activeConnection = currentWorkspaceConnections.find((item) => item.serviceId === activeServiceId && item.ownerScope === ownerScope);
  const activeAuthModes = activeService?.authModes ?? [];
  const activeAuthMode = activeAuthModes.find((mode) => mode.id === authModeId) ?? activeAuthModes[0];
  const hasUnsavedConnectionChanges = Boolean(
    credential.trim() ||
    (!activeConnection && authEndpoint.trim()) ||
    (activeConnection && credentialEditMode && authEndpoint.trim() !== (activeConnection.endpoint ?? "")) ||
    (!activeConnection && oauthAuthorized)
  );
  const filteredServices = useMemo(() => EXTERNAL_SERVICE_CATALOG.filter((service) =>
    `${service.name} ${service.description}`.toLowerCase().includes(query.toLowerCase())
  ), [query]);
  const openConnection = (serviceId: string) => {
    const existing = currentWorkspaceConnections.find((connection) => connection.serviceId === serviceId);
    const initialAuthModeId = existing?.authModeId ?? EXTERNAL_SERVICE_CATALOG.find((item) => item.id === serviceId)?.authModes[0]?.id ?? "";
    setActiveServiceId(serviceId);
    setDialogView("config");
    setCredential("");
    setAuthEndpoint(existing?.endpoint ?? "");
    setAuthModeId(initialAuthModeId);
    setOauthAuthorized(Boolean(existing?.credentialConfigured && EXTERNAL_SERVICE_CATALOG.find((item) => item.id === serviceId)?.authModes.find((mode) => mode.id === initialAuthModeId)?.type === "oauth"));
    setCredentialEditMode(false);
    setAuthorizing(false);
    setTestFeedback(null);
  };

  const openServiceDetails = (serviceId: string) => {
    setActiveServiceId(serviceId);
    setDialogView("details");
  };

  const closeConnectionDialog = () => {
    setActiveServiceId(null);
    setCredential("");
    setAuthEndpoint("");
    setCredentialEditMode(false);
    setOauthAuthorized(false);
    setTestFeedback(null);
    setDiscardTarget(null);
  };

  const requestConnectionDialogClose = () => {
    if (hasUnsavedConnectionChanges) {
      setDiscardTarget("connection");
      return;
    }
    closeConnectionDialog();
  };

  const cancelCredentialReplacement = () => {
    const hasCredentialDraft = Boolean(credential.trim() || authEndpoint.trim() !== (activeConnection?.endpoint ?? ""));
    if (hasCredentialDraft) {
      setDiscardTarget("credential");
      return;
    }
    setCredentialEditMode(false);
    setCredential("");
    setAuthEndpoint(activeConnection?.endpoint ?? "");
    setTestFeedback(null);
  };

  const evaluateConnection = (requireNewCredential = false) => {
    const value = credential.trim();
    if (activeAuthMode?.type === "oauth") return { result: "passed" as const, message: "OAuth 授权校验通过。" };
    if (activeAuthMode?.endpointLabel && !authEndpoint.trim() && !activeConnection?.endpoint) {
      return { result: "failed" as const, message: "请先填写服务商提供的服务地址。" };
    }
    if (!value && (requireNewCredential || !activeConnection)) return { result: "failed" as const, message: "请填写供应商凭证后再连接。" };
    const credentialToCheck = value || activeConnection?.maskedCredential || "";
    const result: "passed" | "failed" | "timeout" = /timeout|超时/i.test(credentialToCheck)
      ? "timeout"
      : /invalid|无效|错误|fail/i.test(credentialToCheck) || (Boolean(value) && value.length < 4)
        ? "failed"
        : "passed";
    const message = result === "passed"
      ? "连接检测通过。"
      : result === "timeout"
        ? "连接检测超时，请稍后重试。"
        : /invalid|无效|错误|fail/i.test(credentialToCheck)
          ? "供应商返回凭证校验失败，请检查凭证后重试。"
          : "凭证长度不足，请检查后重试。";
    return { result, message };
  };

  const saveCheckResult = (result: "passed" | "failed" | "timeout", message: string) => {
    if (!activeConnection) return;
    const checkedAt = new Date().toISOString();
    update({
      connections: state.connections.map((item) => item.serviceId === activeConnection.serviceId && item.ownerScope === "workspace" && item.workspaceId === activeWorkspaceId
        ? { ...item, lastCheckAt: checkedAt, lastCheckResult: result, lastCheckError: result === "passed" ? undefined : message }
        : item),
    });
  };

  const runConnectionTest = async () => {
    if (!activeService || testingServiceId) return;
    setTestingServiceId(activeService.id);
    setTestFeedback(null);
    await new Promise((resolve) => window.setTimeout(resolve, 700));
    const check = evaluateConnection(credentialEditMode);
    setTestFeedback(check);
    saveCheckResult(check.result, check.message);
    setTestingServiceId(null);
    if (check.result === "passed") toast.success(check.message);
    else toast.error(check.message);
  };

  const saveConnection = () => {
    if (!activeService) return;
    if (activeAuthMode?.type === "oauth" && !oauthAuthorized) return;
    const check = evaluateConnection(Boolean(activeConnection && credentialEditMode));
    setTestFeedback(check);
    if (check.result !== "passed") {
      saveCheckResult(check.result, check.message);
      toast.error(check.message);
      return;
    }
    const previous = currentWorkspaceConnections.find((item) => item.serviceId === activeService.id);
    const suffix = credential.trim().slice(-4) || previous?.maskedCredential.slice(-4) || "8A3F";
    const connection: ExternalServiceConnection = {
      serviceId: activeService.id,
      workspaceId: activeWorkspaceId,
      ownerScope: "workspace",
      enabled: previous?.enabled ?? true,
      credentialConfigured: true,
      maskedCredential: `••••••••${suffix}`,
      authModeId: activeAuthMode?.id,
      endpoint: authEndpoint.trim() || previous?.endpoint,
      updatedAt: new Date().toISOString(),
      lastCheckAt: new Date().toISOString(),
      lastCheckResult: "passed",
      lastCheckError: undefined,
      lastUsedAt: previous?.lastUsedAt,
      usageCount: previous?.usageCount ?? 0,
    };
    update({
      connections: [connection, ...state.connections.filter((item) => !(
        item.serviceId === activeService.id && item.ownerScope === ownerScope && item.workspaceId === activeWorkspaceId
      ))],
    });
    setActiveServiceId(null);
    toast.success(activeAuthMode?.type === "oauth" ? "OAuth 授权成功，企业连接已启用" : activeConnection && credentialEditMode ? "新 API Key 校验通过，已安全更新" : activeConnection ? "连接已更新" : `凭证校验通过，已在「${activeWorkspace?.name ?? "当前工作空间"}」接入服务`);
    setCredentialEditMode(false);
    setView("connected");
  };

  const authorizeConnection = async () => {
    if (authorizing || oauthAuthorized) return;
    setAuthorizing(true);
    await new Promise((resolve) => window.setTimeout(resolve, 500));
    setOauthAuthorized(true);
    setAuthorizing(false);
  };

  const toggleConnection = (connection: ExternalServiceConnection) => {
    if (connection.enabled) {
      setConnectionToDisable(connection);
      return;
    }
    update({
      connections: state.connections.map((item) => item.serviceId === connection.serviceId &&
        item.ownerScope === connection.ownerScope &&
        (connection.ownerScope === "personal" || item.workspaceId === connection.workspaceId)
        ? { ...item, enabled: !item.enabled, updatedAt: new Date().toISOString() }
        : item),
    });
    toast.success("连接已启用");
  };

  const disableConnection = () => {
    if (!connectionToDisable) return;
    update({
      connections: state.connections.map((item) => item.serviceId === connectionToDisable.serviceId && item.ownerScope === connectionToDisable.ownerScope && item.workspaceId === connectionToDisable.workspaceId
        ? { ...item, enabled: false, updatedAt: new Date().toISOString() }
        : item),
    });
    toast.success("连接已停用");
    setConnectionToDisable(null);
  };

  const deleteConnection = () => {
    if (!connectionToDelete) return;
    if (connectionToDelete.enabled) {
      toast.error("请先停用连接，再删除。");
      setConnectionToDelete(null);
      return;
    }
    update({
      connections: state.connections.filter((item) => !(item.serviceId === connectionToDelete.serviceId && item.ownerScope === "workspace" && item.workspaceId === activeWorkspaceId)),
    });
    toast.success(`已删除「${EXTERNAL_SERVICE_CATALOG.find((service) => service.id === connectionToDelete.serviceId)?.name ?? "服务"}」连接`);
    setConnectionToDelete(null);
  };

  return (
    <div className={cn(embedded ? "space-y-5" : "min-h-full bg-slate-50 px-6 py-7 lg:px-8")}>
      <div className={cn("mx-auto space-y-6", embedded ? "max-w-none" : "max-w-6xl")}>
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-slate-900">{view === "catalog" ? "服务目录" : "连接管理"}</h2>
            </div>
            <div className="flex items-center gap-2">
              <label className="relative block">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索服务" className="h-9 w-48 rounded-md border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
              </label>
              <button onClick={() => setView(view === "catalog" ? "connected" : "catalog")} className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
                {view === "catalog" ? <><Settings2 className="h-4 w-4" />连接管理</> : "返回服务目录"}
              </button>
            </div>
          </div>

          {view === "catalog" ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-left">
                <thead className="bg-slate-50 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="px-5 py-3">服务</th>
                    <th className="px-4 py-3">服务说明</th>
                    <th className="px-4 py-3">启用状态</th>
                    <th className="px-5 py-3 text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredServices.map((service) => {
                const workspaceConnection = currentWorkspaceConnections.find((item) => item.serviceId === service.id && item.ownerScope === "workspace");
                const statusLabel = getExternalServiceConnectionState(workspaceConnection);
                const statusActive = statusLabel === "已启用";
                return <tr key={service.id} onClick={() => openServiceDetails(service.id)} className="cursor-pointer align-middle transition-colors hover:bg-blue-50/40">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3"><ServiceLogo src={service.logoSrc} className="h-10 w-10 rounded-lg" /><div><button onClick={() => openServiceDetails(service.id)} className="text-left font-medium text-slate-900 hover:text-blue-700">{service.name}</button></div></div>
                  </td>
                  <td className="max-w-sm px-4 py-4 text-sm leading-5 text-slate-600">{service.description}</td>
                  <td className="px-4 py-4"><span className={cn("inline-flex items-center gap-1.5 text-sm", statusActive ? "text-emerald-700" : statusLabel === "已停用" ? "text-amber-700" : "text-slate-500")}>{statusActive ? <CheckCircle2 className="h-4 w-4" /> : statusLabel === "已停用" ? <Unplug className="h-4 w-4" /> : <span className="h-2 w-2 rounded-full bg-slate-300" />}{statusLabel}</span></td>
                  <td className="px-5 py-4 text-right"><button onClick={(event) => { event.stopPropagation(); if (workspaceConnection) setView("connected"); else openConnection(service.id); }} className={cn("rounded-md px-3 py-2 text-sm font-medium", workspaceConnection ? "text-blue-700 hover:bg-blue-50" : "bg-blue-600 text-white hover:bg-blue-700")}>{workspaceConnection ? "管理" : "连接"}</button></td>
                </tr>;
                  })}
                  {filteredServices.length === 0 && <tr><td colSpan={4} className="px-5 py-12 text-center text-sm text-slate-500">没有找到匹配的服务</td></tr>}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-5">
              {filteredWorkspaceConnections.length === 0 ? <div className="rounded-lg border border-dashed border-slate-300 p-12 text-center"><Link2 className="mx-auto h-8 w-8 text-slate-400" /><p className="mt-3 text-sm font-medium text-slate-800">{currentWorkspaceConnections.length === 0 ? "暂无已接入服务" : "没有找到匹配的服务"}</p></div> : <div className="overflow-hidden rounded-lg border border-slate-200">
                <div className="grid grid-cols-[minmax(130px,1.2fr)_minmax(82px,.7fr)_minmax(145px,1.3fr)_minmax(120px,1fr)_minmax(48px,.45fr)_minmax(150px,160px)] gap-2 bg-slate-50 px-3 py-3 text-xs font-medium text-slate-500"><span>服务</span><span>启用状态</span><span>连接检测</span><span>最近调用时间</span><span>调用次数</span><span className="text-right">操作</span></div>
                {filteredWorkspaceConnections.map((connection) => {
                  const service = EXTERNAL_SERVICE_CATALOG.find((item) => item.id === connection.serviceId);
                  if (!service) return null;
                  const serviceState = getExternalServiceConnectionState(connection);
                  const isTesting = testingServiceId === service.id;
                  return <div key={service.id} className="grid grid-cols-[minmax(130px,1.2fr)_minmax(82px,.7fr)_minmax(145px,1.3fr)_minmax(120px,1fr)_minmax(48px,.45fr)_minmax(150px,160px)] items-center gap-2 border-t border-slate-100 px-3 py-3 text-sm">
                    <div className="flex min-w-0 items-center gap-2"><ServiceLogo src={service.logoSrc} className="h-9 w-9 shrink-0 rounded-lg" /><div className="min-w-0"><div className="truncate font-medium text-slate-900">{service.name}</div><div className="mt-0.5 truncate text-xs text-slate-500">{connection?.maskedCredential ?? ""}</div></div></div>
                    <span className={cn("inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-1 text-xs", serviceState === "已启用" ? "bg-emerald-50 text-emerald-700" : serviceState === "已停用" ? "bg-slate-100 text-slate-500" : "bg-slate-100 text-slate-500")}>{serviceState === "已启用" ? <CheckCircle2 className="h-3.5 w-3.5" /> : serviceState === "已停用" ? <Unplug className="h-3.5 w-3.5" /> : <span className="h-2 w-2 rounded-full bg-slate-300" />}{serviceState}</span>
                    <span className="min-w-0 text-xs text-slate-600">{!connection || !connection.enabled ? <span className="text-slate-400">—</span> : <><span className={cn(isTesting ? "text-blue-600" : connection.lastCheckResult === "passed" ? "text-emerald-700" : connection.lastCheckResult ? "text-red-600" : "text-slate-500")}>{isTesting ? "正在检测" : connection.lastCheckResult === "passed" ? "连接正常" : connection.lastCheckResult ? "连接失败" : "未检测"}</span>{!isTesting && connection.lastCheckAt ? <span className="ml-1.5 text-slate-400">{new Date(connection.lastCheckAt).toLocaleString("zh-CN")}</span> : null}</>}{connection?.lastCheckError && connection.enabled && !isTesting ? <span className="mt-1 block truncate text-red-600" title={connection.lastCheckError}>{connection.lastCheckError}</span> : null}</span>
                    <span className="text-xs text-slate-600">{connection?.lastUsedAt ? new Date(connection.lastUsedAt).toLocaleString("zh-CN") : "暂无调用"}</span>
                    <span className="text-sm tabular-nums text-slate-700">{(connection?.usageCount ?? 0).toLocaleString("zh-CN")}</span>
                    <div className="flex justify-end gap-3">{!connection ? <button onClick={() => openConnection(service.id)} className="text-sm font-medium text-blue-600 hover:text-blue-700">连接</button> : <><button onClick={() => openConnection(service.id)} className="text-sm font-medium text-blue-600 hover:text-blue-700">管理</button><button onClick={() => toggleConnection(connection)} className="text-sm text-slate-500 hover:text-slate-800">{connection.enabled ? "停用" : "启用"}</button>{!connection.enabled ? <button onClick={() => setConnectionToDelete(connection)} className="text-sm text-red-600 hover:text-red-700">删除</button> : null}</>}</div>
                  </div>;
                })}
              </div>}
            </div>
          )}
        </section>

      </div>

      <Dialog open={Boolean(activeService)} onOpenChange={(open) => { if (!open) requestConnectionDialogClose(); }}>
        {activeService && <DialogContent className={cn("flex max-h-[88vh] flex-col gap-0 overflow-hidden rounded-xl border-slate-200 p-0", dialogView === "details" ? "w-[min(800px,calc(100vw-32px))] max-w-none sm:max-w-[800px]" : "sm:max-w-[720px]")}>
          {dialogView === "details" ? <>
            <DialogHeader className="shrink-0 border-b border-slate-200 px-6 pb-5 pt-6 pr-12 text-left">
              <div className="flex items-start gap-4">
                <ServiceLogo src={activeService.logoSrc} className="h-12 w-12 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <DialogTitle className="break-words text-xl font-semibold text-slate-900">{activeService.name}</DialogTitle>
                  <DialogDescription className="mt-2 line-clamp-2 text-left text-sm leading-6 text-slate-600">{activeService.description}</DialogDescription>
                </div>
              </div>
              <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-slate-100 pt-4 text-sm">
                <div><dt className="text-xs text-slate-400">服务类型</dt><dd className="mt-1 font-medium text-slate-800">第三方 MCP</dd></div>
                <div><dt className="text-xs text-slate-400">业务分类</dt><dd className="mt-1 font-medium text-slate-800">{activeService.category}</dd></div>
              </dl>
            </DialogHeader>
            <div className="min-h-[220px] flex-1 space-y-5 overflow-y-auto px-6 py-5 sm:max-h-[48vh]">
              <section>
                <h3 className="text-sm font-semibold text-slate-900">可用能力</h3>
                <ul className="mt-3 divide-y divide-slate-100">{activeService.capabilities.map((capability) => <li key={capability} className="flex items-start gap-3 py-3 text-sm leading-6 text-slate-700"><CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-blue-600" />{capability}</li>)}</ul>
              </section>
            </div>
            <DialogFooter className="shrink-0 border-t border-slate-100 px-6 py-4 sm:justify-end">
              <button onClick={() => { if (activeConnection) { setActiveServiceId(null); setView("connected"); } else { openConnection(activeService.id); } }} className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">{activeConnection ? "管理连接" : "连接"}</button>
            </DialogFooter>
          </> : <>
            <DialogHeader className="border-b border-slate-100 px-6 py-5 pr-14">
              <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3"><ServiceLogo src={activeService.logoSrc} className="h-11 w-11 shrink-0 rounded-lg" /><DialogTitle className="truncate text-xl text-slate-900">{activeService.name}</DialogTitle></div>
                {activeConnection ? <label className="inline-flex shrink-0 items-center gap-2 text-sm text-slate-600"><span>{activeConnection.enabled ? "已启用" : "已停用"}</span><Switch aria-label={activeConnection.enabled ? "停用连接" : "启用连接"} checked={activeConnection.enabled} onCheckedChange={() => toggleConnection(activeConnection)} /></label> : null}
              </div>
              <DialogDescription className="pt-2 text-sm leading-6 text-slate-600">{activeService.description}</DialogDescription>
            </DialogHeader>
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {activeConnection ? <section className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">工具列表 <span className="ml-1 font-normal text-slate-500">共 {activeServiceTools.length} 个</span></h3>
                {activeServiceTools.length ? <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {activeServiceTools.map((tool) => <li key={tool.name} className="flex items-center gap-3 px-4 py-3"><Wrench className="size-4 shrink-0 text-slate-400" /><p className="break-all text-sm font-medium text-slate-900">{tool.name}</p></li>)}
                </ul> : <div className="rounded-lg border border-dashed border-slate-200 px-5 py-8 text-center text-sm text-slate-500">暂未提供工具信息</div>}
              </section> : null}
              <section className="space-y-5">
                {activeConnection ? <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] items-center gap-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"><div><p className="text-slate-500">启用状态</p><p className={cn("mt-1 font-medium", activeConnection.enabled ? "text-emerald-700" : "text-slate-600")}>{activeConnection.enabled ? "已启用" : "已停用"}</p></div><div><p className="text-slate-500">连接检测</p><p className={cn("mt-1 font-medium", activeConnection.lastCheckResult === "passed" ? "text-emerald-700" : activeConnection.lastCheckResult ? "text-amber-700" : "text-slate-600")}>{getExternalServiceCheckLabel(activeConnection.lastCheckResult)}{activeConnection.lastCheckAt ? ` · ${new Date(activeConnection.lastCheckAt).toLocaleString("zh-CN")}` : ""}</p>{activeConnection.lastCheckError ? <p className="mt-1 text-amber-700">{activeConnection.lastCheckError}</p> : null}</div><button type="button" onClick={runConnectionTest} className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">测试连接</button></div> : null}
                {!activeConnection && activeAuthModes.length > 1 ? <ExternalServiceAuthModeSelector modes={activeAuthModes} value={activeAuthMode?.id ?? ""} onValueChange={(value) => { setAuthModeId(value); setCredential(""); setAuthEndpoint(""); setTestFeedback(null); setOauthAuthorized(false); }} /> : null}
                {activeAuthMode?.type === "oauth" ? <div className="flex min-h-40 items-center justify-center gap-2"><button type="button" onClick={() => void authorizeConnection()} disabled={authorizing || oauthAuthorized} className={cn("min-w-32 rounded-md px-4 py-2 text-sm font-medium", oauthAuthorized ? "bg-emerald-50 text-emerald-700" : "bg-violet-600 text-white hover:bg-violet-700", (authorizing || oauthAuthorized) && "cursor-default")}>{authorizing ? "正在授权…" : oauthAuthorized ? "授权成功" : "授权"}</button>{activeAuthMode.modeHelp ? <ExternalServiceFieldHelp content={activeAuthMode.modeHelp} /> : null}</div> : <>
                  {activeAuthMode?.endpointLabel && (!activeConnection || credentialEditMode) ? <label htmlFor="service-endpoint" className="block text-sm font-medium text-slate-800"><span className="inline-flex items-center gap-1">{activeAuthMode.endpointLabel}{activeAuthMode.endpointHelp ? <ExternalServiceFieldHelp content={activeAuthMode.endpointHelp} /> : null}</span>{!activeConnection ? <span className="ml-1 text-red-500">*</span> : null}<input id="service-endpoint" type="url" value={authEndpoint} onChange={(event) => { setAuthEndpoint(event.target.value); setTestFeedback(null); }} placeholder="填写服务商提供的专属地址" className="mt-2 h-10 w-full rounded-md border border-slate-200 px-3 text-sm font-normal outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" /></label> : null}
                  {activeConnection && !credentialEditMode ? <div className="flex items-end gap-3"><label className="block min-w-0 flex-1 text-sm font-medium text-slate-800">{activeAuthMode?.credentialLabel ?? "API Key"}<input readOnly value={activeConnection.maskedCredential} className="mt-2 h-10 w-full rounded-md border border-slate-200 bg-slate-50 px-3 text-sm font-normal text-slate-500" /></label><button type="button" onClick={() => { setCredentialEditMode(true); setCredential(""); setTestFeedback(null); }} className="mb-0.5 shrink-0 rounded-md border border-slate-200 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50">更换 API Key</button></div> : <><label htmlFor="service-credential" className="block text-sm font-medium text-slate-800"><span className="inline-flex items-center gap-1">{activeAuthMode?.credentialLabel ?? "供应商凭证"}{activeAuthMode?.credentialHelp ? <ExternalServiceFieldHelp content={activeAuthMode.credentialHelp} /> : null}</span><span className="ml-1 text-red-500">*</span></label><input id="service-credential" type="password" value={credential} onChange={(event) => { setCredential(event.target.value); setTestFeedback(null); }} placeholder={activeConnection ? "粘贴新的 API Key" : `粘贴 ${activeAuthMode?.credentialLabel ?? activeService.name + " 服务凭证"}`} className="h-10 w-full rounded-md border border-slate-200 px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />{activeConnection && credentialEditMode ? <p className="text-xs leading-5 text-slate-500">请先在服务商处创建新 Key。校验通过后才会替换当前凭证；替换完成后，再到服务商处撤销旧 Key。校验失败不会影响现有连接。</p> : null}</>}
                </>}
                {testFeedback ? <p role="status" className={cn("mt-2 rounded-md px-3 py-2 text-xs leading-5", testFeedback.result === "passed" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700")}>{testFeedback.message}{activeConnection && testFeedback.result !== "passed" ? " 启停状态未改变。" : ""}</p> : null}
              </section>
            </div>
            {!activeConnection || credentialEditMode || activeAuthMode?.type === "oauth" && !activeConnection.credentialConfigured ? <DialogFooter className="items-center justify-end gap-2 border-t border-slate-100 px-6 py-4">
              {activeConnection && credentialEditMode ? <button type="button" onClick={cancelCredentialReplacement} className="rounded-md border border-slate-200 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">取消更换</button> : null}
              <button onClick={saveConnection} disabled={activeAuthMode?.type === "oauth" ? !oauthAuthorized : (!credential.trim() && (!activeConnection || credentialEditMode) || Boolean(activeAuthMode?.endpointLabel && !authEndpoint.trim() && !activeConnection?.endpoint))} className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300">{activeAuthMode?.type === "oauth" ? activeConnection ? "重新授权并启用" : "启用" : activeConnection ? "验证并保存" : "连接并启用"}</button>
            </DialogFooter> : null}
          </>}
        </DialogContent>}
      </Dialog>
      <Dialog open={Boolean(discardTarget)} onOpenChange={(open) => { if (!open) setDiscardTarget(null); }}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>{discardTarget === "credential" ? "放弃更换 API Key？" : "放弃本次接入？"}</DialogTitle>
            <DialogDescription>{discardTarget === "credential" ? "未保存的新凭证将被清除，当前连接凭证不会改变。" : "当前填写的凭证和授权信息不会保存。"}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button type="button" onClick={() => setDiscardTarget(null)} className="rounded-md border border-slate-200 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">继续编辑</button>
            <button type="button" onClick={() => { if (discardTarget === "credential") { setCredentialEditMode(false); setCredential(""); setAuthEndpoint(activeConnection?.endpoint ?? ""); setTestFeedback(null); setDiscardTarget(null); } else closeConnectionDialog(); }} className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700">放弃更改</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={Boolean(connectionToDisable)} onOpenChange={(open) => { if (!open) setConnectionToDisable(null); }}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>停用企业连接</DialogTitle>
            <DialogDescription>停用后，本空间成员将无法通过 Claw 使用「{EXTERNAL_SERVICE_CATALOG.find((service) => service.id === connectionToDisable?.serviceId)?.name ?? "此服务"}」。Claw 不会自动切换到其他连接来源。确定停用吗？</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button type="button" onClick={() => setConnectionToDisable(null)} className="rounded-md border border-slate-200 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">取消</button>
            <button type="button" onClick={disableConnection} className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700">确认停用</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={!!connectionToDelete} onOpenChange={(open) => { if (!open) setConnectionToDelete(null); }}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>删除企业连接</DialogTitle>
            <DialogDescription>删除后，本空间成员将无法再通过 Claw 使用「{EXTERNAL_SERVICE_CATALOG.find((service) => service.id === connectionToDelete?.serviceId)?.name ?? "此服务"}」的企业连接。需要再次使用时，管理员须重新接入。</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button type="button" onClick={() => setConnectionToDelete(null)} className="rounded-md border border-slate-200 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">取消</button>
            <button type="button" onClick={deleteConnection} className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700">删除连接</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
