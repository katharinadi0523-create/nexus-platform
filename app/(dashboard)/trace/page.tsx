import { Suspense } from "react";
import { TraceListPage } from "@/components/agentos/trace/trace-list-page";

export default function TracePage() {
  return (
    <Suspense fallback={null}>
      <TraceListPage />
    </Suspense>
  );
}
