import { Suspense } from "react";
import { ReleaseCenterPage } from "@/components/agentos/release/release-center-page";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ReleaseCenterPage />
    </Suspense>
  );
}
