import { Suspense } from "react";
import { OperationsOverviewPage } from "@/components/agentos/operations/operations-overview-page";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <OperationsOverviewPage />
    </Suspense>
  );
}
