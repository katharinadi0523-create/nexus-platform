export type MyClawModule =
  | "chat"
  | "agents"
  | "skills"
  | "plugins"
  | "automation"
  | "files"
  | "settings"
  | "product";

export type MyClawSessionKind =
  | "expense"
  | "enterprise_session"
  | "research_multi_agent"
  | "clarify_demo"
  | "queue_demo"
  | "browser_demo"
  | "browser_auth_demo"
  | "process_demo"
  | "ontology_demo"
  | "blank";

export interface MyClawSessionListItem {
  id: string;
  title: string;
  kind: MyClawSessionKind;
  pinned: boolean;
  updatedAt: string;
  preview: string;
}
