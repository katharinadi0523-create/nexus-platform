"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, Code2, Pencil, Plus, Trash2, Wrench } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDiscardDialog } from "@/components/ui/confirm-discard-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PersonalOpenApiDialog, type PersonalPluginDraft } from "./personal-plugin-editor";
import { currentLocalTime } from "@/lib/mock/my-claw/plugin-connection-check";
import type { MinePluginItem, PersonalOpenApiParam, PersonalOpenApiTool } from "@/lib/mock/my-claw/plugins";
import { cn } from "@/lib/utils";

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;
const LOCATIONS = [
  { value: "query", label: "Query" },
  { value: "path", label: "Path" },
  { value: "header", label: "Header" },
  { value: "body", label: "Body" },
];
const CODE_EXAMPLE = `{
  "openapi": "3.0.0",
  "paths": {
    "/v1/forecast": {
      "get": {
        "operationId": "查询天气预报",
        "description": "根据经纬度查询天气",
        "parameters": [
          { "name": "latitude", "in": "query", "required": true, "description": "纬度" },
          { "name": "longitude", "in": "query", "required": true, "description": "经度" }
        ]
      }
    }
  }
}`;

function emptyTool(): PersonalOpenApiTool {
  return {
    id: crypto.randomUUID(), name: "", description: "", method: "GET", path: "",
    params: [emptyParam()], responseExample: "", debugStatus: "untested", enabled: false,
  };
}

function emptyParam(): PersonalOpenApiParam {
  return { name: "", description: "", location: "query", required: false };
}

function parseOpenApiCode(code: string): PersonalOpenApiTool[] {
  const spec: unknown = JSON.parse(code);
  if (!spec || typeof spec !== "object" || Array.isArray(spec)) throw new Error("请输入 OpenAPI 3 JSON 对象。");
  const root = spec as Record<string, unknown>;
  if (typeof root.openapi !== "string" || !root.openapi.startsWith("3.")) throw new Error("当前代码模式支持 OpenAPI 3.x JSON。");
  if (!root.paths || typeof root.paths !== "object" || Array.isArray(root.paths)) throw new Error("缺少 paths 对象。");
  const imported: PersonalOpenApiTool[] = [];
  for (const [path, pathValue] of Object.entries(root.paths as Record<string, unknown>)) {
    if (!path.startsWith("/") || !pathValue || typeof pathValue !== "object" || Array.isArray(pathValue)) continue;
    for (const [key, operation] of Object.entries(pathValue as Record<string, unknown>)) {
      if (!METHODS.some((method) => method.toLowerCase() === key) || !operation || typeof operation !== "object" || Array.isArray(operation)) continue;
      const item = operation as Record<string, unknown>;
      const name = String(item.operationId || item.summary || `${key.toUpperCase()} ${path}`).trim();
      const params: PersonalOpenApiParam[] = Array.isArray(item.parameters) ? item.parameters.flatMap((value: unknown) => {
        if (!value || typeof value !== "object" || Array.isArray(value)) return [];
        const param = value as Record<string, unknown>;
        if (typeof param.name !== "string" || !LOCATIONS.some((location) => location.value === param.in)) return [];
        return [{ name: param.name, description: typeof param.description === "string" ? param.description : "", location: param.in as PersonalOpenApiParam["location"], required: param.required === true || param.in === "path" }];
      }) : [];
      const requestBody = item.requestBody && typeof item.requestBody === "object" ? item.requestBody as Record<string, unknown> : null;
      const content = requestBody?.content && typeof requestBody.content === "object" ? requestBody.content as Record<string, unknown> : null;
      const jsonContent = content?.["application/json"] && typeof content["application/json"] === "object" ? content["application/json"] as Record<string, unknown> : null;
      const schema = jsonContent?.schema && typeof jsonContent.schema === "object" ? jsonContent.schema as Record<string, unknown> : null;
      const properties = schema?.properties && typeof schema.properties === "object" ? schema.properties as Record<string, unknown> : null;
      const requiredBody = Array.isArray(schema?.required) ? schema.required : [];
      if (properties) for (const [bodyName, bodySchema] of Object.entries(properties)) {
        const bodyField = bodySchema && typeof bodySchema === "object" ? bodySchema as Record<string, unknown> : {};
        params.push({ name: bodyName, description: typeof bodyField.description === "string" ? bodyField.description : "", location: "body", required: requiredBody.includes(bodyName) });
      }
      imported.push({ ...emptyTool(), name, description: String(item.description || item.summary || ""), method: key.toUpperCase() as PersonalOpenApiTool["method"], path, params });
    }
  }
  if (!imported.length) throw new Error("没有找到可导入的工具，请检查 paths 下的请求方法。");
  return imported;
}

export function PersonalOpenApiWorkbench({ plugin, open, backLabel, existingPlugins, onBack, onChange, onSaveBasic, embedded = false }: {
  plugin: MinePluginItem;
  open: boolean;
  backLabel: string;
  existingPlugins: MinePluginItem[];
  onBack: () => void;
  onChange: (patch: Partial<MinePluginItem>) => void;
  onSaveBasic: (draft: PersonalPluginDraft, editingId?: string) => void;
  embedded?: boolean;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const tools = plugin.personalOpenApiTools ?? [];
  const [mode, setMode] = useState<"list" | "tool" | "code" | "basic">("list");
  const [toolTab, setToolTab] = useState<"config" | "debug">("config");
  const [draft, setDraft] = useState<PersonalOpenApiTool | null>(null);
  const [savedDraft, setSavedDraft] = useState("");
  const [code, setCode] = useState(CODE_EXAMPLE);
  const [error, setError] = useState("");
  const [debugInputs, setDebugInputs] = useState<Record<string, string>>({});
  const [debugResult, setDebugResult] = useState("");
  const [debugging, setDebugging] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [discardDestination, setDiscardDestination] = useState<"list" | "close">("list");
  const [deleteToolId, setDeleteToolId] = useState<string | null>(null);
  const hasUnsavedChanges = mode === "tool" && draft && JSON.stringify(draft) !== savedDraft;

  useEffect(() => {
    rootRef.current?.scrollTo({ top: 0 });
  }, [mode, toolTab]);

  const saveTools = (next: PersonalOpenApiTool[]) => {
    const stillReady = next.some((tool) => tool.debugStatus === "success" && tool.enabled);
    onChange({ personalOpenApiTools: next, enabled: stillReady ? plugin.enabled : false, updatedAt: currentLocalTime() });
  };
  const openTool = (tool?: PersonalOpenApiTool, initialTab: "config" | "debug" = "config") => {
    const next = tool ? { ...tool, params: tool.params.map((param) => ({ ...param })) } : emptyTool();
    setDraft(next); setSavedDraft(JSON.stringify(next)); setDebugInputs(tool?.debugInputs ?? {}); setDebugResult(tool?.debugResult ?? ""); setError(""); setToolTab(initialTab); setMode("tool");
  };
  const leaveTool = () => {
    if (hasUnsavedChanges) { setDiscardDestination("list"); setDiscardOpen(true); }
    else { setMode("list"); setDraft(null); setError(""); }
  };
  const requestClose = () => {
    if (hasUnsavedChanges) { setDiscardDestination("close"); setDiscardOpen(true); }
    else onBack();
  };
  const saveTool = () => {
    if (!draft) return;
    const name = draft.name.trim();
    const path = draft.path.trim();
    const params = draft.params.filter((param) => param.name.trim() || param.description.trim() || param.required || param.location !== "query");
    if (!name || !path) { setError("请填写工具名称和请求路径。"); return; }
    if (!path.startsWith("/")) { setError("请求路径需以 / 开头。"); return; }
    if (tools.some((tool) => tool.id !== draft.id && tool.name.toLowerCase() === name.toLowerCase())) { setError("工具名称已存在，请更换名称。"); return; }
    if (params.some((param) => !param.name.trim())) { setError("请填写所有参数名称。"); return; }
    if (new Set(params.map((param) => `${param.location}:${param.name.trim().toLowerCase()}`)).size !== params.length) { setError("同一位置的参数名称不能重复。"); return; }
    const placeholders = [...path.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]);
    if (placeholders.some((name) => !params.some((param) => param.location === "path" && param.name === name))) { setError("路径中的 {参数名} 需要在 Path 参数中定义。"); return; }
    if (draft.responseExample.trim()) { try { JSON.parse(draft.responseExample); } catch { setError("输出示例需要是有效的 JSON。"); return; } }
    const existing = tools.find((tool) => tool.id === draft.id);
    const changed = existing && JSON.stringify({ ...existing, debugStatus: "untested", debuggedAt: undefined }) !== JSON.stringify({ ...draft, debugStatus: "untested", debuggedAt: undefined });
    const next: PersonalOpenApiTool = { ...draft, name, path, params: params.map((param) => ({ ...param, name: param.name.trim(), required: param.required || param.location === "path" })), debugStatus: changed ? "untested" : draft.debugStatus, debuggedAt: changed ? undefined : draft.debuggedAt, debugInputs: changed ? undefined : draft.debugInputs, debugResult: changed ? undefined : draft.debugResult, enabled: changed ? false : draft.enabled };
    saveTools(existing ? tools.map((tool) => tool.id === next.id ? next : tool) : [...tools, next]);
    setDraft(next); setSavedDraft(JSON.stringify(next)); setError("");
    setToolTab("debug");
    toast.success(existing ? "工具已保存" : "工具已创建，请继续调试");
  };
  const runDebug = async () => {
    if (!draft) return;
    if (hasUnsavedChanges) { setError("请先保存工具配置，再进行调试。"); return; }
    const missing = draft.params.find((param) => (param.required || param.location === "path") && !debugInputs[`${param.location}:${param.name}`]?.trim());
    if (missing) { setError(`请填写必填参数「${missing.name}」。`); return; }
    setError(""); setDebugging(true); setDebugResult("");
    await new Promise((resolve) => window.setTimeout(resolve, 650));
    const sample = `${plugin.personalConfig?.pluginUrl ?? ""}${draft.path} ${Object.values(debugInputs).join(" ")}`.toLowerCase();
    const failed = sample.includes("offline") || sample.includes("connect-fail") || sample.includes("401");
    const result = failed ? JSON.stringify({ status: 401, message: "模拟请求失败：请检查地址或鉴权配置" }, null, 2) : draft.responseExample.trim() || JSON.stringify({ status: 200, message: "模拟调试成功", tool: draft.name, input: debugInputs }, null, 2);
    const next: PersonalOpenApiTool = { ...draft, debugStatus: failed ? "failed" : "success", debuggedAt: currentLocalTime(), debugInputs: { ...debugInputs }, debugResult: result, enabled: !failed };
    saveTools(tools.map((tool) => tool.id === next.id ? next : tool));
    setDraft(next); setSavedDraft(JSON.stringify(next)); setDebugging(false);
    setDebugResult(result);
    toast[failed ? "error" : "success"](failed ? "模拟调试失败" : "模拟调试成功");
  };
  const importCode = () => {
    try {
      const imported = parseOpenApiCode(code);
      const existing = new Set(tools.map((tool) => tool.name.toLowerCase()));
      const duplicates = imported.filter((tool) => existing.has(tool.name.toLowerCase()));
      if (duplicates.length) throw new Error(`已有同名工具：${duplicates.map((tool) => tool.name).join("、")}。请先编辑或删除它们。`);
      if (new Set(imported.map((tool) => tool.name.toLowerCase())).size !== imported.length) throw new Error("规范中有重复的工具名称，请检查 operationId。");
      saveTools([...tools, ...imported]); setMode("list"); setError("");
      toast.success(`已导入 ${imported.length} 个工具，请逐个调试`);
    } catch (cause) { setError(cause instanceof SyntaxError ? "JSON 格式有误，请检查括号和逗号。" : cause instanceof Error ? cause.message : "导入失败，请检查规范内容。"); }
  };

  const content = <>
        <DialogTitle className="sr-only">{mode === "list" ? `${plugin.name} 插件详情` : mode === "tool" ? "工具配置与调试" : mode === "basic" ? "编辑配置" : "OpenAPI 代码模式"}</DialogTitle>
        <DialogDescription className="sr-only">在插件详情中配置工具和调试</DialogDescription>
        {mode === "basic" ? <PersonalOpenApiDialog embedded open onOpenChange={(nextOpen) => { if (!nextOpen) setMode("list"); }} onSave={onSaveBasic} editing={plugin} existingPlugins={existingPlugins} /> : <div ref={rootRef} className="min-h-0 flex-1 overflow-y-auto px-5 py-5 md:px-7 md:py-6">
    <div className="mb-5 flex flex-wrap items-center gap-3 pr-8">
      <Button variant="outline" size="icon" aria-label={mode === "list" ? backLabel : "返回插件详情"} onClick={mode === "tool" ? leaveTool : mode === "code" ? () => { setMode("list"); setError(""); } : onBack} className="size-9 border-slate-200 bg-white"><ArrowLeft className="size-4" /></Button>
      <div className="min-w-0 flex-1"><p className="text-xs text-slate-500">我的插件 / {plugin.name}{mode === "tool" ? ` / ${draft?.name || "创建工具"}` : mode === "code" ? " / 代码模式" : ""}</p><h1 className="mt-1 truncate text-xl font-semibold text-slate-900">{mode === "tool" ? draft?.name || "创建工具" : mode === "code" ? "代码模式" : plugin.name}</h1></div>
    </div>

    {mode === "list" ? <div className="space-y-6">
      <section className="border-b border-slate-100 pb-5">
        <div className="flex items-start justify-between gap-4"><h2 className="text-base font-semibold text-slate-900">基本信息</h2><Button variant="ghost" size="icon" onClick={() => setMode("basic")} aria-label="编辑基础配置" title="编辑基础配置" className="size-8 shrink-0 text-slate-500 hover:text-blue-600"><Pencil className="size-4" /></Button></div>
        <dl className="mt-4 grid gap-4 text-sm"><div><dt className="text-xs text-slate-500">插件名称</dt><dd className="mt-1 text-slate-800">{plugin.name}</dd></div><div><dt className="text-xs text-slate-500">插件描述</dt><dd className="mt-1 whitespace-pre-wrap text-slate-800">{plugin.description || "暂无描述"}</dd></div></dl>
      </section>
      <section className="border-b border-slate-100 pb-5">
        <h2 className="text-base font-semibold text-slate-900">插件配置</h2>
        <dl className="mt-4 grid gap-4 text-sm md:grid-cols-2"><div><dt className="text-xs text-slate-500">基础 URL</dt><dd className="mt-1 break-all text-slate-800">{plugin.personalConfig?.pluginUrl || "未配置"}</dd></div><div><dt className="text-xs text-slate-500">鉴权方式</dt><dd className="mt-1 text-slate-800">{plugin.personalConfig?.auth === "token" ? `Service token/API key · ${plugin.personalConfig.authLocation === "query" ? "Query" : "Header"}` : "无鉴权"}</dd></div></dl>
      </section>
      <section><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-base font-semibold text-slate-900">工具列表 <span className="text-slate-400">({tools.length})</span></h2><div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => { setMode("code"); setError(""); }}><Code2 className="mr-1.5 size-4" />代码模式</Button><Button size="sm" onClick={() => openTool()} className="bg-[#2773ff] text-white hover:bg-blue-700"><Plus className="mr-1 size-4" />添加工具</Button></div></div>
        {tools.length ? <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200"><table className="w-full min-w-[700px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="px-4 py-3 font-medium">工具</th><th className="px-4 py-3 font-medium">请求</th><th className="px-4 py-3 font-medium">调试状态</th><th className="px-4 py-3 font-medium">启用</th><th className="px-4 py-3 font-medium">操作</th></tr></thead><tbody>{tools.map((tool) => <tr key={tool.id} className="border-t border-slate-100"><td className="px-4 py-3"><button type="button" onClick={() => openTool(tool)} className="font-medium text-blue-600 hover:underline">{tool.name}</button><p className="max-w-[220px] truncate text-xs text-slate-500">{tool.description || "暂无描述"}</p></td><td className="px-4 py-3 text-slate-700"><span className="font-mono text-xs text-blue-600">{tool.method}</span> <span className="break-all">{tool.path}</span></td><td className="px-4 py-3"><span className={tool.debugStatus === "success" ? "text-emerald-700" : tool.debugStatus === "failed" ? "text-red-600" : "text-amber-700"}>{tool.debugStatus === "success" ? "调试成功" : tool.debugStatus === "failed" ? "调试失败" : "待调试"}</span></td><td className="px-4 py-3"><Switch checked={tool.enabled} disabled={tool.debugStatus !== "success"} onCheckedChange={(enabled) => saveTools(tools.map((item) => item.id === tool.id ? { ...item, enabled } : item))} aria-label={`${tool.name} 启用开关`} /></td><td className="px-4 py-3"><div className="flex gap-3"><button type="button" onClick={() => openTool(tool)} className="text-blue-600 hover:underline">配置</button><button type="button" onClick={() => setDeleteToolId(tool.id)} className="text-slate-500 hover:text-red-600">删除</button></div></td></tr>)}</tbody></table></div> : <div className="mt-5 flex flex-col items-center rounded-lg border border-dashed border-slate-200 px-4 py-10 text-center"><Wrench className="size-8 text-blue-300" /><p className="mt-3 text-sm font-medium text-slate-800">还没有工具</p><p className="mt-1 text-xs text-slate-500">添加工具后，可以设置请求参数并调试。</p></div>}
      </section>
    </div> : null}

    {mode === "code" ? <section className="rounded-xl border border-slate-200 bg-white p-5 md:p-6"><h2 className="text-base font-semibold text-slate-900">从 OpenAPI 规范导入工具</h2><p className="mt-2 text-sm leading-6 text-slate-600">粘贴 OpenAPI 3.x JSON。系统读取 paths 和参数，导入为待调试工具；现有工具不会被覆盖。当前 Demo 暂不解析 YAML 或真实调用接口。</p><label className="mt-5 block text-sm font-medium text-slate-700">OpenAPI JSON<Textarea value={code} onChange={(event) => { setCode(event.target.value); setError(""); }} spellCheck={false} className="mt-2 min-h-[360px] resize-y bg-slate-50 font-mono text-xs leading-5" /></label>{error ? <p role="alert" className="mt-3 text-sm text-red-600">{error}</p> : null}<div className="mt-5 flex justify-end gap-2"><Button variant="outline" onClick={() => setMode("list")}>取消</Button><Button onClick={importCode} className="bg-[#2773ff] text-white hover:bg-blue-700">导入工具</Button></div></section> : null}

    {mode === "tool" && draft ? <div className="space-y-5">
      <div className="flex gap-5 border-b border-slate-200" role="tablist" aria-label="工具设置">
        <button type="button" role="tab" aria-selected={toolTab === "config"} onClick={() => setToolTab("config")} className={cn("border-b-2 pb-2 text-sm font-medium", toolTab === "config" ? "border-[#2773ff] text-[#2773ff]" : "border-transparent text-slate-500 hover:text-slate-800")}>配置</button>
        <button type="button" role="tab" aria-selected={toolTab === "debug"} disabled={!tools.some((tool) => tool.id === draft.id)} onClick={() => setToolTab("debug")} className={cn("border-b-2 pb-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50", toolTab === "debug" ? "border-[#2773ff] text-[#2773ff]" : "border-transparent text-slate-500 hover:text-slate-800")}>调试</button>
      </div>
      <div className="grid gap-5"><section hidden={toolTab !== "config"} className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 md:p-6"><div><h2 className="text-base font-semibold text-slate-900">工具配置</h2><p className="mt-1 text-xs text-slate-500">请求路径和参数用于定义工具，保存后进入调试页签。</p></div><div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium text-slate-700">工具名称 <span className="text-red-500">*</span><Input value={draft.name} maxLength={50} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="例如：查询天气预报" className="mt-2" /></label><label className="block text-sm font-medium text-slate-700">工具描述<Input value={draft.description} maxLength={200} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="说明这个工具能做什么" className="mt-2" /></label></div><div className="grid gap-4 sm:grid-cols-[130px_minmax(0,1fr)]"><label className="block text-sm font-medium text-slate-700">请求方法<select value={draft.method} onChange={(event) => setDraft({ ...draft, method: event.target.value as PersonalOpenApiTool["method"] })} className="mt-2 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm">{METHODS.map((method) => <option key={method}>{method}</option>)}</select></label><label className="block text-sm font-medium text-slate-700">请求路径 <span className="text-red-500">*</span><Input value={draft.path} onChange={(event) => setDraft({ ...draft, path: event.target.value })} placeholder="/v1/forecast 或 /users/{id}" className="mt-2" /></label></div><p className="text-xs text-slate-500">完整请求地址：{plugin.personalConfig?.pluginUrl || "基础 URL"}{draft.path || "/路径"}</p><div className="border-t border-slate-100 pt-5"><div className="flex items-center justify-between"><div><h3 className="text-sm font-semibold text-slate-900">输入参数</h3></div><Button variant="outline" size="sm" onClick={() => setDraft({ ...draft, params: [...draft.params, emptyParam()] })}><Plus className="mr-1 size-4" />添加参数</Button></div><div className="mt-4 space-y-2">{draft.params.map((param, index) => <div key={index} className="grid gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-[110px_minmax(90px,1fr)_minmax(90px,1fr)_auto] sm:items-center"><Select value={param.location} onValueChange={(location) => setDraft({ ...draft, params: draft.params.map((item, i) => i === index ? { ...item, location: location as PersonalOpenApiParam["location"], required: location === "path" || item.required } : item) })} options={LOCATIONS} ariaLabel={`参数 ${index + 1} 位置`} /><Input value={param.name} onChange={(event) => setDraft({ ...draft, params: draft.params.map((item, i) => i === index ? { ...item, name: event.target.value } : item) })} placeholder="参数名" aria-label={`参数 ${index + 1} 名称`} /><Input value={param.description} onChange={(event) => setDraft({ ...draft, params: draft.params.map((item, i) => i === index ? { ...item, description: event.target.value } : item) })} placeholder="参数说明" aria-label={`参数 ${index + 1} 说明`} /><div className="flex items-center justify-between gap-2"><label className="flex items-center gap-1 text-xs text-slate-600"><input type="checkbox" checked={param.required || param.location === "path"} disabled={param.location === "path"} onChange={(event) => setDraft({ ...draft, params: draft.params.map((item, i) => i === index ? { ...item, required: event.target.checked } : item) })} />必填</label><button type="button" aria-label={`删除参数 ${index + 1}`} onClick={() => setDraft({ ...draft, params: draft.params.filter((_, i) => i !== index) })} className="text-slate-400 hover:text-red-600"><Trash2 className="size-4" /></button></div></div>)}</div></div><label className="block border-t border-slate-100 pt-5 text-sm font-semibold text-slate-900">输出示例（可选）<Textarea value={draft.responseExample} onChange={(event) => setDraft({ ...draft, responseExample: event.target.value })} placeholder={'{"result": "success"}'} spellCheck={false} className="mt-2 min-h-24 font-mono text-xs" /><span className="mt-1 block text-xs font-normal text-slate-500">填写 JSON，用于展示模拟调试结果。</span></label>{error ? <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}<div className="flex justify-end gap-2 border-t border-slate-100 pt-5"><Button variant="outline" onClick={leaveTool}>返回列表</Button><Button onClick={saveTool} className="bg-[#2773ff] text-white hover:bg-blue-700">保存工具</Button></div></section><section hidden={toolTab !== "debug"} className="h-fit rounded-xl border border-slate-200 bg-white p-5 md:p-6"><div className="flex items-center gap-2"><h2 className="text-base font-semibold text-slate-900">工具调试</h2>{draft.debugStatus === "success" ? <span className="flex items-center gap-1 text-xs text-emerald-700"><CheckCircle2 className="size-3.5" />模拟调试成功</span> : null}</div><p className="mt-2 text-xs leading-5 text-slate-500">此处展示 Demo 模拟结果，不会向第三方服务发送请求。</p><div className="mt-5 space-y-3">{draft.params.length ? draft.params.map((param, index) => <label key={`${param.location}:${param.name}:${index}`} className="block text-xs font-medium text-slate-700">{param.name || `参数 ${index + 1}`} <span className="text-slate-400">{param.location.toUpperCase()}</span>{param.required || param.location === "path" ? <span className="text-red-500"> *</span> : null}<Input value={debugInputs[`${param.location}:${param.name}`] ?? ""} onChange={(event) => setDebugInputs({ ...debugInputs, [`${param.location}:${param.name}`]: event.target.value })} placeholder="请输入调试值" className="mt-1.5" /></label>) : <p className="text-xs text-slate-400">此工具没有输入参数，可直接调试。</p>}</div>{error ? <p role="alert" className="mt-3 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}<Button disabled={debugging || !tools.some((tool) => tool.id === draft.id)} onClick={() => void runDebug()} className="mt-5 w-full bg-[#2773ff] text-white hover:bg-blue-700">{debugging ? "正在模拟调试…" : "运行模拟调试"}</Button>{!tools.some((tool) => tool.id === draft.id) ? <p className="mt-2 text-xs text-slate-500">请先保存工具。</p> : null}<div className="mt-5 border-t border-slate-100 pt-4"><h3 className="text-xs font-semibold text-slate-700">调试结果</h3>{debugResult ? <pre className="mt-2 max-h-72 overflow-auto rounded-lg bg-slate-900 p-3 text-xs leading-5 text-slate-100">{debugResult}</pre> : <div className="mt-2 rounded-lg bg-slate-50 p-5 text-center text-xs text-slate-400">运行后在这里查看响应</div>}{draft.debuggedAt ? <p className="mt-2 text-xs text-slate-400">上次调试：{draft.debuggedAt}</p> : null}</div></section></div>
    </div> : null}

        </div>}
  </>;

  return <>
    {embedded ? content : <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) requestClose(); }}>
      <DialogContent className="flex h-[min(86vh,760px)] w-[min(800px,calc(100vw-32px))] max-w-none flex-col gap-0 overflow-hidden rounded-xl border-slate-200 p-0 sm:max-w-[800px]">
        {content}
      </DialogContent>
    </Dialog>}
    <ConfirmDiscardDialog open={discardOpen} onOpenChange={setDiscardOpen} onConfirm={() => { setDiscardOpen(false); if (discardDestination === "close") onBack(); else { setMode("list"); setDraft(null); setError(""); } }} />
    <Dialog open={!!deleteToolId} onOpenChange={(open) => { if (!open) setDeleteToolId(null); }}><DialogContent className="sm:max-w-[400px]"><DialogHeader><DialogTitle>删除工具？</DialogTitle><DialogDescription>删除后需要重新添加，插件的可用状态可能随之变化。</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" onClick={() => setDeleteToolId(null)}>取消</Button><Button variant="destructive" onClick={() => { saveTools(tools.filter((tool) => tool.id !== deleteToolId)); setDeleteToolId(null); toast.success("工具已删除"); }}>删除</Button></DialogFooter></DialogContent></Dialog>
  </>;
}
