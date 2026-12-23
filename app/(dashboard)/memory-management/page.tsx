import { Suspense } from "react";
import { MemoryListPage } from "@/components/agentos/memory/memory-list-page";

export default function MemoryManagementPage() {
  return (
    <Suspense>
      <MemoryListPage />
    </Suspense>
  );
}
