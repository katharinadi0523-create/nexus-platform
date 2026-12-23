import { Suspense } from "react";
import { EvaluationPage } from "@/components/agentos/evaluation/evaluation-page";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <EvaluationPage />
    </Suspense>
  );
}
