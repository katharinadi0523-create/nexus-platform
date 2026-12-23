"use client";

import { Suspense } from "react";
import { ResourcePlazaPage } from "@/components/agentos/plaza/resource-plaza-page";

export default function SkillsHubPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">正在打开插件广场…</div>}>
      <ResourcePlazaPage />
    </Suspense>
  );
}
