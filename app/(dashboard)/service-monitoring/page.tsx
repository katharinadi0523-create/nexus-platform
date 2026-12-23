import { Suspense } from "react";
import { ServiceMonitoringPage } from "@/components/agentos/usage/service-monitoring-page";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ServiceMonitoringPage />
    </Suspense>
  );
}
