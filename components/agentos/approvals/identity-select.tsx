"use client";

import { Select } from "@arco-design/web-react";
import { setIdentity, useReleaseState } from "@/lib/agentos/release-store";
import { SPACE_PEOPLE } from "@/lib/mock/agentos/releases";

/** 原型用：换一个人的身份，走完多人审批。 */
export function IdentitySelect() {
  const { identity } = useReleaseState();
  return (
    <span className="inline-flex items-center gap-2 text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
      演示身份
      <Select value={identity} onChange={setIdentity} style={{ width: 200 }} aria-label="演示身份">
        {SPACE_PEOPLE.map((person) => (
          <Select.Option key={person.name} value={person.name}>
            {person.name}
            <span className="ml-2 text-[12px] text-[color:var(--color-text-3)]">{person.role}</span>
          </Select.Option>
        ))}
      </Select>
    </span>
  );
}
