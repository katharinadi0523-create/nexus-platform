import { ALL_DOC_ITEMS, SITE_TABS, serializeDocToMarkdown } from "./index";
import { EXAMPLE_HOST } from "./example-values";

/** 给外部开发者的编码 Agent 用的纯 Markdown 导出：全文、索引、每页 .md，都从门户同一份数据生成 */

export const LLMS_BASE = "/api-docs";
export const LLMS_FULL_PATH = `${LLMS_BASE}/llms-full.txt`;
export const LLMS_INDEX_PATH = `${LLMS_BASE}/llms.txt`;
export const docMarkdownPath = (id: string) => `${LLMS_BASE}/${id}.md`;

const SITE_TITLE = "Agent Foundry 开发者资源";

const PREAMBLE = [
  "> 中国电子云 Agent Foundry 平台对外 API 文档，当前覆盖 Claw 原生接口与 Claw · OpenAI 兼容接口。",
  "",
  "使用说明（给编码 Agent）：",
  `- 示例中的服务地址 \`${EXAMPLE_HOST}\` 是占位域名，接入时替换为平台实际给出的调用地址。`,
  "- 示例中的 `YOUR_API_KEY` 替换为开发者在平台「API Key 管理」中创建的 Key；不要把 Key 写进代码仓库。",
  "- 推荐阅读顺序：快速开始 → 接入须知 → Claw 接入指南 → 场景示例 → 按需查 API 参考。",
];

function orderedDocIds(): string[] {
  return SITE_TABS.docs.orderedIds.filter((id) => ALL_DOC_ITEMS[id]);
}

export function buildLlmsIndex(origin: string): string {
  const lines = [`# ${SITE_TITLE}`, "", ...PREAMBLE, "", `完整内容（单文件）：${origin}${LLMS_FULL_PATH}`, ""];
  let apiZoneStarted = false;
  for (const section of SITE_TABS.docs.sections) {
    if (section.zone === "api" && !apiZoneStarted) {
      apiZoneStarted = true;
    }
    const heading = section.zone === "api" ? `API 参考 · ${section.title}` : section.title;
    lines.push(`## ${heading}`, "");
    for (const group of section.groups) {
      for (const item of group.items) {
        const doc = ALL_DOC_ITEMS[item.id];
        if (!doc) continue;
        const prefix = group.title ? `${group.title} / ` : "";
        lines.push(`- [${prefix}${doc.title}](${origin}${docMarkdownPath(doc.id)}): ${doc.summary}`);
      }
    }
    lines.push("");
  }
  return lines.join("\n").trim() + "\n";
}

export function buildLlmsFull(origin: string): string {
  const parts = [`# ${SITE_TITLE}（完整版）`, "", ...PREAMBLE, ""];
  for (const id of orderedDocIds()) {
    parts.push("---", "", `<!-- source: ${origin}${docMarkdownPath(id)} -->`, "", serializeDocToMarkdown(ALL_DOC_ITEMS[id]), "");
  }
  return parts.join("\n").trim() + "\n";
}

export function buildDocMarkdown(id: string): string | null {
  const doc = ALL_DOC_ITEMS[id];
  return doc ? serializeDocToMarkdown(doc) + "\n" : null;
}

export const ALL_MARKDOWN_IDS = () => orderedDocIds();
