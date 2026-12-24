"use client";

import { useMemo } from "react";
import Link from "next/link";
import { findSkillTemplateByName, useCredentialVault } from "@/lib/mock/credential-vault";

/** 从技能的说明和脚本里找出它要读的环境变量。 */
function findEnvKeys(files: { content: string }[]) {
  const text = files.map((file) => file.content).join("\n");
  return Array.from(new Set(Array.from(text.matchAll(/(?:环境变量\s*`|environ(?:\.get\(|\[)["'])([A-Z][A-Z0-9_]+)/g), (match) => match[1])));
}

/** 技能需要哪些凭证，以及空间里有没有。不需要凭证的技能不显示。 */
export function SkillCredentialNeeds({ skillName, files }: { skillName: string; files: { content: string }[] }) {
  const { credentials } = useCredentialVault();
  const envKeys = useMemo(() => {
    const found = findEnvKeys(files);
    return found.length ? found : (findSkillTemplateByName(skillName)?.fields.map((field) => field.envKey) ?? []);
  }, [files, skillName]);
  if (!envKeys.length) return null;

  return (
    <dl className="mt-1 text-sm leading-[22px] text-slate-500">
      {envKeys.map((envKey) => {
        const matched = credentials.find((item) => item.status === "enabled" && item.fields.some((field) => field.envKey === envKey));
        return (
          <div key={envKey} className="flex flex-wrap items-center gap-x-2">
            <dt>
              需要的凭证：<span className="font-mono text-[13px] text-slate-700">{envKey}</span>
            </dt>
            <dd>
              {matched ? (
                `用“${matched.name}”`
              ) : (
                <>
                  空间里还没有，
                  <Link href="/security?tab=credentials" className="text-[#184ff2] hover:underline">
                    去新建
                  </Link>
                </>
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
