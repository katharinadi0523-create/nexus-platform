"use client";

import { createBrowserStore } from "@/lib/agentos/browser-store";
import { formatDateTime } from "@/lib/agentos/format";

export type ModelKind = "chat" | "embedding" | "rerank";
export type ConnectionStatus = "ok" | "failed" | "untested";

export const MODEL_KIND_LABEL: Record<ModelKind, string> = {
  chat: "对话",
  embedding: "向量",
  rerank: "重排",
};

export const CONNECTION_STATUS_LABEL: Record<ConnectionStatus, string> = {
  ok: "正常",
  failed: "连接失败",
  untested: "未测试",
};

export interface ModelProvider {
  id: string;
  name: string;
  baseUrl: string;
}

export const MODEL_PROVIDERS: ModelProvider[] = [
  { id: "qwen", name: "阿里云百炼（通义千问）", baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1" },
  { id: "minimax", name: "MiniMax 开放平台", baseUrl: "https://api.minimax.chat/v1" },
  { id: "deepseek", name: "DeepSeek 开放平台", baseUrl: "https://api.deepseek.com/v1" },
  { id: "zhipu", name: "智谱开放平台", baseUrl: "https://open.bigmodel.cn/api/paas/v4" },
  { id: "kimi", name: "月之暗面（Kimi）", baseUrl: "https://api.moonshot.cn/v1" },
  { id: "custom", name: "自定义", baseUrl: "" },
];

export interface ModelItem {
  modelId: string;
  kind: ModelKind;
}

export interface ModelConnection {
  id: string;
  name: string;
  providerId: string;
  baseUrl: string;
  credentialId: string;
  models: ModelItem[];
  status: ConnectionStatus;
  failReason?: string;
  usedByAgentIds: string[];
  updatedAt: string;
  toolCalling: boolean;
  imageInput: boolean;
  inputLimit?: number;
  outputLimit?: number;
  timeoutSec: number;
}

export interface ModelConnectionInput {
  name: string;
  providerId: string;
  baseUrl: string;
  credentialId: string;
  models: ModelItem[];
  toolCalling: boolean;
  imageInput: boolean;
  inputLimit?: number;
  outputLimit?: number;
  timeoutSec: number;
}

const INITIAL: ModelConnection[] = [
  {
    id: "mc-qwen-chat",
    name: "通义对话服务",
    providerId: "qwen",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    credentialId: "svc-model-bailian",
    models: [
      { modelId: "qwen4-35b-a3b", kind: "chat" },
      { modelId: "qwen4-max", kind: "chat" },
    ],
    status: "ok",
    usedByAgentIds: ["claw-ops-watch", "claw-office-assist", "hosted-tender"],
    updatedAt: "2026-12-23 09:18",
    toolCalling: true,
    imageInput: true,
    inputLimit: 1000000,
    outputLimit: 8192,
    timeoutSec: 60,
  },
  {
    id: "mc-deepseek",
    name: "DeepSeek 推理",
    providerId: "deepseek",
    baseUrl: "https://api.deepseek.com/v1",
    credentialId: "svc-model-deepseek",
    models: [{ modelId: "deepseek-flash", kind: "chat" }],
    status: "ok",
    usedByAgentIds: ["claw-research-pm", "cli-code"],
    updatedAt: "2026-12-22 16:42",
    toolCalling: true,
    imageInput: true,
    inputLimit: 1000000,
    outputLimit: 8192,
    timeoutSec: 90,
  },
  {
    id: "mc-embed",
    name: "检索向量服务",
    providerId: "zhipu",
    baseUrl: "https://open.bigmodel.cn/api/paas/v4",
    credentialId: "svc-model-zhipu",
    models: [{ modelId: "embedding-3", kind: "embedding" }],
    status: "failed",
    failReason: "凭证鉴权未通过，服务返回密钥无效。请到“安全策略”的凭证里核对密钥后重新测试。",
    usedByAgentIds: ["claw-scientific-research"],
    updatedAt: "2026-12-23 08:40",
    toolCalling: false,
    imageInput: false,
    inputLimit: 8192,
    outputLimit: 2048,
    timeoutSec: 30,
  },
  {
    id: "mc-rerank",
    name: "结果重排服务",
    providerId: "qwen",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    credentialId: "svc-model-bailian",
    models: [{ modelId: "gte-rerank", kind: "rerank" }],
    status: "untested",
    usedByAgentIds: [],
    updatedAt: "2026-12-22 11:05",
    toolCalling: false,
    imageInput: false,
    timeoutSec: 30,
  },
  {
    id: "mc-kimi",
    name: "Kimi 长文本",
    providerId: "kimi",
    baseUrl: "https://api.moonshot.cn/v1",
    credentialId: "svc-model-kimi",
    models: [
      { modelId: "kimi-k3.1-pro", kind: "chat" },
      { modelId: "kimi-k3", kind: "chat" },
    ],
    status: "ok",
    usedByAgentIds: ["legacy-faq", "api-ticket"],
    updatedAt: "2026-12-21 19:26",
    toolCalling: true,
    imageInput: true,
    inputLimit: 1000000,
    outputLimit: 4096,
    timeoutSec: 120,
  },
  {
    id: "mc-minimax",
    name: "MiniMax 办公模型",
    providerId: "minimax",
    baseUrl: "https://api.minimax.chat/v1",
    credentialId: "svc-model-minimax",
    models: [{ modelId: "MiniMax-M3.1-Flash", kind: "chat" }],
    status: "ok",
    usedByAgentIds: ["claw-office-assist"],
    updatedAt: "2026-12-20 14:12",
    toolCalling: true,
    imageInput: true,
    inputLimit: 1000000,
    outputLimit: 8192,
    timeoutSec: 60,
  },
];

const store = createBrowserStore<ModelConnection[]>("agentos.model-connections.v2", INITIAL);
export const useModelConnections = store.use;

export function findModelProvider(id: string) {
  return MODEL_PROVIDERS.find((provider) => provider.id === id);
}

export function findModelConnection(id: string) {
  return store.get().find((item) => item.id === id);
}

const now = () => formatDateTime(Date.now());

export function addModelConnection(input: ModelConnectionInput) {
  const item: ModelConnection = {
    id: `mc-new-${Date.now().toString(36)}`,
    ...input,
    status: "untested",
    usedByAgentIds: [],
    updatedAt: now(),
  };
  store.set((records) => [item, ...records]);
  return item;
}

export function updateModelConnection(id: string, input: ModelConnectionInput) {
  store.set((records) => records.map((item) =>
    item.id === id
      ? {
          ...item,
          ...input,
          status: item.status === "ok" ? "untested" : item.status,
          updatedAt: now(),
        }
      : item
  ));
}

export function removeModelConnection(id: string) {
  store.set((records) => records.filter((item) => item.id !== id));
}

export function markModelConnectionTest(id: string, ok: boolean, failReason?: string) {
  store.set((records) => records.map((item) =>
    item.id === id
      ? {
          ...item,
          status: ok ? "ok" : "failed",
          failReason: ok ? undefined : failReason ?? item.failReason ?? "连接未通过，请核对地址和凭证后重试。",
          updatedAt: now(),
        }
      : item
  ));
}

export function testDurationMs(id: string) {
  return 120 + (id.length % 7) * 18;
}
