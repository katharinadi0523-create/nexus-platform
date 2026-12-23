import { Suspense } from "react";
import { SkillsManagement } from "@/components/skills/skills-management-page";

export default function SkillsManagementPage() {
  return (
    <Suspense fallback={null}>
      <SkillsManagement />
    </Suspense>
  );
}
