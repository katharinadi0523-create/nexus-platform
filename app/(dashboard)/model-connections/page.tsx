import { Suspense } from "react";
import { ModelManagementPage } from "@/components/agentos/model-connections/model-management-page";

export default function Page() {
  return (
    <Suspense>
      <ModelManagementPage />
    </Suspense>
  );
}
