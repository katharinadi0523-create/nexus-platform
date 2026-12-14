"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, CircleDot, Plus, Search, Wrench } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { EXTERNAL_SERVICE_CATALOG } from "@/lib/external-services-demo";
import { useAuthorizationCredentialsDemo, type AuthorizationCredential, type CredentialScope } from "@/lib/authorization-credentials-demo";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Select } from "@/components/ui/select";

export function AuthorizationCredentialsWorkbench() {
  const { credentials, setCredentials } = useAuthorizationCredentialsDemo();
  const [tab, setTab] = useState<CredentialScope>("personal");
  const [role, setRole] = useState<"admin" | "member">("admin");
  const [query, setQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AuthorizationCredential | null>(null);
  const [mcpId, setMcpId] = useState("bocha-search");
  const [secret, setSecret] = useState("");
  const [endpoint, setEndpoint] = useState("");
  const [authModeId, setAuthModeId] = useState("api-key");
  const [oauthAuthorized, setOauthAuthorized] = useState(false);
  const [oauthStage, setOauthStage] = useState<"idle" | "provider" | "checking" | "passed" | "cancelled">("idle");
  const [detail, setDetail] = useState<AuthorizationCredential | null>(null);
  const [replaceMode, setReplaceMode] = useState(false);
  const [testing, setTesting] = useState(false);
  const [formTested, setFormTested] = useState(false);
  const [replaceTested, setReplaceTested] = useState(false);
  const [confirmation, setConfirmation] = useState<{ title: string; description: string; confirmLabel: string; action: () => void } | null>(null);
  const catalog = EXTERNAL_SERVICE_CATALOG;
  const selectedService = catalog.find((service) => service.id === mcpId);
  const activeAuthMode = selectedService?.authModes.find((mode) => mode.id === authModeId) ?? selectedService?.authModes[0];
  const current = useMemo(() => credentials.filter((item) => item.scope === tab && (catalog.find((mcp) => mcp.id === item.mcpId)?.name ?? "").toLowerCase().includes(query.toLowerCase())), [credentials, tab, query, catalog]);
  const canManage = tab === "personal" || role === "admin";
  const unusedServices = catalog.filter((service) => !credentials.some((item) => item.mcpId === service.id && item.scope === tab && (tab !== "workspace" || item.workspaceId === "ws-purchase")));

  const beginCreate = () => { const service = unusedServices[0]; setEditing(null); setMcpId(service?.id ?? ""); setAuthModeId(service?.authModes[0]?.id ?? ""); setSecret(""); setEndpoint(""); setOauthAuthorized(false); setOauthStage("idle"); setFormTested(false); setDialogOpen(true); };
  const askConfirmation = (title: string, description: string, action: () => void, confirmLabel = "确认") => setConfirmation({ title, description, action, confirmLabel });
  const closeCredentialForm = () => {
    const close = () => { setDialogOpen(false); setSecret(""); setEndpoint(""); setOauthAuthorized(false); setOauthStage("idle"); setFormTested(false); };
    if (secret.trim() || endpoint.trim() || oauthAuthorized) askConfirmation("放弃未保存的 MCP 配置？", "关闭后，当前填写的接入信息不会保留。", close, "放弃更改");
    else close();
  };
  const closeDetail = () => {
    const close = () => { setDetail(null); setReplaceMode(false); setSecret(""); setReplaceTested(false); };
    if (replaceMode && secret.trim()) askConfirmation("放弃未保存的新密钥？", "关闭后，新填写的密钥不会保存，当前 MCP 配置仍可继续使用。", close, "放弃更改");
    else close();
  };
  const save = (verified = formTested, editTarget = editing) => {
    if (activeAuthMode?.type === "credential" && !secret.trim()) { toast.error(`请输入${activeAuthMode.credentialLabel ?? "服务商授权信息"}`); return; }
    if (activeAuthMode?.endpointLabel && !endpoint.trim()) { toast.error(`请输入${activeAuthMode.endpointLabel}`); return; }
    if (activeAuthMode?.type === "oauth" && !oauthAuthorized) { toast.error("请先完成服务商授权"); return; }
    if (!verified) { toast.error("请先测试连接，测试通过后再保存"); return; }
    const service = catalog.find((entry) => entry.id === mcpId);
    if (!service) { toast.error("请选择 MCP 服务"); return; }
    if (!editTarget && credentials.some((row) => row.mcpId === mcpId && row.scope === tab && (tab !== "workspace" || row.workspaceId === "ws-purchase"))) {
      toast.error("该范围内已配置此 MCP，请在列表中管理或更换接入信息"); return;
    }
    if (editTarget) {
      const item = { ...editTarget, maskedValue: `••••••••${secret.slice(-4).toUpperCase()}`, endpoint: endpoint || editTarget.endpoint, updatedAt: "刚刚", lastTestResult: "success" as const, lastTestAt: "刚刚" };
      setCredentials(credentials.map((row) => row.id === editTarget.id ? item : row));
      setDetail(item);
    } else {
      const item: AuthorizationCredential = {
        id: `cred-${Date.now()}`, mcpId, scope: tab,
        workspaceId: tab === "workspace" ? "ws-purchase" : undefined,
        workspaceName: tab === "workspace" ? "采购演示空间" : undefined,
        authMode: activeAuthMode?.label ?? "授权", authModeId: activeAuthMode?.id, endpoint: endpoint || undefined, maskedValue: activeAuthMode?.type === "oauth" ? "OAuth 已授权" : `••••••••${secret.slice(-4).toUpperCase()}`, enabled: true, updatedAt: "刚刚", lastTestResult: "success", lastTestAt: "刚刚",
      };
      setCredentials([item, ...credentials]);
      setDetail(item);
    }
    setDialogOpen(false); setSecret(""); setEndpoint(""); setOauthAuthorized(false); setOauthStage("idle"); setReplaceMode(false); setFormTested(false); setReplaceTested(false);
    toast.success(editTarget ? "MCP 接入信息已更新" : "MCP 已创建并启用");
  };
  const toggle = (item: AuthorizationCredential) => {
    const next = !item.enabled;
    const apply = () => {
      const updated = { ...item, enabled: next, updatedAt: "刚刚" };
      setCredentials(credentials.map((row) => row.id === item.id ? updated : row));
      if (detail?.id === item.id) setDetail(updated);
      toast.success(next ? "授权已启用" : "授权已停用");
    };
    if (!next) askConfirmation("确认停用 MCP？", "停用后，引用此授权来源的应用和工作流将无法继续调用。", apply, "停用");
    else apply();
  };
  const remove = (item: AuthorizationCredential) => {
    askConfirmation("确认删除 MCP 配置？", `删除后，引用「${catalog.find((service) => service.id === item.mcpId)?.name}」此授权来源的应用或工作流将无法调用。`, () => {
      setCredentials(credentials.filter((row) => row.id !== item.id)); setDetail(null); toast.success("MCP 配置已删除");
    }, "删除");
  };
  const test = (target: "form" | "replace" | "detail") => {
    if (target !== "detail" && !secret.trim() && !oauthAuthorized) { toast.error("请先填写授权信息或完成服务商授权"); return; }
    if (target === "form" && activeAuthMode?.endpointLabel && !endpoint.trim()) { toast.error(`请先填写${activeAuthMode.endpointLabel}`); return; }
    setTesting(true);
    window.setTimeout(() => {
      setTesting(false);
      if (target === "form") setFormTested(true);
      if (target === "replace") setReplaceTested(true);
      if (target === "detail" && detail) {
        const updated = { ...detail, lastTestResult: "success" as const, lastTestAt: "刚刚" };
        setCredentials(credentials.map((row) => row.id === detail.id ? updated : row));
        setDetail(updated);
      }
      toast.success("连接正常 · 刚刚");
    }, 650);
  };
  const beginOAuth = () => {
    setOauthAuthorized(false);
    setFormTested(false);
    setOauthStage("provider");
  };
  const cancelOAuth = () => {
    setOauthAuthorized(false);
    setFormTested(false);
    setOauthStage("cancelled");
  };
  const authorizeAndTestOAuth = () => {
    if (testing || oauthStage !== "provider") return;
    setOauthAuthorized(true);
    setFormTested(false);
    setTesting(true);
    setOauthStage("checking");
    window.setTimeout(() => {
      setTesting(false);
      setFormTested(true);
      setOauthStage("passed");
      toast.success("服务商授权成功，连接正常");
    }, 650);
  };

  return <div className="min-h-full bg-white">
    <header className="border-b border-slate-200 px-6 py-5 lg:px-8"><h1 className="text-xl font-semibold text-slate-900">MCP 管理</h1></header>
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-7 lg:px-8">
      <nav className="flex gap-7 border-b border-slate-200"><a href="/mcp-management" className="border-b-2 border-blue-600 px-1 pb-3 text-sm font-medium text-blue-700">外部服务授权</a><a href="/mcp-management/custom" className="px-1 pb-3 text-sm font-medium text-slate-500">自建服务</a></nav>
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-1.5"><h2 className="font-semibold text-slate-900">外部服务授权</h2><TooltipProvider delayDuration={0}><Tooltip><TooltipTrigger asChild><button type="button" aria-label="外部服务授权说明" className="rounded-full text-slate-400 hover:text-blue-600"><span className="inline-flex size-4 items-center justify-center rounded-full border border-current text-[10px] font-semibold">i</span></button></TooltipTrigger><TooltipContent side="right" className="max-w-80 leading-5">配置 MCP 接入信息并设置使用范围。个人授权仅本人使用；企业共享授权由空间管理员配置，供有权限的成员在应用或工作流中使用。应用配置只保存授权来源，不复制密钥。</TooltipContent></Tooltip></TooltipProvider></div>
          <label className="flex items-center gap-2 text-xs text-slate-500">演示身份<select value={role} onChange={(e) => { const nextRole = e.target.value as typeof role; setRole(nextRole); if (nextRole === "member" && tab === "workspace") setTab("personal"); }} className="h-8 rounded-md border border-slate-200 bg-white px-2 text-sm text-slate-700"><option value="admin">空间管理员</option><option value="member">普通成员</option></select></label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
          <div className="flex gap-2"><button onClick={() => { setTab("personal"); setQuery(""); }} className={cn("rounded-md px-3 py-2 text-sm", tab === "personal" ? "bg-blue-50 font-medium text-blue-700" : "text-slate-600 hover:bg-slate-50")}>我的授权</button>{role === "admin" && <button onClick={() => { setTab("workspace"); setQuery(""); }} className={cn("rounded-md px-3 py-2 text-sm", tab === "workspace" ? "bg-blue-50 font-medium text-blue-700" : "text-slate-600 hover:bg-slate-50")}>企业共享授权</button>}</div>
          <div className="flex items-center gap-2"><label className="relative"><Search className="absolute left-2.5 top-2.5 size-4 text-slate-400"/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索 MCP 服务" className="h-9 w-56 rounded-md border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-blue-400"/></label>{canManage && <button onClick={beginCreate} disabled={!unusedServices.length} className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-600 px-3 text-sm font-medium text-white hover:bg-blue-700 disabled:bg-slate-300"><Plus className="size-4"/>添加</button>}</div>
        </div>
        <div className="overflow-x-auto p-5"><table className="w-full min-w-[500px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="rounded-l-lg px-4 py-3">MCP 服务</th>{(tab === "personal" || role === "admin") && <><th className="px-4 py-3">状态</th><th className="px-4 py-3">更新时间</th><th className="rounded-r-lg px-4 py-3 text-right">操作</th></>}{tab === "workspace" && role === "member" && <th className="rounded-r-lg px-4 py-3">状态</th>}</tr></thead><tbody className="divide-y divide-slate-100">
          {current.map((item) => { const service = catalog.find((entry) => entry.id === item.mcpId); const manageable = item.scope === "personal" || role === "admin"; return <tr key={item.id} className="hover:bg-slate-50/60"><td className="px-4 py-4"><button onClick={() => setDetail(item)} className="font-medium text-slate-900 hover:text-blue-700">{service?.name ?? item.mcpId}</button></td>{(tab === "personal" || role === "admin") && <><td className="px-4 py-4"><span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs", item.enabled ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500")}>{item.enabled ? <CheckCircle2 className="size-3.5"/> : <CircleDot className="size-3.5"/>}{item.enabled ? "已启用" : "已停用"}</span></td><td className="px-4 py-4 text-slate-500">{item.updatedAt}</td><td className="px-4 py-4"><div className="flex justify-end gap-3 text-sm">{manageable && <><button onClick={() => setDetail(item)} className="text-blue-600 hover:text-blue-700">管理</button><button onClick={() => toggle(item)} className="text-slate-600 hover:text-slate-900">{item.enabled ? "停用" : "启用"}</button>{!item.enabled && <button onClick={() => remove(item)} className="text-red-600 hover:text-red-700">删除</button>}</>}</div></td></>}{tab === "workspace" && role === "member" && <td className="px-4 py-4"><span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs", item.enabled ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500")}>{item.enabled ? "已启用" : "已停用"}</span></td>}</tr>; })}
          {!current.length && <tr><td colSpan={tab === "workspace" && role === "member" ? 2 : 4} className="px-4 py-12 text-center text-slate-500">{tab === "workspace" && role === "member" ? "本空间暂无企业共享授权" : "暂无已配置的 MCP，点击「+添加」直接配置接入信息。"}</td></tr>}
        </tbody></table></div>
      </section>

      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) closeCredentialForm(); }}><DialogContent><DialogHeader><DialogTitle>{oauthStage === "provider" ? `${selectedService?.name ?? "服务商"} 账号授权` : editing ? "更换授权信息" : "配置 MCP 接入信息"}</DialogTitle></DialogHeader><div className="space-y-4">
        <label className="block space-y-1.5 text-sm"><span>MCP 服务</span><Select value={mcpId} disabled={!!editing || oauthStage === "provider" || oauthStage === "checking"} onValueChange={(value) => { const service = catalog.find((item) => item.id === value); setMcpId(value); setAuthModeId(service?.authModes[0]?.id ?? ""); setSecret(""); setEndpoint(""); setOauthAuthorized(false); setOauthStage("idle"); setFormTested(false); }} options={catalog.map((item) => { const added = credentials.some((row) => row.mcpId === item.id && row.scope === tab && (tab !== "workspace" || row.workspaceId === "ws-purchase")); return { value: item.id, label: item.name, icon: <img src={item.logoSrc} alt="" className="size-8 shrink-0 rounded-md bg-slate-50 object-contain p-1"/>, description: item.description, badge: added ? "已添加" : undefined, disabled: added }; })} className="h-auto min-h-14 bg-white py-2" ariaLabel="选择 MCP 服务"/></label>
        {oauthStage === "provider" ? <div className="space-y-4 rounded-lg border border-violet-200 bg-violet-50 p-5"><p className="text-sm leading-6 text-violet-900">授权本空间连接访问你的 {selectedService?.name} 账号。授权成功后将返回当前页面并自动测试连接。</p>{activeAuthMode?.oauthPermissions?.map((permission) => <div key={permission} className="flex items-center gap-2 text-sm text-violet-800"><CheckCircle2 className="size-4 shrink-0"/>{permission}</div>)}<p className="text-xs text-violet-700">Demo 模拟服务商授权页面与授权回调。</p><div className="flex justify-end gap-2"><button type="button" onClick={cancelOAuth} className="h-9 rounded-md border border-slate-200 bg-white px-4 text-sm">取消授权</button><button type="button" onClick={authorizeAndTestOAuth} disabled={testing} className="h-9 rounded-md bg-violet-600 px-4 text-sm font-medium text-white disabled:opacity-60">{testing ? "正在授权…" : "授权并返回"}</button></div></div> : <>
        {selectedService && selectedService.authModes.length > 1 && <label className="block space-y-1.5 text-sm"><span>授权方式</span><Select value={activeAuthMode?.id} onValueChange={(value) => { setAuthModeId(value); setSecret(""); setEndpoint(""); setOauthAuthorized(false); setOauthStage("idle"); setFormTested(false); }} options={selectedService.authModes.map((mode) => ({ value: mode.id, label: mode.label }))} className="h-10 bg-white"/></label>}
        {tab === "workspace" && <div className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-600">企业共享授权供本空间有权限的成员在应用或工作流中选择。</div>}
        {activeAuthMode?.endpointLabel && <label className="block space-y-1.5 text-sm"><span>{activeAuthMode.endpointLabel}<span className="ml-1 text-red-500">*</span></span><input type="url" value={endpoint} onChange={(e) => { setEndpoint(e.target.value); setFormTested(false); }} placeholder="填写服务商提供的专属地址" className="h-10 w-full rounded-md border border-slate-200 px-3"/></label>}
        {activeAuthMode?.type === "credential" && <label className="block space-y-1.5 text-sm"><span>{activeAuthMode.credentialLabel ?? "授权信息"}<span className="ml-1 text-red-500">*</span></span><input type="password" value={secret} onChange={(e) => { setSecret(e.target.value); setFormTested(false); }} placeholder={`粘贴服务商提供的${activeAuthMode.credentialLabel ?? "授权信息"}`} className="h-10 w-full rounded-md border border-slate-200 px-3"/>{activeAuthMode.credentialHelp && <span className="block text-xs leading-5 text-slate-500">{activeAuthMode.credentialHelp}</span>}</label>}
        {activeAuthMode?.type === "oauth" && <div className="space-y-3 rounded-lg border border-violet-200 bg-violet-50/70 p-4"><div className="font-medium text-violet-900">通过服务商账号授权</div><p className="text-sm leading-5 text-violet-800">{activeAuthMode.modeHelp}</p>{oauthAuthorized ? <p role="status" className={cn("rounded-md px-3 py-2 text-sm font-medium", oauthStage === "checking" ? "bg-white text-violet-800" : "bg-emerald-50 text-emerald-700")}>{oauthStage === "checking" ? "已授权 · 正在测试连接…" : "已授权 · 连接正常"}</p> : <>{activeAuthMode.oauthPermissions?.map((permission) => <div key={permission} className="flex items-center gap-2 text-sm text-violet-800"><CheckCircle2 className="size-4 shrink-0"/>{permission}</div>)}{oauthStage === "cancelled" && <p role="status" className="text-sm text-amber-700">授权已取消，已保留当前服务选择；请重试授权。</p>}<button type="button" disabled={testing} onClick={beginOAuth} className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-60">{oauthStage === "cancelled" ? "重新授权" : "前往服务商授权"}</button></>}</div>}
        {formTested && activeAuthMode?.type === "credential" && <p className="text-sm text-emerald-700">连接正常 · 刚刚</p>}{tab === "workspace" && <p className="rounded-md bg-blue-50 p-3 text-sm leading-5 text-blue-700">配置后，本空间成员可在有权限的应用或工作流中选择企业共享授权；密钥仅管理员可管理，不向成员展示。</p>}</>}</div><DialogFooter><button onClick={closeCredentialForm} className="h-9 rounded-md border border-slate-200 px-4 text-sm">取消</button>{activeAuthMode?.type === "credential" && oauthStage !== "provider" && <button onClick={() => test("form")} disabled={testing} className="h-9 rounded-md border border-slate-200 px-4 text-sm">{testing ? "检测中…" : "测试连接"}</button>}<button onClick={save} disabled={!formTested || testing} className="h-9 rounded-md bg-blue-600 px-4 text-sm font-medium text-white disabled:bg-slate-300">{testing && oauthStage === "checking" ? "正在测试连接…" : editing ? "保存并启用" : "创建并启用"}</button></DialogFooter></DialogContent></Dialog>

      <Dialog open={!!detail} onOpenChange={(open) => { if (!open) closeDetail(); }}><DialogContent className="max-w-3xl"><DialogHeader><div className="flex items-start justify-between gap-4"><div><DialogTitle>{catalog.find((item) => item.id === detail?.mcpId)?.name ?? "MCP 服务"}</DialogTitle><p className="mt-2 text-sm text-slate-600">{catalog.find((item) => item.id === detail?.mcpId)?.description}</p></div>{detail && (detail.scope === "personal" || role === "admin") && <label className="mr-8 inline-flex shrink-0 items-center gap-2 text-sm text-slate-600"><span>{detail.enabled ? "已启用" : "已停用"}</span><Switch checked={detail.enabled} onCheckedChange={() => toggle(detail)} aria-label={`${catalog.find((item) => item.id === detail.mcpId)?.name ?? "MCP 服务"} 启用开关`} className="data-[state=checked]:bg-blue-600"/></label>}</div></DialogHeader>
        {detail && <div className="space-y-5">
          <div><h3 className="mb-2 text-sm font-semibold">工具列表 <span className="font-normal text-slate-500">共 {catalog.find((item) => item.id === detail.mcpId)?.capabilities.length ?? 0} 个</span></h3><div className="divide-y rounded-lg border border-slate-200">{(catalog.find((item) => item.id === detail.mcpId)?.capabilities ?? []).map((tool) => <div key={tool} className="flex items-center gap-3 px-4 py-3 text-sm"><Wrench className="size-4 text-slate-400"/>{tool}</div>)}</div></div>
          {detail.enabled && (detail.scope === "personal" || role === "admin") && <div className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4"><div><div className="text-xs text-slate-500">连接检测</div><div className={cn("mt-1 text-sm font-medium", detail.lastTestResult === "success" ? "text-emerald-700" : detail.lastTestResult === "failed" ? "text-red-600" : "text-slate-500")}>{detail.lastTestResult === "success" ? `检测通过 · ${detail.lastTestAt ?? "刚刚"}` : detail.lastTestResult === "failed" ? `检测失败 · ${detail.lastTestAt ?? "刚刚"}` : "尚未检测"}</div></div><button onClick={() => test("detail")} disabled={testing} className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 disabled:opacity-50">{testing ? "检测中…" : "测试连接"}</button></div>}
          {(detail.scope === "personal" || role === "admin") && <div><div className="mb-2 flex items-center justify-between"><label className="text-sm font-medium">API Key / 授权信息</label><button onClick={() => { setReplaceMode(true); setSecret(""); setReplaceTested(false); }} className="text-sm font-medium text-blue-700">更换 API Key</button></div>{replaceMode ? <div className="space-y-2"><div className="flex gap-2"><input type="password" value={secret} onChange={(e) => { setSecret(e.target.value); setReplaceTested(false); }} placeholder="粘贴新的 API Key" className="h-10 min-w-0 flex-1 rounded-md border border-slate-200 px-3 text-sm"/><button onClick={() => test("replace")} disabled={testing} className="rounded-md border border-slate-200 px-3 text-sm">{testing ? "检测中…" : "测试连接"}</button><button onClick={() => { if (!replaceTested) { toast.error("请先测试新密钥"); return; } setMcpId(detail.mcpId); save(replaceTested, detail); }} disabled={!replaceTested} className="rounded-md bg-blue-600 px-4 text-sm text-white disabled:bg-slate-300">保存</button><button onClick={() => { if (secret.trim()) askConfirmation("放弃未保存的新密钥？", "关闭后，新填写的密钥不会保存，当前 MCP 配置仍可继续使用。", () => { setReplaceMode(false); setSecret(""); setReplaceTested(false); }, "放弃更改"); else { setReplaceMode(false); setReplaceTested(false); } }} className="rounded-md border border-slate-200 px-3 text-sm">取消</button></div>{replaceTested && <p className="text-sm text-emerald-700">新密钥连接正常 · 刚刚</p>}<p className="text-xs text-slate-500">更换后，引用此授权的应用和工作流后续调用将使用新密钥。</p></div> : <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-sm text-slate-500">{detail.maskedValue}</div>}</div>}
        </div>}
        {detail && !detail.enabled && (detail.scope === "personal" || role === "admin") && <DialogFooter className="justify-end"><button onClick={() => remove(detail)} className="rounded-md border border-red-200 px-3 py-2 text-sm text-red-600">删除 MCP 配置</button></DialogFooter>}
      </DialogContent></Dialog>

      <Dialog open={!!confirmation} onOpenChange={(open) => { if (!open) setConfirmation(null); }}><DialogContent className="max-w-md"><DialogHeader><DialogTitle>{confirmation?.title}</DialogTitle></DialogHeader><p className="text-sm leading-6 text-slate-600">{confirmation?.description}</p><DialogFooter><button onClick={() => setConfirmation(null)} className="h-9 rounded-md border border-slate-200 px-4 text-sm">继续编辑</button><button onClick={() => { const action = confirmation?.action; setConfirmation(null); action?.(); }} className="h-9 rounded-md bg-blue-600 px-4 text-sm font-medium text-white">{confirmation?.confirmLabel}</button></DialogFooter></DialogContent></Dialog>
    </main>
  </div>;
}
