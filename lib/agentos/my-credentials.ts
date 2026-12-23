"use client";

import { createBrowserStore } from "@/lib/agentos/browser-store";
import { formatVaultTimestamp, maskSecretValue } from "@/lib/mock/credential-vault";

/** 本人的凭证，只给自己的 Claw 用。密钥保存后只留掩码。 */
export interface MyCredential {
  id: string;
  name: string;
  envKey: string;
  maskedPreview: string;
  allowedDomain: string;
  /** 用到它的技能 */
  usedBy: string[];
  updatedAt: string;
}

const store = createBrowserStore<MyCredential[]>("claw-client.credentials.v1", [
  { id: "my-cred-weather", name: "OpenWeather 个人凭证", envKey: "OPENWEATHER_API_KEY", maskedPreview: "7c1f••••••9ab2", allowedDomain: "api.openweathermap.org", usedBy: ["weather-forecast"], updatedAt: "2026-12-18 10:24" },
]);

export const useMyCredentials = store.use;

export function addMyCredential(input: { name: string; envKey: string; secret: string; allowedDomain: string }) {
  const { secret, ...rest } = input;
  store.set((current) => [
    { ...rest, id: `my-cred-${Date.now().toString(36)}`, maskedPreview: maskSecretValue(secret), usedBy: [], updatedAt: formatVaultTimestamp().slice(0, 16) },
    ...current.filter((item) => item.envKey !== input.envKey),
  ]);
}

export function removeMyCredential(id: string) {
  store.set((current) => current.filter((item) => item.id !== id));
}
