"use client";

import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import type { CapabilityCheck } from "@/lib/mock/agentos/agent-details";

export function CapabilityList({ checks }: { checks: CapabilityCheck[] }) {
  return (
    <ul className="rounded-[4px] border border-[color:var(--yb-border-2)]">
      {checks.map((check) => (
        <li
          key={check.name}
          className="flex min-w-0 items-center gap-4 border-t border-[color:var(--yb-border-2)] px-4 py-2 first:border-t-0"
        >
          <span className="w-28 shrink-0 text-[14px] leading-[22px] text-[color:var(--color-text-1)]">{check.name}</span>
          <span className="w-20 shrink-0">
            <ListTableStatusDot
              color={check.supported ? STATUS_DOT_COLOR.success : STATUS_DOT_COLOR.stopped}
              label={check.supported ? "支持" : "不支持"}
            />
          </span>
          <span className="min-w-0 flex-1 text-[14px] leading-[22px] text-[color:var(--color-text-3)]">{check.note}</span>
        </li>
      ))}
    </ul>
  );
}
