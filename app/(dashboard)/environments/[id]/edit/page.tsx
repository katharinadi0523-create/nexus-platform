import { Suspense } from "react";
import { EnvironmentFormPage } from "@/components/agentos/environments/environment-form-page";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={null}>
      <EnvironmentFormPage id={id} />
    </Suspense>
  );
}
