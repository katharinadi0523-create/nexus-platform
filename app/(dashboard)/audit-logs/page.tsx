import { Suspense } from "react";
import { AuditPage } from "@/components/agentos/audit/audit-page";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <AuditPage />
    </Suspense>
  );
}
