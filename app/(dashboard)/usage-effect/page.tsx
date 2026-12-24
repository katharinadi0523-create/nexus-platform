import { Suspense } from "react";
import { UsageEffectPage } from "@/components/agentos/operations/usage-effect-page";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <UsageEffectPage />
    </Suspense>
  );
}
