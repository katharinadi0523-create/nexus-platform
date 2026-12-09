import type { ApiEndpointDoc, ApiNavGroup, ApiParamField } from "./types";
import { EXAMPLE_HOST } from "./example-values";

const BASE_PREFIX = "/appforge/openapi/agentickit/v1";
const BASE_HOST = EXAMPLE_HOST;

const COMMON_JSON_HEADERS: ApiParamField[] = [
  {
    name: "Authorization",
    type: "string",
    required: "required",
    description: "Bearer <API Key>，在「API Key 管理」中创建。",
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
    description: "请求链路 ID，用于排查问题，服务端在响应头中原样返回。",
    constraints: "≤ 128 字符",
    example: "req_20261208_0001",
  },
  {
    name: "X-End-User-ID",
    type: "string",
    required: "optional",
    description: "终端用户标识，用于在同一 API Key 下隔离不同用户的会话、记忆与文件；请求体中的 endUserID 优先。",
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
  --header "Authorization: Bearer YOUR_API_KEY" \\
  --header "Content-Type: application/json" \\
  --data '${jsonBody}'`,
  };
}

const endpoints: ApiEndpointDoc[] = [
  // ================= 分组 A：智能体发现 =================
  {
    kind: "endpoint",
    id: "ListAgents",
    protocol: "claw-v1",
    groupId: "agents",
    groupTitle: "智能体发现",
    title: "获取已发布智能体列表",
    actionName: "ListAgents",
    method: "POST",
    path: "/v1/ListAgents",
    fullPath: `${BASE_PREFIX}/ListAgents`,
    summary: "分页查询当前 API Key 所属项目下已发布的单智能体与多智能体。",
    description:
      "分页查询当前 API Key 所属项目下已发布的智能体，包含单智能体（Single）与多智能体（Multi）。未发布的草稿不会返回。",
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
        description: "按智能体名称或描述模糊搜索。",
        constraints: "≤ 128 字符",
        example: "合同",
      },
    ],
    requestBodyExample: JSON.stringify({ pageNo: 1, pageSize: 20, keyword: "合同" }, null, 2),
    responseFields: [
      { name: "totalCount", type: "integer", required: "required", description: "符合条件的已发布智能体总数。" },
      {
        name: "result",
        type: "array<object>",
        required: "required",
        description: "已发布智能体摘要列表。",
        children: [
          { name: "agentID", type: "string", required: "required", description: "智能体唯一标识。" },
          { name: "name", type: "string", required: "required", description: "智能体展示名称。" },
          { name: "description", type: "string", required: "required", description: "智能体功能描述。" },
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
    codeExamples: makeCode("ListAgents", { pageNo: 1, pageSize: 20, keyword: "合同" }),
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
                name: "合同审查助手",
                description: "上传合同文档，识别风险条款并输出审查意见",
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
    groupTitle: "智能体发现",
    title: "获取已发布智能体详情",
    actionName: "GetAgent",
    method: "POST",
    path: "/v1/GetAgent",
    fullPath: `${BASE_PREFIX}/GetAgent`,
    summary: "查询单个已发布智能体的公开元信息与能力摘要。",
    description:
      "根据 agentID 查询单个已发布智能体的公开信息、类型及能力开关（是否支持附件、是否可能追问、是否启用记忆）。",
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      {
        name: "agentID",
        type: "string",
        required: "required",
        description: "目标已发布智能体 ID。",
        constraints: "≤ 32 字符",
        example: "agent_01abc",
      },
    ],
    requestBodyExample: JSON.stringify({ agentID: "agent_01abc" }, null, 2),
    responseFields: [
      { name: "agentID", type: "string", required: "required", description: "智能体唯一标识。" },
      { name: "name", type: "string", required: "required", description: "智能体名称。" },
      { name: "description", type: "string", required: "required", description: "智能体描述。" },
      { name: "agentType", type: "string", required: "required", description: "智能体类型。", enumValues: ["Single", "Multi"] },
      {
        name: "capabilities",
        type: "object",
        required: "required",
        description: "智能体公开能力摘要。",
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
      { httpStatus: 404, code: "AgentNotFound", scenario: "智能体不存在或不属于当前项目" },
      { httpStatus: 404, code: "AgentNotPublished", scenario: "智能体尚未发布" },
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
            name: "合同审查助手",
            description: "上传合同文档，识别风险条款并输出审查意见",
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
    title: "发起智能体对话",
    actionName: "ChatAgent",
    method: "POST",
    path: "/v1/ChatAgent",
    fullPath: `${BASE_PREFIX}/ChatAgent`,
    summary: "对外推荐的默认对话入口，支持 SSE 流式输出、同步等待、首轮自动建会话、附件引用与澄清恢复。",
    description:
      "向指定已发布智能体发送用户输入或澄清回复。支持流式（stream=true，推荐）与同步阻塞（stream=false）两种返回模式；省略 sessionID 时后端自动创建新会话并在响应中返回。",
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
          "若智能体在运行中需要补充信息，状态将返回 WaitingClarification 并附带问题列表。收集用户回答后，以 input.type=\"ClarificationAnswer\"，在 input.clarification 中带上原 runID 与回答，再次调用 ChatAgent 或 CreateAgentRun 即可继续执行。",
      },
    ],
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      { name: "agentID", type: "string", required: "required", description: "已发布智能体 ID。", constraints: "≤ 32 字符", example: "agent_01abc" },
      {
        name: "sessionID",
        type: "string",
        required: "optional",
        description: "会话 ID。为空时后端自动创建新会话（仅 input.type=UserText 允许为空）。",
        constraints: "≤ 64 字符",
        example: "session_01xyz",
      },
      { name: "endUserID", type: "string", required: "optional", description: "终端用户 ID，用于隔离会话、记忆与工作空间。", constraints: "≤ 128 字符", example: "ext_user_1001" },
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
            example: "请审查这份合同的风险条款",
          },
          {
            name: "clarification",
            type: "object",
            required: "conditional",
            description: "当 input.type 为 ClarificationAnswer 时必填。",
            children: [
              { name: "runID", type: "string", required: "required", description: "处于 WaitingClarification 状态的 运行 ID。" },
              { name: "answers", type: "object", required: "required", description: "按 questionID 组织的回答，值为所选或填写的答案数组，如 { \"q1\": [\"甲方\"] }。" },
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
          text: "请审查这份合同的风险条款",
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
        description: "智能体最终回复消息对象。",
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
      {
        name: "clarification",
        type: "object | null",
        required: "optional",
        description: "当 status=WaitingClarification 时返回追问内容。",
        children: [
          { name: "runID", type: "string", required: "required", description: "被暂停的运行 ID，回答时传回。" },
          {
            name: "questions",
            type: "array<object>",
            required: "required",
            description: "问题列表。",
            children: [
              { name: "questionID", type: "string", required: "required", description: "问题 ID，回答时作为 answers 的 key。" },
              { name: "question", type: "string", required: "required", description: "问题内容。" },
              { name: "multiple", type: "boolean", required: "required", description: "是否允许多选。" },
              { name: "options", type: "array<string>", required: "optional", description: "候选答案；为空时由用户自由填写。" },
            ],
          },
        ],
      },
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
      { httpStatus: 404, code: "AgentNotPublished", scenario: "智能体尚未发布" },
      { httpStatus: 409, code: "SessionBusy", scenario: "当前 Session 已有运行中的 Run" },
      { httpStatus: 409, code: "IdempotencyConflict", scenario: "相同 requestID 但请求体不一致" },
    ],
    codeExamples: makeCode("ChatAgent", {
      agentID: "agent_01abc",
      sessionID: "session_01xyz",
      endUserID: "ext_user_1001",
      requestID: "req_20261208_0001",
      stream: true,
      input: { type: "UserText", text: "请审查这份合同的风险条款" },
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
data: {"event":"ToolCall","sessionID":"session_01xyz","runID":"agent_run_01uvw","sequence":11,"createdAt":"2026-12-08T02:30:01.200Z","payload":{"toolCallID":"tc_01","toolName":"doc_parser","toolGroup":"Sandbox","status":"Completed","summary":"已解析 采购合同.docx（共 12 页）"}}

id: session_01xyz:1733625003400-0
event: MessageDelta
data: {"event":"MessageDelta","sessionID":"session_01xyz","runID":"agent_run_01uvw","messageID":"agent_msg_01mno","sequence":12,"createdAt":"2026-12-08T02:30:03.400Z","payload":{"delta":"这份采购合同的主要风险条款如下：\\n1. 违约金条款未约定上限；","contentFormat":"Markdown"}}

id: session_01xyz:1733625005120-0
event: ArtifactGenerated
data: {"event":"ArtifactGenerated","sessionID":"session_01xyz","runID":"agent_run_01uvw","sequence":13,"createdAt":"2026-12-08T02:30:05.120Z","payload":{"fileID":"artifact_01pqr","name":"合同审查意见.pdf","mimeType":"application/pdf","size":102400}}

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
              content: "这份采购合同的主要风险条款如下：...",
              contentFormat: "Markdown",
              createdAt: "2026-12-08T02:30:12.456Z",
            },
            artifacts: [
              {
                fileID: "artifact_01pqr",
                name: "合同审查意见.pdf",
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
        data: { event: "ToolCall", sessionID: "session_01xyz", runID: "agent_run_01uvw", sequence: 11, payload: { toolCallID: "tc_01", toolName: "doc_parser", toolGroup: "Sandbox", status: "Completed", summary: "已提取 采购合同.docx 的违约与验收条款" } },
      },
      {
        id: "session_01xyz:1733625002300-0",
        event: "MessageDelta",
        delayMs: 420,
        data: { event: "MessageDelta", sessionID: "session_01xyz", runID: "agent_run_01uvw", messageID: "agent_msg_01mno", sequence: 12, payload: { delta: "这份采购合同识别到以下风险条款：\n\n", contentFormat: "Markdown" } },
      },
      {
        id: "session_01xyz:1733625003100-0",
        event: "MessageDelta",
        delayMs: 380,
        data: { event: "MessageDelta", sessionID: "session_01xyz", runID: "agent_run_01uvw", messageID: "agent_msg_01mno", sequence: 13, payload: { delta: "1. **违约金无上限**：第 9.2 条未约定违约金上限；\n2. **验收期限过短**：第 6.1 条验收期仅 3 个工作日。\n", contentFormat: "Markdown" } },
      },
      {
        id: "session_01xyz:1733625004500-0",
        event: "ArtifactGenerated",
        delayMs: 450,
        data: { event: "ArtifactGenerated", sessionID: "session_01xyz", runID: "agent_run_01uvw", sequence: 14, payload: { fileID: "artifact_01pqr", name: "合同审查意见.pdf", mimeType: "application/pdf", size: 102400 } },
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
            input: { type: "UserText", text: "请审查这份合同的风险条款" },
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
          input: { type: "UserText", text: "请审查这份合同的风险条款" },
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
data: {"event":"MessageDelta","sessionID":"session_01xyz","runID":"agent_run_01uvw","messageID":"agent_msg_01mno","sequence":12,"payload":{"delta":"这份采购合同的主要风险条款如下：...","contentFormat":"Markdown"}}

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
            input: { type: "UserText", text: "请用一句话总结这份合同的主要风险" },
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
          input: { type: "UserText", text: "请用一句话总结这份合同的主要风险" },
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
                content: "整体条款可接受，但违约金上限和验收期限对我方不利，建议修改。",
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
                answers: { q1: ["甲方"] },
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
              answers: { q1: ["甲方"] },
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
                content: "已按甲方立场完成风险条款复核。",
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
    summary: "提交后立即返回 runID，适合耗时较长的任务。",
    description:
      "入参与 ChatAgent 基本一致（不包含 stream 与 options.timeoutSeconds），提交后立即返回 sessionID 与 runID。调用方随后可通过 GetAgentRun 轮询最终结果，或通过 StreamAgentRun 订阅实时事件流。",
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      { name: "agentID", type: "string", required: "required", description: "已发布智能体 ID。", constraints: "≤ 32 字符" },
      { name: "sessionID", type: "string", required: "optional", description: "会话 ID；省略时自动新建会话。" },
      { name: "endUserID", type: "string", required: "optional", description: "终端用户 ID。" },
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
        input: { type: "UserText", text: "逐条审查合同全部条款，生成完整审查报告" },
        attachments: [{ type: "file", fileID: "file_01def" }],
      },
      null,
      2
    ),
    responseFields: [
      { name: "sessionID", type: "string", required: "required", description: "所属会话 ID。" },
      { name: "runID", type: "string", required: "required", description: "异步 运行 ID。" },
      { name: "status", type: "string", required: "required", description: "初始状态（Running）。" },
      { name: "createdAt", type: "string", required: "required", description: "创建时间（UTC RFC3339）。" },
    ],
    errorCodes: [
      { httpStatus: 404, code: "AgentNotPublished", scenario: "智能体尚未发布" },
      { httpStatus: 409, code: "SessionBusy", scenario: "当前 Session 已有运行中的 Run" },
      { httpStatus: 409, code: "IdempotencyConflict", scenario: "相同 requestID 参数不一致" },
    ],
    codeExamples: makeCode("CreateAgentRun", {
      agentID: "agent_01abc",
      sessionID: "session_01xyz",
      endUserID: "ext_user_1001",
      requestID: "req_async_20261208_01",
      input: { type: "UserText", text: "逐条审查合同全部条款，生成完整审查报告" },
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
      { name: "runID", type: "string", required: "required", description: "目标 运行 ID。", example: "agent_run_01uvw" },
      { name: "endUserID", type: "string", required: "optional", description: "终端用户 ID（需与发起 Run 时一致）。", example: "ext_user_1001" },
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
              content: "审查报告已生成，共识别 4 处风险条款。",
              contentFormat: "Markdown",
              createdAt: "2026-12-08T02:32:10.400Z",
            },
            artifacts: [
              {
                fileID: "artifact_01pqr",
                name: "合同审查意见.pdf",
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
      { name: "runID", type: "string", required: "required", description: "目标 运行 ID。", example: "agent_run_01uvw" },
      { name: "endUserID", type: "string", required: "optional", description: "终端用户 ID。", example: "ext_user_1001" },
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
data: {"event":"MessageDelta","sessionID":"session_01xyz","runID":"agent_run_01uvw","messageID":"agent_msg_01mno","sequence":12,"createdAt":"2026-12-08T02:30:03.400Z","payload":{"delta":"1. 违约金条款未约定上限；","contentFormat":"Markdown"}}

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
        data: { event: "MessageDelta", sessionID: "session_01xyz", runID: "agent_run_01uvw", sequence: 12, payload: { delta: "【断点续传】继续输出风险条目 2：付款节点早于验收完成。\n", contentFormat: "Markdown" } },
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
      { name: "runID", type: "string", required: "conditional", description: "运行 ID（与 sessionID 至少传一个）。", example: "agent_run_01uvw" },
      { name: "endUserID", type: "string", required: "optional", description: "终端用户 ID。", example: "ext_user_1001" },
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
    groupTitle: "会话与历史",
    title: "创建会话",
    actionName: "CreateAgentSession",
    method: "POST",
    path: "/v1/CreateAgentSession",
    fullPath: `${BASE_PREFIX}/CreateAgentSession`,
    summary: "为指定已发布智能体显式创建多轮对话会话。",
    description:
      "在发起对话前显式创建会话并指定会话名称；若无需预先创建，也可在首轮调用 ChatAgent 时省略 sessionID 由后端自动创建。",
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      { name: "agentID", type: "string", required: "required", description: "已发布智能体 ID。", example: "agent_01abc" },
      { name: "name", type: "string", required: "optional", description: "会话标题。", example: "采购合同审查" },
      { name: "endUserID", type: "string", required: "optional", description: "终端用户 ID。", example: "ext_user_1001" },
    ],
    requestBodyExample: JSON.stringify(
      { agentID: "agent_01abc", name: "采购合同审查", endUserID: "ext_user_1001" },
      null,
      2
    ),
    responseFields: [
      { name: "sessionID", type: "string", required: "required", description: "新创建的会话 ID。" },
      { name: "agentID", type: "string", required: "required", description: "绑定的智能体 ID。" },
      { name: "name", type: "string", required: "required", description: "会话名称。" },
      { name: "status", type: "string", required: "required", description: "会话状态（Idle）。" },
      { name: "createdAt", type: "string", required: "required", description: "创建时间（UTC RFC3339）。" },
      { name: "updatedAt", type: "string", required: "required", description: "更新时间（UTC RFC3339）。" },
    ],
    errorCodes: [
      { httpStatus: 404, code: "AgentNotFound", scenario: "智能体不存在" },
      { httpStatus: 404, code: "AgentNotPublished", scenario: "智能体未发布" },
    ],
    codeExamples: makeCode("CreateAgentSession", { agentID: "agent_01abc", name: "采购合同审查", endUserID: "ext_user_1001" }),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify(
          {
            sessionID: "session_01xyz",
            agentID: "agent_01abc",
            name: "采购合同审查",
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
    groupTitle: "会话与历史",
    title: "分页查询会话列表",
    actionName: "ListAgentSessions",
    method: "POST",
    path: "/v1/ListAgentSessions",
    fullPath: `${BASE_PREFIX}/ListAgentSessions`,
    summary: "按智能体与终端用户维度分页检索会话列表。",
    description: "分页查询当前项目（及指定 endUserID）下的会话列表，支持按 agentID 与关键词过滤。",
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      { name: "agentID", type: "string", required: "optional", description: "按智能体 ID 过滤。", example: "agent_01abc" },
      { name: "endUserID", type: "string", required: "optional", description: "终端用户 ID。", example: "ext_user_1001" },
      { name: "keyword", type: "string", required: "optional", description: "按会话名称关键字搜索。", example: "合同" },
      { name: "pageNo", type: "integer", required: "optional", description: "页码。", defaultValue: "1" },
      { name: "pageSize", type: "integer", required: "optional", description: "每页条数。", defaultValue: "20", constraints: "1 ~ 100" },
    ],
    requestBodyExample: JSON.stringify(
      { agentID: "agent_01abc", endUserID: "ext_user_1001", keyword: "合同", pageNo: 1, pageSize: 20 },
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
          { name: "activeRunID", type: "string", required: "optional", description: "当前运行中的 运行 ID（空闲时为空字符串）。" },
          { name: "lastMessageAt", type: "string", required: "optional", description: "最后一条消息时间。" },
          { name: "createdAt", type: "string", required: "required", description: "创建时间。" },
          { name: "updatedAt", type: "string", required: "required", description: "更新时间。" },
        ],
      },
    ],
    errorCodes: [{ httpStatus: 400, code: "InvalidParameter", scenario: "分页参数非法" }],
    codeExamples: makeCode("ListAgentSessions", { agentID: "agent_01abc", endUserID: "ext_user_1001", keyword: "合同", pageNo: 1, pageSize: 20 }),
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
                name: "采购合同审查",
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
    groupTitle: "会话与历史",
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
      { name: "endUserID", type: "string", required: "optional", description: "终端用户 ID。", example: "ext_user_1001" },
    ],
    requestBodyExample: JSON.stringify({ sessionID: "session_01xyz", endUserID: "ext_user_1001" }, null, 2),
    responseFields: [
      { name: "sessionID", type: "string", required: "required", description: "会话 ID。" },
      { name: "agentID", type: "string", required: "required", description: "Agent ID。" },
      { name: "name", type: "string", required: "required", description: "会话名称。" },
      { name: "status", type: "string", required: "required", description: "会话当前状态。" },
      { name: "activeRunID", type: "string", required: "optional", description: "正在运行的 运行 ID。" },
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
            name: "采购合同审查",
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
    groupTitle: "会话与历史",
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
      { name: "endUserID", type: "string", required: "optional", description: "终端用户 ID。", example: "ext_user_1001" },
      { name: "name", type: "string", required: "required", description: "新的会话名称。", example: "采购合同复审" },
    ],
    requestBodyExample: JSON.stringify({ sessionID: "session_01xyz", endUserID: "ext_user_1001", name: "采购合同复审" }, null, 2),
    responseFields: [
      { name: "sessionID", type: "string", required: "required", description: "会话 ID。" },
      { name: "agentID", type: "string", required: "required", description: "Agent ID。" },
      { name: "name", type: "string", required: "required", description: "更新后的会话名称。" },
      { name: "status", type: "string", required: "required", description: "会话状态。" },
      { name: "updatedAt", type: "string", required: "required", description: "更新时间。" },
    ],
    errorCodes: [{ httpStatus: 404, code: "SessionNotFound", scenario: "Session 不存在" }],
    codeExamples: makeCode("UpdateAgentSession", { sessionID: "session_01xyz", endUserID: "ext_user_1001", name: "采购合同复审" }),
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify(
          {
            sessionID: "session_01xyz",
            agentID: "agent_01abc",
            name: "采购合同复审",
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
    groupTitle: "会话与历史",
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
      { name: "endUserID", type: "string", required: "optional", description: "终端用户 ID。", example: "ext_user_1001" },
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
    groupTitle: "会话与历史",
    title: "查询会话消息历史",
    actionName: "ListAgentMessages",
    method: "POST",
    path: "/v1/ListAgentMessages",
    fullPath: `${BASE_PREFIX}/ListAgentMessages`,
    summary: "按 sequence 游标从新到旧翻页查询会话历史消息，对话进行中翻页也不会漏消息或重复。",
    description:
      "按 sequence 从新到旧翻页拉取会话历史消息。首次传入 beforeSequence=0 或省略，后续翻页传入响应中的 nextBeforeSequence，直到 hasMore 为 false。",
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      { name: "sessionID", type: "string", required: "required", description: "会话 ID。", example: "session_01xyz" },
      { name: "endUserID", type: "string", required: "optional", description: "终端用户 ID。", example: "ext_user_1001" },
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
          { name: "runID", type: "string", required: "required", description: "所属 运行 ID。" },
          { name: "sequence", type: "int64", required: "required", description: "会话内全局递增序号。" },
          { name: "role", type: "string", required: "required", description: "消息角色。", enumValues: ["User", "Assistant"] },
          { name: "type", type: "string", required: "required", description: "消息事件类型（如 MessageCompleted）。" },
          { name: "content", type: "string", required: "required", description: "消息正文。" },
          { name: "contentFormat", type: "string", required: "required", description: "内容格式（Markdown）。" },
          { name: "attachments", type: "array<object>", required: "optional", description: "用户随消息传入的附件列表。" },
          { name: "artifacts", type: "array<object>", required: "optional", description: "智能体生成的产物列表。" },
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
                content: "这份采购合同的主要风险条款如下...",
                contentFormat: "Markdown",
                attachments: [],
                artifacts: [
                  {
                    fileID: "artifact_01pqr",
                    name: "合同审查意见.pdf",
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
    summary: "上传本地文件，返回 fileID 供对话接口引用。",
    description:
      "使用 multipart/form-data 上传文件，返回 fileID，供 ChatAgent / CreateAgentRun 的 attachments 引用。同名文件重复上传不会互相覆盖。",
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
      { name: "agentID", type: "string", required: "required", description: "目标已发布智能体 ID。", example: "agent_01abc" },
      { name: "sessionID", type: "string", required: "optional", description: "目标会话 ID；为空时挂到当前用户临时区，发消息时自动关联到新会话。" },
      { name: "endUserID", type: "string", required: "optional", description: "终端用户 ID。", example: "ext_user_1001" },
      { name: "file", type: "binary", required: "required", description: "上传的二进制文件内容。", constraints: "单文件建议 ≤ 50MB" },
    ],
    requestBodyExample: JSON.stringify(
      {
        agentID: "agent_01abc",
        sessionID: "session_01xyz",
        endUserID: "ext_user_1001",
        file: "<binary: 采购合同.docx>",
      },
      null,
      2
    ),
    responseFields: [
      { name: "fileID", type: "string", required: "required", description: "文件 ID，用于对话 attachments 引用。" },
      { name: "name", type: "string", required: "required", description: "清洗后的文件名。" },
      { name: "fileType", type: "string", required: "required", description: "标准化文件类型（如 pdf、docx、xlsx、image）。" },
      { name: "mimeType", type: "string", required: "required", description: "文件 MIME 类型。" },
      { name: "size", type: "integer", required: "required", description: "文件大小（字节）。" },
      { name: "createdAt", type: "string", required: "required", description: "上传时间（UTC RFC3339）。" },
    ],
    errorCodes: [
      { httpStatus: 400, code: "InvalidParameter", scenario: "文件名非法或文件大小超限（>50MB）" },
      { httpStatus: 404, code: "AgentNotPublished", scenario: "目标智能体未发布" },
      { httpStatus: 409, code: "AgentFilesystemUnavailable", scenario: "智能体的文件空间暂不可用" },
    ],
    codeExamples: {
      curl: `curl --request POST \\
  --url "${BASE_HOST}${BASE_PREFIX}/UploadAgentFile" \\
  --header "Authorization: Bearer YOUR_API_KEY" \\
  --form "agentID=agent_01abc" \\
  --form "endUserID=ext_user_1001" \\
  --form "file=@./采购合同.docx"`,
    },
    responseExamples: [
      {
        status: 200,
        label: "200 OK",
        contentType: "application/json",
        body: JSON.stringify(
          {
            fileID: "file_01def",
            name: "采购合同.docx",
            fileType: "docx",
            mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            size: 327680,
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
    summary: "列出指定 Session 下的用户上传附件与智能体生成产物。",
    description: "查询会话关联的所有文件清单，支持通过 artifactType 过滤仅看用户附件或仅看智能体生成物。",
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      { name: "sessionID", type: "string", required: "required", description: "会话 ID。", example: "session_01xyz" },
      { name: "endUserID", type: "string", required: "optional", description: "终端用户 ID。", example: "ext_user_1001" },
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
          { name: "runID", type: "string", required: "optional", description: "关联的 运行 ID。" },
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
                name: "合同审查意见.pdf",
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
    summary: "凭 fileID 获取临时下载链接。",
    description: "生成临时下载链接，过期时间见 expiresAt。",
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      { name: "sessionID", type: "string", required: "required", description: "所属会话 ID。", example: "session_01xyz" },
      { name: "fileID", type: "string", required: "required", description: "目标文件或产物 fileID。", example: "artifact_01pqr" },
      { name: "endUserID", type: "string", required: "optional", description: "终端用户 ID。", example: "ext_user_1001" },
    ],
    requestBodyExample: JSON.stringify({ sessionID: "session_01xyz", fileID: "artifact_01pqr", endUserID: "ext_user_1001" }, null, 2),
    responseFields: [
      { name: "fileID", type: "string", required: "required", description: "文件 ID。" },
      { name: "name", type: "string", required: "required", description: "文件名。" },
      { name: "mimeType", type: "string", required: "required", description: "MIME 类型。" },
      { name: "size", type: "integer", required: "required", description: "文件字节数。" },
      { name: "downloadURL", type: "string", required: "required", description: "临时下载链接。" },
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
            name: "合同审查意见.pdf",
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
    summary: "删除指定会话中的附件或智能体生成产物。",
    description: "删除后文件不可恢复，已签发的下载链接随之失效。",
    headers: COMMON_JSON_HEADERS,
    requestBody: [
      { name: "sessionID", type: "string", required: "required", description: "所属会话 ID。", example: "session_01xyz" },
      { name: "fileID", type: "string", required: "required", description: "待删除文件 ID。", example: "artifact_01pqr" },
      { name: "endUserID", type: "string", required: "optional", description: "终端用户 ID。", example: "ext_user_1001" },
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
    id: "agents",
    title: "智能体发现",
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
    title: "会话与历史",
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

export const CLAW_ENDPOINTS = endpoints;
export const CLAW_ENDPOINT_GROUPS = groups;
