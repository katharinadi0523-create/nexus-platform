import { Suspense } from "react";
import { QuotasPage } from "@/components/agentos/quotas/quotas-page";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <QuotasPage />
    </Suspense>
  );
}
