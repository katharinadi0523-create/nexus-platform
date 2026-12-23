import { Suspense } from "react";
import { EnvironmentsPage } from "@/components/agentos/environments/environments-page";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <EnvironmentsPage />
    </Suspense>
  );
}
