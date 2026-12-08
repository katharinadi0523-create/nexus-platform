import { CLAW_V1_BUNDLE } from "./claw-v1-data";
import { OPENAI_COMPAT_BUNDLE } from "./openai-compat-data";
import type { ApiDocItem, ApiParamField, ApiProtocolBundle, ApiProtocolId } from "./types";

export const API_PROTOCOL_BUNDLES: Record<ApiProtocolId, ApiProtocolBundle> = {
  "claw-v1": CLAW_V1_BUNDLE,
  "openai-compat": OPENAI_COMPAT_BUNDLE,
};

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
    const meta = [field.type, reqLabel, field.defaultValue ? `默认: ${field.defaultValue}` : "", field.constraints || ""]
      .filter(Boolean)
      .join(" · ");
    lines.push(`- \`${fullName}\` (${meta}): ${field.description}`);
    if (field.children?.length) {
      lines.push(...renderParamsMarkdown(field.children, fullName));
    }
  }
  return lines;
}

export function serializeDocToMarkdown(doc: ApiDocItem): string {
  if (doc.kind === "guide") {
    const parts: string[] = [`# ${doc.title}`, "", doc.summary, ""];
    for (const section of doc.sections) {
      parts.push(`## ${section.title}`, "");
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
          parts.push(`| ${row.join(" | ")} |`);
        }
        parts.push("");
      }
      if (section.codeBlocks) {
        for (const block of section.codeBlocks) {
          parts.push(`**${block.label}**`, "", `\`\`\`${block.language}`, block.code, "```", "");
        }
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

  lines.push("## cURL 示例", "", "```bash", doc.codeExamples.curl, "```", "");
  if (doc.responseExamples[0]) {
    lines.push(
      `## 响应示例 (${doc.responseExamples[0].label})`,
      "",
      "```json",
      doc.responseExamples[0].body,
      "```"
    );
  }

  return lines.join("\n").trim();
}
