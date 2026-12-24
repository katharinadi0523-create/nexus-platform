"use client";

import { createBrowserStore } from "@/lib/agentos/browser-store";
import { formatDateTime } from "@/lib/agentos/format";
import type { ModelConnection } from "@/lib/mock/agentos/model-connections";

/** “连接 id/模型 id”，同一个模型可能从两个服务接进来。 */
export type ModelRef = string;

export const modelRef = (connectionId: string, modelId: string): ModelRef => `${connectionId}/${modelId}`;

export function parseModelRef(ref: ModelRef) {
  const index = ref.indexOf("/");
  return { connectionId: ref.slice(0, index), modelId: ref.slice(index + 1) };
}

export type RouteCondition = "long" | "image";

export const ROUTE_CONDITION_LABEL: Record<RouteCondition, string> = {
  long: "输入较长",
  image: "输入里有图片",
};

export interface RouteRule {
  condition: RouteCondition;
  /** 输入超过多少 Token 算长 */
  tokens?: number;
  model: ModelRef;
}

export interface RouteSwitch {
  at: string;
  from: ModelRef;
  to: ModelRef;
  reason: string;
  /** 没有就是还没切回 */
  restoredAt?: string;
}

export interface ModelRouteInput {
  name: string;
  description: string;
  primary: ModelRef;
  /** 按顺序尝试 */
  fallbacks: ModelRef[];
  rules: RouteRule[];
  timeoutSec: number;
  failTimes: number;
  recoverMinutes: number;
}

export interface ModelRoute extends ModelRouteInput {
  id: string;
  enabled: boolean;
  agentIds: string[];
  switches: RouteSwitch[];
  updatedAt: string;
}

/** 谁能调用这个模型服务。没有记录的默认全部智能体。 */
export interface ModelAccess {
  scope: "all" | "some";
  agentIds: string[];
  /** 每分钟最多请求数，不填不限 */
  requestsPerMinute?: number;
}

interface ModelManagementState {
  routes: ModelRoute[];
  access: Record<string, ModelAccess>;
}

const INITIAL: ModelManagementState = {
  routes: [
    {
      id: "route-general",
      name: "通用对话",
      description: "日常对话和文档处理，默认用它",
      primary: "mc-qwen-chat/qwen4-35b-a3b",
      fallbacks: ["mc-deepseek/deepseek-flash", "mc-kimi/kimi-k3"],
      rules: [{ condition: "long", tokens: 60000, model: "mc-kimi/kimi-k3.1-pro" }],
      timeoutSec: 30,
      failTimes: 3,
      recoverMinutes: 10,
      enabled: true,
      agentIds: ["claw-office-assist", "claw-ops-watch"],
      switches: [
        { at: "2026-12-23 08:12", from: "mc-qwen-chat/qwen4-35b-a3b", to: "mc-deepseek/deepseek-flash", reason: "连续 3 次超时", restoredAt: "2026-12-23 08:26" },
        { at: "2026-12-21 15:40", from: "mc-qwen-chat/qwen4-35b-a3b", to: "mc-deepseek/deepseek-flash", reason: "服务限流", restoredAt: "2026-12-21 15:51" },
      ],
      updatedAt: "2026-12-22 10:15",
    },
    {
      id: "route-review",
      name: "材料审核",
      description: "标书和合同审核，优先质量",
      primary: "mc-qwen-chat/qwen3.8-27b",
      fallbacks: ["mc-kimi/kimi-k3.1-pro"],
      rules: [{ condition: "image", model: "mc-minimax/MiniMax-M3.1-Flash" }],
      timeoutSec: 60,
      failTimes: 2,
      recoverMinutes: 15,
      enabled: true,
      agentIds: ["hosted-tender"],
      switches: [],
      updatedAt: "2026-12-20 16:30",
    },
    {
      id: "route-code",
      name: "代码任务",
      description: "读代码、改代码、写测试",
      primary: "mc-deepseek/deepseek-flash",
      fallbacks: [],
      rules: [],
      timeoutSec: 90,
      failTimes: 3,
      recoverMinutes: 10,
      enabled: true,
      agentIds: ["claw-research-pm"],
      switches: [],
      updatedAt: "2026-12-18 09:42",
    },
  ],
  access: {
    "mc-qwen-chat": { scope: "all", agentIds: [], requestsPerMinute: 600 },
    "mc-kimi": { scope: "some", agentIds: ["legacy-faq", "api-ticket", "claw-office-assist", "claw-ops-watch", "hosted-tender"], requestsPerMinute: 120 },
    "mc-minimax": { scope: "some", agentIds: ["claw-office-assist", "hosted-tender"] },
  },
};

const DEFAULT_ACCESS: ModelAccess = { scope: "all", agentIds: [] };

const store = createBrowserStore("agentos.model-management.v2", INITIAL);

export const useModelRoutes = () => store.use().routes;

export function useModelAccess(connectionId: string) {
  return store.use().access[connectionId] ?? DEFAULT_ACCESS;
}

export function useModelAccessMap() {
  return store.use().access;
}

const now = () => formatDateTime(Date.now());

function patchRoute(id: string, patch: Partial<ModelRoute>) {
  store.set((state) => ({ ...state, routes: state.routes.map((route) => (route.id === id ? { ...route, ...patch, updatedAt: now() } : route)) }));
}

export function addModelRoute(input: ModelRouteInput) {
  const route: ModelRoute = { ...input, id: `route-${Date.now().toString(36)}`, enabled: true, agentIds: [], switches: [], updatedAt: now() };
  store.set((state) => ({ ...state, routes: [route, ...state.routes] }));
}

export const updateModelRoute = (id: string, input: ModelRouteInput) => patchRoute(id, input);

export const setModelRouteEnabled = (id: string, enabled: boolean) => patchRoute(id, { enabled });

export function removeModelRoute(id: string) {
  store.set((state) => ({ ...state, routes: state.routes.filter((route) => route.id !== id) }));
}

/** 智能体改用另一条路由，或者改成直接用某个模型。 */
export function assignModelRoute(agentId: string, routeName: string | undefined) {
  store.set((state) => ({
    ...state,
    routes: state.routes.map((route) => {
      const others = route.agentIds.filter((id) => id !== agentId);
      return { ...route, agentIds: route.name === routeName ? [...others, agentId] : others };
    }),
  }));
}

export function saveModelAccess(connectionId: string, access: ModelAccess) {
  store.set((state) => ({ ...state, access: { ...state.access, [connectionId]: access } }));
}

export function canCall(access: ModelAccess | undefined, agentId: string) {
  return !access || access.scope === "all" || access.agentIds.includes(agentId);
}

/** 路由里用到的全部模型。 */
export function routeModels(route: Pick<ModelRoute, "primary" | "fallbacks" | "rules">): ModelRef[] {
  return [...new Set([route.primary, ...route.fallbacks, ...route.rules.map((rule) => rule.model)])];
}

export const routesUsing = (routes: ModelRoute[], connectionId: string) =>
  routes.filter((route) => routeModels(route).some((ref) => parseModelRef(ref).connectionId === connectionId));

/** 直接用它的，加上通过路由用到它的。 */
export function agentsUsing(connection: ModelConnection, routes: ModelRoute[]) {
  return [...new Set([...connection.usedByAgentIds, ...routesUsing(routes, connection.id).flatMap((route) => route.agentIds)])];
}

export type ServiceHealth = "normal" | "slow" | "down" | "unknown";

export const SERVICE_HEALTH_LABEL: Record<ServiceHealth, string> = {
  normal: "正常",
  slow: "响应变慢",
  down: "不可用",
  unknown: "还没有调用",
};

export interface ServiceStats {
  health: ServiceHealth;
  calls: number;
  /** 百分比 */
  successRate?: number;
  /** 秒 */
  latency?: number;
  p95?: number;
  rateLimited: number;
  successTrend: number[];
  latencyTrend: number[];
}

/** 最近 24 小时，每 2 小时一个点。 */
export const SERVICE_HOURS = ["12:00", "14:00", "16:00", "18:00", "20:00", "22:00", "00:00", "02:00", "04:00", "06:00", "08:00", "10:00"];

const PROFILE: Record<string, { calls: number; latency: number; dip?: number; limited: number }> = {
  "mc-qwen-chat": { calls: 18420, latency: 1.8, dip: 10, limited: 36 },
  "mc-deepseek": { calls: 9260, latency: 2.4, limited: 4 },
  "mc-kimi": { calls: 3140, latency: 5.6, limited: 12 },
  "mc-minimax": { calls: 1275, latency: 2.1, limited: 0 },
};

/** 来自平台经手的真实调用，和“测试连接”是两回事。 */
export function getServiceStats(connection: ModelConnection): ServiceStats {
  const profile = PROFILE[connection.id];
  if (connection.status === "failed") {
    return { health: "down", calls: 412, successRate: 0, rateLimited: 0, successTrend: SERVICE_HOURS.map((_, index) => (index < 9 ? 99.6 : 0)), latencyTrend: SERVICE_HOURS.slice(0, 9).map(() => 0.4) };
  }
  if (!profile) return { health: "unknown", calls: 0, rateLimited: 0, successTrend: [], latencyTrend: [] };
  const successTrend = SERVICE_HOURS.map((_, index) => (index === profile.dip ? 91.4 : 99.4 + ((index * 7) % 6) / 10));
  const latencyTrend = SERVICE_HOURS.map((_, index) => Number((profile.latency * (index === profile.dip ? 2.6 : 0.9 + ((index * 5) % 4) / 10)).toFixed(1)));
  return {
    health: connection.id === "mc-kimi" ? "slow" : "normal",
    calls: profile.calls,
    successRate: Number((successTrend.reduce((sum, value) => sum + value, 0) / successTrend.length).toFixed(1)),
    latency: profile.latency,
    p95: Number((profile.latency * 2.7).toFixed(1)),
    rateLimited: profile.limited,
    successTrend,
    latencyTrend,
  };
}
