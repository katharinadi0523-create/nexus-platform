import { Suspense } from "react";
import { Toaster } from "sonner";
import { ClarifyRuntimeProvider } from "@/components/claw-client/clarify/clarify-runtime";
import { AiuxMessageRoot, AiuxRoot } from "@/components/aiux/providers/AiuxRoot";
import { MyClawProvider } from "@/components/my-claw/provider";
import { WorkspaceCatalogProvider } from "@/components/workspace-1/workspaceCatalog";

/** 使用端：对话、群聊和项目共用一个工作台。 */
export default function ClawClientLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <AiuxRoot>
      <AiuxMessageRoot />
      <MyClawProvider navigationBasePath="/claw-client">
        <WorkspaceCatalogProvider>
          <Suspense fallback={null}>
            <ClarifyRuntimeProvider>{children}</ClarifyRuntimeProvider>
          </Suspense>
        </WorkspaceCatalogProvider>
      </MyClawProvider>
      <Toaster position="top-center" />
    </AiuxRoot>
  );
}
