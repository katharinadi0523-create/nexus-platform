import type { Metadata } from "next";
import { Suspense } from "react";
import { Toaster } from "sonner";
import { ApiDocsWorkbench } from "@/components/api-docs/api-docs-workbench";

export const metadata: Metadata = {
  title: "开发者资源 - 中国电子云 Agent Foundry 应用开发平台",
};

export default function StandaloneApiDocsPage() {
  return (
    <>
      <Suspense
        fallback={
          <div className="flex h-screen items-center justify-center bg-white text-sm text-[#646c85]">
            正在加载开发者资源...
          </div>
        }
      >
        <ApiDocsWorkbench />
      </Suspense>
      <Toaster position="top-center" />
    </>
  );
}
