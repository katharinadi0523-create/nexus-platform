import { Suspense } from "react";
import { KnowledgeBasePage } from "@/components/agentos/knowledge-base/knowledge-base-page";

export default function Page() {
  return (
    <Suspense>
      <KnowledgeBasePage />
    </Suspense>
  );
}
