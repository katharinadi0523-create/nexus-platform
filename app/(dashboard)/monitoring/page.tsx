import { Suspense } from "react";
import { MonitoringPage } from "@/components/agentos/monitoring/monitoring-page";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <MonitoringPage />
    </Suspense>
  );
}
