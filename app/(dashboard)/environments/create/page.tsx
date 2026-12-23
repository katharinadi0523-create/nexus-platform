import { Suspense } from "react";
import { EnvironmentFormPage } from "@/components/agentos/environments/environment-form-page";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <EnvironmentFormPage />
    </Suspense>
  );
}
