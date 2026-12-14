"use client";

import { useCallback, useEffect, useState } from "react";

export type ExternalServiceDefinition = {
  id: string;
  name: string;
  vendor?: string;
  description: string;
  category: string;
  logoSrc: string;
  connectionMethod: string;
  authModes: ExternalServiceAuthMode[];
  capabilities: string[];
};

export type ExternalServiceAuthMode = {
  id: string;
  label: string;
  type: "credential" | "oauth";
  modeHelp?: string;
  credentialLabel?: string;
  credentialHelp?: string;
  endpointLabel?: string;
  endpointHelp?: string;
  oauthPermissions?: string[];
};

export type ExternalServiceConnection = {
  serviceId: string;
  workspaceId: string;
  ownerScope: "personal" | "workspace";
  enabled: boolean;
  credentialConfigured: boolean;
  maskedCredential: string;
  authModeId?: string;
  endpoint?: string;
  updatedAt: string;
  lastCheckAt?: string;
  lastCheckResult?: "passed" | "failed" | "timeout";
  lastCheckError?: string;
  lastUsedAt?: string;
  usageCount?: number;
};

export type ExternalServiceConnectionState = "未接入" | "已启用" | "已停用";

export function getExternalServiceConnectionState(connection?: ExternalServiceConnection | null): ExternalServiceConnectionState {
  if (!connection || !connection.credentialConfigured) return "未接入";
  return connection.enabled ? "已启用" : "已停用";
}

export function getExternalServiceCheckLabel(result?: ExternalServiceConnection["lastCheckResult"]) {
  if (result === "passed") return "检测通过";
  if (result === "failed") return "检测失败";
  if (result === "timeout") return "检测超时";
  return "未检测";
}

export type ExternalServicesDemoState = {
  connections: ExternalServiceConnection[];
};

export const EXTERNAL_SERVICE_CATALOG: ExternalServiceDefinition[] = [
  {
    id: "bocha-search",
    name: "博查搜索",
    description: "搜索全网网页、新闻、天气和百科，返回标题、摘要与来源链接。",
    category: "搜索",
    logoSrc: "/logos/third-party-plugins/bocha.ico",
    connectionMethod: "MCP · API Key",
    authModes: [{ id: "api-key", label: "API Key", type: "credential", credentialLabel: "API Key", credentialHelp: "在博查 AI 开放平台获取 API Key。" }],
    capabilities: ["搜索网页、新闻、天气与百科", "返回标题、摘要和来源链接"],
  },
  {
    id: "qichacha",
    name: "企查查",
    description: "查询企业工商、经营、法律风险和知识产权信息，辅助尽调与供应商筛查。",
    category: "数据",
    logoSrc: "/logos/third-party-plugins/qichacha.ico",
    connectionMethod: "MCP · API Key",
    authModes: [{ id: "api-key", label: "API Key + 服务地址", type: "credential", credentialLabel: "企查查 API Key", credentialHelp: "在企查查智能体数据平台获取 API Key。", endpointLabel: "企查查 MCP 接入 URL", endpointHelp: "地址由企查查按账号及所选数据 Server 提供。" }],
    capabilities: ["查询企业工商与经营信息", "查询法律风险与知识产权信息"],
  },
  {
    id: "gamma",
    name: "Gamma",
    description: "根据自然语言生成演示文稿、文档、网页或社交内容，并支持导出。",
    category: "内容创作",
    logoSrc: "/logos/third-party-plugins/gamma.ico",
    connectionMethod: "MCP · OAuth 2.0",
    authModes: [{ id: "oauth", label: "OAuth 2.0 授权", type: "oauth", modeHelp: "将跳转至 Gamma 完成授权；授权成功后才能启用本空间连接。", oauthPermissions: ["创建演示文稿、文档、网页或社交内容", "访问你有权限使用的 Gamma 工作区内容"] }],
    capabilities: ["生成演示文稿、文档、网页和社交内容", "管理和导出有权限访问的内容"],
  },
  {
    id: "jinshuju",
    name: "金数据",
    description: "通过对话查询表单和提交数据，也可创建表单、管理数据记录。",
    category: "数据",
    logoSrc: "/logos/third-party-plugins/jinshuju.ico",
    connectionMethod: "MCP · OAuth / Access Token",
    authModes: [
      { id: "oauth", label: "OAuth 授权", type: "oauth", modeHelp: "将跳转至金数据完成授权；授权成功后按确认的权限访问表单和提交数据。", oauthPermissions: ["读取你有权访问的表单和提交数据", "按授权范围创建或修改表单及数据"] },
      { id: "access-token", label: "Access Token", type: "credential", credentialLabel: "Access Token", credentialHelp: "填写金数据个人 Access Token；仅能访问本人及已共享的数据。" },
    ],
    capabilities: ["查询表单和提交数据", "创建表单并管理数据记录"],
  },
  {
    id: "hengsheng-juyuan",
    name: "恒生聚源金融问数",
    description: "用自然语言查询股票、基金、行情、财务、宏观和研报等专业金融数据。",
    category: "数据",
    logoSrc: "/logos/third-party-plugins/hengsheng.png",
    connectionMethod: "MCP · 订阅服务凭证",
    authModes: [{ id: "subscription", label: "订阅服务凭证", type: "credential", credentialLabel: "服务凭证", credentialHelp: "请按订阅后获得的服务配置填写鉴权凭证。", endpointLabel: "专属 MCP URL", endpointHelp: "请填写服务商在订阅后提供的专属地址。" }],
    capabilities: ["查询股票、基金、行情与财务数据", "查询宏观、研报等专业金融数据"],
  },
  {
    id: "bazhuayu",
    name: "八爪鱼采集器",
    description: "将采集需求转成云端任务，搜索模板、查看任务状态并导出结构化数据。",
    category: "数据采集",
    logoSrc: "/logos/third-party-plugins/bazhuayu.ico",
    connectionMethod: "MCP · OAuth / API Key",
    authModes: [
      { id: "oauth", label: "OAuth 授权", type: "oauth", modeHelp: "将跳转至八爪鱼完成授权；授权成功后按确认的权限管理采集任务。", oauthPermissions: ["查找采集模板并读取任务信息", "按授权范围运行云端任务并导出结果"] },
      { id: "api-key", label: "API Key", type: "credential", credentialLabel: "API Key", credentialHelp: "填写八爪鱼服务商提供的 API Key。" },
    ],
    capabilities: ["查找采集模板", "运行云端任务并导出结构化数据"],
  },
];

export function getExternalServiceAuthModes(serviceId?: string) {
  return EXTERNAL_SERVICE_CATALOG.find((service) => service.id === serviceId)?.authModes ?? [];
}

export const EXTERNAL_SERVICE_WORKSPACES = [
  { id: "ws-purchase", name: "采购演示空间", owner: "李明" },
  { id: "ws-analytics", name: "数据分析空间", owner: "王宁" },
  { id: "ws-agentic", name: "AgenticKit", owner: "陈佳" },
  { id: "ws-standards", name: "国军标空间", owner: "周敏" },
];

export const DEMO_USER_WORKSPACE_IDS = ["ws-purchase", "ws-analytics"];

export const PRESET_SERVICE_IDS: Record<string, string> = {
  "market-bocha-search": "bocha-search",
  "market-qichacha": "qichacha",
  "market-gamma": "gamma",
  "market-jinshuju": "jinshuju",
  "market-hengsheng-juyuan": "hengsheng-juyuan",
  "market-octoparse": "bazhuayu",
};

const STORAGE_KEY = "af.external-services-demo.v1";
const ACTIVE_WORKSPACE_KEY = "af.external-services-demo.active-workspace.v1";
const EVENT_NAME = "af:external-services-demo-updated";
export const DEFAULT_ACTIVE_WORKSPACE_ID = "ws-purchase";

export const DEFAULT_EXTERNAL_SERVICES_STATE: ExternalServicesDemoState = {
  connections: [
    {
      serviceId: "bocha-search",
      workspaceId: "ws-purchase",
      ownerScope: "workspace",
      enabled: true,
      credentialConfigured: true,
      maskedCredential: "••••••••8A3F",
      updatedAt: "2026-11-19T09:00:00.000Z",
      lastUsedAt: "2026-12-09T08:42:00.000Z",
      usageCount: 128,
    },
    {
      serviceId: "bocha-search",
      workspaceId: "ws-analytics",
      ownerScope: "workspace",
      enabled: true,
      credentialConfigured: true,
      maskedCredential: "••••••••2B7C",
      updatedAt: "2026-11-19T10:00:00.000Z",
      lastUsedAt: "2026-12-08T16:15:00.000Z",
      usageCount: 42,
    },
  ],
};

function readState(): ExternalServicesDemoState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_EXTERNAL_SERVICES_STATE;
    const parsed = JSON.parse(raw) as { connections: Array<Partial<ExternalServiceConnection> & { scope?: string; authorizedWorkspaceIds?: string[] }> };
    if (!Array.isArray(parsed.connections)) return DEFAULT_EXTERNAL_SERVICES_STATE;
    const savedWorkspaceId = window.localStorage.getItem(ACTIVE_WORKSPACE_KEY);
    const currentWorkspaceId = EXTERNAL_SERVICE_WORKSPACES.some((workspace) => workspace.id === savedWorkspaceId)
      ? savedWorkspaceId!
      : DEFAULT_ACTIVE_WORKSPACE_ID;
    const validIds = new Set(EXTERNAL_SERVICE_CATALOG.map((service) => service.id));
    const connections = parsed.connections.flatMap((connection): ExternalServiceConnection[] => {
      const serviceId = connection.serviceId === "online-search" ? "bocha-search" : connection.serviceId;
      const workspaceId = connection.workspaceId ?? connection.authorizedWorkspaceIds?.[0] ?? currentWorkspaceId;
      const ownerScope = connection.ownerScope ?? (connection.scope === "personal" ? "personal" : "workspace");
      if (!serviceId || !validIds.has(serviceId)) return [];
      if (ownerScope === "workspace" && !EXTERNAL_SERVICE_WORKSPACES.some((workspace) => workspace.id === workspaceId)) return [];
      return [{
        serviceId,
        workspaceId,
        ownerScope,
        enabled: Boolean(connection.enabled),
        credentialConfigured: Boolean(connection.credentialConfigured),
        maskedCredential: connection.maskedCredential ?? "",
        authModeId: connection.authModeId,
        endpoint: connection.endpoint,
        updatedAt: connection.updatedAt ?? new Date().toISOString(),
        lastCheckAt: connection.lastCheckAt,
        lastCheckResult: connection.lastCheckResult,
        lastCheckError: connection.lastCheckError,
        lastUsedAt: connection.lastUsedAt,
        usageCount: Number.isFinite(connection.usageCount) ? Number(connection.usageCount) : 0,
      }];
    });
    return { connections };
  } catch {
    return DEFAULT_EXTERNAL_SERVICES_STATE;
  }
}

export function saveExternalServicesState(state: ExternalServicesDemoState) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  window.dispatchEvent(new CustomEvent(EVENT_NAME));
}

export function useExternalServicesDemo() {
  const [state, setState] = useState(DEFAULT_EXTERNAL_SERVICES_STATE);
  const [activeWorkspaceId, setActiveWorkspaceIdState] = useState(DEFAULT_ACTIVE_WORKSPACE_ID);

  useEffect(() => {
    const sync = () => {
      setState(readState());
      const savedWorkspaceId = window.localStorage.getItem(ACTIVE_WORKSPACE_KEY);
      if (savedWorkspaceId && EXTERNAL_SERVICE_WORKSPACES.some((workspace) => workspace.id === savedWorkspaceId)) {
        setActiveWorkspaceIdState(savedWorkspaceId);
      }
    };
    sync();
    window.addEventListener(EVENT_NAME, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT_NAME, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const update = useCallback((nextState: ExternalServicesDemoState) => {
    setState(nextState);
    saveExternalServicesState(nextState);
  }, []);

  const setActiveWorkspaceId = useCallback((workspaceId: string) => {
    setActiveWorkspaceIdState(workspaceId);
    window.localStorage.setItem(ACTIVE_WORKSPACE_KEY, workspaceId);
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  }, []);

  return { state, update, activeWorkspaceId, setActiveWorkspaceId };
}
