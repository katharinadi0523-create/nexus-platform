import { Layers, Link2 } from "lucide-react";
import { AGENT_SOURCE_META, type AgentSource } from "@/lib/agentos/agent-kinds";
import { cn } from "@/lib/utils";

/** 来源徽标：平台 / 纳管。描边加图标，和实底的类型徽标区分开。small 用在 12px 的说明行里。 */
export function AgentSourceBadge({ source, small }: { source: AgentSource; small?: boolean }) {
  const { label, description } = AGENT_SOURCE_META[source];
  const Icon = source === "connected" ? Link2 : Layers;
  return (
    <span
      title={description}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-[4px] border text-[12px] leading-none font-normal",
        small ? "h-[18px] px-1" : "h-[20px] px-1.5",
        source === "connected" ? "border-[#f0c27a] bg-[#fffaf0] text-[#8f5300]" : "border-[#dfe2eb] bg-white text-[#646c85]",
      )}
    >
      <Icon className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
      {label}
    </span>
  );
}
