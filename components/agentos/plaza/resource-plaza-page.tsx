"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ConnectorPlaza } from "@/components/agentos/plaza/connector-plaza";
import { SkillsPage } from "@/components/skills/skills-page";
import { PLAZA_RESOURCE_FILTERS, type PlazaResourceFilter } from "@/lib/mock/agentos/plaza";
import { cn } from "@/lib/utils";

/** 资源广场：技能和连接器两类，加一类只改 PLAZA_RESOURCE_FILTERS。 */
export function ResourcePlazaPage() {
  const router = useRouter();
  const pathname = usePathname();
  const requested = useSearchParams().get("type");
  const type: PlazaResourceFilter = PLAZA_RESOURCE_FILTERS.find((item) => item.value === requested)?.value ?? "skill";

  return (
    <div className="px-6 pt-6 pb-8">
      <h1 className="text-[28px] leading-[36px] font-semibold tracking-tight text-[#0f131f]">资源广场</h1>
      <nav className="mt-3 mb-4 flex gap-6 border-b border-[#ebeef5]" aria-label="资源类型">
        {PLAZA_RESOURCE_FILTERS.map((filter) => (
          <button
            key={filter.value}
            type="button"
            aria-pressed={type === filter.value}
            onClick={() => router.replace(`${pathname}?type=${filter.value}`)}
            className={cn(
              "-mb-px h-10 border-b-2 text-[14px] transition-colors",
              type === filter.value ? "border-[#184ff2] font-medium text-[#184ff2]" : "border-transparent text-[#646c85] hover:text-[#0f131f]",
            )}
          >
            {filter.label}
          </button>
        ))}
      </nav>
      {type === "skill" ? (
        <div className="-mr-5 -ml-2">
          <SkillsPage moduleView="hub" viewSwitcher={null} />
        </div>
      ) : (
        <ConnectorPlaza />
      )}
    </div>
  );
}
