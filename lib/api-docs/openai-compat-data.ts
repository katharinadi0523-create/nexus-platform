import type { ApiEndpointDoc, ApiGuideDoc, ApiNavGroup, ApiParamField, HttpMethod } from "./types";
import { EXAMPLE_HOST } from "./example-values";

const BASE_HOST = EXAMPLE_HOST;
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

function makeRestCode(
  method: HttpMethod,
  path: string,
  bodyObj?: Record<string, unknown>,
  sdk?: { python?: string; typescript?: string }
) {
  const cleanPath = path.replace(/^\/v1/, "");
  const url = `${BASE_HOST}${OPENAI_PREFIX}${cleanPath}`;
  const jsonBody = bodyObj ? JSON.stringify(bodyObj, null, 2) : "";

  const curl = bodyObj
    ? `curl --request ${method} \\
  --url "${url}" \\
  --header "Authorization: Bearer YOUR_API_KEY" \\
  --header "Content-Type: application/json" \\
  --data '${jsonBody}'`
    : `curl --request ${method} \\
  --url "${url}" \\
  --header "Authorization: Bearer YOUR_API_KEY"`;

  const wrapPython = (snippet: string) => `from openai import OpenAI

client = OpenAI(
    base_url="${BASE_HOST}${OPENAI_PREFIX}",
    api_key="YOUR_API_KEY",
)

${snippet}`;

  const wrapTs = (snippet: string) => `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "${BASE_HOST}${OPENAI_PREFIX}",
  apiKey: "YOUR_API_KEY",
});

${snippet}`;

  return {
    curl,
    ...(sdk?.python ? { python: wrapPython(sdk.python) } : {}),
    ...(sdk?.typescript ? { typescript: wrapTs(sdk.typescript) } : {}),
  };
}

const guides: ApiGuideDoc[] = [
  {
    kind: "guide",
    id: "openai-quickstart",
    protocol: "openai-compat",
    groupId: "claw-guides",
    groupTitle: "Claw",
    title: "用 OpenAI SDK 接入",
    summary: "已经在用 OpenAI SDK 的项目，只改 base_url 和 api_key，就能调用已发布的 Claw。",
    sections: [
      {
        id: "overview",
        title: "什么时候用",
        paragraphs: [
          "平台提供兼容 OpenAI Responses API 的接口。已有代码基于 OpenAI SDK 时，用它迁移成本最低；新项目、或需要追问恢复、产物管理等完整能力时，建议直接使用 Claw API。两者共用同一套智能体和 API Key。",
        ],
      },
      {
        id: "service-endpoint",
        title: "调用地址",
        endpointSummary: {
          formula: "base_url = http://agentfoundry.api.example/appforge/openapi/agentickit/openai/v1",
          copyValue: "http://agentfoundry.api.example/appforge/openapi/agentickit/openai/v1",
          items: [
            {
              label: "OpenAI SDK base_url",
              value: "http://agentfoundry.api.example/appforge/openapi/agentickit/openai/v1",
              note: "配置为 OpenAI SDK 的 base_url；示例域名为占位，以「API Key 管理」页展示的服务地址为准",
            },
          ],
        },
      },
      {
        id: "sdk-example",
        title: "完整示例：上传合同、流式审查、下载审查意见",
        paragraphs: [
          "使用 OpenAI 官方 Python SDK（需支持 Conversations API 的版本）：",
        ],
        codeBlocks: [
          {
            label: "Python",
            language: "python",
            code: `from openai import OpenAI

client = OpenAI(
    base_url="${BASE_HOST}${OPENAI_PREFIX}",
    api_key="YOUR_API_KEY",
)

# 1. 上传待审查的合同，换取 file_id
uploaded = client.files.create(
    file=open("./采购合同.docx", "rb"),
    purpose="user_data",
)

# 2. 创建有状态会话（也可省略 conversation 参数由服务端自动创建）
conv = client.conversations.create()

# 3. 流式调用已发布 Claw 智能体，监听文本增量与产物生成事件
artifact_file_id = None
with client.responses.stream(
    model="agent_01abc",
    conversation=conv.id,
    user="ext_user_1001",
    input=[
        {
            "role": "user",
            "content": [
                {"type": "input_text", "text": "请审查这份合同的风险条款并生成审查意见 PDF"},
                {"type": "input_file", "file_id": uploaded.id},
            ],
        }
    ],
) as stream:
    for event in stream:
        if event.type == "response.output_text.delta":
            print(event.delta, end="", flush=True)
        elif event.type == "response.output_text.annotation.added":
            # 智能体生成的产物：annotation 是 dict
            artifact_file_id = event.annotation.get("file_id")

# 4. 下载智能体生成的分析报告
if artifact_file_id:
    content = client.files.content(artifact_file_id)
    content.write_to_file("./review-report.pdf")`,
          },
        ],
      },
      {
        id: "concept-mapping",
        title: "核心概念映射表",
        table: {
          headers: ["OpenAI Responses API 概念", "Claw 对应概念", "说明"],
          rows: [
            ["model", "agentID", "直接传入已发布 Claw 智能体 ID（如 agent_01abc）"],
            ["conversation / previous_response_id", "sessionID / 上一轮 runID", "服务端自动维持有状态会话，免传全量历史"],
            ["response.id", "runID", "单次运行任务 ID，支持 background: true 异步执行"],
            ["user（或 X-End-User-ID）", "endUserID", "隔离不同终端用户的会话、记忆与工作空间"],
            ["file_id", "fileID", "统一的不透明文件与产物凭证"],
            ["sequence_number + starting_after", "流式事件游标", "原生支持断线续传"],
          ],
        },
      },
      {
        id: "capability-mapping",
        title: "智能体能力映射说明",
        bullets: [
          {
            title: "服务端工具闭环",
            detail: "MCP / OpenAPI → mcp_call；沙箱代码执行 → code_interpreter_call；知识库/数据库/本体/术语库检索 → file_search_call。均在服务端自动闭环执行。",
          },
          {
            title: "追问澄清（Clarification）",
            detail: "status 返回 \"incomplete\"，incomplete_details.reason 为 \"clarification_required\"；在同一 conversation 发送下一条 input 即可自动恢复执行。",
          },
          {
            title: "产物输出（Artifact）",
            detail: "生成的报告与文件将写入 output_text.annotations（含 file_id 与 filename），通过 GET /v1/files/{file_id}/content 下载。",
          },
        ],
      },
    ],
  },
  {
    kind: "guide",
    id: "openai-response-format",
    protocol: "openai-compat",
    groupId: "openai-spec",
    groupTitle: "OpenAI 兼容接口",
    title: "响应与事件",
    summary: "说明 OpenAI Responses 兼容层的非流式 JSON 响应结构、语义化 SSE 流式事件列表及错误体规范。",
    sections: [
      {
        id: "json-response",
        title: "非流式成功响应（JSON）",
        paragraphs: [
          "同步接口与对话非流式调用（stream=false）返回标准 OpenAI JSON 对象（snake_case 字段风格），HTTP 状态码为 200 OK。",
        ],
        codeBlocks: [
          {
            label: "200 OK Responses 对象示例",
            language: "json",
            code: `{
  "id": "agent_run_01uvw",
  "object": "response",
  "status": "completed",
  "model": "agent_01abc",
  "conversation": { "id": "session_01xyz" },
  "output": [
    {
      "id": "msg_01mno",
      "type": "message",
      "role": "assistant",
      "status": "completed",
      "content": [{ "type": "output_text", "text": "已完成合同风险条款审查..." }]
    }
  ],
  "usage": { "input_tokens": 120, "output_tokens": 350, "total_tokens": 470 }
}`,
          },
        ],
      },
      {
        id: "sse-response",
        title: "流式成功响应（Responses SSE）",
        paragraphs: [
          "当 stream=true 或调用 GET /v1/responses/{response_id}?stream=true 时，服务端返回 Content-Type: text/event-stream; charset=utf-8，推送兼容 OpenAI Responses 规范的语义化 SSE 事件。",
        ],
        table: {
          headers: ["SSE 事件 (event)", "触发时机", "说明"],
          rows: [
            ["response.created", "建流首包", "返回 response.id 与 conversation.id"],
            ["response.in_progress", "进入执行态", "标记后台运行已开始"],
            ["response.output_item.added", "新增输出段", "开启思考、工具调用或文本回复片段"],
            ["response.output_text.delta", "正文增量推送", "按增量文本片段实时返回"],
            ["response.output_text.annotation.added", "产物生成", "写入生成文件的 file_id 与文件名注释"],
            ["response.output_text.done", "文本段完成", "当前文本内容收口"],
            ["response.completed", "运行完成", "携带完整 response 与 usage 后关闭连接"],
            ["response.incomplete", "追问 / 超时", "incomplete_details.reason 为 clarification_required 时等待澄清"],
            ["response.failed / error", "执行异常", "返回标准 error 对象并关闭连接"],
          ],
          searchable: true,
        },
      },
      {
        id: "error-response",
        title: "异常响应结构",
        paragraphs: [
          "错误场景返回标准 OpenAI { error: { message, type, code } } JSON 结构。",
        ],
        codeBlocks: [
          {
            label: "OpenAI 兼容错误体示例",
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
    ],
  },
  {
    kind: "guide",
    id: "openai-error-codes",
    protocol: "openai-compat",
    groupId: "openai-spec",
    groupTitle: "OpenAI 兼容接口",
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
            ["409", "conflict_error", "同一会话已有运行中的任务，或智能体文件空间暂不可用"],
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
    groupTitle: "Models（智能体发现）",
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
          { name: "owned_by", type: "string", required: "required", description: "固定为 cecloud-claw。" },
        ],
      },
    ],
    errorCodes: [{ httpStatus: 401, code: "Unauthorized", scenario: "API Key 无效" }],
    codeExamples: makeRestCode("GET", "/v1/models", undefined, {
      python: `models = client.models.list()
for m in models.data:
    print(m.id)`,
      typescript: `const models = await client.models.list();
console.log(models.data);`,
    }),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify(
          {
            object: "list",
            data: [{ id: "agent_01abc", object: "model", created: 1796112000, owned_by: "cecloud-claw" }],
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
    groupTitle: "Models（智能体发现）",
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
      { name: "owned_by", type: "string", required: "required", description: "cecloud-claw。" },
    ],
    errorCodes: [{ httpStatus: 404, code: "AgentNotFound", scenario: "Agent 不存在或未发布" }],
    codeExamples: makeRestCode("GET", "/v1/models/agent_01abc", undefined, {
      python: `model = client.models.retrieve("agent_01abc")
print(model)`,
      typescript: `const model = await client.models.retrieve("agent_01abc");
console.log(model);`,
    }),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify({ id: "agent_01abc", object: "model", created: 1796112000, owned_by: "cecloud-claw" }, null, 2),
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
              { type: "input_text", text: "请审查这份合同的风险条款" },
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
    codeExamples: makeRestCode(
      "POST",
      "/v1/responses",
      {
        model: "agent_01abc",
        conversation: "session_01xyz",
        user: "ext_user_1001",
        stream: true,
        input: "请帮我审查这份合同的风险条款",
      },
      {
        python: `with client.responses.stream(
    model="agent_01abc",
    conversation="session_01xyz",
    user="ext_user_1001",
    input="请帮我审查这份合同的风险条款",
) as stream:
    for event in stream:
        if event.type == "response.output_text.delta":
            print(event.delta, end="", flush=True)`,
        typescript: `const stream = await client.responses.create({
  model: "agent_01abc",
  conversation: "session_01xyz",
  user: "ext_user_1001",
  stream: true,
  input: "请帮我审查这份合同的风险条款",
});

for await (const event of stream) {
  if (event.type === "response.output_text.delta") {
    process.stdout.write(event.delta);
  }
}`,
      }
    ),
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
                    text: "这份采购合同的主要风险条款如下：...",
                    annotations: [
                      { type: "container_file_citation", file_id: "artifact_01pqr", filename: "合同审查意见.pdf" },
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
      { id: "2", event: "response.output_text.delta", delayMs: 360, data: { type: "response.output_text.delta", delta: "这份采购合同的主要风险条款如下：\n" } },
      { id: "3", event: "response.output_text.delta", delayMs: 360, data: { type: "response.output_text.delta", delta: "1. 违约金无上限；2. 验收期限过短。" } },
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
    codeExamples: makeRestCode("GET", "/v1/responses/agent_run_01uvw", undefined, {
      python: `resp = client.responses.retrieve("agent_run_01uvw")
print(resp.status, resp.output_text)`,
      typescript: `const resp = await client.responses.retrieve("agent_run_01uvw");
console.log(resp.status, resp.output_text);`,
    }),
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
    codeExamples: makeRestCode("POST", "/v1/responses/agent_run_01uvw/cancel", {}, {
      python: `cancelled = client.responses.cancel("agent_run_01uvw")
print(cancelled.status)`,
      typescript: `const cancelled = await client.responses.cancel("agent_run_01uvw");
console.log(cancelled.status);`,
    }),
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
    requestBodyExample: JSON.stringify({ metadata: { agent_id: "agent_01abc", name: "采购合同审查" } }, null, 2),
    responseFields: [
      { name: "id", type: "string", required: "required", description: "sessionID。" },
      { name: "object", type: "string", required: "required", description: "conversation。" },
      { name: "created_at", type: "integer", required: "required", description: "Unix 秒级时间戳。" },
    ],
    errorCodes: [{ httpStatus: 400, code: "InvalidParameter", scenario: "参数非法" }],
    codeExamples: makeRestCode("POST", "/v1/conversations", {}, {
      python: `conv = client.conversations.create()
print(conv.id)`,
      typescript: `const conv = await client.conversations.create();
console.log(conv.id);`,
    }),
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
    codeExamples: makeRestCode("GET", "/v1/conversations/session_01xyz", undefined, {
      python: `conv = client.conversations.retrieve("session_01xyz")
print(conv)`,
      typescript: `const conv = await client.conversations.retrieve("session_01xyz");
console.log(conv);`,
    }),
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
    codeExamples: makeRestCode("DELETE", "/v1/conversations/session_01xyz", undefined, {
      python: `res = client.conversations.delete("session_01xyz")
print(res.deleted)`,
      typescript: `const res = await client.conversations.delete("session_01xyz");
console.log(res.deleted);`,
    }),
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
    codeExamples: makeRestCode("GET", "/v1/conversations/session_01xyz/items?limit=20", undefined, {
      python: `items = client.conversations.items.list("session_01xyz", limit=20)
for item in items.data:
    print(item.id)`,
      typescript: `const items = await client.conversations.items.list("session_01xyz", { limit: 20 });
console.log(items.data);`,
    }),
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
    description: "上传文件，返回 file_id。建议通过表单字段 agent_id（或请求头 X-Agent-ID）指定目标智能体；未指定时，在调用 /v1/responses 时自动关联。",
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
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -F "purpose=user_data" \\
  -F "agent_id=agent_01abc" \\
  -F "file=@./采购合同.docx"`,
      python: `from openai import OpenAI

client = OpenAI(
    base_url="${BASE_HOST}${OPENAI_PREFIX}",
    api_key="YOUR_API_KEY",
)

with open("./采购合同.docx", "rb") as f:
    uploaded = client.files.create(file=f, purpose="user_data")
print(uploaded.id)`,
      typescript: `import fs from "node:fs";
import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "${BASE_HOST}${OPENAI_PREFIX}",
  apiKey: "YOUR_API_KEY",
});

const uploaded = await client.files.create({
  file: fs.createReadStream("./采购合同.docx"),
  purpose: "user_data",
});
console.log(uploaded.id);`,
    },
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify(
          { id: "file_01def", object: "file", bytes: 327680, created_at: 1796696940, filename: "采购合同.docx", purpose: "user_data" },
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
    codeExamples: makeRestCode("GET", "/v1/files/artifact_01pqr", undefined, {
      python: `meta = client.files.retrieve("artifact_01pqr")
print(meta.filename, meta.bytes)`,
      typescript: `const meta = await client.files.retrieve("artifact_01pqr");
console.log(meta.filename, meta.bytes);`,
    }),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify({ id: "artifact_01pqr", object: "file", bytes: 102400, filename: "合同审查意见.pdf" }, null, 2),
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
    codeExamples: makeRestCode("GET", "/v1/files/artifact_01pqr/content", undefined, {
      python: `content = client.files.content("artifact_01pqr")
content.write_to_file("./review-report.pdf")`,
      typescript: `const res = await client.files.content("artifact_01pqr");
const buffer = Buffer.from(await res.arrayBuffer());
console.log("downloaded bytes:", buffer.length);`,
    }),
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
    codeExamples: makeRestCode("DELETE", "/v1/files/artifact_01pqr", undefined, {
      python: `res = client.files.delete("artifact_01pqr")
print(res.deleted)`,
      typescript: `const res = await client.files.delete("artifact_01pqr");
console.log(res.deleted);`,
    }),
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
    id: "openai-spec",
    title: "说明",
    items: guides
      .filter((g) => g.groupId === "openai-spec")
      .map((g) => ({ id: g.id, title: g.title, kind: "guide" as const })),
  },
  {
    id: "models",
    title: "Models",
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
    items: endpoints.filter((e) => e.groupId === "files").map((e) => ({
      id: e.id,
      title: e.title,
      shortLabel: e.actionName,
      kind: "endpoint",
      method: e.method,
    })),
  },
];

export const OPENAI_ENDPOINTS = endpoints;
export const OPENAI_GUIDES = guides;
export const OPENAI_GROUPS = groups;
