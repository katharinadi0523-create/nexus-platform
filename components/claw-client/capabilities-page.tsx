"use client";

import { useState } from "react";
import { MyClawOntologyPage } from "@/components/claw-client/ontology-page";
import { AgentsPlaza } from "@/components/my-claw/agents/agents-plaza";
import { MyClawPluginsHub } from "@/components/my-claw/plugins/plugins-hub";
import { MyClawSkillsHub } from "@/components/my-claw/skills/skills-hub";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type CapabilityType = "agents" | "skills" | "plugins" | "ontology";

export function MyClawCapabilitiesPage({
  initialType = "agents",
}: {
  initialType?: CapabilityType;
}) {
  const [activeType, setActiveType] = useState<CapabilityType>(initialType);

  return (
    <Tabs
      value={activeType}
      onValueChange={(value) => setActiveType(value as CapabilityType)}
      className="flex h-full min-h-0 flex-col gap-0 bg-white"
    >
      <div className="shrink-0 bg-white pt-10 pb-2">
        <div className="mx-auto w-full max-w-[1040px] px-6 md:px-8">
          <TabsList aria-label="能力类型" className="h-auto w-fit gap-5 rounded-none bg-transparent p-0">
            <TabsTrigger
              value="agents"
              className="h-auto rounded-none border-0 bg-transparent px-0 py-0 text-[24px] font-normal leading-9 text-[#646c85] shadow-none transition-colors hover:text-[#292f42] data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-[#0f131f] data-[state=active]:shadow-none"
            >
              Agent
            </TabsTrigger>
            <TabsTrigger
              value="skills"
              className="h-auto rounded-none border-0 bg-transparent px-0 py-0 text-[24px] font-normal leading-9 text-[#646c85] shadow-none transition-colors hover:text-[#292f42] data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-[#0f131f] data-[state=active]:shadow-none"
            >
              技能
            </TabsTrigger>
            <TabsTrigger
              value="plugins"
              className="h-auto rounded-none border-0 bg-transparent px-0 py-0 text-[24px] font-normal leading-9 text-[#646c85] shadow-none transition-colors hover:text-[#292f42] data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-[#0f131f] data-[state=active]:shadow-none"
            >
              连接器
            </TabsTrigger>
            <TabsTrigger
              value="ontology"
              className="h-auto rounded-none border-0 bg-transparent px-0 py-0 text-[24px] font-normal leading-9 text-[#646c85] shadow-none transition-colors hover:text-[#292f42] data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-[#0f131f] data-[state=active]:shadow-none"
            >
              本体
            </TabsTrigger>
          </TabsList>
        </div>
      </div>

      <TabsContent value="agents" className="mt-0 min-h-0 flex-1 overflow-hidden">
        <AgentsPlaza embedded />
      </TabsContent>
      <TabsContent value="skills" className="mt-0 min-h-0 flex-1 overflow-hidden">
        <MyClawSkillsHub
          personalWorkspace
          capabilityWorkspace
        />
      </TabsContent>
      <TabsContent value="plugins" className="mt-0 min-h-0 flex-1 overflow-hidden">
        <MyClawPluginsHub
          visibleKinds={["mcp", "plugin"]}
          personalWorkspace
          capabilityWorkspace
        />
      </TabsContent>
      <TabsContent value="ontology" className="mt-0 min-h-0 flex-1 overflow-hidden">
        <MyClawOntologyPage />
      </TabsContent>
    </Tabs>
  );
}
