import type { ApiDocItem, ApiEndpointDoc, ApiGuideDoc, ApiNavGroup, ApiParamField, ApiProtocolBundle, HttpMethod } from "./types";

const BASE_HOST = "https://api.nexus-af.rowandi.top";
const OPENAI_PREFIX = "/appforge/openapi/agentickit/openai/v1";

const OPENAI_HEADERS: ApiParamField[] = [
  {
    name: "Authorization",
    type: "string",
    required: "required",
    description: "Bearer 鉴权令牌（项目 API Key）。",
    example: "Bearer ak_live_9f8e7d6c5b4a...",
  },
  {
    name: "Content-Type",
    type: "string",
    required: "required",
    description: "JSON 请求体固定为 application/json。",
    defaultValue: "application/json",
  },
  {
    name: "X-End-User-ID",
    type: "string",
    required: "optional",
    description: "外部终端用户标识（若请求体传 user 字段则以请求体优先）。",
    constraints: "≤ 128 字符",
  },
];

function makeRestCode(method: HttpMethod, path: string, bodyObj?: Record<string, unknown>) {
  const cleanPath = path.replace(/^\/v1/, "");
  const url = `${BASE_HOST}${OPENAI_PREFIX}${cleanPath}`;
  const jsonBody = bodyObj ? JSON.stringify(bodyObj, null, 2) : "";

  const curl = bodyObj
    ? `curl --request ${method} \\
  --url "${url}" \\
  --header "Authorization: Bearer $CLAW_API_KEY" \\
  --header "Content-Type: application/json" \\
  --data '${jsonBody}'`
    : `curl --request ${method} \\
  --url "${url}" \\
  --header "Authorization: Bearer $CLAW_API_KEY"`;

  const python = bodyObj
    ? `import os, requests

resp = requests.${method.toLowerCase()}(
    "${url}",
    headers={"Authorization": f"Bearer {os.environ['CLAW_API_KEY']}"},
    json=${jsonBody.replace(/\btrue\b/g, "True").replace(/\bfalse\b/g, "False").replace(/\bnull\b/g, "None")},
    timeout=60,
)
print(resp.json())`
    : `import os, requests

resp = requests.${method.toLowerCase()}(
    "${url}",
    headers={"Authorization": f"Bearer {os.environ['CLAW_API_KEY']}"},
    timeout=60,
)
print(resp.json())`;

  const typescript = bodyObj
    ? `const res = await fetch("${url}", {
  method: "${method}",
  headers: {
    "Authorization": \`Bearer \${process.env.CLAW_API_KEY}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify(${jsonBody}),
});
console.log(await res.json());`
    : `const res = await fetch("${url}", {
  method: "${method}",
  headers: { "Authorization": \`Bearer \${process.env.CLAW_API_KEY}\` },
});
console.log(await res.json());`;

  const go = `// HTTP ${method} ${url} (Authorization: Bearer <API_KEY>)`;
  return { curl, python, typescript, go };
}

const guides: ApiGuideDoc[] = [
  {
    kind: "guide",
    id: "openai-quickstart",
    protocol: "openai-compat",
    groupId: "guide",
    groupTitle: "接入指南",
    title: "快速开始",
    summary: "通过标准 RESTful 路径与 snake_case 协议，使用 OpenAI 官方 Python / TypeScript / Go SDK 或 LangChain 直接调用已发布 Claw Agent。",
    badge: "OpenAI Responses API",
    sections: [
      {
        id: "sdk-example",
        title: "OpenAI 官方 Python SDK 示例",
        paragraphs: [
          "只需将 OpenAI SDK 的 base_url 指向平台 OpenAI 兼容网关前缀，并将 api_key 替换为项目 API Key，即可零代码改造调用已发布 Claw Agent。",
        ],
        codeBlocks: [
          {
            label: "Python（openai >= 1.x）",
            language: "python",
            code: `from openai import OpenAI

client = OpenAI(
    base_url="${BASE_HOST}${OPENAI_PREFIX}",
    api_key="<YOUR_PROJECT_API_KEY>",
)

# 1. 创建有状态会话（可选，也可省略让服务端自动创建）
conv = client.conversations.create()

# 2. 流式调用已发布 Agent（支持多轮有状态上下文）
with client.responses.stream(
    model="agent_01abc",
    conversation=conv.id,
    user="ext_user_1001",
    input="请帮我分析这份财报的核心风险点",
) as stream:
    for event in stream:
        if event.type == "response.output_text.delta":
            print(event.delta, end="", flush=True)`,
          },
        ],
      },
      {
        id: "concept-mapping",
        title: "核心概念 1:1 映射表",
        table: {
          headers: ["OpenAI Responses API 概念", "AgenticKit 内部实体", "说明"],
          rows: [
            ["model", "agentID", "直接传已发布 agent_xxx"],
            ["conversation / previous_response_id", "sessionID / 上一轮 runID", "原生服务端有状态会话，免传全量历史"],
            ["response.id", "runID", "单次执行 Run，支持 background: true 异步执行"],
            ["user（或 X-End-User-ID）", "endUserID", "映射为 32 位 eu_<hash> 实现 Session / Memory / Workspace 隔离"],
            ["file_id", "fileID", "屏蔽内部 filesystemID / workspaceURI / s3://"],
            ["sequence_number + starting_after", "Redis Stream 游标", "原生支持断线续传"],
          ],
        },
      },
      {
        id: "capability-mapping",
        title: "AgenticKit 特有能力映射规则",
        bullets: [
          {
            title: "服务端工具闭环",
            detail: "MCP / OpenAPI → mcp_call；Sandbox 代码执行 → code_interpreter_call；知识库/数据库/本体/术语库检索 → file_search_call。全部在服务端闭环完成，不触发客户端 function calling 报错。",
          },
          {
            title: "澄清挂起（Clarification）",
            detail: "status 返回 \"incomplete\"，incomplete_details.reason 为 \"clarification_required\"；调用方在同一 conversation 发送下一条 input 时自动路由为澄清回答恢复执行。",
          },
          {
            title: "生成物（ArtifactGenerated）",
            detail: "写入 output_text.annotations（含 file_id 与 filename），通过 GET /v1/files/{file_id}/content 下载。",
          },
        ],
      },
    ],
  },
  {
    kind: "guide",
    id: "openai-common-headers",
    protocol: "openai-compat",
    groupId: "guide",
    groupTitle: "接入指南",
    title: "公共请求头",
    summary: "说明 OpenAI Responses 兼容层的统一鉴权请求头规范，以及终端用户上下文透传优先级。",
    sections: [
      {
        id: "headers",
        title: "公共请求头规范",
        paragraphs: [
          "OpenAI 兼容接口同样经由平台 APISIX 网关统一校验 API Key 合法性。当使用 OpenAI 官方 SDK 时，传入的 api_key 会自动作为 Bearer Token 写入 Authorization 请求头。",
        ],
        table: {
          headers: ["Header", "必填", "说明"],
          rows: [
            ["Authorization", "是", "Bearer <API_KEY>，由控制台「API Key管理」签发。"],
            ["Content-Type", "是", "JSON 请求体固定为 application/json（文件上传接口为 multipart/form-data）。"],
            ["X-End-User-ID", "否", "外部终端用户标识（≤128 字符）；若请求体同时传入 user 字段，则以请求体中的 user 优先。"],
          ],
        },
        callout: {
          tone: "info",
          title: "多终端用户隔离",
          content:
            "当同一项目 API Key 服务多个外部用户时，请传递请求体 user 字段或 X-End-User-ID 请求头，以确保不同用户的会话、文件与记忆互相隔离。",
        },
      },
    ],
  },
  {
    kind: "guide",
    id: "openai-error-codes",
    protocol: "openai-compat",
    groupId: "guide",
    groupTitle: "接入指南",
    title: "错误码",
    summary: "说明 OpenAI Responses 兼容层的标准错误响应体结构，以及常见 HTTP 状态码与错误类型。",
    sections: [
      {
        id: "error-format",
        title: "错误响应结构",
        codeBlocks: [
          {
            label: "OpenAI 兼容错误响应 JSON 示例",
            language: "json",
            code: `{
  "error": {
    "message": "Agent is not published",
    "type": "invalid_request_error",
    "code": "AgentNotPublished"
  }
}`,
          },
        ],
      },
      {
        id: "error-table",
        title: "常见状态码与错误码对照表",
        table: {
          headers: ["HTTP 状态码", "错误码 / 类型", "触发场景"],
          rows: [
            ["400", "invalid_request_error", "参数缺失、格式非法或模型/Agent 参数不合法"],
            ["401", "authentication_error", "API Key 缺失、无效或已过期"],
            ["403", "permission_denied", "API Key 无权访问目标 Agent、会话或文件"],
            ["404", "not_found_error", "Agent / Conversation / Response / File 不存在或未发布"],
            ["409", "conflict_error", "同一会话已有运行中的任务（SessionBusy）或存储卷不可用"],
            ["429", "rate_limit_error", "触发网关或模型调用限流"],
            ["500", "server_error", "服务端内部异常"],
            ["503", "service_unavailable", "底层存储、沙箱或事件流依赖暂不可用"],
          ],
          searchable: true,
          filterColumnIndex: 0,
        },
      },
    ],
  },
];

const endpoints: ApiEndpointDoc[] = [
  // Models
  {
    kind: "endpoint",
    id: "openai-list-models",
    protocol: "openai-compat",
    groupId: "models",
    groupTitle: "Models（Agent 发现）",
    title: "列出已发布 Agent（Models）",
    actionName: "GET /v1/models",
    method: "GET",
    path: "/v1/models",
    fullPath: `${OPENAI_PREFIX}/models`,
    summary: "列出当前项目下所有已发布 Agent（id 即 agentID，object=\"model\"）。",
    description: "复用 ListAgents 能力，返回兼容 OpenAI Models 格式的列表，可直接供官方 SDK 与第三方框架枚举可用智能体。",
    headers: OPENAI_HEADERS,
    responseFields: [
      { name: "object", type: "string", required: "required", description: "固定为 list。" },
      {
        name: "data",
        type: "array<object>",
        required: "required",
        description: "模型（Agent）列表。",
        children: [
          { name: "id", type: "string", required: "required", description: "对应 agentID（如 agent_01abc）。" },
          { name: "object", type: "string", required: "required", description: "固定为 model。" },
          { name: "owned_by", type: "string", required: "required", description: "固定为 agentic-kit。" },
        ],
      },
    ],
    errorCodes: [{ httpStatus: 401, code: "Unauthorized", scenario: "API Key 无效" }],
    codeExamples: makeRestCode("GET", "/v1/models"),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify(
          {
            object: "list",
            data: [{ id: "agent_01abc", object: "model", created: 1796112000, owned_by: "agentic-kit" }],
          },
          null,
          2
        ),
      },
    ],
  },
  {
    kind: "endpoint",
    id: "openai-get-model",
    protocol: "openai-compat",
    groupId: "models",
    groupTitle: "Models（Agent 发现）",
    title: "获取单个 Agent 元信息",
    actionName: "GET /v1/models/{model}",
    method: "GET",
    path: "/v1/models/{model}",
    fullPath: `${OPENAI_PREFIX}/models/{model}`,
    summary: "查询单个已发布 Agent 的 Model 描述对象。",
    description: "复用 GetAgent，传入路径参数 model（即 agentID）。",
    headers: OPENAI_HEADERS,
    pathParams: [{ name: "model", type: "string", required: "required", description: "已发布 Agent ID。", example: "agent_01abc" }],
    responseFields: [
      { name: "id", type: "string", required: "required", description: "agentID。" },
      { name: "object", type: "string", required: "required", description: "model。" },
      { name: "owned_by", type: "string", required: "required", description: "agentic-kit。" },
    ],
    errorCodes: [{ httpStatus: 404, code: "AgentNotFound", scenario: "Agent 不存在或未发布" }],
    codeExamples: makeRestCode("GET", "/v1/models/agent_01abc"),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify({ id: "agent_01abc", object: "model", created: 1796112000, owned_by: "agentic-kit" }, null, 2),
      },
    ],
  },

  // Responses
  {
    kind: "endpoint",
    id: "openai-create-response",
    protocol: "openai-compat",
    groupId: "responses",
    groupTitle: "Responses（对话与运行）",
    title: "发起对话 / 运行（Responses）",
    actionName: "POST /v1/responses",
    method: "POST",
    path: "/v1/responses",
    fullPath: `${OPENAI_PREFIX}/responses`,
    summary: "核心兼容入口：支持 stream=true（SSE）、stream=false（同步等待）及 background=true（异步返回）。",
    description:
      "支持字符串简化 input 或结构化多模态 content 数组（input_text / input_file / input_image）。省略 conversation 与 previous_response_id 时自动新建会话并在响应 conversation.id 返回。",
    isStreaming: true,
    badge: "核心兼容",
    headers: OPENAI_HEADERS,
    requestBody: [
      { name: "model", type: "string", required: "required", description: "目标已发布 Agent ID。", example: "agent_01abc" },
      { name: "conversation", type: "string", required: "optional", description: "会话 ID（对应 sessionID）；省略时自动创建。", example: "session_01xyz" },
      { name: "user", type: "string", required: "optional", description: "外部终端用户标识（对应 endUserID）。", example: "ext_user_1001" },
      { name: "stream", type: "boolean", required: "optional", description: "是否返回 SSE 流式响应。", defaultValue: "false" },
      { name: "background", type: "boolean", required: "optional", description: "设为 true 时异步执行并立即返回 queued/in_progress。", defaultValue: "false" },
      { name: "input", type: "string | array<object>", required: "required", description: "纯文本字符串或 OpenAI Responses 格式输入数组。" },
      {
        name: "reasoning",
        type: "object",
        required: "optional",
        description: "控制是否返回思考摘要。",
        children: [{ name: "summary", type: "string", required: "optional", description: "传 auto 开启推理摘要。", enumValues: ["auto", "none"] }],
      },
      { name: "metadata", type: "object", required: "optional", description: "支持传入 request_id（幂等）与 user_location。" },
    ],
    requestBodyExample: JSON.stringify(
      {
        model: "agent_01abc",
        conversation: "session_01xyz",
        user: "ext_user_1001",
        stream: true,
        background: false,
        input: [
          {
            role: "user",
            content: [
              { type: "input_text", text: "请分析这份财报的核心风险点" },
              { type: "input_file", file_id: "file_01def" },
            ],
          },
        ],
        reasoning: { summary: "auto" },
        metadata: { request_id: "req_20261208_0001", user_location: "Asia/Shanghai" },
      },
      null,
      2
    ),
    responseFields: [
      { name: "id", type: "string", required: "required", description: "对应 runID。" },
      { name: "object", type: "string", required: "required", description: "固定为 response。" },
      { name: "status", type: "string", required: "required", description: "状态。", enumValues: ["completed", "in_progress", "queued", "incomplete", "cancelled", "failed"] },
      { name: "model", type: "string", required: "required", description: "agentID。" },
      { name: "conversation", type: "object", required: "required", description: "{ id: sessionID }。" },
      { name: "output", type: "array<object>", required: "required", description: "包含 reasoning、工具调用 item 与 message output_text（含产物 annotations）。" },
      { name: "usage", type: "object", required: "optional", description: "{ input_tokens, output_tokens, total_tokens }。" },
    ],
    errorCodes: [
      { httpStatus: 404, code: "AgentNotPublished", scenario: "目标 Agent 未发布" },
      { httpStatus: 409, code: "SessionBusy", scenario: "会话已有运行中任务" },
    ],
    codeExamples: makeRestCode("POST", "/v1/responses", {
      model: "agent_01abc",
      conversation: "session_01xyz",
      user: "ext_user_1001",
      stream: true,
      input: "请帮我分析这份财报的核心风险点",
    }),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify(
          {
            id: "agent_run_01uvw",
            object: "response",
            created_at: 1796697000,
            status: "completed",
            model: "agent_01abc",
            conversation: { id: "session_01xyz" },
            output: [
              {
                id: "agent_msg_01mno",
                type: "message",
                role: "assistant",
                status: "completed",
                content: [
                  {
                    type: "output_text",
                    text: "根据 2026 年 Q3 财报，核心风险点如下：...",
                    annotations: [
                      { type: "container_file_citation", file_id: "artifact_01pqr", filename: "财报风险分析.pdf" },
                    ],
                  },
                ],
              },
            ],
            usage: { input_tokens: 1820, output_tokens: 640, total_tokens: 2460 },
            incomplete_details: null,
            error: null,
          },
          null,
          2
        ),
      },
    ],
    sseMockFrames: [
      { id: "1", event: "response.created", delayMs: 220, data: { type: "response.created", response: { id: "agent_run_01uvw", status: "in_progress" } } },
      { id: "2", event: "response.output_text.delta", delayMs: 360, data: { type: "response.output_text.delta", delta: "根据 2026 年 Q3 财报，核心风险点如下：\n" } },
      { id: "3", event: "response.output_text.delta", delayMs: 360, data: { type: "response.output_text.delta", delta: "1. 应收账款周转天数同比增加；2. 经营现金流承压。" } },
      { id: "4", event: "response.completed", delayMs: 300, data: { type: "response.completed", response: { id: "agent_run_01uvw", status: "completed", usage: { total_tokens: 2460 } } } },
    ],
  },
  {
    kind: "endpoint",
    id: "openai-get-response",
    protocol: "openai-compat",
    groupId: "responses",
    groupTitle: "Responses（对话与运行）",
    title: "查询 / 续传 Response",
    actionName: "GET /v1/responses/{response_id}",
    method: "GET",
    path: "/v1/responses/{response_id}",
    fullPath: `${OPENAI_PREFIX}/responses/{response_id}`,
    summary: "轮询 Run 状态与结果；传 ?stream=true&starting_after=<seq> 时升级为 SSE 续传。",
    description: "对应 GetAgentRun 与 StreamAgentRun。",
    isStreaming: true,
    headers: OPENAI_HEADERS,
    pathParams: [{ name: "response_id", type: "string", required: "required", description: "Run ID。", example: "agent_run_01uvw" }],
    queryParams: [
      { name: "stream", type: "boolean", required: "optional", description: "传 true 时升级为 SSE 流式续传。" },
      { name: "starting_after", type: "integer", required: "optional", description: "起始事件 sequence 游标。" },
    ],
    responseFields: [
      { name: "id", type: "string", required: "required", description: "runID。" },
      { name: "status", type: "string", required: "required", description: "执行状态。" },
      { name: "output", type: "array<object>", required: "optional", description: "输出内容列表。" },
    ],
    errorCodes: [{ httpStatus: 404, code: "RunNotFound", scenario: "Run 不存在" }],
    codeExamples: makeRestCode("GET", "/v1/responses/agent_run_01uvw"),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify({ id: "agent_run_01uvw", object: "response", status: "completed", output: [] }, null, 2),
      },
    ],
  },
  {
    kind: "endpoint",
    id: "openai-cancel-response",
    protocol: "openai-compat",
    groupId: "responses",
    groupTitle: "Responses（对话与运行）",
    title: "取消运行中的 Response",
    actionName: "POST /v1/responses/{response_id}/cancel",
    method: "POST",
    path: "/v1/responses/{response_id}/cancel",
    fullPath: `${OPENAI_PREFIX}/responses/{response_id}/cancel`,
    summary: "停止运行中的 Run，幂等返回 status=\"cancelled\"。",
    description: "对应 StopAgentSession / StopAgentRun。",
    headers: OPENAI_HEADERS,
    pathParams: [{ name: "response_id", type: "string", required: "required", description: "Run ID。", example: "agent_run_01uvw" }],
    responseFields: [
      { name: "id", type: "string", required: "required", description: "runID。" },
      { name: "status", type: "string", required: "required", description: "cancelled。" },
    ],
    errorCodes: [{ httpStatus: 404, code: "RunNotFound", scenario: "Run 不存在" }],
    codeExamples: makeRestCode("POST", "/v1/responses/agent_run_01uvw/cancel", {}),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify({ id: "agent_run_01uvw", object: "response", status: "cancelled" }, null, 2),
      },
    ],
  },

  // Conversations
  {
    kind: "endpoint",
    id: "openai-create-conversation",
    protocol: "openai-compat",
    groupId: "conversations",
    groupTitle: "Conversations（会话与历史）",
    title: "创建会话（Conversation）",
    actionName: "POST /v1/conversations",
    method: "POST",
    path: "/v1/conversations",
    fullPath: `${OPENAI_PREFIX}/conversations`,
    summary: "显式创建有状态会话，返回 { id: \"session_xxx\", object: \"conversation\" }。",
    description: "对应 CreateAgentSession。",
    headers: OPENAI_HEADERS,
    requestBody: [
      { name: "metadata", type: "object", required: "optional", description: "可选传入 agent_id、name 等元数据。" },
    ],
    requestBodyExample: JSON.stringify({ metadata: { agent_id: "agent_01abc", name: "2026 Q3 财报分析" } }, null, 2),
    responseFields: [
      { name: "id", type: "string", required: "required", description: "sessionID。" },
      { name: "object", type: "string", required: "required", description: "conversation。" },
      { name: "created_at", type: "integer", required: "required", description: "Unix 秒级时间戳。" },
    ],
    errorCodes: [{ httpStatus: 400, code: "InvalidParameter", scenario: "参数非法" }],
    codeExamples: makeRestCode("POST", "/v1/conversations", {}),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify({ id: "session_01xyz", object: "conversation", created_at: 1796696400 }, null, 2),
      },
    ],
  },
  {
    kind: "endpoint",
    id: "openai-get-conversation",
    protocol: "openai-compat",
    groupId: "conversations",
    groupTitle: "Conversations（会话与历史）",
    title: "获取会话详情",
    actionName: "GET /v1/conversations/{conversation_id}",
    method: "GET",
    path: "/v1/conversations/{conversation_id}",
    fullPath: `${OPENAI_PREFIX}/conversations/{conversation_id}`,
    summary: "获取指定会话元数据。",
    description: "对应 GetAgentSession。",
    headers: OPENAI_HEADERS,
    pathParams: [{ name: "conversation_id", type: "string", required: "required", description: "会话 ID。", example: "session_01xyz" }],
    responseFields: [
      { name: "id", type: "string", required: "required", description: "sessionID。" },
      { name: "object", type: "string", required: "required", description: "conversation。" },
      { name: "created_at", type: "integer", required: "required", description: "创建时间。" },
    ],
    errorCodes: [{ httpStatus: 404, code: "SessionNotFound", scenario: "会话不存在" }],
    codeExamples: makeRestCode("GET", "/v1/conversations/session_01xyz"),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify({ id: "session_01xyz", object: "conversation", created_at: 1796696400 }, null, 2),
      },
    ],
  },
  {
    kind: "endpoint",
    id: "openai-delete-conversation",
    protocol: "openai-compat",
    groupId: "conversations",
    groupTitle: "Conversations（会话与历史）",
    title: "删除会话",
    actionName: "DELETE /v1/conversations/{conversation_id}",
    method: "DELETE",
    path: "/v1/conversations/{conversation_id}",
    fullPath: `${OPENAI_PREFIX}/conversations/{conversation_id}`,
    summary: "删除指定会话。",
    description: "对应 DeleteAgentSession。",
    headers: OPENAI_HEADERS,
    pathParams: [{ name: "conversation_id", type: "string", required: "required", description: "会话 ID。", example: "session_01xyz" }],
    responseFields: [
      { name: "id", type: "string", required: "required", description: "sessionID。" },
      { name: "deleted", type: "boolean", required: "required", description: "是否成功删除。" },
    ],
    errorCodes: [{ httpStatus: 404, code: "SessionNotFound", scenario: "会话不存在" }],
    codeExamples: makeRestCode("DELETE", "/v1/conversations/session_01xyz"),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify({ id: "session_01xyz", object: "conversation.deleted", deleted: true }, null, 2),
      },
    ],
  },
  {
    kind: "endpoint",
    id: "openai-list-conversation-items",
    protocol: "openai-compat",
    groupId: "conversations",
    groupTitle: "Conversations（会话与历史）",
    title: "查询会话历史 Items",
    actionName: "GET /v1/conversations/{conversation_id}/items",
    method: "GET",
    path: "/v1/conversations/{conversation_id}/items",
    fullPath: `${OPENAI_PREFIX}/conversations/{conversation_id}/items`,
    summary: "游标分页查询会话历史消息与工具记录。",
    description: "对应 ListAgentMessages，支持 limit、after 与 order 参数。",
    headers: OPENAI_HEADERS,
    pathParams: [{ name: "conversation_id", type: "string", required: "required", description: "会话 ID。", example: "session_01xyz" }],
    queryParams: [
      { name: "limit", type: "integer", required: "optional", description: "每页条数。", defaultValue: "20" },
      { name: "after", type: "string", required: "optional", description: "游标 ID。" },
      { name: "order", type: "string", required: "optional", description: "排序方向。", enumValues: ["desc", "asc"] },
    ],
    responseFields: [
      { name: "object", type: "string", required: "required", description: "list。" },
      { name: "data", type: "array<object>", required: "required", description: "历史 Item 列表。" },
      { name: "has_more", type: "boolean", required: "required", description: "是否有下一页。" },
    ],
    errorCodes: [{ httpStatus: 404, code: "SessionNotFound", scenario: "会话不存在" }],
    codeExamples: makeRestCode("GET", "/v1/conversations/session_01xyz/items?limit=20"),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify({ object: "list", data: [], has_more: false }, null, 2),
      },
    ],
  },

  // Files
  {
    kind: "endpoint",
    id: "openai-upload-file",
    protocol: "openai-compat",
    groupId: "files",
    groupTitle: "Files（文件与产物）",
    title: "上传文件（Files API）",
    actionName: "POST /v1/files",
    method: "POST",
    path: "/v1/files",
    fullPath: `${OPENAI_PREFIX}/files`,
    summary: "标准 multipart/form-data 文件上传（purpose=\"user_data\"，可选 agent_id）。",
    description: "对应 UploadAgentFile。优先读取 Header X-Agent-ID 或表单字段 agent_id 直写目标存储卷；未传时写入项目默认存储卷并在调用 /v1/responses 时自动关联。",
    isMultipart: true,
    headers: OPENAI_HEADERS,
    requestBody: [
      { name: "file", type: "binary", required: "required", description: "二进制文件（≤ 50MB）。" },
      { name: "purpose", type: "string", required: "required", description: "用途标记。", defaultValue: "user_data" },
      { name: "agent_id", type: "string", required: "optional", description: "目标 Agent ID。" },
    ],
    responseFields: [
      { name: "id", type: "string", required: "required", description: "file_id。" },
      { name: "object", type: "string", required: "required", description: "file。" },
      { name: "bytes", type: "integer", required: "required", description: "字节大小。" },
      { name: "filename", type: "string", required: "required", description: "文件名。" },
    ],
    errorCodes: [{ httpStatus: 400, code: "InvalidParameter", scenario: "文件大小超限或格式非法" }],
    codeExamples: {
      curl: `curl -X POST "${BASE_HOST}${OPENAI_PREFIX}/files" \\
  -H "Authorization: Bearer $CLAW_API_KEY" \\
  -F "purpose=user_data" \\
  -F "agent_id=agent_01abc" \\
  -F "file=@./2026-Q3-report.pdf"`,
      python: `from openai import OpenAI
client = OpenAI(base_url="${BASE_HOST}${OPENAI_PREFIX}", api_key="<YOUR_KEY>")
uploaded = client.files.create(file=open("./2026-Q3-report.pdf", "rb"), purpose="user_data")
print(uploaded.id)`,
      typescript: `// 使用 FormData POST 至 ${OPENAI_PREFIX}/files`,
      go: `// 使用 multipart POST 至 ${OPENAI_PREFIX}/files`,
    },
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify(
          { id: "file_01def", object: "file", bytes: 1048576, created_at: 1796696940, filename: "2026-Q3-report.pdf", purpose: "user_data" },
          null,
          2
        ),
      },
    ],
  },
  {
    kind: "endpoint",
    id: "openai-get-file",
    protocol: "openai-compat",
    groupId: "files",
    groupTitle: "Files（文件与产物）",
    title: "查询文件元数据",
    actionName: "GET /v1/files/{file_id}",
    method: "GET",
    path: "/v1/files/{file_id}",
    fullPath: `${OPENAI_PREFIX}/files/{file_id}`,
    summary: "查询上传附件或 Agent 生成产物的元数据。",
    description: "传入 file_id 获取文件名、大小、创建时间等信息。",
    headers: OPENAI_HEADERS,
    pathParams: [{ name: "file_id", type: "string", required: "required", description: "文件 ID。", example: "artifact_01pqr" }],
    responseFields: [
      { name: "id", type: "string", required: "required", description: "file_id。" },
      { name: "filename", type: "string", required: "required", description: "文件名。" },
      { name: "bytes", type: "integer", required: "required", description: "字节数。" },
    ],
    errorCodes: [{ httpStatus: 404, code: "FileNotFound", scenario: "文件不存在" }],
    codeExamples: makeRestCode("GET", "/v1/files/artifact_01pqr"),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify({ id: "artifact_01pqr", object: "file", bytes: 102400, filename: "财报风险分析.pdf" }, null, 2),
      },
    ],
  },
  {
    kind: "endpoint",
    id: "openai-download-file",
    protocol: "openai-compat",
    groupId: "files",
    groupTitle: "Files（文件与产物）",
    title: "下载文件内容",
    actionName: "GET /v1/files/{file_id}/content",
    method: "GET",
    path: "/v1/files/{file_id}/content",
    fullPath: `${OPENAI_PREFIX}/files/{file_id}/content`,
    summary: "下载文件二进制内容（或 302 跳转至短时效预签名链接）。",
    description: "对应 GenerateDownloadURL / 流式代理下载。",
    headers: OPENAI_HEADERS,
    pathParams: [{ name: "file_id", type: "string", required: "required", description: "文件 ID。", example: "artifact_01pqr" }],
    responseFields: [{ name: "body", type: "binary", required: "required", description: "文件二进制流。" }],
    errorCodes: [{ httpStatus: 404, code: "FileNotFound", scenario: "文件不存在" }],
    codeExamples: makeRestCode("GET", "/v1/files/artifact_01pqr/content"),
    responseExamples: [
      {
        status: 200,
        label: "200 Binary",
        contentType: "application/json",
        body: "// 返回文件二进制流（Content-Type: application/pdf 或 302 跳转至预签名 URL）",
      },
    ],
  },
  {
    kind: "endpoint",
    id: "openai-delete-file",
    protocol: "openai-compat",
    groupId: "files",
    groupTitle: "Files（文件与产物）",
    title: "删除文件",
    actionName: "DELETE /v1/files/{file_id}",
    method: "DELETE",
    path: "/v1/files/{file_id}",
    fullPath: `${OPENAI_PREFIX}/files/{file_id}`,
    summary: "删除指定附件或 Agent 生成产物。",
    description: "对应 DeleteAgentFile。",
    headers: OPENAI_HEADERS,
    pathParams: [{ name: "file_id", type: "string", required: "required", description: "文件 ID。", example: "artifact_01pqr" }],
    responseFields: [
      { name: "id", type: "string", required: "required", description: "file_id。" },
      { name: "deleted", type: "boolean", required: "required", description: "是否删除成功。" },
    ],
    errorCodes: [{ httpStatus: 404, code: "FileNotFound", scenario: "文件不存在" }],
    codeExamples: makeRestCode("DELETE", "/v1/files/artifact_01pqr"),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify({ id: "artifact_01pqr", object: "file", deleted: true }, null, 2),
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
    id: "models",
    title: "Models",
    badge: "2",
    items: endpoints.filter((e) => e.groupId === "models").map((e) => ({
      id: e.id,
      title: e.title,
      shortLabel: e.actionName,
      kind: "endpoint",
      method: e.method,
    })),
  },
  {
    id: "responses",
    title: "Responses",
    badge: "3",
    items: endpoints.filter((e) => e.groupId === "responses").map((e) => ({
      id: e.id,
      title: e.title,
      shortLabel: e.actionName,
      kind: "endpoint",
      method: e.method,
      isStreaming: e.isStreaming,
    })),
  },
  {
    id: "conversations",
    title: "Conversations",
    badge: "4",
    items: endpoints.filter((e) => e.groupId === "conversations").map((e) => ({
      id: e.id,
      title: e.title,
      shortLabel: e.actionName,
      kind: "endpoint",
      method: e.method,
    })),
  },
  {
    id: "files",
    title: "Files",
    badge: "4",
    items: endpoints.filter((e) => e.groupId === "files").map((e) => ({
      id: e.id,
      title: e.title,
      shortLabel: e.actionName,
      kind: "endpoint",
      method: e.method,
    })),
  },
];

const items: Record<string, ApiDocItem> = {};
for (const g of guides) items[g.id] = g;
for (const e of endpoints) items[e.id] = e;

export const OPENAI_COMPAT_BUNDLE: ApiProtocolBundle = {
  id: "openai-compat",
  label: "OpenAI Responses 兼容层",
  shortLabel: "OpenAI 兼容",
  version: "Responses v1",
  baseUrlPlaceholder: BASE_HOST,
  pathPrefix: OPENAI_PREFIX,
  groups,
  items,
  orderedIds: groups.flatMap((g) => g.items.map((item) => item.id)),
};
