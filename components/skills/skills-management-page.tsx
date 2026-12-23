"use client";

import { useGeneratedCapabilities } from "@/lib/agentos/generated-capabilities";
import { SkillsPage } from "./skills-page";

/** 技能管理：列表里带上从 API 创建的技能。 */
export function SkillsManagement() {
  const { skills } = useGeneratedCapabilities();
  return <SkillsPage key={skills.map((skill) => `${skill.id}@${skill.createdAt}`).join()} moduleView="management" generatedSkills={skills} />;
}
