"use client";

import { createBrowserStore } from "@/lib/agentos/browser-store";
import { DEFAULT_PERMISSION_CONFIG, type PermissionConfig } from "@/lib/agentos/permission-rules";

export type SecurityScope = "personal" | "group";

/** 个人 Claw 的安全设置，个人使用和群组使用各一套。 */
export const mySecurityStore = createBrowserStore<Record<SecurityScope, PermissionConfig>>("claw-client.security.v1", {
  personal: DEFAULT_PERMISSION_CONFIG,
  group: DEFAULT_PERMISSION_CONFIG,
});
