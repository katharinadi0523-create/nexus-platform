export type ApiProtocolId = "claw-v1" | "openai-compat";

export type HttpMethod = "POST" | "GET" | "DELETE" | "PUT";

export type ParamRequirement = "required" | "optional" | "conditional";

export interface ApiParamField {
  name: string;
  type: string;
  required: ParamRequirement;
  description: string;
  defaultValue?: string;
  constraints?: string;
  enumValues?: string[];
  example?: string;
  children?: ApiParamField[];
}

export interface ApiCodeExample {
  curl: string;
  python?: string;
  typescript?: string;
  go?: string;
}

export interface ApiResponseExample {
  status: number;
  label: string;
  contentType: "application/json" | "text/event-stream";
  body: string;
}

export interface SseMockFrame {
  id: string;
  event: string;
  data: Record<string, unknown>;
  delayMs?: number;
}

export interface ApiScenario {
  id: string;
  label: string;
  description?: string;
  requestBodyJson?: string;
  code: ApiCodeExample;
  response: ApiResponseExample;
  sseFrames?: SseMockFrame[];
}

export interface ApiEndpointDoc {
  kind: "endpoint";
  id: string;
  protocol: ApiProtocolId;
  groupId: string;
  groupTitle: string;
  title: string;
  actionName: string;
  method: HttpMethod;
  path: string;
  fullPath: string;
  summary: string;
  description: string;
  isStreaming?: boolean;
  isMultipart?: boolean;
  badge?: string;
  notes?: Array<{
    tone: "info" | "warning" | "tip";
    title: string;
    content: string;
  }>;
  headers: ApiParamField[];
  pathParams?: ApiParamField[];
  queryParams?: ApiParamField[];
  requestBody?: ApiParamField[];
  requestBodyExample?: string;
  responseFields: ApiParamField[];
  errorCodes: Array<{
    httpStatus: number;
    code: string;
    scenario: string;
  }>;
  codeExamples: ApiCodeExample;
  responseExamples: ApiResponseExample[];
  scenarios?: ApiScenario[];
  sseMockFrames?: SseMockFrame[];
}

export interface GuideFlowStep {
  step: string;
  title: string;
  description: string;
  action?: {
    label: string;
    href?: string;
    external?: boolean;
    docId?: string;
  };
}

export interface GuideEndpointSummary {
  formula: string;
  copyValue: string;
  items: Array<{
    label: string;
    value: string;
    note: string;
  }>;
}

export interface GuideSection {
  id: string;
  title: string;
  paragraphs?: string[];
  callout?: {
    tone: "info" | "warning" | "tip";
    title: string;
    content: string;
  };
  bullets?: Array<{
    title: string;
    detail: string;
  }>;
  flowSteps?: GuideFlowStep[];
  endpointSummary?: GuideEndpointSummary;
  table?: {
    headers: string[];
    rows: string[][];
    searchable?: boolean;
    filterColumnIndex?: number;
  };
  codeBlocks?: Array<{
    label: string;
    language: "bash" | "python" | "typescript" | "json" | "text";
    code: string;
  }>;
}

export interface ApiGuideDoc {
  kind: "guide";
  id: string;
  protocol: ApiProtocolId;
  groupId: string;
  groupTitle: string;
  title: string;
  summary: string;
  badge?: string;
  sections: GuideSection[];
}

export type ApiDocItem = ApiEndpointDoc | ApiGuideDoc;

export interface ApiNavGroup {
  id: string;
  title: string;
  badge?: string;
  items: Array<{
    id: string;
    title: string;
    kind: "guide" | "endpoint";
    method?: HttpMethod;
    isStreaming?: boolean;
    shortLabel?: string;
  }>;
}

export interface ApiProtocolBundle {
  id: ApiProtocolId;
  label: string;
  shortLabel: string;
  version: string;
  baseUrlPlaceholder: string;
  pathPrefix: string;
  groups: ApiNavGroup[];
  items: Record<string, ApiDocItem>;
  orderedIds: string[];
}
