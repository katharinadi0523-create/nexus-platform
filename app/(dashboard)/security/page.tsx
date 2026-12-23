import { Suspense } from "react";
import { SecurityPage } from "@/components/agentos/security/security-page";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <SecurityPage />
    </Suspense>
  );
}
