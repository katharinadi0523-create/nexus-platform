import { PageHeader } from "@/components/agentos/shared/page-header";
import { RunConfigurationForm } from "@/components/space-operations/run-config/run-configuration-form";

export default function Page() {
  return (
    <div className="flex min-h-full flex-col bg-white">
      <PageHeader title="运行配置" backHref="/overview" />
      <div className="flex flex-1 flex-col px-4 pt-6 sm:px-6">
        <RunConfigurationForm />
      </div>
    </div>
  );
}
