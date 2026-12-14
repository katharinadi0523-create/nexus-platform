"use client";

import { useEffect, useState } from "react";

export type CredentialScope = "personal" | "workspace";
export type AuthorizationCredential = {
  id: string;
  mcpId: string;
  scope: CredentialScope;
  workspaceId?: string;
  workspaceName?: string;
  authMode: string;
  authModeId?: string;
  endpoint?: string;
  maskedValue: string;
  enabled: boolean;
  updatedAt: string;
  lastTestResult?: "success" | "failed";
  lastTestAt?: string;
};

// 系统约束：每个 MCP 在个人范围与 workspace 范围各自维护一份授权配置。
export const DEFAULT_AUTHORIZATION_CREDENTIALS: AuthorizationCredential[] = [
  { id: "cred-bocha-team", mcpId: "bocha-search", scope: "workspace", workspaceId: "ws-purchase", workspaceName: "采购演示空间", authMode: "API Key", authModeId: "api-key", maskedValue: "••••••••8A3F", enabled: true, updatedAt: "2026-12-09 16:20", lastTestResult: "success", lastTestAt: "2026-12-09 16:20" },
  { id: "cred-bocha-personal", mcpId: "bocha-search", scope: "personal", authMode: "API Key", authModeId: "api-key", maskedValue: "••••••••2B7C", enabled: true, updatedAt: "2026-12-08 10:12", lastTestResult: "success", lastTestAt: "2026-12-08 10:12" },
  { id: "cred-qcc-team", mcpId: "qichacha", scope: "workspace", workspaceId: "ws-purchase", workspaceName: "采购演示空间", authMode: "API Key + MCP URL", authModeId: "api-key", endpoint: "https://mcp.example.com/qichacha", maskedValue: "••••••••71D2", enabled: true, updatedAt: "2026-12-07 14:05", lastTestResult: "success", lastTestAt: "2026-12-07 14:05" },
];

const STORAGE_KEY = "af.authorization-credentials-demo.v1";
const ROLE_KEY = "af.authorization-credentials-demo.role.v1";
const EVENT_NAME = "af:authorization-credentials-updated";

export function readAuthorizationCredentials(): AuthorizationCredential[] {
  if (typeof window === "undefined") return DEFAULT_AUTHORIZATION_CREDENTIALS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) as AuthorizationCredential[] : DEFAULT_AUTHORIZATION_CREDENTIALS;
  } catch {
    return DEFAULT_AUTHORIZATION_CREDENTIALS;
  }
}

export function writeAuthorizationCredentials(credentials: AuthorizationCredential[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(credentials));
  window.dispatchEvent(new Event(EVENT_NAME));
}

export function canUseCredential(credential: AuthorizationCredential, workspaceId = "ws-purchase") {
  return credential.enabled && (credential.scope === "personal" || credential.workspaceId === workspaceId);
}

export function useAuthorizationCredentialsDemo() {
  const [credentials, setCredentials] = useState<AuthorizationCredential[]>(DEFAULT_AUTHORIZATION_CREDENTIALS);
  useEffect(() => {
    const sync = () => setCredentials(readAuthorizationCredentials());
    sync();
    window.addEventListener(EVENT_NAME, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT_NAME, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return { credentials, setCredentials: writeAuthorizationCredentials };
}

export function readCredentialDemoRole(): "admin" | "member" {
  if (typeof window === "undefined") return "admin";
  return window.localStorage.getItem(ROLE_KEY) === "member" ? "member" : "admin";
}

export function writeCredentialDemoRole(role: "admin" | "member") {
  window.localStorage.setItem(ROLE_KEY, role);
  window.dispatchEvent(new Event(EVENT_NAME));
}
