import { CLAW_ENDPOINT_GROUPS, CLAW_ENDPOINTS } from "./claw-v1-data";
import {
  CLAW_EVENT_GUIDES,
  CLAW_GUIDES,
  CLAW_SCENARIOS,
  CLAW_ERROR_GUIDES,
  START_GUIDES,
} from "./claw-guides";
import { OPENAI_ENDPOINTS, OPENAI_GROUPS, OPENAI_GUIDES } from "./openai-compat-data";
import type {
  ApiDocItem,
  ApiGuideDoc,
  ApiNavGroup,
  ApiCodeExample,
  ApiParamField,
  ApiResponseExample,
  SiteTab,
  SiteTabId,
} from "./types";

/** OpenAI 兼容接口是否一期上线；为 false 时导航与指南中都不出现 */
export const SHOW_OPENAI_COMPAT = true;

export const DOCS_VERSION = "v1";

/** 左导底部展示的 AF 平台版本号（占位，待确认当前发布版本） */
export const AF_VERSION = "V1.0";

const guideGroup = (id: string, title: string, guides: ApiGuideDoc[]): ApiNavGroup => ({
  id,
  title,
  items: guides.map((g) => ({ id: g.id, title: g.title, kind: "guide" as const })),
});

const openaiSdkGuide = OPENAI_GUIDES.filter((g) => g.groupId === "claw-guides");

/** 统一左导：分界线以上是文档（公共在前、模块在后），以下是纯接口 */
const DOCS_TAB: Omit<SiteTab, "orderedIds"> = {
  id: "docs",
  label: "文档",
  sections: [
    { id: "start", title: "开始使用", groups: [guideGroup("start", "", START_GUIDES)] },
    {
      id: "claw",
      title: "Claw",
      isModule: true,
      groups: [
        guideGroup("claw-guides", "", [...CLAW_GUIDES, ...(SHOW_OPENAI_COMPAT ? openaiSdkGuide : [])]),
        guideGroup("claw-scenarios", "场景示例", CLAW_SCENARIOS),
      ],
    },
    {
      id: "claw-api",
      title: "Claw",
      isModule: true,
      zone: "api",
      groups: [
        ...CLAW_ENDPOINT_GROUPS,
        guideGroup("claw-ref", "事件与错误码", [...CLAW_EVENT_GUIDES, ...CLAW_ERROR_GUIDES]),
      ],
    },
    ...(SHOW_OPENAI_COMPAT
      ? [{ id: "claw-openai", title: "Claw · OpenAI 兼容接口", isModule: true, zone: "api" as const, groups: OPENAI_GROUPS }]
      : []),
  ],
};

function withOrder(tab: Omit<SiteTab, "orderedIds">): SiteTab {
  return {
    ...tab,
    orderedIds: tab.sections.flatMap((s) => s.groups.flatMap((g) => g.items.map((i) => i.id))),
  };
}

export const SITE_TABS: Record<SiteTabId, SiteTab> = {
  docs: withOrder(DOCS_TAB),
};

/** 顶导只在有多个栏目时显示 */
export const SHOW_TOP_NAV = Object.keys(SITE_TABS).length > 1;

export const ALL_DOC_ITEMS: Record<string, ApiDocItem> = {};
for (const item of [
  ...START_GUIDES,
  ...CLAW_GUIDES,
  ...CLAW_SCENARIOS,
  ...CLAW_ERROR_GUIDES,
  ...CLAW_EVENT_GUIDES,
  ...CLAW_ENDPOINTS,
  ...OPENAI_GUIDES,
  ...OPENAI_ENDPOINTS,
]) {
  ALL_DOC_ITEMS[item.id] = item;
}

export const DEFAULT_DOC_ID = "quickstart";

/** 找到某篇文档所在的顶导、大区与分组（用于面包屑与默认展开） */
export function locateDoc(docId: string) {
  for (const tab of Object.values(SITE_TABS)) {
    for (const section of tab.sections) {
      for (const group of section.groups) {
        if (group.items.some((i) => i.id === docId)) {
          return { tab, section, group };
        }
      }
    }
  }
  return null;
}

function renderParamsMarkdown(fields: ApiParamField[], prefix = ""): string[] {
  const lines: string[] = [];
  for (const field of fields) {
    const fullName = prefix ? `${prefix}.${field.name}` : field.name;
    const reqLabel =
      field.required === "required"
        ? "必填"
        : field.required === "conditional"
          ? "条件必填"
          : "可选";
    const meta = [field.type, reqLabel, field.defaultValue ? `默认: ${field.defaultValue}` : "", field.constraints || "", field.enumValues?.length ? `可选值: ${field.enumValues.join(" / ")}` : ""]
      .filter(Boolean)
      .join(" · ");
    lines.push(`- \`${fullName}\` (${meta}): ${field.description}`);
    if (field.children?.length) {
      lines.push(...renderParamsMarkdown(field.children, fullName));
    }
  }
  return lines;
}

function mdCell(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\n/g, " ");
}

const LANG_LABEL: Record<string, string> = { curl: "bash", python: "python", typescript: "typescript", go: "go" };

function renderCodeExamples(code: ApiCodeExample): string[] {
  const out: string[] = [];
  for (const [lang, body] of Object.entries(code)) {
    if (!body) continue;
    out.push(`\`\`\`${LANG_LABEL[lang] ?? lang}`, body, "```", "");
  }
  return out;
}

function fence(res: ApiResponseExample): string {
  const lang = res.contentType === "text/event-stream" ? "text" : "json";
  return `\`\`\`${lang}\n${res.body}\n\`\`\``;
}

export function serializeDocToMarkdown(doc: ApiDocItem): string {
  if (doc.kind === "guide") {
    const parts: string[] = [`# ${doc.title}`, "", doc.summary, ""];
    for (const section of doc.sections) {
      parts.push(`${section.level === 3 ? "###" : "##"} ${section.title}`, "");
      if (section.paragraphs) {
        parts.push(...section.paragraphs, "");
      }
      if (section.callout) {
        parts.push(`> **${section.callout.title}**: ${section.callout.content}`, "");
      }
      if (section.bullets) {
        for (const bullet of section.bullets) {
          parts.push(`- **${bullet.title}**: ${bullet.detail}`);
        }
        parts.push("");
      }
      if (section.flowSteps) {
        for (const item of section.flowSteps) {
          parts.push(`${item.step}. **${item.title}**：${item.description}`);
        }
        parts.push("");
      }
      if (section.endpointSummary) {
        parts.push(`\`${section.endpointSummary.formula}\``, "");
        for (const item of section.endpointSummary.items) {
          parts.push(`- **${item.label}**：\`${item.value}\`（${item.note}）`);
        }
        parts.push("");
      }
      if (section.table) {
        parts.push(`| ${section.table.headers.join(" | ")} |`);
        parts.push(`| ${section.table.headers.map(() => "---").join(" | ")} |`);
        for (const row of section.table.rows) {
          parts.push(`| ${row.map(mdCell).join(" | ")} |`);
        }
        parts.push("");
      }
      if (section.codeBlocks) {
        for (const block of section.codeBlocks) {
          parts.push(`**${block.label}**`, "", `\`\`\`${block.language}`, block.code, "```", "");
        }
      }
      if (section.afterCode) {
        parts.push(...section.afterCode, "");
      }
    }
    if (doc.nextSteps?.length) {
      parts.push("## 下一步", "");
      for (const step of doc.nextSteps) {
        parts.push(`- ${step.title}：${step.description}`);
      }
    }
    return parts.join("\n").trim();
  }

  const lines: string[] = [
    `# ${doc.title} (\`${doc.actionName}\`)`,
    "",
    `**${doc.method}** \`${doc.fullPath}\``,
    "",
    doc.description,
    "",
    "## 请求头 (Headers)",
    "",
    ...renderParamsMarkdown(doc.headers),
    "",
  ];

  if (doc.notes?.length) {
    lines.push("## 说明", "");
    for (const note of doc.notes) lines.push(`- **${note.title}**：${note.content}`);
    lines.push("");
  }

  if (doc.pathParams?.length) {
    lines.push("## 路径参数 (Path Parameters)", "", ...renderParamsMarkdown(doc.pathParams), "");
  }
  if (doc.queryParams?.length) {
    lines.push("## 查询参数 (Query Parameters)", "", ...renderParamsMarkdown(doc.queryParams), "");
  }
  if (doc.requestBody?.length) {
    lines.push("## 请求体 (Request Body)", "", ...renderParamsMarkdown(doc.requestBody), "");
  }
  lines.push("## 响应字段 (Response)", "", ...renderParamsMarkdown(doc.responseFields), "");

  if (doc.errorCodes.length) {
    lines.push("## 常见错误码", "", "| HTTP | code | 触发场景 |", "| --- | --- | --- |");
    for (const err of doc.errorCodes) {
      lines.push(`| ${err.httpStatus} | \`${err.code}\` | ${err.scenario} |`);
    }
    lines.push("");
  }

  if (doc.scenarios?.length) {
    lines.push("## 示例", "");
    for (const sc of doc.scenarios) {
      lines.push(`### ${sc.label}`, "");
      if (sc.description) lines.push(sc.description, "");
      lines.push(...renderCodeExamples(sc.code), `**响应（${sc.response.label}）**`, "", fence(sc.response), "");
    }
  } else {
    lines.push("## 示例", "", ...renderCodeExamples(doc.codeExamples));
    for (const res of doc.responseExamples.filter((r) => r.status < 400)) {
      lines.push(`**响应（${res.label}）**`, "", fence(res), "");
    }
  }

  return lines.join("\n").trim();
}
