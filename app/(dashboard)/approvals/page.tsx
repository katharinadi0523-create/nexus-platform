import { Suspense } from "react";
import { ApprovalsPage } from "@/components/agentos/approvals/approvals-page";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ApprovalsPage />
    </Suspense>
  );
}
