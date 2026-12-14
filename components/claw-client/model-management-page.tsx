"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ArrowLeft, Box, ChevronDown, Eye, EyeOff, Info, Pencil, Plus, Settings2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DISCARD_CONFIRMATION_DESCRIPTION } from "@/components/ui/confirm-discard-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  addModelToConnection,
  addPersonalModelConnection,
  removePersonalModel,
  updatePersonalModelConnectionSettings,
  updatePersonalModel,
  usePersonalModelConnections,
} from "@/components/claw-client/personal-model-demo-store";
import type { PersonalModelType } from "@/components/claw-client/personal-model-demo-store";
import { isPlatformConfirmedImageModel } from "@/components/claw-client/model-image-capabilities";

const LANGUAGE_MODEL_PROVIDERS = [
  { id: "qwen", name: "阿里云百炼", icon: "/icons/qwen.png" },
  { id: "minimax", name: "MiniMax", icon: "/icons/minimax.png" },
  { id: "deepseek", name: "DeepSeek", icon: "/icons/deepseek.png" },
  { id: "zhipu", name: "智谱（GLM）", icon: "/icons/zhipu.png" },
  { id: "kimi", name: "月之暗面（Kimi）", icon: "/icons/moonshot.png" },
  { id: "custom", name: "自定义", icon: <Box className="h-5 w-5 shrink-0 text-slate-500" /> },
] as const;
function getProviders() {
  return LANGUAGE_MODEL_PROVIDERS;
}

function getDefaultProviderId() {
  return getProviders()[0].id;
}

function getProviderOptions() {
  return getProviders().map(({ id, name, icon }) => ({
    value: id,
    label: name,
    icon: typeof icon === "string" ? <Image src={icon} alt="" width={20} height={20} className="h-5 w-5 shrink-0 rounded object-contain" /> : icon,
  }));
}

function renderProviderIcon(providerId: string) {
  const icon = getProviders().find((provider) => provider.id === providerId)?.icon;
  if (typeof icon === "string") return <Image src={icon} alt="" width={24} height={24} className="h-6 w-6 object-contain" />;
  return icon ?? <span className="text-sm font-semibold text-[#5278e8]">{providerId.slice(0, 1)}</span>;
}

type View = "list" | "add" | "edit-connection" | "edit-model";
const MODEL_ID_SUGGESTIONS: Record<string, string[]> = {
  qwen: ["qwen-plus", "qwen-turbo", "qwen-max", "qwen-long"],
  minimax: ["MiniMax-Text-01"],
  deepseek: ["deepseek-chat", "deepseek-reasoner"],
  zhipu: ["glm-4-plus", "glm-4-flash"],
  kimi: ["moonshot-v1-8k", "moonshot-v1-32k", "moonshot-v1-128k"],
  custom: [],
};
const MANUAL_MODEL_ID = "__manual_model_id__";

export function ModelManagementPage({
  initialView = "list",
  initialModelType = "chat",
  onDirtyChange,
  onRequestDiscard,
}: {
  initialView?: "list" | "add";
  initialModelType?: PersonalModelType;
  onDirtyChange: (dirty: boolean) => void;
  onRequestDiscard: (description: string, confirmLabel: string, onConfirm: () => void) => void;
}) {
  const connections = usePersonalModelConnections();
  const [view, setView] = useState<View>(initialView);
  const [modelType, setModelType] = useState<PersonalModelType>(initialModelType);
  const [connectionId, setConnectionId] = useState<string | null>(null);
  const [targetModelId, setTargetModelId] = useState<string | null>(null);
  const [providerId, setProviderId] = useState<string>("");
  const [baseUrl, setBaseUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);
  const [apiKeyError, setApiKeyError] = useState(false);
  const [modelId, setModelId] = useState("");
  const [modelIdError, setModelIdError] = useState(false);
  const [manualModelId, setManualModelId] = useState(false);
  const [toolCalling, setToolCalling] = useState(true);
  const [imageInput, setImageInput] = useState(false);
  const [inputLimit, setInputLimit] = useState("");
  const [outputLimit, setOutputLimit] = useState("");
  const [advancedSettingsOpen, setAdvancedSettingsOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null);
  const [pendingOverwrite, setPendingOverwrite] = useState<{ modelId: string; existingId: string } | null>(null);
  const [formTouched, setFormTouched] = useState(false);
  const selectedConnection = connections.find((item) => item.id === connectionId);
  const isNewConnection = view === "add";
  const providers = getProviders();
  const selectedProvider = providers.find((item) => item.id === providerId) ?? providers[0];
  const platformImageCapabilityConfirmed = isPlatformConfirmedImageModel(providerId, modelId);
  const providerOptions = getProviderOptions();
  const modelIdSuggestions = MODEL_ID_SUGGESTIONS[providerId] ?? [];
  const useManualModelId = manualModelId || modelIdSuggestions.length === 0;
  const isForm = view !== "list";

  useEffect(() => {
    onDirtyChange(isForm && formTouched);
  }, [formTouched, isForm, onDirtyChange]);

  function applyProviderSwitch(nextProviderId: string) {
    setProviderId(nextProviderId);
    setBaseUrl("");
    setApiKey("");
    setShowApiKey(false);
    setApiKeyError(false);
    setModelId("");
    setModelIdError(false);
    setManualModelId(nextProviderId === "custom");
    setToolCalling(true);
    setImageInput(false);
    setInputLimit("");
    setOutputLimit("");
    setAdvancedSettingsOpen(false);
    setFormTouched(true);
  }

  function requestProviderSwitch(nextProviderId: string) {
    if (nextProviderId === providerId) return;
    const hasProviderSpecificDraft = Boolean(
      apiKey.trim()
      || modelId.trim()
      || baseUrl.trim()
      || !toolCalling
      || imageInput
      || inputLimit.trim()
      || outputLimit.trim()
    );
    if (hasProviderSpecificDraft) {
      onRequestDiscard(
        DISCARD_CONFIRMATION_DESCRIPTION,
        "放弃更改",
        () => applyProviderSwitch(nextProviderId),
      );
      return;
    }
    applyProviderSwitch(nextProviderId);
  }

  function leaveForm() {
    if (formTouched) {
      onRequestDiscard(DISCARD_CONFIRMATION_DESCRIPTION, "放弃更改", () => resetForm("list"));
      return;
    }
    resetForm("list");
  }

  function resetForm(nextView: View, targetId: string | null = null) {
    setView(nextView);
    setConnectionId(targetId);
    setTargetModelId(null);
    setProviderId(nextView === "add" ? "" : getDefaultProviderId());
    setBaseUrl("");
    setApiKey("");
    setShowApiKey(false);
    setApiKeyError(false);
    setModelId("");
    setModelIdError(false);
    setManualModelId(false);
    setToolCalling(true);
    setImageInput(false);
    setInputLimit("");
    setOutputLimit("");
    setAdvancedSettingsOpen(false);
    setFormTouched(false);
  }

  function editModel(connectionId: string, model: { id: string; modelId: string; name: string; toolCalling?: boolean; imageInput?: boolean; contextWindowTokens?: number; outputLimitTokens?: number }) {
    const connection = connections.find((item) => item.id === connectionId);
    setView("edit-model");
    setConnectionId(connectionId);
    setTargetModelId(model.id);
    setProviderId(connection?.providerId ?? getDefaultProviderId());
    setModelId(model.modelId);
    setManualModelId(true);
    setBaseUrl(connection?.baseUrl ?? "");
    setApiKey("");
    setShowApiKey(false);
    setApiKeyError(false);
    setModelIdError(false);
    setToolCalling(model.toolCalling ?? true);
    setImageInput(model.imageInput ?? false);
    setInputLimit(model.contextWindowTokens ? String(model.contextWindowTokens) : "");
    setOutputLimit(model.outputLimitTokens ? String(model.outputLimitTokens) : "");
    setAdvancedSettingsOpen(false);
    setFormTouched(false);
  }

  function addModelToExistingConnection(connectionId: string) {
    const connection = connections.find((item) => item.id === connectionId);
    if (!connection) return;
    setView("add-model");
    setConnectionId(connectionId);
    setTargetModelId(null);
    setProviderId(connection.providerId);
    setBaseUrl(connection.baseUrl ?? "");
    setApiKey("");
    setShowApiKey(false);
    setApiKeyError(false);
    setModelId("");
    setModelIdError(false);
    setManualModelId(connection.providerId === "custom");
    setToolCalling(true);
    setImageInput(false);
    setInputLimit("");
    setOutputLimit("");
    setAdvancedSettingsOpen(false);
    setFormTouched(false);
  }

  function editConnection(connectionId: string) {
    const connection = connections.find((item) => item.id === connectionId);
    if (!connection) return;
    setView("edit-connection");
    setConnectionId(connectionId);
    setTargetModelId(null);
    setProviderId(connection.providerId);
    setBaseUrl(connection.baseUrl ?? "");
    setApiKey("");
    setShowApiKey(false);
    setApiKeyError(false);
    setModelId("");
    setModelIdError(false);
    setToolCalling(true);
    setImageInput(false);
    setInputLimit("");
    setOutputLimit("");
    setAdvancedSettingsOpen(false);
    setFormTouched(false);
  }

  function testConnection() {
    const apiKeyMissing = isNewConnection && !apiKey.trim();
    const modelIdMissing = (view === "add" || view === "add-model" || view === "edit-model") && !modelId.trim();
    setApiKeyError(apiKeyMissing);
    setModelIdError(modelIdMissing);
    if (apiKeyMissing || modelIdMissing) {
      document.getElementById(apiKeyMissing ? "personal-model-key" : "personal-model-id")?.focus();
      return;
    }
    if (view === "add" && !providerId) {
      toast.error("请选择服务商");
      return;
    }
    if (isNewConnection && providerId === "custom" && !baseUrl.trim()) {
      toast.error("请填写服务地址");
      return;
    }
    if (view === "edit-connection" && providerId === "custom" && !baseUrl.trim()) {
      toast.error("请填写服务地址");
      return;
    }
    if (view === "edit-model" && !modelId.trim()) {
      toast.error("请填写模型 ID");
      return;
    }
    if ((view === "add-model" || view === "edit-model") && selectedConnection?.models.some((item) => item.id !== targetModelId && item.type === modelType && item.modelId === modelId.trim())) {
      toast.error("此服务下已存在相同的模型 ID");
      return;
    }
    toast.success("连接测试成功");
  }

  function saveForm() {
    if (view === "add" && !providerId) return toast.error("请选择服务商");
    if (isNewConnection && (!apiKey.trim() || !modelId.trim() || (providerId === "custom" && !baseUrl.trim()))) return toast.error("请填写 API Key、模型 ID 和必填的服务地址");
    if (view === "add-model" && !modelId.trim()) return toast.error("请填写模型 ID");
    if (view === "edit-model" && !modelId.trim()) return toast.error("请填写模型 ID");
    if (view === "edit-connection" && !selectedConnection) return toast.error("未找到服务连接");
    if (view === "edit-connection" && !apiKey.trim() && baseUrl.trim() === (selectedConnection?.baseUrl ?? "")) return toast.error("请修改连接信息后保存");
    const id = modelId.trim();
    const contextWindowTokens = inputLimit.trim() ? Number(inputLimit) : undefined;
    const outputLimitTokens = outputLimit.trim() ? Number(outputLimit) : undefined;
    const modelSettings = { toolCalling, imageInput: platformImageCapabilityConfirmed || imageInput, contextWindowTokens, outputLimitTokens };
    if (view === "add-model" && connectionId) {
      const duplicate = selectedConnection?.models.find((model) => model.type === modelType && model.modelId.trim() === id);
      if (duplicate) {
        setPendingOverwrite({ modelId: id, existingId: duplicate.id });
        return;
      }
      addModelToConnection(connectionId, id, id, modelType, modelSettings);
    } else if (view === "add") {
      addPersonalModelConnection({
        providerId,
        providerName: selectedProvider.name,
        baseUrl: providerId === "custom" ? baseUrl.trim() : undefined,
        apiKey: apiKey.trim(),
        keyHint: apiKey.trim().slice(-4),
        modelId: id,
        name: id,
        modelType,
        ...modelSettings,
      });
    } else if (view === "edit-connection" && selectedConnection) {
      updatePersonalModelConnectionSettings(selectedConnection.id, {
        providerId: selectedConnection.providerId,
        providerName: selectedConnection.providerName,
        baseUrl: selectedConnection.providerId === "custom" ? baseUrl.trim() : undefined,
        apiKey: apiKey.trim() || undefined,
      });
      toast.success("服务连接已更新");
      resetForm("list");
      return;
    } else if (view === "edit-model" && targetModelId) {
      updatePersonalModel(targetModelId, id, id, modelSettings);
    }
    toast.success("模型已保存");
    resetForm("list");
  }

  const canSave = view === "add"
    ? Boolean(providerId && apiKey.trim() && modelId.trim() && (providerId !== "custom" || baseUrl.trim()))
    : view === "add-model"
      ? Boolean(connectionId && modelId.trim())
    : view === "edit-model"
      ? Boolean(modelId.trim())
      : view === "edit-connection"
        ? Boolean(apiKey.trim() || baseUrl.trim() !== (selectedConnection?.baseUrl ?? ""))
        : true;
  return (
    <section className="mx-auto max-w-[720px] pb-4">
      <header className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex min-w-0 items-start gap-2">
          {isForm ? <Button type="button" variant="ghost" size="sm" aria-label="返回模型列表" className="-ml-2 h-7 w-7 shrink-0 p-0" onClick={leaveForm}><ArrowLeft className="h-4 w-4" /></Button> : null}
          <div>
            <h2 className="text-sm font-semibold text-slate-900">{view === "list" ? "模型管理" : view === "add" ? "添加服务连接" : view === "add-model" ? "添加模型" : view === "edit-model" ? "编辑模型" : "编辑服务连接"}</h2>
            <p className="mt-1 text-[11px] leading-4 text-slate-500">管理个人语言模型。</p>
          </div>
        </div>
        {view === "list" ? <Button type="button" size="sm" className="mr-7 h-8 shrink-0 bg-[#2773ff] px-3 text-xs hover:bg-[#1f63e0]" onClick={() => resetForm("add")}><Plus className="mr-1 h-3.5 w-3.5" />添加服务连接</Button> : null}
      </header>

      {view === "list" ? (
        <div className="mt-3">
          <div className="space-y-4">
          {connections.filter((connection) => connection.models.some((model) => model.type === modelType)).length === 0 ? (
            <div className="rounded-md border border-dashed border-slate-200 px-5 py-10 text-center">
              <Settings2 className="mx-auto h-6 w-6 text-slate-300" />
              <p className="mt-2 text-sm font-medium text-slate-700">还没有语言模型</p>
              <p className="mt-1 text-xs text-slate-500">添加服务连接时，需同时添加一个模型。</p>
              <Button type="button" variant="outline" size="sm" className="mt-4 h-8 text-xs" onClick={() => resetForm("add")}>添加服务连接</Button>
            </div>
          ) : connections.filter((connection) => connection.models.some((model) => model.type === modelType)).map((connection) => (
            <section key={connection.id} className="overflow-hidden rounded-md border border-slate-200 bg-white">
              <header className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-3 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5"><div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white">{renderProviderIcon(connection.providerId)}</div><div className="min-w-0"><p className="truncate text-xs font-semibold text-slate-800">{connection.providerName}</p><p className="truncate text-[10px] text-slate-500">API Key ····{connection.keyHint}{connection.baseUrl ? ` · ${connection.baseUrl}` : ""}</p></div></div>
                <div className="flex shrink-0 items-center gap-1"><Button type="button" variant="outline" size="sm" className="h-7 px-2 text-[11px]" onClick={() => addModelToExistingConnection(connection.id)}><Plus className="mr-1 h-3 w-3" />添加模型</Button><button type="button" className="rounded px-2 py-1 text-[11px] text-slate-500 hover:bg-white hover:text-slate-800" onClick={() => editConnection(connection.id)}>编辑连接</button></div>
              </header>
              <div className="divide-y divide-slate-100">
                {connection.models.filter((model) => model.type === modelType).map((model) => (
                  <div key={model.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-2"><div className="min-w-0"><div className="flex min-w-0 items-center gap-2"><p className="truncate text-[13px] font-medium text-slate-900">{model.name}</p>{isPlatformConfirmedImageModel(connection.providerId, model.modelId) ? <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] text-emerald-700" title="平台已确认支持图片理解">图片理解</span> : null}</div><p className="mt-0.5 truncate text-[11px] text-slate-500">模型 ID：{model.modelId}</p></div></div>
                    <div className="flex shrink-0 items-center gap-1"><button type="button" title="编辑模型" aria-label={`编辑 ${model.name}`} className="rounded p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900" onClick={() => { editModel(connection.id, model); setModelType(model.type); }}><Pencil className="h-4 w-4" /></button><button type="button" title="删除模型" aria-label={`删除 ${model.name}`} className="rounded p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" onClick={() => setPendingDelete({ id: model.id, name: model.name })}><Trash2 className="h-4 w-4" /></button></div>
                  </div>
                ))}
              </div>
            </section>
          ))}
          </div>
        </div>
      ) : (
        <div className="mx-auto mt-2 max-w-[470px] space-y-3.5 pb-14">
          {view === "add" ? <>
            <div className="space-y-1.5"><Label htmlFor="personal-model-provider" className="text-xs">服务商（仅支持 OpenAI 兼容协议 API）</Label><Select ariaLabel="选择服务商" placeholder="请选择服务商" value={providerId} onValueChange={requestProviderSwitch} options={providerOptions} /></div>
            {providerId === "custom" ? <div className="space-y-1.5"><Label htmlFor="personal-model-base-url" className="text-xs">Base URL <span className="text-red-500">*</span></Label><Input id="personal-model-base-url" value={baseUrl} onChange={(event) => { setBaseUrl(event.target.value); setFormTouched(true); }} placeholder="https://api.example.com/v1" className="h-9 text-xs" /><p className="text-[11px] text-slate-500">填写 Base URL，无需填写 /chat/completions。</p></div> : null}
          </> : view === "edit-model" || view === "add-model" ? <div className="space-y-1.5"><Label className="text-xs">服务连接</Label><div className="flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 text-xs text-slate-600">{renderProviderIcon(selectedConnection?.providerId ?? providerId)}<span>{selectedConnection?.providerName}</span><span className="ml-auto truncate text-[10px] text-slate-400">API Key ····{selectedConnection?.keyHint}</span></div></div> : view === "edit-connection" ? <>
            <div className="space-y-1.5"><Label className="text-xs">服务商</Label><div className="flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 text-xs text-slate-600">{renderProviderIcon(selectedConnection?.providerId ?? providerId)}<span>{selectedConnection?.providerName}</span></div></div>
            {selectedConnection?.providerId === "custom" ? <div className="space-y-1.5"><Label htmlFor="personal-model-base-url" className="text-xs">Base URL</Label><Input id="personal-model-base-url" value={baseUrl} onChange={(event) => { setBaseUrl(event.target.value); setFormTouched(true); }} placeholder="https://api.example.com/v1" className="h-9 text-xs" /><p className="text-[11px] text-slate-500">填写 Base URL，无需填写 /chat/completions。</p></div> : null}
          </> : null}
          {isNewConnection || view === "edit-connection" ? <div className="space-y-1.5"><Label htmlFor="personal-model-key" className="text-xs">API Key {isNewConnection ? <span className="text-red-500">*</span> : null}</Label><div className="relative"><Input id="personal-model-key" type={showApiKey ? "text" : "password"} autoComplete="off" aria-required={isNewConnection} aria-invalid={apiKeyError} aria-describedby={apiKeyError ? "personal-model-key-error" : undefined} value={apiKey} onBlur={() => isNewConnection && setApiKeyError(!apiKey.trim())} onChange={(event) => { setApiKey(event.target.value); setFormTouched(true); if (event.target.value.trim()) setApiKeyError(false); }} placeholder={view === "edit-connection" ? `已配置（尾号 ${selectedConnection?.keyHint ?? ""}），输入新 Key 可替换` : "输入 API Key"} className={`h-9 pr-10 text-xs ${apiKeyError ? "border-red-500 focus-visible:ring-red-400" : ""}`} /><button type="button" aria-label={showApiKey ? "隐藏 API Key" : "显示 API Key"} title={showApiKey ? "隐藏 API Key" : "显示 API Key"} onClick={() => setShowApiKey((visible) => !visible)} className="absolute inset-y-0 right-0 flex w-9 items-center justify-center text-slate-400 hover:text-slate-700">{showApiKey ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</button></div>{apiKeyError ? <p id="personal-model-key-error" className="text-[11px] text-red-600">请输入API Key</p> : null}{view === "edit-connection" ? <p className="text-[11px] text-slate-400">更换后，该连接下的模型将使用新 Key。</p> : null}</div> : null}
          {view === "add" || view === "add-model" || view === "edit-model" ? <div className="space-y-1.5"><div className="flex items-center justify-between gap-3"><Label htmlFor="personal-model-id" className="text-xs">模型 ID <span className="text-red-500">*</span></Label><button type="button" onClick={testConnection} className="rounded px-1.5 py-1 text-xs font-medium text-[#2773ff] transition-colors hover:bg-blue-50 hover:text-[#1f63e0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400">测试连接</button></div>{useManualModelId ? <div className="flex items-center gap-2"><Input id="personal-model-id" autoComplete="off" aria-required="true" aria-invalid={modelIdError} aria-describedby={modelIdError ? "personal-model-id-error" : undefined} value={modelId} onBlur={() => setModelIdError(!modelId.trim())} onChange={(event) => { setModelId(event.target.value); setFormTouched(true); if (event.target.value.trim()) setModelIdError(false); }} placeholder="填写服务商提供的模型 ID" className={`h-9 bg-white text-xs ${modelIdError ? "border-red-500 focus-visible:ring-red-400" : ""}`} />{modelIdSuggestions.length > 0 ? <button type="button" className="shrink-0 text-[11px] text-[#2773ff] hover:text-[#1f63e0]" onClick={() => { setManualModelId(false); setModelId(""); }}>选择模型</button> : null}</div> : <Select ariaLabel="选择模型 ID" placeholder="请选择模型 ID" value={modelId} onValueChange={(value) => { if (value === MANUAL_MODEL_ID) { setManualModelId(true); setModelId(""); } else { setModelId(value); setFormTouched(true); if (value) setModelIdError(false); } }} options={[...modelIdSuggestions.map((suggestion) => ({ value: suggestion, label: suggestion })), { value: MANUAL_MODEL_ID, label: "手动输入模型 ID" }]} />}{modelIdError ? <p id="personal-model-id-error" className="text-[11px] text-red-600">请输入模型ID</p> : null}
            {platformImageCapabilityConfirmed ? <p className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-700"><span className="rounded-full bg-emerald-50 px-2 py-0.5">图片理解</span><span className="text-slate-400">平台已确认</span></p> : null}
          </div> : null}
          {providerId === "custom" && (view === "add" || view === "add-model" || view === "edit-model") ? <div>
            <button type="button" aria-expanded={advancedSettingsOpen} onClick={() => setAdvancedSettingsOpen((open) => !open)} className="flex w-full items-center justify-between gap-3 py-2 text-left text-xs font-medium text-slate-700 hover:text-slate-900">
              <span className="flex items-center gap-1.5">
                高级设置
                <TooltipProvider delayDuration={150}>
                  <Tooltip>
                    <TooltipTrigger asChild><span role="button" tabIndex={0} aria-label="高级设置说明" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()} className="rounded-full text-slate-400 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"><Info className="h-3.5 w-3.5" /></span></TooltipTrigger>
                    <TooltipContent side="top" className="z-[120] max-w-[280px] leading-5">各项设置的支持情况和可用范围因模型及服务商而异，连接测试只验证接口可连接，模型或服务接口不支持时，相关能力或限制可能无法生效，请以服务商文档为准。</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </span>
              <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${advancedSettingsOpen ? "rotate-180" : ""}`} />
            </button>
            {advancedSettingsOpen ? <div className="space-y-3 pt-2">
              <TooltipProvider delayDuration={150}>
                <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-700">
                  <div className="flex items-center gap-1.5"><label htmlFor="personal-model-tool-calling" className="flex cursor-pointer items-center gap-2"><input id="personal-model-tool-calling" type="checkbox" checked={toolCalling} onChange={(event) => { setToolCalling(event.target.checked); setFormTouched(true); }} className="h-4 w-4 accent-[#2773ff]" />工具调用</label><Tooltip><TooltipTrigger asChild><button type="button" aria-label="工具调用说明" className="rounded-full text-slate-400 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"><Info className="h-3.5 w-3.5" /></button></TooltipTrigger><TooltipContent side="top" className="z-[120] max-w-[280px] leading-5">允许模型在对话中调用工具。</TooltipContent></Tooltip></div>
                  <div className="flex items-center gap-1.5"><label htmlFor="personal-model-image-input" className="flex cursor-pointer items-center gap-2"><input id="personal-model-image-input" type="checkbox" checked={imageInput} onChange={(event) => { setImageInput(event.target.checked); setFormTouched(true); }} className="h-4 w-4 accent-[#2773ff]" />图片输入</label><Tooltip><TooltipTrigger asChild><button type="button" aria-label="图片输入说明" className="rounded-full text-slate-400 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"><Info className="h-3.5 w-3.5" /></button></TooltipTrigger><TooltipContent side="top" className="z-[120] max-w-[280px] leading-5">允许在对话中向模型发送图片用于理解。</TooltipContent></Tooltip></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5"><Label htmlFor="personal-model-input-limit" className="text-xs">上下文长度</Label><Tooltip><TooltipTrigger asChild><button type="button" aria-label="上下文长度说明" className="rounded-full text-slate-400 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"><Info className="h-3.5 w-3.5" /></button></TooltipTrigger><TooltipContent side="top" className="z-[120] max-w-[280px] leading-5">单次请求可接受的最大上下文长度；留空使用服务商默认上下文预算。</TooltipContent></Tooltip></div>
                    <div className="relative"><Input id="personal-model-input-limit" type="number" min="1" step="1" value={inputLimit} onChange={(event) => { const nextValue = event.target.value; if (nextValue === "" || /^[1-9]\d*$/.test(nextValue)) { setInputLimit(nextValue); setFormTouched(true); } }} placeholder="留空使用服务商默认值" className="h-9 pr-14 text-xs" /><span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[11px] text-slate-400">Token</span></div>
                    <div className="flex flex-wrap gap-2">{[{ label: "32K", value: "32768" }, { label: "64K", value: "65536" }, { label: "128K", value: "131072" }, { label: "256K", value: "262144" }].map(({ label, value }) => <button key={label} type="button" onClick={() => { setInputLimit(value); setFormTouched(true); }} className={`text-[11px] ${inputLimit === value ? "font-semibold text-[#2773ff]" : "text-slate-500 hover:text-slate-800"}`}>{label}</button>)}</div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5"><Label htmlFor="personal-model-output-limit" className="text-xs">最大输出长度</Label><Tooltip><TooltipTrigger asChild><button type="button" aria-label="最大输出长度说明" className="rounded-full text-slate-400 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"><Info className="h-3.5 w-3.5" /></button></TooltipTrigger><TooltipContent side="top" className="z-[120] max-w-[280px] leading-5">限制模型单次回复可生成的最大 Token 数；留空使用服务商默认输出上限。</TooltipContent></Tooltip></div>
                    <div className="relative"><Input id="personal-model-output-limit" type="number" min="1" step="1" value={outputLimit} onChange={(event) => { const nextValue = event.target.value; if (nextValue === "" || /^[1-9]\d*$/.test(nextValue)) { setOutputLimit(nextValue); setFormTouched(true); } }} placeholder="留空使用服务商默认值" className="h-9 pr-14 text-xs" /><span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[11px] text-slate-400">Token</span></div>
                    <div className="flex flex-wrap gap-2">{[{ label: "8K", value: "8192" }, { label: "16K", value: "16384" }, { label: "32K", value: "32768" }, { label: "64K", value: "65536" }].map(({ label, value }) => <button key={label} type="button" onClick={() => { setOutputLimit(value); setFormTouched(true); }} className={`text-[11px] ${outputLimit === value ? "font-semibold text-[#2773ff]" : "text-slate-500 hover:text-slate-800"}`}>{label}</button>)}</div>
                  </div>
                </div>
              </TooltipProvider>
            </div> : null}
          </div> : null}
          <div className="sticky bottom-0 z-10 flex items-center justify-end gap-2 border-t border-slate-100 bg-white pt-3 pb-1"><Button type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={leaveForm}>取消</Button><Button type="button" size="sm" disabled={!canSave} className="h-8 bg-[#2773ff] text-xs hover:bg-[#1f63e0]" onClick={saveForm}>{view === "edit-connection" ? "保存连接" : "保存"}</Button></div>
        </div>
      )}
      <Dialog open={pendingDelete !== null} onOpenChange={(open) => { if (!open) setPendingDelete(null); }}>
        <DialogContent className="gap-5 rounded-xl border-slate-200 p-6 sm:max-w-[420px]">
          <DialogHeader className="pr-7">
            <DialogTitle className="text-base">删除模型</DialogTitle>
            <DialogDescription className="pt-1 text-sm leading-6 text-slate-600">
              确认删除模型“{pendingDelete?.name}”吗？删除后无法恢复。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" className="h-9" onClick={() => setPendingDelete(null)}>取消</Button>
            <Button type="button" className="h-9 bg-red-600 text-white hover:bg-red-700" onClick={() => {
              if (!pendingDelete) return;
              removePersonalModel(pendingDelete.id);
              setPendingDelete(null);
              toast.success("模型已删除");
            }}>删除</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={pendingOverwrite !== null} onOpenChange={(open) => { if (!open) setPendingOverwrite(null); }}>
        <DialogContent className="gap-5 rounded-xl border-slate-200 p-6 sm:max-w-[420px]">
          <DialogHeader className="pr-7">
            <DialogTitle className="text-base">覆盖现有模型</DialogTitle>
            <DialogDescription className="pt-1 text-sm leading-6 text-slate-600">
              模型 ID“{pendingOverwrite?.modelId}”已存在，是否用当前配置覆盖？
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" className="h-9" onClick={() => setPendingOverwrite(null)}>取消</Button>
            <Button type="button" className="h-9 bg-red-600 text-white hover:bg-red-700" onClick={() => {
              if (!pendingOverwrite) return;
              updatePersonalModel(pendingOverwrite.existingId, pendingOverwrite.modelId, pendingOverwrite.modelId, {
                toolCalling,
                imageInput: platformImageCapabilityConfirmed || imageInput,
                contextWindowTokens: inputLimit.trim() ? Number(inputLimit) : undefined,
                outputLimitTokens: outputLimit.trim() ? Number(outputLimit) : undefined,
              });
              setPendingOverwrite(null);
              toast.success("模型配置已覆盖");
              resetForm("list");
            }}>覆盖并保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
