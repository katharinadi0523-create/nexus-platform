"use client";

import type { ProjectedEventData } from "./event-registry";
import { AutomationEvent } from "./events/AutomationEvent";
import { CommandExecutionEvent } from "./events/CommandExecutionEvent";
import { FileDirectoryEvent } from "./events/FileDirectoryEvent";
import { FileReadEvent } from "./events/FileReadEvent";
import { FileWriteEditEvent } from "./events/FileWriteEditEvent";
import { KnowledgeEvent } from "./events/KnowledgeEvent";
import { MemoryEvent } from "./events/MemoryEvent";
import { OntologyActionEvent, OntologyQueryEvent } from "./events/OntologyEvent";
import { PluginToolEvent } from "./events/PluginToolEvent";
import { SearchEvent } from "./events/SearchEvent";
import { SkillEvent } from "./events/SkillEvent";
import { SubAgentEvent } from "./events/SubAgentEvent";
import { TaskProgressEvent } from "./events/TaskProgressEvent";

export interface ConversationEventRendererProps {
  event: ProjectedEventData;
  showConnector?: boolean;
  onPreview?: (preview: { file: string; content: string }) => void;
  onOpenSubAgent?: (agentName: string) => void;
}

/**
 * 统一分发器：按事件类别精确路由到对应的独立可复用会话事件组件。
 */
export function ConversationEventRenderer({
  event,
  showConnector = false,
  onPreview,
  onOpenSubAgent,
}: ConversationEventRendererProps) {
  switch (event.category) {
    case "run":
      return <CommandExecutionEvent event={event} showConnector={showConnector} />;
    case "read":
      return <FileReadEvent event={event} showConnector={showConnector} onPreview={onPreview} />;
    case "list":
      return <FileDirectoryEvent event={event} showConnector={showConnector} />;
    case "write":
    case "edit":
      return (
        <FileWriteEditEvent
          event={event}
          showConnector={showConnector}
          onPreview={onPreview}
        />
      );
    case "search":
    case "web":
    case "browser":
      return <SearchEvent event={event} showConnector={showConnector} />;
    case "skill":
      return <SkillEvent event={event} showConnector={showConnector} />;
    case "subagent":
      return (
        <SubAgentEvent
          event={event}
          showConnector={showConnector}
          onOpenSubAgent={onOpenSubAgent}
        />
      );
    case "ontology_query":
      return <OntologyQueryEvent event={event} showConnector={showConnector} />;
    case "ontology_action":
      return <OntologyActionEvent event={event} showConnector={showConnector} />;
    case "knowledge":
    case "term_bank":
    case "database":
      return <KnowledgeEvent event={event} showConnector={showConnector} />;
    case "mcp":
    case "openapi":
    case "workflow":
    case "third_party":
    case "other":
      return <PluginToolEvent event={event} showConnector={showConnector} />;
    case "memory":
      return <MemoryEvent event={event} showConnector={showConnector} />;
    case "automation":
      return <AutomationEvent event={event} showConnector={showConnector} />;
    case "task_update":
    case "progress":
    case "env":
    case "stop":
    case "history":
    case "thinking":
    case "clarify":
    case "deliver":
    default:
      return <TaskProgressEvent event={event} showConnector={showConnector} />;
  }
}
