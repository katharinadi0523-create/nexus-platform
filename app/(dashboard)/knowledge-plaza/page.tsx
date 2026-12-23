import { Suspense } from "react";
import { KnowledgePlazaPage } from "@/components/agentos/plaza/knowledge/knowledge-plaza-page";

export default function KnowledgePlazaRoute() {
  return (
    <Suspense>
      <KnowledgePlazaPage />
    </Suspense>
  );
}
