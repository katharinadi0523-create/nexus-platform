import { Suspense } from "react";
import { StoreDetailPage } from "@/components/agentos/memory/store-detail-page";

export default async function MemoryStoreDetailPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  return (
    <Suspense>
      <StoreDetailPage id={decodeURIComponent(storeId)} />
    </Suspense>
  );
}
