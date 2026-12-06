"use client";

import { createContext, useContext } from "react";

export type PersonalChatAttachment = {
  id: string;
  name: string;
  source: "upload" | "workspace";
  path?: string;
  sizeLabel?: string;
  file?: File;
};

export type SidebarFileRequest = {
  id?: string;
  name: string;
  path?: string;
  content?: string;
  format?: string;
  size?: string;
  file?: File;
};

export type PersonalChatContextValue = {
  attachments: PersonalChatAttachment[];
  addAttachments: (items: PersonalChatAttachment[]) => void;
  removeAttachment: (id: string) => void;
  clearAttachments: () => void;
  incomingDraft: string;
  consumeIncomingDraft: () => string;
  openFileInSidebar?: (file: SidebarFileRequest) => void;
  openSubAgentInSidebar?: (agentIdOrName: string) => void;
  openWorkspaceInSidebar?: () => void;
  openArtifactsInSidebar?: () => void;
};

export const PersonalChatContext = createContext<PersonalChatContextValue | null>(null);

export function usePersonalChatContext() {
  return useContext(PersonalChatContext);
}
