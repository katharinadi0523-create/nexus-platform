import { isInternalHost, isWriteOperation, type ApiDoc, type ApiOperation } from "@/lib/agentos/api-doc";
import type { PermissionAction } from "@/lib/agentos/permission-rules";

export type CapabilityOutput = "skill" | "connector";
/** 谁会用这些接口 */
export type CapabilityAudience = "claw" | "all";

export const OUTPUT_LABEL: Record<CapabilityOutput, string> = { skill: "技能", connector: "连接器" };

/** 做成技能还是连接器。命中任何一条就用连接器，都没命中用技能。 */
export function recommendOutput(doc: ApiDoc, operations: ApiOperation[], audience: CapabilityAudience): { output: CapabilityOutput; reasons: string[] } {
  const writes = operations.filter(isWriteOperation).length;
  const reasons = [
    isInternalHost(doc.host) ? `${doc.host} 在内网，Claw 的沙箱访问不到，要由平台代为调用` : "",
    audience === "all" ? "工作流和纳管的智能体也要用，它们统一从连接器调用" : "",
    writes ? `有 ${writes} 个接口会改数据，做成连接器可以逐个设置要不要先问` : "",
  ].filter(Boolean);
  if (reasons.length) return { output: "connector", reasons };
  return { output: "skill", reasons: ["接口在公网，只给 Claw 用，也不改数据，做成技能就够了"] };
}

export interface CapabilityFile {
  path: string;
  content: string;
}

/** 逗号前的半句，用在列举里 */
export const shortSummary = (operation: ApiOperation) => operation.summary.split("，")[0];

const requiredNames = (operation: ApiOperation) => operation.params.filter((param) => param.required).map((param) => param.name);

export function skillDescription(doc: ApiDoc, operations: ApiOperation[]) {
  return `${operations.map(shortSummary).join("、")}。${doc.whenToUse ?? "用户需要这些信息或操作时使用。"}`;
}

function skillMarkdown(doc: ApiDoc, operations: ApiOperation[], name: string) {
  const first = operations[0];
  const example = first.params.filter((param) => param.required || param.example).slice(0, 2);
  return `---
name: ${name}
description: ${skillDescription(doc, operations)}
---

# ${doc.title}

${
  doc.auth
    ? `## 需要的凭证

从环境变量 \`${doc.auth.envKey}\` 读取密钥。没有这个变量时，请用户到“安全策略”的凭证里选一份，不要让用户把密钥发到对话里，也不要把密钥写进文件或回复。

`
    : ""
}## 能做什么

| 操作 | 作用 | 必填参数 |
| --- | --- | --- |
${operations.map((item) => `| \`${item.id}\` | ${item.summary} | ${requiredNames(item).join("、") || "无"} |`).join("\n")}

每个参数的含义见 \`references/api.md\`。

## 怎么调用

\`\`\`bash
python scripts/call_api.py ${first.id}${example.map((param) => ` --${param.name} ${param.example ?? "值"}`).join("")}
\`\`\`

## 出错时

- 401 或 403：密钥不对或没有权限，告诉用户去检查凭证，不要反复重试。
- 429：调用太频繁，等 30 秒再试一次。
- 只访问 \`${doc.host}\`，不要换成别的地址。
`;
}

function skillScript(doc: ApiDoc, operations: ApiOperation[]) {
  const table = operations
    .map((item) => `    "${item.id}": {"method": "${item.method}", "path": "${item.path}", "required": ${JSON.stringify(requiredNames(item))}},`)
    .join("\n");
  const auth = doc.auth;
  return `"""调用 ${doc.title}。用法：python scripts/call_api.py <操作> --参数名 值"""
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

BASE_URL = "${doc.baseUrl}"
OPERATIONS = {
${table}
}


def main():
    name, pairs = sys.argv[1], sys.argv[2:]
    operation = OPERATIONS[name]
    params = {key.removeprefix("--"): value for key, value in zip(pairs[::2], pairs[1::2])}
    missing = [key for key in operation["required"] if key not in params]
    if missing:
        sys.exit("缺少参数：" + "、".join(missing))

    path = operation["path"]
    for key in list(params):
        if "{" + key + "}" in path:
            path = path.replace("{" + key + "}", urllib.parse.quote(params.pop(key), safe=""))

    headers = {"Accept": "application/json"}
    query, body = {}, None
    if operation["method"] in ("GET", "DELETE"):
        query.update(params)
    else:
        headers["Content-Type"] = "application/json"
        body = json.dumps(params).encode()
${
  auth
    ? `
    key = os.environ.get("${auth.envKey}")
    if not key:
        sys.exit("没有找到 ${auth.envKey}，请先在“安全策略”里选一份凭证")
    ${auth.in === "query" ? `query["${auth.name}"] = key` : `headers["${auth.name}"] = ${auth.name === "Authorization" ? '"Bearer " + key' : "key"}`}
`
    : ""
}
    url = BASE_URL + path + ("?" + urllib.parse.urlencode(query) if query else "")
    request = urllib.request.Request(url, data=body, headers=headers, method=operation["method"])
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            print(response.read().decode())
    except urllib.error.HTTPError as error:
        # 只输出状态码，不输出带密钥的地址
        sys.exit(f"接口返回 {error.code}")


main()
`;
}

function skillReference(doc: ApiDoc, operations: ApiOperation[]) {
  return `# ${doc.title}说明

地址：\`${doc.baseUrl}\`

${operations
  .map(
    (item) => `## ${item.id}

${item.summary}。\`${item.method} ${item.path}\`

${
  item.params.length
    ? `| 参数 | 必填 | 说明 |\n| --- | --- | --- |\n${item.params.map((param) => `| ${param.name} | ${param.required ? "是" : "否"} | ${param.description} |`).join("\n")}`
    : "不需要参数。"
}`
  )
  .join("\n\n")}
`;
}

export function buildSkillFiles(doc: ApiDoc, operations: ApiOperation[], name: string): CapabilityFile[] {
  return [
    { path: "SKILL.md", content: skillMarkdown(doc, operations, name) },
    { path: "scripts/call_api.py", content: skillScript(doc, operations) },
    { path: "references/api.md", content: skillReference(doc, operations) },
  ];
}

export interface ConnectorTool {
  name: string;
  description: string;
  method: string;
  path: string;
  params: string[];
  approval: PermissionAction;
}

/** 只查询的直接调用，会改数据的先问。 */
export function buildConnectorTools(operations: ApiOperation[]): ConnectorTool[] {
  return operations.map((item) => ({
    name: item.id,
    description: item.summary,
    method: item.method,
    path: item.path,
    params: item.params.map((param) => (param.required ? `${param.name}（必填）` : param.name)),
    approval: isWriteOperation(item) ? "ask" : "allow",
  }));
}
