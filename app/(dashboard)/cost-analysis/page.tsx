import { Suspense } from "react";
import { CostAnalysisPage } from "@/components/agentos/operations/cost-analysis-page";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <CostAnalysisPage />
    </Suspense>
  );
}
