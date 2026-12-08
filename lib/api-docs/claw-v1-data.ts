import type { ApiDocItem, ApiEndpointDoc, ApiGuideDoc, ApiNavGroup, ApiParamField, ApiProtocolBundle } from "./types";

const BASE_PREFIX = "/appforge/openapi/agentickit/v1";
const BASE_HOST = "http://agentfoundry.api.example";

const COMMON_JSON_HEADERS: ApiParamField[] = [
  {
    name: "Authorization",
    type: "string",
    required: "required",
    description: "Bearer 鉴权令牌，格式为 Bearer <API_KEY>，由平台 API Key 管理页签发。",
    example: "Bearer ak_live_9f8e7d6c5b4a...",
  },
  {
    name: "Content-Type",
    type: "string",
    required: "required",
    description: "请求体格式，固定为 application/json。",
    defaultValue: "application/json",
  },
  {
    name: "X-Request-ID",
    type: "string",
    required: "optional",
    description: "调用方传入的请求链路 ID，用于全链路日志追踪与问题排查，服务端将在响应头原样回传。",
    constraints: "≤ 128 字符",
    example: "req_20261208_0001",
  },
  {
    name: "X-End-User-ID",
    type: "string",
    required: "optional",
    description: "外部终端用户标识，用于在同一项目 API Key 下隔离会话、记忆与工作空间；若请求体同时传 endUserID，则请求体优先级更高。",
    constraints: "≤ 128 字符",
    example: "ext_user_1001",
  },
];

const COMMON_MULTIPART_HEADERS: ApiParamField[] = [
  COMMON_JSON_HEADERS[0],
  {
    name: "Content-Type",
    type: "string",
    required: "required",
    description: "文件上传请求固定使用 multipart/form-data。",
    defaultValue: "multipart/form-data",
  },
  COMMON_JSON_HEADERS[2],
  COMMON_JSON_HEADERS[3],
];

function makeErrorSample(status: number, label: string, code: string, message: string) {
  return {
    status,
    label,
    contentType: "application/json" as const,
    body: JSON.stringify(
      {
        code,
        message,
        requestID: "req_01j8x9k2m4n6p7q8",
      },
      null,
      2
    ),
  };
}

function makeCode(action: string, payloadObj: Record<string, unknown>, extraComments?: string) {
  const jsonBody = JSON.stringify(payloadObj, null, 2);
  const fullUrl = `${BASE_HOST}${BASE_PREFIX}/${action}`;
  const commentLine = extraComments ? `# ${extraComments}\n` : "";

  return {
    curl: `${commentLine}curl --request POST \\
  --url "${fullUrl}" \\
  --header "Authorization: Bearer $CLAW_API_KEY" \\
  --header "Content-Type: application/json" \\
  --data '${jsonBody}'`,
    python: `import os
import requests

url = "${fullUrl}"
headers = {
    "Authorization": f"Bearer {os.environ['CLAW_API_KEY']}",
    "Content-Type": "application/json",
}
payload = ${jsonBody.replace(/\btrue\b/g, "True").replace(/\bfalse\b/g, "False").replace(/\bnull\b/g, "None")}

response = requests.post(url, headers=headers, json=payload, timeout=60)
response.raise_for_status()
print(response.json())`,
    typescript: `const response = await fetch("${fullUrl}", {
  method: "POST",
  headers: {
    "Authorization": \`Bearer \${process.env.CLAW_API_KEY}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify(${jsonBody}),
});

if (!response.ok) {
  throw new Error(\`HTTP \${response.status}: \${await response.text()}\`);
}

const data = await response.json();
console.log(data);`,
    go: `package main

import (
	"bytes"
	"fmt"
	"io"
	"net/http"
	"os"
)

func main() {
	body := []byte(\`${jsonBody}\`)
	req, _ := http.NewRequest("POST", "${fullUrl}", bytes.NewBuffer(body))
	req.Header.Set("Authorization", "Bearer "+os.Getenv("CLAW_API_KEY"))
	req.Header.Set("Content-Type", "application/json")

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		panic(err)
	}
	defer resp.Body.Close()

	out, _ := io.ReadAll(resp.Body)
	fmt.Println(string(out))
}`,
  };
}

const guides: ApiGuideDoc[] = [
  {
    kind: "guide",
    id: "quickstart",
    protocol: "claw-v1",
    groupId: "guide",
    groupTitle: "接入指南",
    title: "快速开始",
    summary: "面向业务系统与第三方开发者，通过 API Key 快速完成已发布 Claw 智能体的发现、附件上传、流式对话与产物下载。",
    badge: "Claw API v1",
    sections: [
      {
        id: "overview",
        title: "概述",
        paragraphs: [
          "什么是 Claw API：Claw API 以标准 HTTP 与 Server-Sent Events（SSE）方式对外暴露已发布 Claw 智能体的运行时能力，涵盖智能体发现、同步/流式对话、异步执行、追问澄清、会话历史管理以及文件产物读写。调用方按接口契约发起请求，适合系统集成、工作台嵌入、自动化脚本与跨语言接入。",
          "接口统一采用 POST /v1/{Action} 风格（附件上传接口支持 multipart/form-data），请求与响应均采用 JSON 格式与 UTC RFC3339 时间规范。",
        ],
        bullets: [
          {
            title: "适用对象",
            detail: "需要接入智能体对话与工具执行能力的业务系统、工作台插件、中间件与自动化脚本集成开发者。",
          },
          {
            title: "稳定契约与异步编排",
            detail: "提供明确的请求/响应字段校验、24 小时幂等去重以及长耗时任务的断线续传支持。",
          },
          {
            title: "与 OpenAI 兼容层的关系",
            detail: "原生 API 与 OpenAI Responses 兼容层共用同一套智能体运行时与 API Key 鉴权体系。业务深度集成优先选择 Claw 原生 API；已有 OpenAI SDK 代码零改造迁移优先切换顶部「OpenAI 兼容 (Responses)」。",
          },
        ],
      },
      {
        id: "call-flow",
        title: "开发者调用 · 调用流程",
        paragraphs: ["先完成智能体发布与密钥凭证配置，再按目录选择接口并发起调用。"],
        flowSteps: [
          {
            step: "1",
            title: "发布 Claw 智能体",
            description: "在应用开发工作台创建并发布 Claw 智能体，确认其处于已发布状态并记录 agentID。",
            action: { label: "前往 Claw 管理", href: "/claw-hub-next", external: true },
          },
          {
            step: "2",
            title: "配置 API Key",
            description: "在控制台创建项目 API Key 凭证，由业务后端服务端安全保管并授权访问对应工作空间。",
            action: { label: "前往 API Key 管理", href: "/api-key", external: true },
          },
          {
            step: "3",
            title: "选择接口与调试",
            description: "在左侧「Claw」目录选择对话、运行、会话或文件接口，查看参数结构并直接在右侧在线调试。",
            action: { label: "查看对话接口 (ChatAgent)", docId: "ChatAgent" },
          },
          {
            step: "4",
            title: "携带凭证调用",
            description: "按下方服务网关地址拼接接口路径，在 Authorization: Bearer 请求头中携带 API Key，并按需传入 X-End-User-ID 区分终端用户。",
            action: { label: "查看公共请求头", docId: "common-headers" },
          },
        ],
      },
      {
        id: "auth-guide",
        title: "鉴权说明",
        bullets: [
          {
            title: "授权方式与鉴权头",
            detail: "授权方式：API Key。请在请求头携带 Authorization: Bearer {API_KEY}，凭证由服务端安全保存。",
          },
          {
            title: "工作空间与权限范围",
            detail: "每个 API Key 绑定所属工作空间，仅可查询和调用该空间下已发布的 Claw 智能体。",
          },
          {
            title: "多终端用户隔离",
            detail: "业务系统服务多个终端用户时，传入 endUserID（或 X-End-User-ID）即可隔离各用户的会话、记忆与工作空间。",
          },
        ],
      },
      {
        id: "service-endpoint",
        title: "调用地址",
        endpointSummary: {
          formula: "POST http://agentfoundry.api.example/appforge/openapi/agentickit/v1/{Action}",
          copyValue: "http://agentfoundry.api.example/appforge/openapi/agentickit/v1/",
          items: [
            {
              label: "服务调用地址",
              value: "http://agentfoundry.api.example/appforge/openapi/agentickit/v1/{Action}",
              note: "替换 {Action} 为具体接口名称；如部署在独立命名空间，在路径前拼接 /{namespace}",
            },
          ],
        },
      },
      {
        id: "scenario-guide",
        title: "场景实战指南：接入「财报风险分析助手」",
        paragraphs: [
          "以常见企业应用集成场景为例：用户在你的业务系统中上传一份季度财报 PDF，系统后台调用 Claw API 让已发布的「财报风险分析助手」完成解析与分析，途中如遇分析口径追问则响应澄清，最终获取生成好的 PDF 风险报告并提供给用户下载。",
        ],
        callout: {
          tone: "tip",
          title: "生产接入建议",
          content:
            "同一业务对话轮次请复用响应返回的 sessionID；发起对话请求建议传入唯一 requestID（支持 24 小时幂等去重）；若网络抖动导致 SSE 断流，可用最后收到的事件 id 调用 StreamAgentRun 从断点继续接收。",
        },
        codeBlocks: [
          {
            label: "Step 1 · 查询已发布智能体，获取 agentID (ListAgents)",
            language: "bash",
            code: `curl -X POST "${BASE_HOST}${BASE_PREFIX}/ListAgents" \\
  -H "Authorization: Bearer $CLAW_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{ "pageNo": 1, "pageSize": 20 }'`,
          },
          {
            label: "Step 2 · 上传财报 PDF，获取 fileID (UploadAgentFile)",
            language: "bash",
            code: `curl -X POST "${BASE_HOST}${BASE_PREFIX}/UploadAgentFile" \\
  -H "Authorization: Bearer $CLAW_API_KEY" \\
  -F "agentID=agent_01abc" \\
  -F "endUserID=ext_user_1001" \\
  -F "file=@./2026-Q3-report.pdf"`,
          },
          {
            label: "Step 3 · 发起流式分析对话，接收进度与产物事件 (ChatAgent · stream=true)",
            language: "bash",
            code: `curl -N -X POST "${BASE_HOST}${BASE_PREFIX}/ChatAgent" \\
  -H "Authorization: Bearer $CLAW_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "agentID": "agent_01abc",
    "endUserID": "ext_user_1001",
    "requestID": "req_20261208_0001",
    "stream": true,
    "input": { "type": "UserText", "text": "请分析这份财报的核心风险点并生成 PDF 报告" },
    "attachments": [{ "type": "file", "fileID": "file_01def" }],
    "options": { "includeToolEvents": true }
  }'`,
          },
          {
            label: "Step 4 · 响应智能体追问，恢复执行 (ChatAgent · ClarificationAnswer)",
            language: "bash",
            code: `# 若上一步返回 ClarificationRequired 事件，收集用户选择后携带原 sessionID 与 runID 继续执行
curl -N -X POST "${BASE_HOST}${BASE_PREFIX}/ChatAgent" \\
  -H "Authorization: Bearer $CLAW_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "agentID": "agent_01abc",
    "sessionID": "session_01xyz",
    "endUserID": "ext_user_1001",
    "stream": true,
    "input": {
      "type": "ClarificationAnswer",
      "runID": "agent_run_01uvw",
      "answers": { "focus_metric": ["现金流健康度", "应收账款周转"] }
    }
  }'`,
          },
          {
            label: "Step 5 · 换取生成报告下载链接 (GetAgentFileDownloadURL)",
            language: "bash",
            code: `curl -X POST "${BASE_HOST}${BASE_PREFIX}/GetAgentFileDownloadURL" \\
  -H "Authorization: Bearer $CLAW_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "sessionID": "session_01xyz",
    "fileID": "artifact_01pqr",
    "endUserID": "ext_user_1001"
  }'`,
          },
        ],
      },
    ],
  },
  {
    kind: "guide",
    id: "common-headers",
    protocol: "claw-v1",
    groupId: "guide",
    groupTitle: "接入指南",
    title: "公共请求头",
    summary: "说明所有接口通用的 HTTP 鉴权请求头规范，以及多个终端用户复用同一个项目 API Key 时的隔离方式。",
    sections: [
      {
        id: "headers",
        title: "公共请求头规范",
        paragraphs: [
          "所有接口均通过平台网关统一完成 API Key 校验与所属工作空间绑定。请求时请按照下表携带标准 HTTP 请求头。",
        ],
        table: {
          headers: ["Header", "必填", "说明"],
          rows: [
            ["Authorization", "是", "Bearer <API_KEY>，请在控制台「API Key 管理」创建并妥善保管。"],
            ["Content-Type", "是", "application/json（UploadAgentFile 接口为 multipart/form-data）。"],
            ["X-Request-ID", "否", "请求链路 ID，用于日志追踪与排查；服务端将在响应头原样回传。"],
            ["X-End-User-ID", "否", "外部终端用户标识（≤128 字符），请求体中的 endUserID 优先级更高。"],
          ],
        },
      },
      {
        id: "end-user-isolation",
        title: "终端用户隔离说明（endUserID）",
        paragraphs: [
          "当业务系统使用同一个项目 API Key 服务多个外部用户时，强烈建议传入 endUserID（或请求头 X-End-User-ID）。平台会自动按终端用户隔离对话资源，确保不同用户之间数据互相不可见。",
        ],
        bullets: [
          {
            title: "资源访问授权",
            detail: "校验当前 API Key 所属工作空间是否有权调用目标 agentID，且智能体必须处于已发布（Published）状态。",
          },
          {
            title: "用户级上下文隔离",
            detail: "未传 endUserID 时共享 API Key 默认上下文；传入 endUserID 后，会话列表、消息历史、长期记忆与沙箱工作空间均严格按用户独立隔离。",
          },
        ],
        callout: {
          tone: "warning",
          title: "安全边界提醒",
          content:
            "同一 sessionID、runID 与 fileID 必须由同一项目凭证及同一 endUserID 创建并访问，跨权限或跨终端用户访问将返回 403 Forbidden 或 404 NotFound。",
        },
      },
    ],
  },
  {
    kind: "guide",
    id: "response-format",
    protocol: "claw-v1",
    groupId: "guide",
    groupTitle: "接入指南",
    title: "统一响应格式",
    summary: "说明平台非流式 JSON 成功响应、Server-Sent Events（SSE）流式事件帧格式，以及异常响应结构。",
    sections: [
      {
        id: "json-response",
        title: "非流式成功响应（JSON）",
        paragraphs: [
          "非流式接口请求成功时固定返回 HTTP 200 OK，Content-Type 为 application/json；字段采用小驼峰（camelCase）命名，枚举值采用大驼峰（PascalCase），时间统一遵循 UTC RFC3339 格式。",
        ],
        codeBlocks: [
          {
            label: "200 OK 成功响应示例（以 GetAgent 为例）",
            language: "json",
            code: `{
  "agentID": "agent_01abc",
  "name": "财报风险分析助手",
  "description": "支持上传 PDF 财报并输出结构化分析报告",
  "agentType": "Single",
  "publishedAt": "2026-12-01T08:00:00Z",
  "updatedAt": "2026-12-01T08:00:00Z"
}`,
          },
        ],
      },
      {
        id: "sse-response",
        title: "流式成功响应（SSE）",
        paragraphs: [
          "当 ChatAgent（stream=true）或 StreamAgentRun 开启流式推送时，响应返回 HTTP 200 OK，Content-Type 为 text/event-stream; charset=utf-8，Cache-Control 为 no-cache。每条事件帧采用标准 id / event / data 三段式格式。",
        ],
        codeBlocks: [
          {
            label: "SSE 事件帧示例",
            language: "text",
            code: `id: session_01xyz:1733625000123-0
event: MessageDelta
data: {"event":"MessageDelta","sessionID":"session_01xyz","runID":"agent_run_01uvw","messageID":"agent_msg_01mno","sequence":14,"createdAt":"2026-12-08T02:30:05.120Z","payload":{"delta":"根据财报数据，","contentFormat":"Markdown"}}`,
          },
        ],
        table: {
          headers: ["事件名称 (event)", "下发条件", "Payload 关键字段", "说明"],
          rows: [
            ["RunStarted", "始终", "sessionID, runID, status: \"Running\"", "开流首包，表示本次任务已进入运行态"],
            ["ThinkingDelta", "includeThinking=true", "delta", "推理/思考过程的增量文本片段"],
            ["MessageDelta", "始终", "delta, contentFormat", "最终回复正文的增量片段（Markdown）"],
            ["MessageCompleted", "始终", "content, contentFormat", "当前回复段落结束时的完整正文收口"],
            ["ToolCall", "includeToolEvents=true", "toolCallID, toolName, toolGroup, status, summary", "工具或沙箱调用状态与结果摘要"],
            ["SubAgent", "includeToolEvents=true", "subAgents（名称、状态、摘要）", "多智能体场景下的子智能体委派进度"],
            ["ArtifactGenerated", "始终", "fileID, name, mimeType, size", "智能体生成产物文件通知，凭 fileID 下载"],
            ["ClarificationRequired", "始终", "runID, questions", "智能体发起追问，需通过 ClarificationAnswer 恢复"],
            ["RunCompleted", "始终", "status, usage", "运行终态或挂起收口（Completed / WaitingClarification / Stopped / Failed）"],
            ["Error", "异常时", "code, message", "流内业务或执行异常通知"],
          ],
          searchable: true,
        },
        callout: {
          tone: "info",
          title: "断线续传与向前兼容",
          content:
            "客户端解析 SSE 时建议忽略未知事件或新增字段。若连接意外中断，可使用最后收到的 id 作为 lastEventID 调用 StreamAgentRun 续传后续事件；若流式游标已过期，可改用 GetAgentRun 或 ListAgentMessages 获取完整结果。",
        },
      },
      {
        id: "error-response",
        title: "异常响应结构",
        paragraphs: [
          "当请求校验失败、鉴权不通过或业务处理异常时，接口返回对应的 HTTP 4xx / 5xx 状态码与标准错误 JSON，具体错误码枚举请参考「错误码」文档。",
        ],
        codeBlocks: [
          {
            label: "异常响应 JSON 示例",
            language: "json",
            code: `{
  "code": "AgentNotPublished",
  "message": "Agent is not published",
  "requestID": "req_01j..."
}`,
          },
        ],
      },
    ],
  },
  {
    kind: "guide",
    id: "error-codes",
    protocol: "claw-v1",
    groupId: "guide",
    groupTitle: "接入指南",
    title: "错误码",
    summary: "汇总平台对外接口的统一错误响应结构，以及全部 15 个标准 HTTP 状态码与业务错误码。",
    sections: [
      {
        id: "error-format",
        title: "统一错误响应结构",
        codeBlocks: [
          {
            label: "错误响应 JSON 示例",
            language: "json",
            code: `{
  "code": "AgentNotPublished",
  "message": "Agent is not published",
  "requestID": "req_01j..."
}`,
          },
        ],
      },
      {
        id: "error-table",
        title: "完整错误码对照表",
        table: {
          headers: ["HTTP 状态码", "业务错误码 (code)", "触发场景"],
          rows: [
            ["400", "InvalidParameter", "参数缺失、格式非法、附件超限（>20）、非法澄清参数"],
            ["401", "Unauthorized", "API Key 缺失、无效或已过期"],
            ["403", "Forbidden", "API Key 无权访问目标 agentID / sessionID / fileID"],
            ["404", "AgentNotFound", "Agent 不存在或不属于当前项目"],
            ["404", "AgentNotPublished", "Agent 尚未发布（无 Published 配置）"],
            ["404", "SessionNotFound", "Session 不存在或不属于当前 endUserID"],
            ["404", "RunNotFound", "Run 不存在或无权访问"],
            ["404", "FileNotFound", "文件/生成物不存在或已删除"],
            ["409", "SessionBusy", "当前 Session 已有运行中的 Run，需等待完成或先调用 StopAgentRun"],
            ["409", "AgentFilesystemUnavailable", "Agent 绑定存储空间暂不可用"],
            ["409", "IdempotencyConflict", "相同 requestID 但请求参数摘要不一致"],
            ["410", "StreamCursorExpired", "StreamAgentRun 传入的 lastEventID 已过期，需改用 GetAgentRun 或 ListAgentMessages"],
            ["429", "RateLimitExceeded", "触发网关或模型限流"],
            ["500", "InternalError", "服务端内部异常"],
            ["503", "ServiceUnavailable", "底层存储、沙箱或事件流依赖暂不可用"],
          ],
          searchable: true,
          filterColumnIndex: 0,
        },
      },
    ],
  },
];

const endpoints: ApiEndpointDoc[] = [
  // ================= 分组 A：Agent 发现 =================
  {
    kind: "endpoint",
    id: "ListAgents",
    protocol: "claw-v1",
    groupId: "agents",
    groupTitle: "Agent 发现",
    title: "获取已发布 Agent 列表",
    actionName: "ListAgents",
    method: "POST",
    path: "/v1/ListAgents",
    fullPath: `${BASE_PREFIX}/ListAgents`,
    summary: "分页查询当前 API Key 所属项目下已发布的单智能体与多智能体。",
    description:
      "分页查询当前 API Key 所属项目下处于已发布（Published）状态的 Agent，包含单智能体（Single）与多智能体（Multi）。草稿态、Workflow 及 Writing Agent 不会在此接口中返回。",
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      {
        name: "pageNo",
        type: "integer",
        required: "optional",
        description: "页码，从 1 开始。",
        defaultValue: "1",
        example: "1",
      },
      {
        name: "pageSize",
        type: "integer",
        required: "optional",
        description: "每页返回条数。",
        defaultValue: "20",
        constraints: "1 ~ 100",
        example: "20",
      },
      {
        name: "keyword",
        type: "string",
        required: "optional",
        description: "按 Agent 名称或描述模糊搜索。",
        constraints: "≤ 128 字符",
        example: "财报",
      },
    ],
    requestBodyExample: JSON.stringify({ pageNo: 1, pageSize: 20, keyword: "财报" }, null, 2),
    responseFields: [
      { name: "totalCount", type: "integer", required: "required", description: "符合条件的已发布 Agent 总数。" },
      {
        name: "result",
        type: "array<object>",
        required: "required",
        description: "已发布 Agent 摘要列表。",
        children: [
          { name: "agentID", type: "string", required: "required", description: "Agent 唯一标识。" },
          { name: "name", type: "string", required: "required", description: "Agent 展示名称。" },
          { name: "description", type: "string", required: "required", description: "Agent 功能描述。" },
          {
            name: "agentType",
            type: "string",
            required: "required",
            description: "智能体形态类型。",
            enumValues: ["Single", "Multi"],
          },
          { name: "publishedAt", type: "string", required: "required", description: "最近发布时间（UTC RFC3339）。" },
          { name: "updatedAt", type: "string", required: "required", description: "最近更新时间（UTC RFC3339）。" },
        ],
      },
    ],
    errorCodes: [
      { httpStatus: 400, code: "InvalidParameter", scenario: "pageSize 超出范围或 keyword 超长" },
      { httpStatus: 401, code: "Unauthorized", scenario: "API Key 缺失、无效或已过期" },
    ],
    codeExamples: makeCode("ListAgents", { pageNo: 1, pageSize: 20, keyword: "财报" }),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify(
          {
            totalCount: 1,
            result: [
              {
                agentID: "agent_01abc",
                name: "财报分析助手",
                description: "支持上传 PDF 财报并输出结构化分析报告",
                agentType: "Single",
                publishedAt: "2026-12-01T08:00:00Z",
                updatedAt: "2026-12-01T08:00:00Z",
              },
            ],
          },
          null,
          2
        ),
      },
      makeErrorSample(401, "401 Unauthorized", "Unauthorized", "Invalid or expired API key"),
    ],
  },
  {
    kind: "endpoint",
    id: "GetAgent",
    protocol: "claw-v1",
    groupId: "agents",
    groupTitle: "Agent 发现",
    title: "获取已发布 Agent 详情",
    actionName: "GetAgent",
    method: "POST",
    path: "/v1/GetAgent",
    fullPath: `${BASE_PREFIX}/GetAgent`,
    summary: "查询单个已发布 Agent 的公开元信息与能力摘要。",
    description:
      "根据 agentID 查询单个已发布 Agent 的公开元信息、智能体类型及能力开关（是否支持附件、是否支持澄清、是否启用记忆）。不会暴露内部 Prompt、模型配置、密钥及内部绑定资源 ID。",
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      {
        name: "agentID",
        type: "string",
        required: "required",
        description: "目标已发布 Agent ID。",
        constraints: "≤ 32 字符",
        example: "agent_01abc",
      },
    ],
    requestBodyExample: JSON.stringify({ agentID: "agent_01abc" }, null, 2),
    responseFields: [
      { name: "agentID", type: "string", required: "required", description: "Agent 唯一标识。" },
      { name: "name", type: "string", required: "required", description: "Agent 名称。" },
      { name: "description", type: "string", required: "required", description: "Agent 描述。" },
      { name: "agentType", type: "string", required: "required", description: "智能体类型。", enumValues: ["Single", "Multi"] },
      {
        name: "capabilities",
        type: "object",
        required: "required",
        description: "Agent 公开能力摘要。",
        children: [
          { name: "supportsAttachments", type: "boolean", required: "required", description: "是否支持上传/引用文件与 URL 附件。" },
          { name: "supportsClarification", type: "boolean", required: "required", description: "执行过程是否可能触发人机澄清追问。" },
          { name: "memoryEnabled", type: "boolean", required: "required", description: "是否开启终端用户长期记忆。" },
        ],
      },
      { name: "publishedAt", type: "string", required: "required", description: "发布时间（UTC RFC3339）。" },
      { name: "updatedAt", type: "string", required: "required", description: "更新时间（UTC RFC3339）。" },
    ],
    errorCodes: [
      { httpStatus: 403, code: "Forbidden", scenario: "API Key 无权访问目标 agentID" },
      { httpStatus: 404, code: "AgentNotFound", scenario: "Agent 不存在或不属于当前项目" },
      { httpStatus: 404, code: "AgentNotPublished", scenario: "Agent 尚未发布（无 Published 配置）" },
    ],
    codeExamples: makeCode("GetAgent", { agentID: "agent_01abc" }),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify(
          {
            agentID: "agent_01abc",
            name: "财报分析助手",
            description: "支持上传 PDF 财报并输出结构化分析报告",
            agentType: "Single",
            capabilities: {
              supportsAttachments: true,
              supportsClarification: true,
              memoryEnabled: true,
            },
            publishedAt: "2026-12-01T08:00:00Z",
            updatedAt: "2026-12-01T08:00:00Z",
          },
          null,
          2
        ),
      },
      makeErrorSample(404, "404 NotPublished", "AgentNotPublished", "Agent is not published"),
    ],
  },

  // ================= 分组 B：对话与运行 =================
  {
    kind: "endpoint",
    id: "ChatAgent",
    protocol: "claw-v1",
    groupId: "chat-runs",
    groupTitle: "对话与运行",
    title: "发起 Agent 对话",
    actionName: "ChatAgent",
    method: "POST",
    path: "/v1/ChatAgent",
    fullPath: `${BASE_PREFIX}/ChatAgent`,
    summary: "对外推荐的默认对话入口，支持 SSE 流式输出、同步等待、首轮自动建会话、附件引用与澄清恢复。",
    description:
      "向指定已发布 Agent 发送用户输入或澄清回复。支持流式（stream=true，推荐）与同步阻塞（stream=false）两种返回模式；省略 sessionID 时后端自动创建新会话并在响应中返回。",
    isStreaming: true,
    badge: "核心入口",
    notes: [
      {
        tone: "info",
        title: "同步超时自动转异步（stream=false）",
        content:
          "若 stream=false 超过 options.timeoutSeconds（默认 120s，范围 5~300s）仍未收口，服务端不会中断后台运行，而是正常返回 200 OK 且 status=\"Running\"、sessionID 与 runID，调用方可通过 GetAgentRun 轮询或 StreamAgentRun 续读。",
      },
      {
        tone: "tip",
        title: "智能体追问与继续执行（WaitingClarification）",
        content:
          "若 Agent 在运行中需要补充信息，状态将返回 WaitingClarification 并附带问题列表。收集用户回答后，以 input.type=\"ClarificationAnswer\" 并携带原 runID 再次调用 ChatAgent 或 CreateAgentRun 即可继续执行。",
      },
    ],
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      { name: "agentID", type: "string", required: "required", description: "已发布 Agent ID。", constraints: "≤ 32 字符", example: "agent_01abc" },
      {
        name: "sessionID",
        type: "string",
        required: "optional",
        description: "会话 ID。为空时后端自动创建新会话（仅 input.type=UserText 允许为空）。",
        constraints: "≤ 64 字符",
        example: "session_01xyz",
      },
      { name: "endUserID", type: "string", required: "optional", description: "外部终端用户 ID，用于隔离会话、记忆与工作空间。", constraints: "≤ 128 字符", example: "ext_user_1001" },
      { name: "requestID", type: "string", required: "optional", description: "幂等请求 ID（24 小时内有效）。", constraints: "≤ 128 字符", example: "req_20261208_0001" },
      { name: "stream", type: "boolean", required: "optional", description: "是否通过 text/event-stream 流式返回事件。", defaultValue: "false", example: "true" },
      {
        name: "input",
        type: "object",
        required: "required",
        description: "本轮用户输入或澄清恢复体。",
        children: [
          {
            name: "type",
            type: "string",
            required: "required",
            description: "输入类型：普通用户输入或澄清回答。",
            enumValues: ["UserText", "ClarificationAnswer"],
          },
          {
            name: "text",
            type: "string",
            required: "conditional",
            description: "用户提问正文；当 input.type 为 UserText 时必填（除非携带附件）。",
            example: "请分析这份财报的核心风险点",
          },
          {
            name: "clarification",
            type: "object",
            required: "conditional",
            description: "当 input.type 为 ClarificationAnswer 时必填。",
            children: [
              { name: "runID", type: "string", required: "required", description: "处于 WaitingClarification 状态的 Run ID。" },
              { name: "answers", type: "object | string", required: "required", description: "针对澄清问题的结构化回答对象或纯文本。" },
            ],
          },
        ],
      },
      {
        name: "attachments",
        type: "array<object>",
        required: "optional",
        description: "随消息附带的文件或网页链接列表。",
        constraints: "最多 20 个",
        children: [
          { name: "type", type: "string", required: "required", description: "附件来源类型。", enumValues: ["file", "url"] },
          { name: "fileID", type: "string", required: "conditional", description: "当 type=\"file\" 时必填，来自 UploadAgentFile 返回的 fileID。", example: "file_01def" },
          { name: "url", type: "string", required: "conditional", description: "当 type=\"url\" 时必填，公网可访问的网页或资源 HTTPS URL。", example: "https://example.com/report-summary.html" },
        ],
      },
      {
        name: "options",
        type: "object",
        required: "optional",
        description: "运行过程控制与输出选项。",
        children: [
          { name: "includeThinking", type: "boolean", required: "optional", description: "是否在事件流中透出模型思考过程（ThinkingDelta）。", defaultValue: "false" },
          { name: "includeToolEvents", type: "boolean", required: "optional", description: "流式是否下发 ToolCall / SubAgent 过程事件。", defaultValue: "true" },
          { name: "userLocation", type: "string", required: "optional", description: "用户所在地或 IANA 时区提示。", constraints: "≤ 512 字符", example: "Asia/Shanghai" },
          { name: "timeoutSeconds", type: "integer", required: "optional", description: "仅 stream=false 生效，同步等待超时秒数。", defaultValue: "120", constraints: "5 ~ 300" },
        ],
      },
    ],
    requestBodyExample: JSON.stringify(
      {
        agentID: "agent_01abc",
        sessionID: "session_01xyz",
        endUserID: "ext_user_1001",
        requestID: "req_20261208_0001",
        stream: true,
        input: {
          type: "UserText",
          text: "请分析这份财报的核心风险点",
          clarification: null,
        },
        attachments: [
          { type: "file", fileID: "file_01def" },
          { type: "url", url: "https://example.com/report-summary.html" },
        ],
        options: {
          includeThinking: false,
          includeToolEvents: true,
          userLocation: "Asia/Shanghai",
          timeoutSeconds: 120,
        },
      },
      null,
      2
    ),
    responseFields: [
      { name: "sessionID", type: "string", required: "required", description: "本次对话所属会话 ID。" },
      { name: "runID", type: "string", required: "required", description: "本次执行 Run 唯一标识。" },
      {
        name: "status",
        type: "string",
        required: "required",
        description: "Run 当前状态（同步模式超时未收口时返回 Running）。",
        enumValues: ["Completed", "Running", "WaitingClarification", "Stopped", "Failed"],
      },
      {
        name: "message",
        type: "object | null",
        required: "optional",
        description: "Agent 最终回复消息对象。",
        children: [
          { name: "messageID", type: "string", required: "required", description: "消息 ID。" },
          { name: "role", type: "string", required: "required", description: "固定为 Assistant。" },
          { name: "content", type: "string", required: "required", description: "回复正文内容。" },
          { name: "contentFormat", type: "string", required: "required", description: "内容格式（Markdown）。" },
          { name: "createdAt", type: "string", required: "required", description: "创建时间（UTC RFC3339）。" },
        ],
      },
      {
        name: "artifacts",
        type: "array<object>",
        required: "optional",
        description: "本次 Run 生成的产物文件列表。",
        children: [
          { name: "fileID", type: "string", required: "required", description: "产物 fileID，凭此调用 GetAgentFileDownloadURL 下载。" },
          { name: "name", type: "string", required: "required", description: "文件名。" },
          { name: "artifactType", type: "string", required: "required", description: "产物类型（agent_generated）。" },
          { name: "mimeType", type: "string", required: "required", description: "MIME 类型。" },
          { name: "size", type: "integer", required: "required", description: "文件字节数。" },
        ],
      },
      { name: "clarification", type: "object | null", required: "optional", description: "当 status=WaitingClarification 时返回追问问题列表。" },
      {
        name: "usage",
        type: "object | null",
        required: "optional",
        description: "Token 用量统计。",
        children: [
          { name: "promptTokens", type: "integer", required: "required", description: "输入 Token 数。" },
          { name: "completionTokens", type: "integer", required: "required", description: "输出 Token 数。" },
          { name: "totalTokens", type: "integer", required: "required", description: "总 Token 数。" },
        ],
      },
      { name: "error", type: "object | null", required: "optional", description: "当 status=Failed 时返回错误详情。" },
    ],
    errorCodes: [
      { httpStatus: 400, code: "InvalidParameter", scenario: "附件数量 > 20 或澄清参数非法" },
      { httpStatus: 404, code: "AgentNotPublished", scenario: "Agent 尚未发布" },
      { httpStatus: 409, code: "SessionBusy", scenario: "当前 Session 已有运行中的 Run" },
      { httpStatus: 409, code: "IdempotencyConflict", scenario: "相同 requestID 但请求体不一致" },
    ],
    codeExamples: makeCode("ChatAgent", {
      agentID: "agent_01abc",
      sessionID: "session_01xyz",
      endUserID: "ext_user_1001",
      requestID: "req_20261208_0001",
      stream: true,
      input: { type: "UserText", text: "请分析这份财报的核心风险点" },
      attachments: [{ type: "file", fileID: "file_01def" }],
      options: { includeThinking: false, includeToolEvents: true },
    }),
    responseExamples: [
      {
        status: 200,
        label: "200 SSE 流式",
        contentType: "text/event-stream",
        body: `id: session_01xyz:1733625000100-0
event: RunStarted
data: {"event":"RunStarted","sessionID":"session_01xyz","runID":"agent_run_01uvw","sequence":10,"createdAt":"2026-12-08T02:30:00.100Z","payload":{"sessionID":"session_01xyz","runID":"agent_run_01uvw","status":"Running"}}

id: session_01xyz:1733625001200-0
event: ToolCall
data: {"event":"ToolCall","sessionID":"session_01xyz","runID":"agent_run_01uvw","sequence":11,"createdAt":"2026-12-08T02:30:01.200Z","payload":{"toolCallID":"tc_01","toolName":"pdf_parser","toolGroup":"Sandbox","status":"Completed","summary":"已解析 2026-Q3-report.pdf（共 42 页）"}}

id: session_01xyz:1733625003400-0
event: MessageDelta
data: {"event":"MessageDelta","sessionID":"session_01xyz","runID":"agent_run_01uvw","messageID":"agent_msg_01mno","sequence":12,"createdAt":"2026-12-08T02:30:03.400Z","payload":{"delta":"根据 2026 年 Q3 财报，核心风险点如下：\\n1. 应收账款周转天数同比上升 18 天；","contentFormat":"Markdown"}}

id: session_01xyz:1733625005120-0
event: ArtifactGenerated
data: {"event":"ArtifactGenerated","sessionID":"session_01xyz","runID":"agent_run_01uvw","sequence":13,"createdAt":"2026-12-08T02:30:05.120Z","payload":{"fileID":"artifact_01pqr","name":"财报风险分析.pdf","mimeType":"application/pdf","size":102400}}

id: session_01xyz:1733625006000-0
event: RunCompleted
data: {"event":"RunCompleted","sessionID":"session_01xyz","runID":"agent_run_01uvw","sequence":14,"createdAt":"2026-12-08T02:30:06.000Z","payload":{"status":"Completed","usage":{"promptTokens":1820,"completionTokens":640,"totalTokens":2460}}}`,
      },
      {
        status: 200,
        label: "200 同步 JSON",
        contentType: "application/json",
        body: JSON.stringify(
          {
            sessionID: "session_01xyz",
            runID: "agent_run_01uvw",
            status: "Completed",
            message: {
              messageID: "agent_msg_01mno",
              role: "Assistant",
              content: "根据 2026 年 Q3 财报，核心风险点如下：...",
              contentFormat: "Markdown",
              createdAt: "2026-12-08T02:30:12.456Z",
            },
            artifacts: [
              {
                fileID: "artifact_01pqr",
                name: "财报风险分析.pdf",
                artifactType: "agent_generated",
                mimeType: "application/pdf",
                size: 102400,
              },
            ],
            clarification: null,
            usage: { promptTokens: 1820, completionTokens: 640, totalTokens: 2460 },
            error: null,
          },
          null,
          2
        ),
      },
      makeErrorSample(409, "409 SessionBusy", "SessionBusy", "Session already has an active run"),
    ],
    sseMockFrames: [
      {
        id: "session_01xyz:1733625000100-0",
        event: "RunStarted",
        delayMs: 250,
        data: { event: "RunStarted", sessionID: "session_01xyz", runID: "agent_run_01uvw", sequence: 10, payload: { status: "Running" } },
      },
      {
        id: "session_01xyz:1733625001200-0",
        event: "ToolCall",
        delayMs: 550,
        data: { event: "ToolCall", sessionID: "session_01xyz", runID: "agent_run_01uvw", sequence: 11, payload: { toolCallID: "tc_01", toolName: "pdf_parser", toolGroup: "Sandbox", status: "Completed", summary: "已提取 2026-Q3-report.pdf 核心财务附注" } },
      },
      {
        id: "session_01xyz:1733625002300-0",
        event: "MessageDelta",
        delayMs: 420,
        data: { event: "MessageDelta", sessionID: "session_01xyz", runID: "agent_run_01uvw", messageID: "agent_msg_01mno", sequence: 12, payload: { delta: "根据 **2026 年 Q3 财报**，识别到以下核心风险：\n\n", contentFormat: "Markdown" } },
      },
      {
        id: "session_01xyz:1733625003100-0",
        event: "MessageDelta",
        delayMs: 380,
        data: { event: "MessageDelta", sessionID: "session_01xyz", runID: "agent_run_01uvw", messageID: "agent_msg_01mno", sequence: 13, payload: { delta: "1. **应收账款增速高于营收**：应收账款周转天数同比上升 18 天；\n2. **经营性现金流承压**：单季现金净流出 1.4 亿元。\n", contentFormat: "Markdown" } },
      },
      {
        id: "session_01xyz:1733625004500-0",
        event: "ArtifactGenerated",
        delayMs: 450,
        data: { event: "ArtifactGenerated", sessionID: "session_01xyz", runID: "agent_run_01uvw", sequence: 14, payload: { fileID: "artifact_01pqr", name: "财报风险分析.pdf", mimeType: "application/pdf", size: 102400 } },
      },
      {
        id: "session_01xyz:1733625005200-0",
        event: "RunCompleted",
        delayMs: 320,
        data: { event: "RunCompleted", sessionID: "session_01xyz", runID: "agent_run_01uvw", sequence: 15, payload: { status: "Completed", usage: { promptTokens: 1820, completionTokens: 640, totalTokens: 2460 } } },
      },
    ],
    scenarios: [
      {
        id: "stream",
        label: "流式 SSE",
        description: "推荐模式：在同一个 HTTP 请求内实时推送 RunStarted、ToolCall、MessageDelta、ArtifactGenerated 与 RunCompleted 事件。",
        requestBodyJson: JSON.stringify(
          {
            agentID: "agent_01abc",
            sessionID: "session_01xyz",
            endUserID: "ext_user_1001",
            requestID: "req_20261208_0001",
            stream: true,
            input: { type: "UserText", text: "请分析这份财报的核心风险点" },
            attachments: [{ type: "file", fileID: "file_01def" }],
            options: { includeThinking: false, includeToolEvents: true },
          },
          null,
          2
        ),
        code: makeCode("ChatAgent", {
          agentID: "agent_01abc",
          sessionID: "session_01xyz",
          endUserID: "ext_user_1001",
          requestID: "req_20261208_0001",
          stream: true,
          input: { type: "UserText", text: "请分析这份财报的核心风险点" },
          attachments: [{ type: "file", fileID: "file_01def" }],
          options: { includeThinking: false, includeToolEvents: true },
        }),
        response: {
          status: 200,
          label: "200 SSE 流式",
          contentType: "text/event-stream",
          body: `id: session_01xyz:1733625000100-0
event: RunStarted
data: {"event":"RunStarted","sessionID":"session_01xyz","runID":"agent_run_01uvw","sequence":10,"payload":{"status":"Running"}}

id: session_01xyz:1733625003400-0
event: MessageDelta
data: {"event":"MessageDelta","sessionID":"session_01xyz","runID":"agent_run_01uvw","messageID":"agent_msg_01mno","sequence":12,"payload":{"delta":"根据 2026 年 Q3 财报，核心风险点如下：...","contentFormat":"Markdown"}}

id: session_01xyz:1733625006000-0
event: RunCompleted
data: {"event":"RunCompleted","sessionID":"session_01xyz","runID":"agent_run_01uvw","sequence":14,"payload":{"status":"Completed","usage":{"promptTokens":1820,"completionTokens":640,"totalTokens":2460}}}`,
        },
      },
      {
        id: "sync",
        label: "同步等待 JSON",
        description: "设置 stream=false，服务端等待 Run 完成或超过 timeoutSeconds 后一次性返回完整 JSON。",
        requestBodyJson: JSON.stringify(
          {
            agentID: "agent_01abc",
            sessionID: "session_01xyz",
            endUserID: "ext_user_1001",
            stream: false,
            input: { type: "UserText", text: "请给出 Q3 财报一句话结论" },
            options: { timeoutSeconds: 120 },
          },
          null,
          2
        ),
        code: makeCode("ChatAgent", {
          agentID: "agent_01abc",
          sessionID: "session_01xyz",
          endUserID: "ext_user_1001",
          stream: false,
          input: { type: "UserText", text: "请给出 Q3 财报一句话结论" },
          options: { timeoutSeconds: 120 },
        }),
        response: {
          status: 200,
          label: "200 OK",
          contentType: "application/json",
          body: JSON.stringify(
            {
              sessionID: "session_01xyz",
              runID: "agent_run_01uvw",
              status: "Completed",
              message: {
                messageID: "agent_msg_01mno",
                role: "Assistant",
                content: "2026 年 Q3 营收稳健增长，但需关注应收账款周转天数上行风险。",
                contentFormat: "Markdown",
                createdAt: "2026-12-08T02:30:12.456Z",
              },
              artifacts: [],
              clarification: null,
              usage: { promptTokens: 1410, completionTokens: 180, totalTokens: 1590 },
              error: null,
            },
            null,
            2
          ),
        },
      },
      {
        id: "clarify",
        label: "澄清回复恢复",
        description: "当 Run 挂起于 WaitingClarification 时，使用 input.type=ClarificationAnswer 与原 runID 恢复执行。",
        requestBodyJson: JSON.stringify(
          {
            agentID: "agent_01abc",
            sessionID: "session_01xyz",
            endUserID: "ext_user_1001",
            stream: false,
            input: {
              type: "ClarificationAnswer",
              clarification: {
                runID: "agent_run_01uvw",
                answers: { reportScope: "合并报表", currency: "CNY" },
              },
            },
          },
          null,
          2
        ),
        code: makeCode("ChatAgent", {
          agentID: "agent_01abc",
          sessionID: "session_01xyz",
          endUserID: "ext_user_1001",
          stream: false,
          input: {
            type: "ClarificationAnswer",
            clarification: {
              runID: "agent_run_01uvw",
              answers: { reportScope: "合并报表", currency: "CNY" },
            },
          },
        }),
        response: {
          status: 200,
          label: "200 OK",
          contentType: "application/json",
          body: JSON.stringify(
            {
              sessionID: "session_01xyz",
              runID: "agent_run_01uvw",
              status: "Completed",
              message: {
                messageID: "agent_msg_01xyz",
                role: "Assistant",
                content: "已按「合并报表（CNY）」口径完成风险点复核。",
                contentFormat: "Markdown",
                createdAt: "2026-12-08T02:32:05.000Z",
              },
              artifacts: [],
              clarification: null,
              usage: { promptTokens: 2100, completionTokens: 320, totalTokens: 2420 },
              error: null,
            },
            null,
            2
          ),
        },
      },
    ],
  },
  {
    kind: "endpoint",
    id: "CreateAgentRun",
    protocol: "claw-v1",
    groupId: "chat-runs",
    groupTitle: "对话与运行",
    title: "异步发起一次 Run",
    actionName: "CreateAgentRun",
    method: "POST",
    path: "/v1/CreateAgentRun",
    fullPath: `${BASE_PREFIX}/CreateAgentRun`,
    summary: "提交任务后立即返回 runID 与 Running 状态，适合长耗时深度分析或定时批处理任务。",
    description:
      "入参与 ChatAgent 基本一致（不包含 stream 与 options.timeoutSeconds），提交后立即返回 sessionID 与 runID。调用方随后可通过 GetAgentRun 轮询最终结果，或通过 StreamAgentRun 订阅实时事件流。",
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      { name: "agentID", type: "string", required: "required", description: "已发布 Agent ID。", constraints: "≤ 32 字符" },
      { name: "sessionID", type: "string", required: "optional", description: "会话 ID；省略时自动新建会话。" },
      { name: "endUserID", type: "string", required: "optional", description: "外部终端用户 ID。" },
      { name: "requestID", type: "string", required: "optional", description: "幂等请求 ID（TTL 24h）。" },
      {
        name: "input",
        type: "object",
        required: "required",
        description: "同 ChatAgent input 结构（UserText / ClarificationAnswer）。",
        children: [
          { name: "type", type: "string", required: "required", description: "输入类型。", enumValues: ["UserText", "ClarificationAnswer"] },
          { name: "text", type: "string", required: "conditional", description: "UserText 时的提问文本。" },
          { name: "clarification", type: "object", required: "conditional", description: "ClarificationAnswer 时传 { runID, answers }。" },
        ],
      },
      { name: "attachments", type: "array<object>", required: "optional", description: "附件列表（最多 20 个，支持 fileID 或 url）。" },
      { name: "options", type: "object", required: "optional", description: "同 ChatAgent options（不含 timeoutSeconds）。" },
    ],
    requestBodyExample: JSON.stringify(
      {
        agentID: "agent_01abc",
        sessionID: "session_01xyz",
        endUserID: "ext_user_1001",
        requestID: "req_async_20261208_01",
        input: { type: "UserText", text: "生成 2026 Q3 全量财报深度尽调报告" },
        attachments: [{ type: "file", fileID: "file_01def" }],
      },
      null,
      2
    ),
    responseFields: [
      { name: "sessionID", type: "string", required: "required", description: "所属会话 ID。" },
      { name: "runID", type: "string", required: "required", description: "异步 Run ID。" },
      { name: "status", type: "string", required: "required", description: "初始状态（Running）。" },
      { name: "createdAt", type: "string", required: "required", description: "创建时间（UTC RFC3339）。" },
    ],
    errorCodes: [
      { httpStatus: 404, code: "AgentNotPublished", scenario: "Agent 尚未发布" },
      { httpStatus: 409, code: "SessionBusy", scenario: "当前 Session 已有运行中的 Run" },
      { httpStatus: 409, code: "IdempotencyConflict", scenario: "相同 requestID 参数不一致" },
    ],
    codeExamples: makeCode("CreateAgentRun", {
      agentID: "agent_01abc",
      sessionID: "session_01xyz",
      endUserID: "ext_user_1001",
      requestID: "req_async_20261208_01",
      input: { type: "UserText", text: "生成 2026 Q3 全量财报深度尽调报告" },
    }),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify(
          {
            sessionID: "session_01xyz",
            runID: "agent_run_01uvw",
            status: "Running",
            createdAt: "2026-12-08T02:30:00.123Z",
          },
          null,
          2
        ),
      },
    ],
  },
  {
    kind: "endpoint",
    id: "GetAgentRun",
    protocol: "claw-v1",
    groupId: "chat-runs",
    groupTitle: "对话与运行",
    title: "查询单次 Run 状态与结果",
    actionName: "GetAgentRun",
    method: "POST",
    path: "/v1/GetAgentRun",
    fullPath: `${BASE_PREFIX}/GetAgentRun`,
    summary: "用于异步 Run 轮询或同步超时降级后的结果拉取。",
    description:
      "根据 runID 查询单次 Run 的实时状态、最终回答消息、产物文件列表、澄清问题及 Token 用量。响应结构与 ChatAgent(stream=false) 完全一致，额外返回 createdAt 与 finishedAt。",
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      { name: "runID", type: "string", required: "required", description: "目标 Run ID。", example: "agent_run_01uvw" },
      { name: "endUserID", type: "string", required: "optional", description: "外部终端用户 ID（需与发起 Run 时一致）。", example: "ext_user_1001" },
    ],
    requestBodyExample: JSON.stringify({ runID: "agent_run_01uvw", endUserID: "ext_user_1001" }, null, 2),
    responseFields: [
      { name: "sessionID", type: "string", required: "required", description: "所属会话 ID。" },
      { name: "runID", type: "string", required: "required", description: "Run ID。" },
      {
        name: "status",
        type: "string",
        required: "required",
        description: "Run 状态。",
        enumValues: ["Running", "WaitingClarification", "Completed", "Stopped", "Failed"],
      },
      { name: "message", type: "object | null", required: "optional", description: "最终回复消息对象。" },
      { name: "artifacts", type: "array<object>", required: "optional", description: "生成物文件列表。" },
      { name: "clarification", type: "object | null", required: "optional", description: "澄清问题列表。" },
      { name: "usage", type: "object | null", required: "optional", description: "Token 用量统计。" },
      { name: "error", type: "object | null", required: "optional", description: "失败时的错误详情。" },
      { name: "createdAt", type: "string", required: "required", description: "Run 创建时间（UTC RFC3339）。" },
      { name: "finishedAt", type: "string | null", required: "optional", description: "Run 结束时间（UTC RFC3339）。" },
    ],
    errorCodes: [
      { httpStatus: 403, code: "Forbidden", scenario: "无权访问该 Run" },
      { httpStatus: 404, code: "RunNotFound", scenario: "Run 不存在或不属于当前 endUserID" },
    ],
    codeExamples: makeCode("GetAgentRun", { runID: "agent_run_01uvw", endUserID: "ext_user_1001" }),
    responseExamples: [
      {
        status: 200,
        label: "200 Completed",
        contentType: "application/json",
        body: JSON.stringify(
          {
            sessionID: "session_01xyz",
            runID: "agent_run_01uvw",
            status: "Completed",
            message: {
              messageID: "agent_msg_01mno",
              role: "Assistant",
              content: "尽调报告已生成完毕，共识别 4 项核心财务风险。",
              contentFormat: "Markdown",
              createdAt: "2026-12-08T02:32:10.400Z",
            },
            artifacts: [
              {
                fileID: "artifact_01pqr",
                name: "财报风险分析.pdf",
                artifactType: "agent_generated",
                mimeType: "application/pdf",
                size: 102400,
              },
            ],
            clarification: null,
            usage: { promptTokens: 1820, completionTokens: 640, totalTokens: 2460 },
            error: null,
            createdAt: "2026-12-08T02:30:00.123Z",
            finishedAt: "2026-12-08T02:32:10.400Z",
          },
          null,
          2
        ),
      },
    ],
  },
  {
    kind: "endpoint",
    id: "StreamAgentRun",
    protocol: "claw-v1",
    groupId: "chat-runs",
    groupTitle: "对话与运行",
    title: "订阅 / 续传 Run SSE 流",
    actionName: "StreamAgentRun",
    method: "POST",
    path: "/v1/StreamAgentRun",
    fullPath: `${BASE_PREFIX}/StreamAgentRun`,
    summary: "按 runID 订阅或从指定 lastEventID 断点续传 SSE 事件流。",
    description:
      "订阅异步发起的 Run 或在断线重连后继续接收事件流。lastEventID 为空时从该 Run 起点回放；非空时从该位点之后续传（也可通过标准 HTTP Header Last-Event-ID 传递）。客户端断开连接不会终止后台 Run。",
    isStreaming: true,
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      { name: "runID", type: "string", required: "required", description: "目标 Run ID。", example: "agent_run_01uvw" },
      { name: "endUserID", type: "string", required: "optional", description: "外部终端用户 ID。", example: "ext_user_1001" },
      {
        name: "lastEventID",
        type: "string",
        required: "optional",
        description: "上次收到的 SSE 帧 id 游标；为空时从起点回放。",
        example: "session_01xyz:1733625000123-0",
      },
      {
        name: "options",
        type: "object",
        required: "optional",
        description: "事件过滤选项。",
        children: [
          { name: "includeThinking", type: "boolean", required: "optional", description: "是否下发 ThinkingDelta。", defaultValue: "false" },
          { name: "includeToolEvents", type: "boolean", required: "optional", description: "是否下发 ToolCall / SubAgent 事件。", defaultValue: "true" },
        ],
      },
    ],
    requestBodyExample: JSON.stringify(
      {
        runID: "agent_run_01uvw",
        endUserID: "ext_user_1001",
        lastEventID: "session_01xyz:1733625000123-0",
        options: { includeThinking: false, includeToolEvents: true },
      },
      null,
      2
    ),
    responseFields: [
      { name: "id", type: "string", required: "required", description: "SSE 帧游标 ID，用于下次断线续传。" },
      { name: "event", type: "string", required: "required", description: "对外事件类型（如 MessageDelta、ToolCall、RunCompleted）。" },
      { name: "data", type: "object", required: "required", description: "JSON 格式的事件载荷，包含 sessionID、runID、sequence、createdAt 与 payload。" },
    ],
    errorCodes: [
      { httpStatus: 404, code: "RunNotFound", scenario: "Run 不存在或无权访问" },
      { httpStatus: 410, code: "StreamCursorExpired", scenario: "lastEventID 已过期，需改用 GetAgentRun 或 ListAgentMessages" },
    ],
    codeExamples: makeCode("StreamAgentRun", {
      runID: "agent_run_01uvw",
      endUserID: "ext_user_1001",
      lastEventID: "session_01xyz:1733625000123-0",
      options: { includeThinking: false, includeToolEvents: true },
    }),
    responseExamples: [
      {
        status: 200,
        label: "200 SSE 续传",
        contentType: "text/event-stream",
        body: `id: session_01xyz:1733625003400-0
event: MessageDelta
data: {"event":"MessageDelta","sessionID":"session_01xyz","runID":"agent_run_01uvw","messageID":"agent_msg_01mno","sequence":12,"createdAt":"2026-12-08T02:30:03.400Z","payload":{"delta":"1. 应收账款周转天数同比上升 18 天；","contentFormat":"Markdown"}}

id: session_01xyz:1733625006000-0
event: RunCompleted
data: {"event":"RunCompleted","sessionID":"session_01xyz","runID":"agent_run_01uvw","sequence":14,"createdAt":"2026-12-08T02:30:06.000Z","payload":{"status":"Completed","usage":{"promptTokens":1820,"completionTokens":640,"totalTokens":2460}}}`,
      },
      makeErrorSample(410, "410 CursorExpired", "StreamCursorExpired", "Stream cursor expired, use GetAgentRun instead"),
    ],
    sseMockFrames: [
      {
        id: "session_01xyz:1733625003400-0",
        event: "MessageDelta",
        delayMs: 300,
        data: { event: "MessageDelta", sessionID: "session_01xyz", runID: "agent_run_01uvw", sequence: 12, payload: { delta: "【断点续传】继续输出风险条目 2：现金流覆盖倍数下降。\n", contentFormat: "Markdown" } },
      },
      {
        id: "session_01xyz:1733625006000-0",
        event: "RunCompleted",
        delayMs: 380,
        data: { event: "RunCompleted", sessionID: "session_01xyz", runID: "agent_run_01uvw", sequence: 13, payload: { status: "Completed", usage: { promptTokens: 1820, completionTokens: 640, totalTokens: 2460 } } },
      },
    ],
  },
  {
    kind: "endpoint",
    id: "StopAgentRun",
    protocol: "claw-v1",
    groupId: "chat-runs",
    groupTitle: "对话与运行",
    title: "停止运行中的 Run",
    actionName: "StopAgentRun",
    method: "POST",
    path: "/v1/StopAgentRun",
    fullPath: `${BASE_PREFIX}/StopAgentRun`,
    summary: "主动终止指定会话或指定 Run 的执行（幂等操作）。",
    description:
      "主动终止运行中的 Run。sessionID 与 runID 至少传入一个；同时传入时后端将校验一致性。操作具有幂等性：若目标 Run 已处于终态，直接返回当前状态。",
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      { name: "sessionID", type: "string", required: "conditional", description: "会话 ID（与 runID 至少传一个）。", example: "session_01xyz" },
      { name: "runID", type: "string", required: "conditional", description: "Run ID（与 sessionID 至少传一个）。", example: "agent_run_01uvw" },
      { name: "endUserID", type: "string", required: "optional", description: "外部终端用户 ID。", example: "ext_user_1001" },
    ],
    requestBodyExample: JSON.stringify(
      { sessionID: "session_01xyz", runID: "agent_run_01uvw", endUserID: "ext_user_1001" },
      null,
      2
    ),
    responseFields: [
      { name: "sessionID", type: "string", required: "required", description: "会话 ID。" },
      { name: "runID", type: "string", required: "required", description: "Run ID。" },
      { name: "status", type: "string", required: "required", description: "停止后的状态（Stopped）。" },
    ],
    errorCodes: [
      { httpStatus: 400, code: "InvalidParameter", scenario: "sessionID 与 runID 均为空或两者不匹配" },
      { httpStatus: 404, code: "RunNotFound", scenario: "目标 Run 不存在" },
    ],
    codeExamples: makeCode("StopAgentRun", { sessionID: "session_01xyz", runID: "agent_run_01uvw", endUserID: "ext_user_1001" }),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify({ sessionID: "session_01xyz", runID: "agent_run_01uvw", status: "Stopped" }, null, 2),
      },
    ],
  },

  // ================= 分组 C：会话与消息历史 =================
  {
    kind: "endpoint",
    id: "CreateAgentSession",
    protocol: "claw-v1",
    groupId: "sessions",
    groupTitle: "会话与消息历史",
    title: "创建会话",
    actionName: "CreateAgentSession",
    method: "POST",
    path: "/v1/CreateAgentSession",
    fullPath: `${BASE_PREFIX}/CreateAgentSession`,
    summary: "为指定已发布 Agent 显式创建多轮对话会话。",
    description:
      "在发起对话前显式创建会话并指定会话名称；若无需预先创建，也可在首轮调用 ChatAgent 时省略 sessionID 由后端自动创建。",
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      { name: "agentID", type: "string", required: "required", description: "已发布 Agent ID。", example: "agent_01abc" },
      { name: "name", type: "string", required: "optional", description: "会话标题。", example: "2026 Q3 财报分析" },
      { name: "endUserID", type: "string", required: "optional", description: "外部终端用户 ID。", example: "ext_user_1001" },
    ],
    requestBodyExample: JSON.stringify(
      { agentID: "agent_01abc", name: "2026 Q3 财报分析", endUserID: "ext_user_1001" },
      null,
      2
    ),
    responseFields: [
      { name: "sessionID", type: "string", required: "required", description: "新创建的会话 ID。" },
      { name: "agentID", type: "string", required: "required", description: "绑定的 Agent ID。" },
      { name: "name", type: "string", required: "required", description: "会话名称。" },
      { name: "status", type: "string", required: "required", description: "会话状态（Idle）。" },
      { name: "createdAt", type: "string", required: "required", description: "创建时间（UTC RFC3339）。" },
      { name: "updatedAt", type: "string", required: "required", description: "更新时间（UTC RFC3339）。" },
    ],
    errorCodes: [
      { httpStatus: 404, code: "AgentNotFound", scenario: "Agent 不存在" },
      { httpStatus: 404, code: "AgentNotPublished", scenario: "Agent 未发布" },
    ],
    codeExamples: makeCode("CreateAgentSession", { agentID: "agent_01abc", name: "2026 Q3 财报分析", endUserID: "ext_user_1001" }),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify(
          {
            sessionID: "session_01xyz",
            agentID: "agent_01abc",
            name: "2026 Q3 财报分析",
            status: "Idle",
            createdAt: "2026-12-08T02:20:00Z",
            updatedAt: "2026-12-08T02:20:00Z",
          },
          null,
          2
        ),
      },
    ],
  },
  {
    kind: "endpoint",
    id: "ListAgentSessions",
    protocol: "claw-v1",
    groupId: "sessions",
    groupTitle: "会话与消息历史",
    title: "分页查询会话列表",
    actionName: "ListAgentSessions",
    method: "POST",
    path: "/v1/ListAgentSessions",
    fullPath: `${BASE_PREFIX}/ListAgentSessions`,
    summary: "按 Agent 与终端用户维度分页检索会话列表。",
    description: "分页查询当前项目（及指定 endUserID）下的会话列表，支持按 agentID 与关键词过滤。",
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      { name: "agentID", type: "string", required: "optional", description: "按 Agent ID 过滤。", example: "agent_01abc" },
      { name: "endUserID", type: "string", required: "optional", description: "外部终端用户 ID。", example: "ext_user_1001" },
      { name: "keyword", type: "string", required: "optional", description: "按会话名称关键字搜索。", example: "财报" },
      { name: "pageNo", type: "integer", required: "optional", description: "页码。", defaultValue: "1" },
      { name: "pageSize", type: "integer", required: "optional", description: "每页条数。", defaultValue: "20", constraints: "1 ~ 100" },
    ],
    requestBodyExample: JSON.stringify(
      { agentID: "agent_01abc", endUserID: "ext_user_1001", keyword: "财报", pageNo: 1, pageSize: 20 },
      null,
      2
    ),
    responseFields: [
      { name: "totalCount", type: "integer", required: "required", description: "会话总数。" },
      {
        name: "result",
        type: "array<object>",
        required: "required",
        description: "会话列表。",
        children: [
          { name: "sessionID", type: "string", required: "required", description: "会话 ID。" },
          { name: "agentID", type: "string", required: "required", description: "Agent ID。" },
          { name: "name", type: "string", required: "required", description: "会话标题。" },
          { name: "status", type: "string", required: "required", description: "会话状态（Idle / Running）。" },
          { name: "activeRunID", type: "string", required: "optional", description: "当前运行中的 Run ID（空闲时为空字符串）。" },
          { name: "lastMessageAt", type: "string", required: "optional", description: "最后一条消息时间。" },
          { name: "createdAt", type: "string", required: "required", description: "创建时间。" },
          { name: "updatedAt", type: "string", required: "required", description: "更新时间。" },
        ],
      },
    ],
    errorCodes: [{ httpStatus: 400, code: "InvalidParameter", scenario: "分页参数非法" }],
    codeExamples: makeCode("ListAgentSessions", { agentID: "agent_01abc", endUserID: "ext_user_1001", keyword: "财报", pageNo: 1, pageSize: 20 }),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify(
          {
            totalCount: 1,
            result: [
              {
                sessionID: "session_01xyz",
                agentID: "agent_01abc",
                name: "2026 Q3 财报分析",
                status: "Idle",
                activeRunID: "",
                lastMessageAt: "2026-12-08T02:30:12Z",
                createdAt: "2026-12-08T02:20:00Z",
                updatedAt: "2026-12-08T02:30:12Z",
              },
            ],
          },
          null,
          2
        ),
      },
    ],
  },
  {
    kind: "endpoint",
    id: "GetAgentSession",
    protocol: "claw-v1",
    groupId: "sessions",
    groupTitle: "会话与消息历史",
    title: "获取会话详情",
    actionName: "GetAgentSession",
    method: "POST",
    path: "/v1/GetAgentSession",
    fullPath: `${BASE_PREFIX}/GetAgentSession`,
    summary: "获取会话元数据、最近一次 Run 状态摘要及会话内文件数量统计。",
    description: "根据 sessionID 查询单个会话的详情信息，包括 activeRunID、lastRunStatus 以及关联的文件数量。",
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      { name: "sessionID", type: "string", required: "required", description: "会话 ID。", example: "session_01xyz" },
      { name: "endUserID", type: "string", required: "optional", description: "外部终端用户 ID。", example: "ext_user_1001" },
    ],
    requestBodyExample: JSON.stringify({ sessionID: "session_01xyz", endUserID: "ext_user_1001" }, null, 2),
    responseFields: [
      { name: "sessionID", type: "string", required: "required", description: "会话 ID。" },
      { name: "agentID", type: "string", required: "required", description: "Agent ID。" },
      { name: "name", type: "string", required: "required", description: "会话名称。" },
      { name: "status", type: "string", required: "required", description: "会话当前状态。" },
      { name: "activeRunID", type: "string", required: "optional", description: "正在运行的 Run ID。" },
      { name: "lastRunStatus", type: "string", required: "optional", description: "最近一次 Run 的终态或当前状态。" },
      { name: "fileCount", type: "integer", required: "optional", description: "会话内附件与生成物总数量。" },
      { name: "createdAt", type: "string", required: "required", description: "创建时间。" },
      { name: "updatedAt", type: "string", required: "required", description: "更新时间。" },
    ],
    errorCodes: [{ httpStatus: 404, code: "SessionNotFound", scenario: "Session 不存在或不属于当前 endUserID" }],
    codeExamples: makeCode("GetAgentSession", { sessionID: "session_01xyz", endUserID: "ext_user_1001" }),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify(
          {
            sessionID: "session_01xyz",
            agentID: "agent_01abc",
            name: "2026 Q3 财报分析",
            status: "Idle",
            activeRunID: "",
            lastRunStatus: "Completed",
            fileCount: 2,
            createdAt: "2026-12-08T02:20:00Z",
            updatedAt: "2026-12-08T02:30:12Z",
          },
          null,
          2
        ),
      },
    ],
  },
  {
    kind: "endpoint",
    id: "UpdateAgentSession",
    protocol: "claw-v1",
    groupId: "sessions",
    groupTitle: "会话与消息历史",
    title: "更新会话",
    actionName: "UpdateAgentSession",
    method: "POST",
    path: "/v1/UpdateAgentSession",
    fullPath: `${BASE_PREFIX}/UpdateAgentSession`,
    summary: "更新会话元数据（当前支持重命名）。",
    description: "修改指定会话的名称等元数据信息，并返回更新后的会话对象。",
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      { name: "sessionID", type: "string", required: "required", description: "会话 ID。", example: "session_01xyz" },
      { name: "endUserID", type: "string", required: "optional", description: "外部终端用户 ID。", example: "ext_user_1001" },
      { name: "name", type: "string", required: "required", description: "新的会话名称。", example: "2026 Q3 财报复核" },
    ],
    requestBodyExample: JSON.stringify({ sessionID: "session_01xyz", endUserID: "ext_user_1001", name: "2026 Q3 财报复核" }, null, 2),
    responseFields: [
      { name: "sessionID", type: "string", required: "required", description: "会话 ID。" },
      { name: "agentID", type: "string", required: "required", description: "Agent ID。" },
      { name: "name", type: "string", required: "required", description: "更新后的会话名称。" },
      { name: "status", type: "string", required: "required", description: "会话状态。" },
      { name: "updatedAt", type: "string", required: "required", description: "更新时间。" },
    ],
    errorCodes: [{ httpStatus: 404, code: "SessionNotFound", scenario: "Session 不存在" }],
    codeExamples: makeCode("UpdateAgentSession", { sessionID: "session_01xyz", endUserID: "ext_user_1001", name: "2026 Q3 财报复核" }),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify(
          {
            sessionID: "session_01xyz",
            agentID: "agent_01abc",
            name: "2026 Q3 财报复核",
            status: "Idle",
            createdAt: "2026-12-08T02:20:00Z",
            updatedAt: "2026-12-08T03:00:00Z",
          },
          null,
          2
        ),
      },
    ],
  },
  {
    kind: "endpoint",
    id: "DeleteAgentSession",
    protocol: "claw-v1",
    groupId: "sessions",
    groupTitle: "会话与消息历史",
    title: "删除会话",
    actionName: "DeleteAgentSession",
    method: "POST",
    path: "/v1/DeleteAgentSession",
    fullPath: `${BASE_PREFIX}/DeleteAgentSession`,
    summary: "删除指定会话及其上下文记录。",
    description: "删除属于当前项目与终端用户的指定会话。",
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      { name: "sessionID", type: "string", required: "required", description: "待删除的会话 ID。", example: "session_01xyz" },
      { name: "endUserID", type: "string", required: "optional", description: "外部终端用户 ID。", example: "ext_user_1001" },
    ],
    requestBodyExample: JSON.stringify({ sessionID: "session_01xyz", endUserID: "ext_user_1001" }, null, 2),
    responseFields: [
      { name: "sessionID", type: "string", required: "required", description: "已删除的会话 ID。" },
      { name: "deleted", type: "boolean", required: "required", description: "是否删除成功。" },
    ],
    errorCodes: [{ httpStatus: 404, code: "SessionNotFound", scenario: "Session 不存在或无权访问" }],
    codeExamples: makeCode("DeleteAgentSession", { sessionID: "session_01xyz", endUserID: "ext_user_1001" }),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify({ sessionID: "session_01xyz", deleted: true }, null, 2),
      },
    ],
  },
  {
    kind: "endpoint",
    id: "ListAgentMessages",
    protocol: "claw-v1",
    groupId: "sessions",
    groupTitle: "会话与消息历史",
    title: "查询会话消息历史",
    actionName: "ListAgentMessages",
    method: "POST",
    path: "/v1/ListAgentMessages",
    fullPath: `${BASE_PREFIX}/ListAgentMessages`,
    summary: "基于 sequence 游标倒序翻页查询会话历史消息，杜绝翻页漏重。",
    description:
      "按 sequence 倒序翻页拉取会话历史消息，自动裁剪书签、已读等前端 UI 内部字段。首次传入 beforeSequence=0 或省略，后续翻页传入响应中的 nextBeforeSequence。",
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      { name: "sessionID", type: "string", required: "required", description: "会话 ID。", example: "session_01xyz" },
      { name: "endUserID", type: "string", required: "optional", description: "外部终端用户 ID。", example: "ext_user_1001" },
      { name: "beforeSequence", type: "int64", required: "optional", description: "游标：只返回 sequence < beforeSequence 的消息；0 或省略表示从最新消息开始。", defaultValue: "0" },
      { name: "limit", type: "integer", required: "optional", description: "返回条数。", defaultValue: "20", constraints: "1 ~ 100" },
      { name: "includeToolCalls", type: "boolean", required: "optional", description: "是否包含工具调用与子智能体过程记录。", defaultValue: "false" },
    ],
    requestBodyExample: JSON.stringify(
      { sessionID: "session_01xyz", endUserID: "ext_user_1001", beforeSequence: 0, limit: 20, includeToolCalls: false },
      null,
      2
    ),
    responseFields: [
      { name: "sessionID", type: "string", required: "required", description: "会话 ID。" },
      { name: "hasMore", type: "boolean", required: "required", description: "是否还有更早的历史消息。" },
      { name: "nextBeforeSequence", type: "int64", required: "required", description: "下一页请求时传入的 beforeSequence 游标。" },
      {
        name: "result",
        type: "array<object>",
        required: "required",
        description: "历史消息列表（按 sequence 倒序）。",
        children: [
          { name: "messageID", type: "string", required: "required", description: "消息 ID。" },
          { name: "runID", type: "string", required: "required", description: "所属 Run ID。" },
          { name: "sequence", type: "int64", required: "required", description: "会话内全局递增序号。" },
          { name: "role", type: "string", required: "required", description: "消息角色。", enumValues: ["User", "Assistant"] },
          { name: "type", type: "string", required: "required", description: "消息事件类型（如 MessageCompleted）。" },
          { name: "content", type: "string", required: "required", description: "消息正文。" },
          { name: "contentFormat", type: "string", required: "required", description: "内容格式（Markdown）。" },
          { name: "attachments", type: "array<object>", required: "optional", description: "用户随消息传入的附件列表。" },
          { name: "artifacts", type: "array<object>", required: "optional", description: "Agent 生成的产物列表。" },
          { name: "createdAt", type: "string", required: "required", description: "消息时间（UTC RFC3339）。" },
        ],
      },
    ],
    errorCodes: [{ httpStatus: 404, code: "SessionNotFound", scenario: "Session 不存在" }],
    codeExamples: makeCode("ListAgentMessages", { sessionID: "session_01xyz", endUserID: "ext_user_1001", beforeSequence: 0, limit: 20, includeToolCalls: false }),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify(
          {
            sessionID: "session_01xyz",
            hasMore: true,
            nextBeforeSequence: 12,
            result: [
              {
                messageID: "agent_msg_01mno",
                runID: "agent_run_01uvw",
                sequence: 15,
                role: "Assistant",
                type: "MessageCompleted",
                content: "根据 2026 年 Q3 财报...",
                contentFormat: "Markdown",
                attachments: [],
                artifacts: [
                  {
                    fileID: "artifact_01pqr",
                    name: "财报风险分析.pdf",
                    artifactType: "agent_generated",
                    mimeType: "application/pdf",
                    size: 102400,
                  },
                ],
                createdAt: "2026-12-08T02:30:12.456Z",
              },
            ],
          },
          null,
          2
        ),
      },
    ],
  },

  // ================= 分组 D：文件与产物 =================
  {
    kind: "endpoint",
    id: "UploadAgentFile",
    protocol: "claw-v1",
    groupId: "files",
    groupTitle: "文件与产物",
    title: "上传对话附件",
    actionName: "UploadAgentFile",
    method: "POST",
    path: "/v1/UploadAgentFile",
    fullPath: `${BASE_PREFIX}/UploadAgentFile`,
    summary: "通过 multipart/form-data 上传本地文件，返回不透明 fileID 供对话接口引用。",
    description:
      "使用 multipart/form-data 上传附件到目标 Agent 附件空间。服务端自动完成文件名校验、防同名覆盖与安全转存，返回不透明 fileID（不暴露任何底层存储路径），供 ChatAgent / CreateAgentRun 的 attachments 引用。",
    isMultipart: true,
    notes: [
      {
        tone: "info",
        title: "公网链接无需预上传",
        content: "若文件或网页已托管在公网 HTTPS 地址，可直接在 ChatAgent 的 attachments 中传 { type: \"url\", url: \"https://...\" }，无需先调用本接口。",
      },
    ],
    headers: COMMON_MULTIPART_HEADERS,
    requestBody: [
      { name: "agentID", type: "string", required: "required", description: "目标已发布 Agent ID。", example: "agent_01abc" },
      { name: "sessionID", type: "string", required: "optional", description: "目标会话 ID；为空时挂到当前用户临时区，发消息时自动关联到新会话。" },
      { name: "endUserID", type: "string", required: "optional", description: "外部终端用户 ID。", example: "ext_user_1001" },
      { name: "file", type: "binary", required: "required", description: "上传的二进制文件内容。", constraints: "单文件建议 ≤ 50MB" },
    ],
    requestBodyExample: JSON.stringify(
      {
        agentID: "agent_01abc",
        sessionID: "session_01xyz",
        endUserID: "ext_user_1001",
        file: "<binary: 2026-Q3-report.pdf>",
      },
      null,
      2
    ),
    responseFields: [
      { name: "fileID", type: "string", required: "required", description: "不透明文件 ID，用于对话 attachments 引用。" },
      { name: "name", type: "string", required: "required", description: "清洗后的文件名。" },
      { name: "fileType", type: "string", required: "required", description: "标准化文件类型（如 pdf、docx、xlsx、image）。" },
      { name: "mimeType", type: "string", required: "required", description: "文件 MIME 类型。" },
      { name: "size", type: "integer", required: "required", description: "文件大小（字节）。" },
      { name: "createdAt", type: "string", required: "required", description: "上传时间（UTC RFC3339）。" },
    ],
    errorCodes: [
      { httpStatus: 400, code: "InvalidParameter", scenario: "文件名非法或文件大小超限（>50MB）" },
      { httpStatus: 404, code: "AgentNotPublished", scenario: "目标 Agent 未发布" },
      { httpStatus: 409, code: "AgentFilesystemUnavailable", scenario: "Agent 绑定存储卷不可用" },
    ],
    codeExamples: {
      curl: `curl --request POST \\
  --url "${BASE_HOST}${BASE_PREFIX}/UploadAgentFile" \\
  --header "Authorization: Bearer $CLAW_API_KEY" \\
  --form "agentID=agent_01abc" \\
  --form "endUserID=ext_user_1001" \\
  --form "file=@./2026-Q3-report.pdf"`,
      python: `import os
import requests

url = "${BASE_HOST}${BASE_PREFIX}/UploadAgentFile"
headers = {"Authorization": f"Bearer {os.environ['CLAW_API_KEY']}"}
data = {"agentID": "agent_01abc", "endUserID": "ext_user_1001"}

with open("./2026-Q3-report.pdf", "rb") as f:
    resp = requests.post(url, headers=headers, data=data, files={"file": f}, timeout=120)
    resp.raise_for_status()
    print(resp.json())`,
      typescript: `import fs from "node:fs";

const form = new FormData();
form.append("agentID", "agent_01abc");
form.append("endUserID", "ext_user_1001");
form.append("file", new Blob([fs.readFileSync("./2026-Q3-report.pdf")]), "2026-Q3-report.pdf");

const res = await fetch("${BASE_HOST}${BASE_PREFIX}/UploadAgentFile", {
  method: "POST",
  headers: { Authorization: \`Bearer \${process.env.CLAW_API_KEY}\` },
  body: form,
});
console.log(await res.json());`,
      go: `// 使用 multipart.NewWriter 写入 agentID、endUserID 与 file 字段并 POST 至 ${BASE_PREFIX}/UploadAgentFile`,
    },
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify(
          {
            fileID: "file_01def",
            name: "2026-Q3-report.pdf",
            fileType: "pdf",
            mimeType: "application/pdf",
            size: 1048576,
            createdAt: "2026-12-08T02:29:00Z",
          },
          null,
          2
        ),
      },
    ],
  },
  {
    kind: "endpoint",
    id: "ListAgentFiles",
    protocol: "claw-v1",
    groupId: "files",
    groupTitle: "文件与产物",
    title: "列出会话文件与生成物",
    actionName: "ListAgentFiles",
    method: "POST",
    path: "/v1/ListAgentFiles",
    fullPath: `${BASE_PREFIX}/ListAgentFiles`,
    summary: "列出指定 Session 下的用户上传附件与 Agent 生成产物。",
    description: "查询会话关联的所有文件清单，支持通过 artifactType 过滤仅看用户附件或仅看 Agent 生成物。",
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      { name: "sessionID", type: "string", required: "required", description: "会话 ID。", example: "session_01xyz" },
      { name: "endUserID", type: "string", required: "optional", description: "外部终端用户 ID。", example: "ext_user_1001" },
      {
        name: "artifactType",
        type: "string",
        required: "optional",
        description: "可选过滤；为空时返回全部类型。",
        enumValues: ["attachment", "agent_generated"],
      },
    ],
    requestBodyExample: JSON.stringify({ sessionID: "session_01xyz", endUserID: "ext_user_1001", artifactType: "" }, null, 2),
    responseFields: [
      {
        name: "result",
        type: "array<object>",
        required: "required",
        description: "文件与生成物列表。",
        children: [
          { name: "fileID", type: "string", required: "required", description: "文件 ID。" },
          { name: "name", type: "string", required: "required", description: "文件名称。" },
          { name: "artifactType", type: "string", required: "required", description: "文件分类。", enumValues: ["attachment", "agent_generated"] },
          { name: "mimeType", type: "string", required: "required", description: "MIME 类型。" },
          { name: "size", type: "integer", required: "required", description: "文件大小（字节）。" },
          { name: "runID", type: "string", required: "optional", description: "关联的 Run ID。" },
          { name: "createdAt", type: "string", required: "required", description: "创建时间。" },
        ],
      },
    ],
    errorCodes: [{ httpStatus: 404, code: "SessionNotFound", scenario: "Session 不存在或无权访问" }],
    codeExamples: makeCode("ListAgentFiles", { sessionID: "session_01xyz", endUserID: "ext_user_1001", artifactType: "" }),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify(
          {
            result: [
              {
                fileID: "artifact_01pqr",
                name: "财报风险分析.pdf",
                artifactType: "agent_generated",
                mimeType: "application/pdf",
                size: 102400,
                runID: "agent_run_01uvw",
                createdAt: "2026-12-08T02:30:10Z",
              },
            ],
          },
          null,
          2
        ),
      },
    ],
  },
  {
    kind: "endpoint",
    id: "GetAgentFileDownloadURL",
    protocol: "claw-v1",
    groupId: "files",
    groupTitle: "文件与产物",
    title: "获取文件临时下载链接",
    actionName: "GetAgentFileDownloadURL",
    method: "POST",
    path: "/v1/GetAgentFileDownloadURL",
    fullPath: `${BASE_PREFIX}/GetAgentFileDownloadURL`,
    summary: "凭 fileID 获取对外可访问的短时效预签名下载 URL。",
    description: "校验 API Key、sessionID 与 endUserID 归属后，生成短时效公网预签名下载链接（含过期时间 expiresAt）。",
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      { name: "sessionID", type: "string", required: "required", description: "所属会话 ID。", example: "session_01xyz" },
      { name: "fileID", type: "string", required: "required", description: "目标文件或产物 fileID。", example: "artifact_01pqr" },
      { name: "endUserID", type: "string", required: "optional", description: "外部终端用户 ID。", example: "ext_user_1001" },
    ],
    requestBodyExample: JSON.stringify({ sessionID: "session_01xyz", fileID: "artifact_01pqr", endUserID: "ext_user_1001" }, null, 2),
    responseFields: [
      { name: "fileID", type: "string", required: "required", description: "文件 ID。" },
      { name: "name", type: "string", required: "required", description: "文件名。" },
      { name: "mimeType", type: "string", required: "required", description: "MIME 类型。" },
      { name: "size", type: "integer", required: "required", description: "文件字节数。" },
      { name: "downloadURL", type: "string", required: "required", description: "短时效预签名 HTTPS 下载链接。" },
      { name: "expiresAt", type: "string", required: "required", description: "链接过期时间（UTC RFC3339）。" },
    ],
    errorCodes: [
      { httpStatus: 403, code: "Forbidden", scenario: "无权访问该文件" },
      { httpStatus: 404, code: "FileNotFound", scenario: "文件不存在或已删除" },
    ],
    codeExamples: makeCode("GetAgentFileDownloadURL", { sessionID: "session_01xyz", fileID: "artifact_01pqr", endUserID: "ext_user_1001" }),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify(
          {
            fileID: "artifact_01pqr",
            name: "财报风险分析.pdf",
            mimeType: "application/pdf",
            size: 102400,
            downloadURL: "https://storage.example.com/presigned/artifact_01pqr?X-Amz-Expires=900",
            expiresAt: "2026-12-08T02:45:00Z",
          },
          null,
          2
        ),
      },
    ],
  },
  {
    kind: "endpoint",
    id: "DeleteAgentFile",
    protocol: "claw-v1",
    groupId: "files",
    groupTitle: "文件与产物",
    title: "删除会话文件 / 生成物",
    actionName: "DeleteAgentFile",
    method: "POST",
    path: "/v1/DeleteAgentFile",
    fullPath: `${BASE_PREFIX}/DeleteAgentFile`,
    summary: "删除指定会话中的附件或 Agent 生成产物。",
    description: "校验归属后物理删除存储对象并清理元数据记录。",
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      { name: "sessionID", type: "string", required: "required", description: "所属会话 ID。", example: "session_01xyz" },
      { name: "fileID", type: "string", required: "required", description: "待删除文件 ID。", example: "artifact_01pqr" },
      { name: "endUserID", type: "string", required: "optional", description: "外部终端用户 ID。", example: "ext_user_1001" },
    ],
    requestBodyExample: JSON.stringify({ sessionID: "session_01xyz", fileID: "artifact_01pqr", endUserID: "ext_user_1001" }, null, 2),
    responseFields: [
      { name: "fileID", type: "string", required: "required", description: "已删除的文件 ID。" },
      { name: "deleted", type: "boolean", required: "required", description: "删除结果。" },
    ],
    errorCodes: [{ httpStatus: 404, code: "FileNotFound", scenario: "文件不存在或已删除" }],
    codeExamples: makeCode("DeleteAgentFile", { sessionID: "session_01xyz", fileID: "artifact_01pqr", endUserID: "ext_user_1001" }),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify({ fileID: "artifact_01pqr", deleted: true }, null, 2),
      },
    ],
  },
];

const groups: ApiNavGroup[] = [
  {
    id: "guide",
    title: "接入指南",
    items: guides.map((g) => ({ id: g.id, title: g.title, kind: "guide" })),
  },
  {
    id: "agents",
    title: "Agent 发现",
    badge: "2",
    items: endpoints.filter((e) => e.groupId === "agents").map((e) => ({
      id: e.id,
      title: e.title,
      shortLabel: e.actionName,
      kind: "endpoint",
      method: e.method,
      isStreaming: e.isStreaming,
    })),
  },
  {
    id: "chat-runs",
    title: "对话与运行",
    badge: "5",
    items: endpoints.filter((e) => e.groupId === "chat-runs").map((e) => ({
      id: e.id,
      title: e.title,
      shortLabel: e.actionName,
      kind: "endpoint",
      method: e.method,
      isStreaming: e.isStreaming,
    })),
  },
  {
    id: "sessions",
    title: "会话与消息历史",
    badge: "6",
    items: endpoints.filter((e) => e.groupId === "sessions").map((e) => ({
      id: e.id,
      title: e.title,
      shortLabel: e.actionName,
      kind: "endpoint",
      method: e.method,
      isStreaming: e.isStreaming,
    })),
  },
  {
    id: "files",
    title: "文件与产物",
    badge: "4",
    items: endpoints.filter((e) => e.groupId === "files").map((e) => ({
      id: e.id,
      title: e.title,
      shortLabel: e.actionName,
      kind: "endpoint",
      method: e.method,
      isStreaming: e.isStreaming,
    })),
  },
];

const items: Record<string, ApiDocItem> = {};
for (const g of guides) items[g.id] = g;
for (const e of endpoints) items[e.id] = e;

export const CLAW_V1_BUNDLE: ApiProtocolBundle = {
  id: "claw-v1",
  label: "Claw 原生 API (v1)",
  shortLabel: "Claw v1",
  version: "v1.0",
  baseUrlPlaceholder: BASE_HOST,
  pathPrefix: BASE_PREFIX,
  groups,
  items,
  orderedIds: groups.flatMap((g) => g.items.map((item) => item.id)),
};
