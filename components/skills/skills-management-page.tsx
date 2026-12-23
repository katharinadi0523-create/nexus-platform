"use client";

import { useCallback, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { SkillDetailTab } from "@/components/skill-ai-edit/types";
import { useGeneratedCapabilities } from "@/lib/agentos/generated-capabilities";
import { skillDetailHref, type SkillDetailView } from "@/lib/agentos/skill-insight";
import { SkillsPage } from "./skills-page";

const readView = (value: string | null): SkillDetailView => (value === "evaluation" || value === "insight" ? value : "files");

/** 技能管理：列表里带上从 API 创建的技能。打开的技能和页签放在地址里，刷新和分享都能回到同一处。 */
export function SkillsManagement() {
  const { skills } = useGeneratedCapabilities();
  const params = useSearchParams();
  /** 从 API 创建的技能要等浏览器数据读出来才在列表里，先记住要打开哪个 */
  const [initialDetail] = useState(() => {
    const skillId = params.get("skill");
    return skillId ? { skillId, tab: readView(params.get("view")) } : undefined;
  });

  const syncUrl = useCallback((detail: { skillId: string; tab: SkillDetailTab } | null) => {
    const url = detail ? skillDetailHref(detail.skillId, readView(detail.tab)) : window.location.pathname;
    if (url !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(null, "", url);
  }, []);

  return (
    <SkillsPage
      key={skills.map((skill) => `${skill.id}@${skill.createdAt}`).join()}
      moduleView="management"
      generatedSkills={skills}
      initialDetail={initialDetail}
      onDetailChange={syncUrl}
    />
  );
}
