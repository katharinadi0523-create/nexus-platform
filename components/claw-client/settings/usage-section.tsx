"use client";

import { MyUsagePanel } from "@/components/agentos/usage/my-usage-panel";
import { SettingsSectionLayout } from "./settings-section";

/** 设置 · 我的用量。 */
export function UsageSection() {
  return (
    <SettingsSectionLayout title="我的用量" description="你自己用掉的 Token，按本空间给你的配额算。">
      <MyUsagePanel />
    </SettingsSectionLayout>
  );
}
