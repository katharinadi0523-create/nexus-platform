"use client";

import { useMemo, useState } from "react";
import { PlugZap, RefreshCw, Search, Server, Trash2, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { MinePluginItem } from "@/lib/mock/my-claw/plugins";
import type { ExternalServiceConnectionState } from "@/lib/external-services-demo";
import { cn } from "@/lib/utils";
import { PluginConnectionStatus, PluginRuntimeStatus } from "./plugin-connection-status";
import { PersonalOpenApiDialog, type PersonalPluginDraft } from "./personal-plugin-editor";
import { PersonalOpenApiWorkbench } from "./personal-openapi-workbench";

export function PersonalPluginDetailDialog({ plugin, connectionSourceLabel, enterpriseConnectionState, afPersonalConnectionState, existingPlugins, onChangePlugin, onSaveBasic, onChangeConnectionSource, onClose, onEdit, onToggle, onTestConnection, onDelete }: {
  plugin: MinePluginItem;
  existingPlugins: MinePluginItem[];
  onChangePlugin: (patch: Partial<MinePluginItem>) => void;
  onSaveBasic: (draft: PersonalPluginDraft, editingId?: string) => void;
  connectionSourceLabel?: string;
  enterpriseConnectionState?: ExternalServiceConnectionState;
  afPersonalConnectionState?: ExternalServiceConnectionState;
  onChangeConnectionSource?: () => void;
  onClose: () => void;
  onEdit: (plugin: MinePluginItem) => void;
  onToggle: (enabled: boolean) => void;
  onTestConnection: () => void;
  onDelete: () => void;
}) {
  const [toolQuery, setToolQuery] = useState("");
  const [mode, setMode] = useState<"detail" | "edit" | "tools">("detail");
  const isCustomOpenApi = plugin.personalCreated && plugin.kind === "plugin";
  const tools = useMemo(() => isCustomOpenApi
    ? (plugin.personalOpenApiTools ?? []).map(({ name, description }) => ({ name, description }))
    : plugin.detail?.tools ?? [], [isCustomOpenApi, plugin.personalOpenApiTools, plugin.detail?.tools]);
  const filteredTools = useMemo(() => {
    const keyword = toolQuery.trim().toLowerCase();
    return keyword ? tools.filter((tool) => `${tool.name} ${tool.description}`.toLowerCase().includes(keyword)) : tools;
  }, [toolQuery, tools]);
  const detail = plugin.detail;
  const categories = detail?.businessCategories ?? [];
  const afPersonalSource = Boolean(connectionSourceLabel && plugin.selectedConnectionSource?.kind !== "workspace" && !plugin.personalConnectionConfigured);

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent showCloseButton={mode === "detail"} className="flex h-[min(86vh,760px)] w-[min(800px,calc(100vw-32px))] max-w-none flex-col gap-0 overflow-hidden rounded-xl border-slate-200 p-0 sm:max-w-[800px]">
        {isCustomOpenApi && mode === "edit" ? <PersonalOpenApiDialog embedded open onOpenChange={(open) => { if (!open) setMode("detail"); }} onSave={onSaveBasic} editing={plugin} existingPlugins={existingPlugins} /> : null}
        {isCustomOpenApi && mode === "tools" ? <PersonalOpenApiWorkbench embedded plugin={plugin} open backLabel="返回插件详情" existingPlugins={existingPlugins} onBack={() => setMode("detail")} onChange={onChangePlugin} onSaveBasic={onSaveBasic} /> : null}
        {mode === "detail" ? <>
        <DialogHeader className="border-b border-slate-200 px-6 pb-5 pt-6 pr-12">
          <div className="flex items-start gap-4 text-left">
            <div className={cn("grid size-12 shrink-0 place-items-center rounded-xl", plugin.kind === "mcp" ? "bg-amber-50 text-amber-500" : "bg-blue-50 text-blue-600")}>
              {plugin.kind === "mcp" ? <Server className="size-6" /> : <PlugZap className="size-6" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle className="break-words text-xl font-semibold text-slate-900">{plugin.name}</DialogTitle>
              </div>
              <DialogDescription className="mt-2 line-clamp-2 text-left text-sm leading-6 text-slate-600">{plugin.description || "暂无简介"}</DialogDescription>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Switch checked={plugin.enabled} onCheckedChange={onToggle} aria-label={`${plugin.name} 启用开关`} className="data-[state=checked]:bg-blue-600" />
            </div>
            {plugin.personalCreated ? <Button type="button" variant="outline" size="sm" className="shrink-0" onClick={() => isCustomOpenApi ? setMode("edit") : (onClose(), onEdit(plugin))}>编辑配置</Button> : null}
          </div>
          <dl className={cn("mt-5 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-slate-100 pt-4 text-sm", plugin.personalCreated ? "sm:grid-cols-2" : "sm:grid-cols-4")}>
            <div><dt className="text-xs text-slate-400">插件类型</dt><dd className="mt-1 font-medium text-slate-800">{plugin.kind === "mcp" ? "MCP" : "OpenAPI"}</dd></div>
            {plugin.personalCreated ? <div><dt className="text-xs text-slate-400">添加时间</dt><dd className="mt-1 font-medium text-slate-800">{plugin.addedAt ?? plugin.updatedAt}</dd></div> : <>
              <div><dt className="text-xs text-slate-400">业务类型</dt><dd className="mt-1 font-medium text-slate-800">{categories.length ? categories.join("、") : "未分类"}</dd></div>
              <div><dt className="text-xs text-slate-400">更新时间</dt><dd className="mt-1 font-medium text-slate-800">{detail?.publishedAt ?? plugin.updatedAt}</dd></div>
              <div><dt className="text-xs text-slate-400">发布方</dt><dd className="mt-1 font-medium text-slate-800">{plugin.publisherScope === "organization" ? "组织" : "平台"}</dd></div>
            </>}
          </dl>
          {isCustomOpenApi ? <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm"><div className="space-y-1"><div className="flex flex-wrap items-center gap-3"><span className="text-sm font-medium text-slate-700">连接状态</span><PluginConnectionStatus status={plugin.connectionStatus} /><span className="text-xs text-slate-500">最近检测时间：{plugin.lastConnectionCheckAt ?? "暂无有效检测记录"}</span></div>{plugin.lastConnectionCheckTimedOut ? <p role="status" className="text-xs text-amber-700">状态检测超时，请稍后重试</p> : null}</div><Button type="button" variant="outline" size="sm" disabled={plugin.connectionStatus === "checking"} onClick={onTestConnection} className="h-8 border-slate-300 bg-white text-slate-700"><RefreshCw className={cn("mr-2 size-3.5", plugin.connectionStatus === "checking" && "animate-spin text-blue-600")} />{plugin.connectionStatus === "checking" ? "正在检测" : "测试连接"}</Button></div> : plugin.origin === "builtin" ? <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3"><span className="text-sm font-medium text-slate-700">运行状态</span><PluginRuntimeStatus status={plugin.runtimeStatus} /><span className="text-xs text-slate-500">上次连接时间：{plugin.runtimeCheckedAt ?? "暂无记录"}</span></div> : <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3">
            <div className="space-y-1"><div className="flex flex-wrap items-center gap-3">{connectionSourceLabel || plugin.connectionStatus === "checking" ? <><span className="text-sm font-medium text-slate-700">连接状态</span>{plugin.selectedConnectionSource?.kind === "workspace" ? <span className={enterpriseConnectionState === "已启用" ? "text-sm text-emerald-700" : enterpriseConnectionState === "已停用" ? "text-sm text-amber-700" : "text-sm text-slate-500"}>{enterpriseConnectionState ?? "未接入"}</span> : afPersonalSource ? <span className={afPersonalConnectionState === "已启用" ? "text-sm text-emerald-700" : afPersonalConnectionState === "已停用" ? "text-sm text-amber-700" : "text-sm text-slate-500"}>{afPersonalConnectionState ?? "未接入"}</span> : <PluginConnectionStatus status={plugin.connectionStatus} />}</> : null}</div>{plugin.selectedConnectionSource?.kind === "workspace" ? <><p className="text-xs text-slate-500">企业连接由 AF 所属工作空间管理员管理；你可以在 Claw 切换使用来源，不能查看凭证。</p>{enterpriseConnectionState !== "已启用" ? <p role="status" className="text-xs text-amber-700">当前来源{enterpriseConnectionState === "已停用" ? "已停用" : "不可用"}，无法调用。请切换到其他已启用的来源。</p> : null}</> : afPersonalSource ? <p className="text-xs text-slate-500">个人连接在 AF 管理，Claw 不显示凭证。</p> : <><p className="text-xs text-slate-500">最近检测时间：{plugin.lastConnectionCheckAt ?? "暂无有效检测记录"}</p>{plugin.lastConnectionCheckTimedOut ? <p role="status" className="text-xs text-amber-700">状态检测超时，请稍后重试</p> : null}</>}</div>
            {plugin.selectedConnectionSource?.kind !== "workspace" && !afPersonalSource ? <Button type="button" variant="outline" size="sm" disabled={plugin.connectionStatus === "checking"} onClick={onTestConnection} className="h-8 border-slate-300 bg-white text-slate-700"><RefreshCw className={cn("mr-2 size-3.5", plugin.connectionStatus === "checking" && "animate-spin text-blue-600")} />{plugin.connectionStatus === "checking" ? "正在检测" : "测试连接"}</Button> : null}
          </div>}
          {connectionSourceLabel ? <div className="mt-3 flex items-center justify-between gap-3 text-sm"><div><span className="text-slate-500">连接来源：</span><span className="font-medium text-slate-800">{connectionSourceLabel}</span></div><Button type="button" variant="outline" size="sm" onClick={onChangeConnectionSource}>切换来源</Button></div> : null}
        </DialogHeader>

        <div className="min-h-[160px] overflow-y-auto px-6 py-5 sm:max-h-[48vh]">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-slate-500">共包含 {tools.length} 个工具</p><div className="flex items-center gap-2">{isCustomOpenApi ? <Button type="button" variant="outline" size="sm" onClick={() => setMode("tools")}><Wrench className="mr-1.5 size-4" />管理工具</Button> : null}{tools.length > 8 ? <div className="relative w-full sm:w-56"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" /><Input value={toolQuery} onChange={(event) => setToolQuery(event.target.value)} placeholder="搜索工具" aria-label="搜索工具" className="h-8 pl-9 text-sm" /></div> : null}</div></div>
            {filteredTools.length ? <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">{filteredTools.map((tool) => <li key={tool.name} className="flex items-start gap-3 px-4 py-3"><Wrench className="mt-1 size-4 shrink-0 text-slate-400" /><div className="min-w-0"><p className="break-all text-sm font-medium text-slate-900">{tool.name}</p><p className="mt-1 whitespace-pre-wrap text-sm leading-5 text-slate-600">{tool.description || "暂无说明"}</p></div></li>)}</ul> : <div className="rounded-lg border border-dashed border-slate-200 px-5 py-12 text-center text-sm text-slate-500">{tools.length ? "没有匹配的工具" : isCustomOpenApi ? "暂未添加工具" : "暂未提供工具信息"}</div>}
          </div>
        </div>
        {plugin.origin !== "builtin" ? <DialogFooter className="border-t border-slate-100 px-6 py-4"><Button type="button" variant="outline" onClick={onDelete} className="text-red-600 hover:text-red-700"><Trash2 className="mr-2 size-4" />{plugin.personalCreated ? "删除插件" : "移除"}</Button></DialogFooter> : null}
        </> : null}
      </DialogContent>
    </Dialog>
  );
}
