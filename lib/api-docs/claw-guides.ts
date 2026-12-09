import type { ApiGuideDoc } from "./types";
import { EXAMPLE_HOST } from "./example-values";

export const CLAW_BASE_PREFIX = "/appforge/openapi/agentickit/v1";

function curl(action: string, body: Record<string, unknown>, opts?: { stream?: boolean }) {
  const json = JSON.stringify(body, null, 2)
    .split("\n")
    .map((line, idx) => (idx === 0 ? line : `  ${line}`))
    .join("\n");
  return `curl ${opts?.stream ? "-N " : ""}-X POST "${EXAMPLE_HOST}${CLAW_BASE_PREFIX}/${action}" \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '${json}'`;
}

const json = (obj: unknown) => JSON.stringify(obj, null, 2);

/* ============================== 开始使用（全平台公共） ============================== */

const overview: ApiGuideDoc = {
  kind: "guide",
  id: "overview",
  protocol: "claw-v1",
  groupId: "start",
  groupTitle: "开始使用",
  title: "概述",
  summary: "Agent Foundry 开放 API 让你的业务系统直接调用平台上已发布的智能体：发消息、管理会话、上传文件、拿回产物。",
  sections: [
    {
      id: "what",
      title: "可以做什么",
      bullets: [
        { title: "调用已发布的 Claw", detail: "同步、流式或异步地与智能体对话，智能体在平台侧完成工具调用、代码执行与多智能体协作。" },
        { title: "做自己的对话界面", detail: "会话列表、历史消息、停止生成都有接口，可以在自家系统里做出完整的对话体验。" },
        { title: "处理文件", detail: "把用户的文件交给智能体分析，再把智能体生成的报告、表格下载回来。" },
      ],
    },
    {
      id: "how-to-read",
      title: "文档怎么读",
      table: {
        headers: ["栏目", "适合什么时候看"],
        rows: [
          ["开始使用", "第一次接入：快速开始跑通一次调用；接入须知讲清鉴权、请求头、响应格式和限制；错误码查表"],
          ["Claw · 接入指南与场景", "集成进业务：Claw 接入指南（核心概念与常见任务），以及端到端场景示例"],
          ["Claw · 接口", "开发中查阅：每个接口的完整参数，以及 SSE 事件"],
        ],
      },
    },
    {
      id: "before",
      title: "开始之前",
      paragraphs: [
        "你需要：一个平台账号；至少一个已发布的 Claw 智能体；一个 API Key。准备好后，从「快速开始」开始。",
      ],
    },
  ],
  nextSteps: [
    { docId: "quickstart", title: "快速开始", description: "5 分钟完成第一次调用" },
    { docId: "concepts", title: "核心概念", description: "智能体、会话、运行、文件" },
    { docId: "auth", title: "鉴权与 API Key", description: "Key 的作用范围与安全要求" },
  ],
};

const quickstart: ApiGuideDoc = {
  kind: "guide",
  id: "quickstart",
  protocol: "claw-v1",
  groupId: "start",
  groupTitle: "开始使用",
  title: "快速开始",
  summary: "拿到 API Key 和智能体 ID，发一句话拿到第一个回答。",
  sections: [
    {
      id: "step-1",
      title: "第 1 步：准备 API Key 和智能体 ID",
      flowSteps: [
        {
          step: "1",
          title: "创建 API Key",
          description: "在平台「API Key 管理」中创建。Key 只能放在服务端，不要写进网页或 App。",
          action: { label: "打开 API Key 管理", href: "/api-key", external: true },
        },
        {
          step: "2",
          title: "拿到智能体 ID",
          description: "在 Claw 详情页复制智能体 ID，或调用 ListAgents 查询。示例里的 `agent_01abc` 换成你的 ID 即可。",
          action: { label: "打开 Claw 管理", href: "/claw-hub-next", external: true },
        },
      ],
      afterCode: ["下面的示例里，把 `YOUR_API_KEY` 换成你的 Key 即可运行。"],
    },
    {
      id: "step-2",
      title: "第 2 步：发出第一次对话",
      paragraphs: [
        "调用 `ChatAgent`，`stream` 设为 `false`（同步返回）。不传 `sessionID`，平台会自动创建一个新会话。",
      ],
      codeBlocks: [
        {
          label: "请求",
          language: "bash",
          code: curl("ChatAgent", {
            agentID: "agent_01abc",
            stream: false,
            input: { type: "UserText", text: "用一句话介绍你自己" },
          }),
        },
        {
          label: "响应",
          language: "json",
          code: json({
            sessionID: "session_01xyz",
            runID: "agent_run_01uvw",
            status: "Completed",
            message: {
              messageID: "agent_msg_01mno",
              role: "Assistant",
              content: "我是合同审查助手，可以帮你识别合同风险条款并生成审查意见。",
              contentFormat: "Markdown",
              createdAt: "2026-12-08T02:30:12.456Z",
            },
            artifacts: [],
            clarification: null,
            usage: { promptTokens: 210, completionTokens: 32, totalTokens: 242 },
            error: null,
          }),
        },
      ],
      afterCode: [
        "`status` 为 `Completed` 表示已完成，回答在 `message.content`。",
        "响应里的 `sessionID` 是平台自动创建的会话；之后带上它再调用，就能在同一个会话里接着聊，见「Claw 接入指南 · 多轮会话」。",
      ],
    },
    {
      id: "endpoint",
      title: "调用地址",
      endpointSummary: {
        formula: `POST ${EXAMPLE_HOST}${CLAW_BASE_PREFIX}/{Action}`,
        items: [
          {
            label: "服务地址",
            value: EXAMPLE_HOST,
            note: "示例中的域名为占位，请替换为平台提供的实际服务地址",
          },
          {
            label: "接口路径",
            value: `${CLAW_BASE_PREFIX}/{Action}`,
            note: "所有接口均为 POST，{Action} 为接口名，如 ChatAgent",
          },
        ],
      },
    },
    {
      id: "troubleshooting",
      title: "没跑通？",
      table: {
        headers: ["现象", "原因与处理"],
        rows: [
          ["401 Unauthorized", "API Key 缺失、错误或已过期。检查 Authorization 请求头是否为 Bearer <API Key>"],
          ["404 AgentNotPublished", "智能体还没有发布。到 Claw 详情页发布后再调用"],
          ["404 AgentNotFound", "agentID 不存在，或不属于这个 API Key 所在的项目"],
          ["返回 status 为 Running", "回答耗时超过同步等待时间（默认 120 秒）。任务仍在运行，用返回的 runID 调用 GetAgentRun 取结果"],
        ],
      },
    },
  ],
  nextSteps: [
    { docId: "guide-sessions", title: "多轮会话", description: "带上 sessionID 接着聊" },
    { docId: "guide-streaming", title: "改成流式输出", description: "边生成边显示，并展示执行进度" },
    { docId: "guide-files", title: "上传文件与获取产物", description: "让智能体分析文件、生成报告" },
  ],
};

const auth: ApiGuideDoc = {
  kind: "guide",
  id: "auth",
  protocol: "claw-v1",
  groupId: "start",
  groupTitle: "开始使用",
  title: "鉴权与 API Key",
  summary: "所有接口都用 API Key 鉴权。下面说明 Key 怎么带、能访问什么。",
  sections: [
    {
      id: "header",
      title: "怎么携带",
      paragraphs: ["在每个请求的 `Authorization` 请求头中带上 Key："],
      codeBlocks: [{ label: "请求头", language: "text", code: "Authorization: Bearer YOUR_API_KEY" }],
    },
    {
      id: "scope",
      title: "能访问什么",
      paragraphs: [
        "API Key 归属于创建它的项目，只能调用该项目下已发布的智能体，以及用它创建的会话、运行和文件。草稿状态的智能体无法通过 API 访问。",
      ],
    },
    {
      id: "end-users",
      title: "一个 Key 服务多个用户",
      paragraphs: [
        "如果你的系统用同一个 Key 服务很多终端用户，需要在每次调用时传入 `endUserID` 来隔离他们的数据，详见「Claw 接入指南 · 多终端用户隔离」。",
      ],
    },
  ],
  nextSteps: [
    { docId: "guide-end-users", title: "多终端用户隔离", description: "让不同用户的会话、记忆、文件互不可见" },
    { docId: "common-headers", title: "请求头", description: "全部公共请求头说明" },
  ],
};

/* ============================== Claw · 开发指南 ============================== */

const concepts: ApiGuideDoc = {
  kind: "guide",
  id: "concepts",
  protocol: "claw-v1",
  groupId: "claw-guides",
  groupTitle: "Claw 开发指南",
  title: "核心概念",
  summary: "Claw API 围绕四个对象展开：智能体、会话、运行、文件。理解它们的关系，接口就很好懂。",
  sections: [
    {
      id: "objects",
      title: "四个对象",
      table: {
        headers: ["对象", "是什么", "怎么产生", "标识"],
        rows: [
          ["智能体（Agent）", "平台上已发布的 Claw，可以是单智能体或多智能体", "在平台创建并发布", "agentID"],
          ["会话（Session）", "一段多轮对话。上下文、记忆和工作文件都挂在会话上", "首次对话时自动创建，或调用 CreateAgentSession", "sessionID"],
          ["运行（Run）", "用户发一条消息，智能体执行一次。可能几秒，也可能几分钟（会调用工具、执行代码、派发子智能体）", "ChatAgent 或 CreateAgentRun", "runID"],
          ["文件（File）", "用户上传的附件，或智能体生成的产物", "UploadAgentFile，或智能体运行中生成", "fileID"],
        ],
      },
      afterCode: ["关系：一个智能体下有多个会话；一个会话里依次发生多次运行（同一时间只有一次在运行）；文件属于会话。"],
    },
    {
      id: "events",
      title: "事件",
      paragraphs: [
        "运行过程中，平台会以 SSE 事件持续推送进展：开始 → 工具调用与子智能体进度 → 回答正文 → 生成产物 → （需要时）追问 → 结束。是否接收事件由你选择调用方式决定。",
      ],
    },
    {
      id: "modes",
      title: "三种调用方式",
      table: {
        headers: ["方式", "怎么调用", "适合"],
        rows: [
          ["同步", "ChatAgent，stream=false", "后台任务、短问答，一次拿到完整结果"],
          ["流式", "ChatAgent，stream=true", "有界面、需要边生成边显示和展示进度"],
          ["异步", "CreateAgentRun 提交，GetAgentRun 轮询或 StreamAgentRun 订阅", "长任务、批处理，不想一直保持连接"],
        ],
      },
      afterCode: ["同步调用超过等待时间不会报错，会返回 `status: Running` 和 `runID`，此时按异步方式取结果即可。"],
    },
  ],
  nextSteps: [
    { docId: "guide-sessions", title: "多轮会话", description: "会话的创建、续聊与历史" },
    { docId: "guide-streaming", title: "流式输出与断线续传", description: "事件怎么读，断了怎么接" },
    { docId: "sse-events", title: "SSE 事件", description: "全部事件与字段" },
  ],
};

const guideSessions: ApiGuideDoc = {
  kind: "guide",
  id: "guide-sessions",
  protocol: "claw-v1",
  groupId: "claw-guides",
  groupTitle: "Claw 开发指南",
  title: "多轮会话",
  summary: "用会话保存上下文，并用会话与历史接口做出自己的会话列表和历史消息界面。",
  sections: [
    {
      id: "create",
      title: "创建会话",
      paragraphs: [
        "两种方式任选：首次调用 `ChatAgent` 时不传 `sessionID`，平台自动创建并在响应中返回；或者先调用 `CreateAgentSession` 创建，适合需要先给会话起名、先展示一个空会话的界面。",
      ],
      codeBlocks: [
        {
          label: "显式创建会话",
          language: "bash",
          code: curl("CreateAgentSession", { agentID: "agent_01abc", name: "采购合同审查" }),
        },
      ],
    },
    {
      id: "continue",
      title: "续聊",
      paragraphs: ["后续每次调用 `ChatAgent` 都带上同一个 `sessionID`，智能体会基于完整上下文回答，不需要你回传历史消息。"],
      callout: {
        tone: "warning",
        title: "同一会话同一时间只能有一次运行",
        content: "上一次运行还没结束时再发消息，会返回 409 SessionBusy。请等上一次结束，或先调用 StopAgentRun 停止。",
      },
    },
    {
      id: "list",
      title: "展示会话列表和历史消息",
      paragraphs: [
        "用 `ListAgentSessions` 分页获取会话列表。打开某个会话时，用 `ListAgentMessages` 从最新消息往前翻页：第一次不传 `beforeSequence`，之后传上一页返回的 `nextBeforeSequence`，直到 `hasMore` 为 `false`。",
      ],
      codeBlocks: [
        {
          label: "获取最新 20 条消息",
          language: "bash",
          code: curl("ListAgentMessages", { sessionID: "session_01xyz", limit: 20 }),
        },
      ],
    },
    {
      id: "manage",
      title: "重命名与删除",
      paragraphs: ["`UpdateAgentSession` 修改会话名称，`DeleteAgentSession` 删除会话。"],
    },
  ],
  nextSteps: [
    { docId: "ListAgentMessages", title: "ListAgentMessages", description: "历史消息接口参数" },
  ],
};

const guideFiles: ApiGuideDoc = {
  kind: "guide",
  id: "guide-files",
  protocol: "claw-v1",
  groupId: "claw-guides",
  groupTitle: "Claw 开发指南",
  title: "上传文件与获取产物",
  summary: "把文件交给智能体处理，并下载智能体生成的报告、表格等产物。",
  sections: [
    {
      id: "input",
      title: "把文件交给智能体",
      paragraphs: [
        "本地文件：先调用 `UploadAgentFile` 上传，拿到 `fileID`，再放进对话的 `attachments`。公网可访问的文件或网页：直接在 `attachments` 中传 URL，不需要上传。",
      ],
      codeBlocks: [
        {
          label: "上传本地文件",
          language: "bash",
          code: `curl -X POST "${EXAMPLE_HOST}${CLAW_BASE_PREFIX}/UploadAgentFile" \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -F "agentID=agent_01abc" \\
  -F "file=@./采购合同.docx"`,
        },
        {
          label: "在对话中引用",
          language: "bash",
          code: curl("ChatAgent", {
            agentID: "agent_01abc",
            stream: false,
            input: { type: "UserText", text: "总结这份合同的主要风险" },
            attachments: [
              { type: "file", fileID: "file_01def" },
              { type: "url", url: "https://example.com/industry-report.html" },
            ],
          }),
        },
      ],
      afterCode: ["`fileID` 来自上传接口的响应。一次对话最多 20 个附件。"],
    },
    {
      id: "output",
      title: "获取智能体生成的产物",
      paragraphs: [
        "产物的 `fileID` 有三个来源：同步调用响应中的 `artifacts`；流式调用中的 `ArtifactGenerated` 事件；或调用 `ListAgentFiles` 列出会话下全部文件。拿到 `fileID` 后，调用 `GetAgentFileDownloadURL` 换取下载链接。",
      ],
      codeBlocks: [
        {
          label: "换取下载链接",
          language: "bash",
          code: curl("GetAgentFileDownloadURL", { sessionID: "session_01xyz", fileID: "artifact_01pqr" }),
        },
      ],
      afterCode: ["下载链接是临时的，过期时间见响应中的 `expiresAt`。需要长期保存的产物，请下载后存到你自己的存储。"],
    },
  ],
  nextSteps: [
    { docId: "scenario-finance", title: "场景：合同审查", description: "上传、审查、追问、下载的完整链路" },
    { docId: "limits", title: "限制与配额", description: "附件数量与文件大小上限" },
  ],
};

const guideStreaming: ApiGuideDoc = {
  kind: "guide",
  id: "guide-streaming",
  protocol: "claw-v1",
  groupId: "claw-guides",
  groupTitle: "Claw 开发指南",
  title: "流式输出与断线续传",
  summary: "边生成边显示回答和执行进度；连接中断后从断点继续接收。",
  sections: [
    {
      id: "start",
      title: "开启流式",
      paragraphs: ["`ChatAgent` 设置 `stream: true`，响应为 `text/event-stream`。用 curl 调试时加 `-N` 关闭缓冲。"],
      codeBlocks: [
        {
          label: "请求",
          language: "bash",
          code: curl(
            "ChatAgent",
            { agentID: "agent_01abc", stream: true, input: { type: "UserText", text: "分析一下新能源行业的主要风险" } },
            { stream: true }
          ),
        },
      ],
    },
    {
      id: "read",
      title: "怎么读事件",
      table: {
        headers: ["事件", "你要做什么"],
        rows: [
          ["RunStarted", "读取 sessionID 和 runID 并保存，续聊、停止、续传都要用"],
          ["MessageDelta", "把 payload.delta 依次拼接到界面上"],
          ["ToolCall / SubAgent", "可选：展示“正在检索…”“子智能体处理中”等进度。不需要时传 options.includeToolEvents=false 关闭"],
          ["ArtifactGenerated", "记录产物的 fileID，用于下载"],
          ["ClarificationRequired", "智能体在追问，见下文「处理智能体追问」"],
          ["RunCompleted", "运行结束，连接随后关闭。payload.status 为最终状态"],
        ],
      },
      afterCode: ["请忽略不认识的事件和字段，平台后续可能新增事件。"],
    },
    {
      id: "resume",
      title: "断线续传",
      paragraphs: [
        "客户端断开不会停止运行。用最后收到的事件 `id` 作为 `lastEventID` 调用 `StreamAgentRun`，从断点继续接收；不传 `lastEventID` 则从这次运行的开头重放。",
      ],
      codeBlocks: [
        {
          label: "从断点继续接收",
          language: "bash",
          code: curl(
            "StreamAgentRun",
            { runID: "agent_run_01uvw", lastEventID: "session_01xyz:1733625000123-0" },
            { stream: true }
          ),
        },
      ],
      afterCode: ["如果返回 410 StreamCursorExpired，说明断点已过期，改用 `GetAgentRun` 获取最终结果。"],
    },
    {
      id: "stop",
      title: "停止生成",
      paragraphs: ["用户点“停止”时调用 `StopAgentRun`，传 `runID` 或 `sessionID`。对已结束的运行重复调用不会报错。"],
    },
  ],
  nextSteps: [
    { docId: "sse-events", title: "SSE 事件", description: "全部事件与 payload 字段" },
    { docId: "guide-clarification", title: "处理智能体追问", description: "流式中收到追问怎么办" },
  ],
};

const guideClarification: ApiGuideDoc = {
  kind: "guide",
  id: "guide-clarification",
  protocol: "claw-v1",
  groupId: "claw-guides",
  groupTitle: "Claw 开发指南",
  title: "处理智能体追问",
  summary: "智能体缺少关键信息时会暂停并向用户提问。把用户的回答发回去，原来的运行会继续执行。",
  sections: [
    {
      id: "detect",
      title: "识别追问",
      bullets: [
        { title: "流式调用", detail: "收到 ClarificationRequired 事件，随后收到 RunCompleted，其中 payload.status 为 WaitingClarification，连接关闭。" },
        { title: "同步 / 异步调用", detail: "响应或 GetAgentRun 返回 status 为 WaitingClarification，问题在 clarification 字段中。" },
      ],
      codeBlocks: [
        {
          label: "追问内容示例",
          language: "json",
          code: json({
            runID: "agent_run_01uvw",
            questions: [
              {
                questionID: "q1",
                question: "按哪一方立场审查？",
                multiple: false,
                options: ["甲方", "乙方"],
              },
            ],
          }),
        },
      ],
      afterCode: ["把问题和选项展示给用户；`multiple` 为 `true` 时允许多选。"],
    },
    {
      id: "answer",
      title: "提交回答",
      paragraphs: [
        "再调用一次 `ChatAgent`：`input.type` 设为 `ClarificationAnswer`，在 `input.clarification` 中带上被暂停运行的 `runID` 和用户的回答，并使用同一个 `sessionID`。",
      ],
      codeBlocks: [
        {
          label: "请求",
          language: "bash",
          code: curl(
            "ChatAgent",
            {
              agentID: "agent_01abc",
              sessionID: "session_01xyz",
              stream: true,
              input: {
                type: "ClarificationAnswer",
                clarification: {
                  runID: "agent_run_01uvw",
                  answers: { q1: ["甲方"] },
                },
              },
            },
            { stream: true }
          ),
        },
      ],
      afterCode: ["原运行从暂停处继续，之后的事件和普通对话一样处理。异步场景可以改用 `CreateAgentRun` 提交回答，请求体相同（不含 `stream`）。"],
    },
  ],
  nextSteps: [{ docId: "scenario-finance", title: "场景：合同审查", description: "包含追问的完整链路" }],
};

const guideAsync: ApiGuideDoc = {
  kind: "guide",
  id: "guide-async",
  protocol: "claw-v1",
  groupId: "claw-guides",
  groupTitle: "Claw 开发指南",
  title: "长任务异步运行",
  summary: "耗时较长的任务先提交、立即返回，再按需查询结果或订阅进度。",
  sections: [
    {
      id: "submit",
      title: "提交任务",
      paragraphs: ["`CreateAgentRun` 的请求体与 `ChatAgent` 相同（不含 `stream` 和 `options.timeoutSeconds`），立即返回 `runID`。"],
      codeBlocks: [
        {
          label: "请求",
          language: "bash",
          code: curl("CreateAgentRun", {
            agentID: "agent_01abc",
            requestID: "order_20261208_0001",
            input: { type: "UserText", text: "逐条审查合同全部条款，生成完整审查报告" },
          }),
        },
      ],
    },
    {
      id: "result",
      title: "取结果",
      bullets: [
        { title: "轮询", detail: "间隔几秒调用 GetAgentRun，status 变为 Completed / Failed / Stopped 时结束。结构与同步对话的响应一致。" },
        { title: "订阅", detail: "调用 StreamAgentRun 接收这次运行的事件流，处理方式同流式输出。" },
      ],
    },
    {
      id: "idempotent",
      title: "安全重试",
      paragraphs: [
        "网络超时后重试，可能导致同一个任务被提交两次。在 `ChatAgent` 或 `CreateAgentRun` 中传入你自己生成的唯一 `requestID`：24 小时内用相同 `requestID` 重试，平台会直接返回第一次的 `sessionID` 和 `runID`，不会重复执行。参数不同但 `requestID` 相同会返回 409 IdempotencyConflict。",
      ],
    },
  ],
  nextSteps: [{ docId: "GetAgentRun", title: "GetAgentRun", description: "查询运行状态与结果" }],
};

const guideEndUsers: ApiGuideDoc = {
  kind: "guide",
  id: "guide-end-users",
  protocol: "claw-v1",
  groupId: "claw-guides",
  groupTitle: "Claw 开发指南",
  title: "多终端用户隔离",
  summary: "用一个 API Key 服务很多用户时，用 endUserID 让每个人的会话、记忆和文件互不可见。",
  sections: [
    {
      id: "how",
      title: "怎么传",
      paragraphs: [
        "在请求体中传 `endUserID`，或在请求头中传 `X-End-User-ID`（两者都传时以请求体为准），值为你系统里的用户标识，最长 128 个字符。",
      ],
      codeBlocks: [
        {
          label: "请求",
          language: "bash",
          code: curl("ChatAgent", {
            agentID: "agent_01abc",
            endUserID: "emp_10086",
            stream: false,
            input: { type: "UserText", text: "帮我查一下上周的差旅报销进度" },
          }),
        },
      ],
    },
    {
      id: "what",
      title: "隔离哪些数据",
      paragraphs: ["会话列表、历史消息、长期记忆、上传的文件和生成的产物，都按 endUserID 隔离。不传时，所有请求共享这个 Key 的默认空间。"],
    },
    {
      id: "rules",
      title: "注意事项",
      callout: {
        tone: "warning",
        title: "同一个用户的所有调用必须带同一个 endUserID",
        content: "包括上传、对话、查询历史、下载产物。换了值或漏传，平台会把它当作另一个用户，返回 404（会话、运行或文件不存在）。",
      },
      bullets: [
        { title: "用稳定的内部 ID", detail: "使用不会变化的用户 ID，不要用手机号、邮箱等个人信息，必要时先做哈希。" },
        { title: "服务端补齐", detail: "endUserID 应由你的服务端根据登录态填写，不要让前端随意指定。" },
      ],
    },
  ],
};

/* ============================== Claw · 场景示例 ============================== */

const scenarioFinance: ApiGuideDoc = {
  kind: "guide",
  id: "scenario-finance",
  protocol: "claw-v1",
  groupId: "claw-scenarios",
  groupTitle: "场景示例",
  title: "合同审查：上传、审查、追问、下载",
  summary: "用户在你的系统里上传一份采购合同（Word 文档，通常几百 KB），后台交给「合同审查助手」审查，途中回答一次追问（按哪一方立场审查），最后把生成的审查意见提供给用户下载。",
  sections: [
    {
      id: "s1",
      title: "1. 上传合同",
      codeBlocks: [
        {
          label: "请求",
          language: "bash",
          code: `curl -X POST "${EXAMPLE_HOST}${CLAW_BASE_PREFIX}/UploadAgentFile" \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -F "agentID=agent_01abc" \\
  -F "endUserID=ext_user_1001" \\
  -F "file=@./采购合同.docx"`,
        },
      ],
      afterCode: ["从响应中取 `fileID`（如 `file_01def`），下一步使用。"],
    },
    {
      id: "s2",
      title: "2. 发起流式审查",
      codeBlocks: [
        {
          label: "请求",
          language: "bash",
          code: curl(
            "ChatAgent",
            {
              agentID: "agent_01abc",
              endUserID: "ext_user_1001",
              requestID: "req_20261208_0001",
              stream: true,
              input: { type: "UserText", text: "审查这份合同的风险条款，并生成审查意见 PDF" },
              attachments: [{ type: "file", fileID: "file_01def" }],
            },
            { stream: true }
          ),
        },
        {
          label: "收到的关键事件",
          language: "text",
          code: `event: RunStarted
data: {..., "payload": {"sessionID": "session_01xyz", "runID": "agent_run_01uvw", "status": "Running"}}

event: ClarificationRequired
data: {..., "payload": {"runID": "agent_run_01uvw", "questions": [{"questionID": "q1", "question": "按哪一方立场审查？", "multiple": false, "options": ["甲方", "乙方"]}]}}

event: RunCompleted
data: {..., "payload": {"status": "WaitingClarification"}}`,
        },
      ],
      afterCode: ["从 `RunStarted` 中取 `sessionID` 和 `runID`；收到 `ClarificationRequired` 后，把问题展示给用户。"],
    },
    {
      id: "s3",
      title: "3. 回答追问，继续审查",
      codeBlocks: [
        {
          label: "请求",
          language: "bash",
          code: curl(
            "ChatAgent",
            {
              agentID: "agent_01abc",
              sessionID: "session_01xyz",
              endUserID: "ext_user_1001",
              stream: true,
              input: {
                type: "ClarificationAnswer",
                clarification: { runID: "agent_run_01uvw", answers: { q1: ["甲方"] } },
              },
            },
            { stream: true }
          ),
        },
        {
          label: "收到的关键事件",
          language: "text",
          code: `event: MessageDelta
data: {..., "payload": {"delta": "按甲方立场，主要风险条款如下：", "contentFormat": "Markdown"}}

event: ArtifactGenerated
data: {..., "payload": {"fileID": "artifact_01pqr", "name": "合同审查意见.pdf", "mimeType": "application/pdf", "size": 102400}}

event: RunCompleted
data: {..., "payload": {"status": "Completed", "usage": {...}}}`,
        },
      ],
      afterCode: ["把 `MessageDelta` 拼接展示；从 `ArtifactGenerated` 中取产物的 `fileID`。"],
    },
    {
      id: "s4",
      title: "4. 下载报告",
      codeBlocks: [
        {
          label: "请求",
          language: "bash",
          code: curl("GetAgentFileDownloadURL", {
            sessionID: "session_01xyz",
            fileID: "artifact_01pqr",
            endUserID: "ext_user_1001",
          }),
        },
      ],
      afterCode: ["把响应中的 `downloadURL` 提供给用户，链接在 `expiresAt` 之前有效。"],
    },
    {
      id: "notes",
      title: "要点",
      bullets: [
        { title: "endUserID 全程一致", detail: "上传、对话、下载都带同一个 endUserID，否则会找不到文件或会话。" },
        { title: "传 requestID", detail: "网络重试时不会重复分析、重复计费。" },
        { title: "断线了", detail: "用最后收到的事件 id 调用 StreamAgentRun 继续接收。" },
      ],
    },
  ],
  nextSteps: [
    { docId: "guide-clarification", title: "处理智能体追问", description: "追问的结构与回答方式" },
    { docId: "guide-files", title: "上传文件与获取产物", description: "文件的更多用法" },
  ],
};


/* ============================== API 参考 · 公共规范 ============================== */

const commonHeaders: ApiGuideDoc = {
  kind: "guide",
  id: "common-headers",
  protocol: "claw-v1",
  groupId: "common-spec",
  groupTitle: "公共规范",
  title: "请求头",
  summary: "所有接口通用的请求头。",
  sections: [
    {
      id: "headers",
      title: "公共请求头",
      table: {
        headers: ["Header", "必填", "说明"],
        rows: [
          ["Authorization", "是", "Bearer <API Key>，在「API Key 管理」中创建"],
          ["Content-Type", "是", "application/json；文件上传接口为 multipart/form-data"],
          ["X-Request-ID", "否", "请求链路 ID，用于排查问题，服务端会在响应头中原样返回"],
          ["X-End-User-ID", "否", "终端用户标识（≤128 字符）；请求体中的 endUserID 优先"],
        ],
      },
      afterCode: [
        "`X-Request-ID` 只用于日志追踪；防重复提交请使用请求体中的 `requestID`，见「Claw 接入指南 · 长任务异步运行」。",
      ],
    },
  ],
};

const responseFormat: ApiGuideDoc = {
  kind: "guide",
  id: "response-format",
  protocol: "claw-v1",
  groupId: "common-spec",
  groupTitle: "公共规范",
  title: "响应格式",
  summary: "成功响应、流式响应和错误响应的格式。",
  sections: [
    {
      id: "json-response",
      title: "成功响应",
      paragraphs: ["HTTP 200，`Content-Type: application/json`。"],
      codeBlocks: [
        {
          label: "示例（GetAgent）",
          language: "json",
          code: json({
            agentID: "agent_01abc",
            name: "合同审查助手",
            description: "上传合同文档，识别风险条款并输出审查意见",
            agentType: "Single",
            publishedAt: "2026-12-01T08:00:00Z",
            updatedAt: "2026-12-01T08:00:00Z",
          }),
        },
      ],
    },
    {
      id: "sse-response",
      title: "流式响应",
      paragraphs: [
        "HTTP 200，`Content-Type: text/event-stream; charset=utf-8`。每个事件由 `id`、`event`、`data` 三行组成，详见「SSE 事件」。",
      ],
    },
    {
      id: "error-response",
      title: "错误响应",
      paragraphs: ["HTTP 4xx / 5xx，返回统一的错误结构，`code` 的取值见「错误码」。"],
      codeBlocks: [
        {
          label: "示例",
          language: "json",
          code: json({ code: "AgentNotPublished", message: "Agent is not published", requestID: "req_01j8x9k2m4n6p7q8" }),
        },
      ],
    },
  ],
};

const errorCodes: ApiGuideDoc = {
  kind: "guide",
  id: "error-codes",
  protocol: "claw-v1",
  groupId: "claw-ref",
  groupTitle: "Claw",
  title: "错误码",
  summary: "全部 HTTP 状态码与错误码，以及对应的处理方式。",
  sections: [
    {
      id: "error-table",
      title: "错误码表",
      table: {
        headers: ["HTTP", "code", "含义与处理"],
        rows: [
          ["400", "InvalidParameter", "参数缺失或格式错误，例如附件超过 20 个、追问回答不合法。检查请求体"],
          ["401", "Unauthorized", "API Key 缺失、错误或已过期"],
          ["403", "Forbidden", "无权访问该智能体、会话或文件"],
          ["404", "AgentNotFound", "智能体不存在，或不属于当前项目"],
          ["404", "AgentNotPublished", "智能体尚未发布"],
          ["404", "SessionNotFound", "会话不存在，或不属于当前 endUserID"],
          ["404", "RunNotFound", "运行不存在，或无权访问"],
          ["404", "FileNotFound", "文件不存在或已删除"],
          ["409", "SessionBusy", "该会话正在运行，请等待结束或先调用 StopAgentRun"],
          ["409", "AgentFilesystemUnavailable", "智能体的文件空间暂不可用，请稍后重试"],
          ["409", "IdempotencyConflict", "requestID 相同但请求参数不同"],
          ["410", "StreamCursorExpired", "续传断点已过期，改用 GetAgentRun 或 ListAgentMessages 获取结果"],
          ["429", "RateLimitExceeded", "请求过于频繁，请降低频率后重试"],
          ["500", "InternalError", "服务端异常，请携带 requestID 联系平台支持"],
          ["503", "ServiceUnavailable", "服务暂不可用，请稍后重试"],
        ],
        searchable: true,
        filterColumnIndex: 0,
      },
    },
  ],
};

const limits: ApiGuideDoc = {
  kind: "guide",
  id: "limits",
  protocol: "claw-v1",
  groupId: "common-spec",
  groupTitle: "公共规范",
  title: "限制与配额",
  summary: "接口的数量、长度、大小与时间限制。",
  sections: [
    {
      id: "table",
      title: "限制",
      table: {
        headers: ["项", "限制"],
        rows: [
          ["单次对话附件数", "≤ 20 个"],
          ["单个上传文件大小", "默认 ≤ 50 MB"],
          ["同步等待时间（timeoutSeconds）", "默认 120 秒，可设 5–300 秒；超时后返回 status=Running"],
          ["同一会话同时运行数", "1"],
          ["幂等 requestID", "≤ 128 字符，24 小时内有效"],
          ["endUserID", "≤ 128 字符"],
          ["分页 pageSize / limit", "默认 20，最大 100"],
          ["下载链接有效期", "以响应中的 expiresAt 为准"],
          ["调用频率", "超出后返回 429 RateLimitExceeded"],
        ],
      },
    },
  ],
};

/* ============================== API 参考 · Claw 事件 ============================== */

const sseEvents: ApiGuideDoc = {
  kind: "guide",
  id: "sse-events",
  protocol: "claw-v1",
  groupId: "events",
  groupTitle: "事件",
  title: "SSE 事件",
  summary: "ChatAgent（stream=true）与 StreamAgentRun 推送的全部事件。",
  sections: [
    {
      id: "frame",
      title: "事件格式",
      codeBlocks: [
        {
          label: "单个事件",
          language: "text",
          code: `id: session_01xyz:1733625000123-0
event: MessageDelta
data: {"event":"MessageDelta","sessionID":"session_01xyz","runID":"agent_run_01uvw","messageID":"agent_msg_01mno","sequence":14,"createdAt":"2026-12-08T02:30:05.120Z","payload":{"delta":"审查发现，","contentFormat":"Markdown"}}`,
        },
      ],
      afterCode: [
        "`id` 用于断线续传；`data` 中的公共字段为 event、sessionID、runID、sequence、createdAt，事件特有内容在 `payload` 中。",
      ],
    },
    {
      id: "list",
      title: "事件列表",
      table: {
        headers: ["event", "何时推送", "payload 字段"],
        rows: [
          ["RunStarted", "运行开始，第一个事件", "sessionID, runID, status"],
          ["ThinkingDelta", "options.includeThinking=true 时", "delta"],
          ["MessageDelta", "回答正文增量", "delta, contentFormat"],
          ["MessageCompleted", "一段回答结束", "content, contentFormat"],
          ["ToolCall", "工具调用进度（options.includeToolEvents=true，默认开启）", "toolCallID, toolName, toolGroup, status, summary"],
          ["SubAgent", "子智能体进度（同上）", "subAgents"],
          ["ArtifactGenerated", "生成了产物文件", "fileID, name, mimeType, size"],
          ["ClarificationRequired", "智能体追问", "runID, questions"],
          ["RunCompleted", "运行结束或暂停，之后连接关闭", "status（Completed / WaitingClarification / Stopped / Failed）, usage"],
          ["Error", "运行中出错", "code, message"],
        ],
        searchable: true,
      },
      afterCode: ["客户端应忽略不认识的事件和字段。"],
    },
  ],
};

/* ============================== 合并：接入须知 / Claw 接入指南 ============================== */

/** 把几篇短指南合成一篇：每篇变成一个 h2 章节，原章节降为 h3 */
function mergeGuides(
  base: Omit<ApiGuideDoc, "sections">,
  parts: Array<{ anchor: string; doc: ApiGuideDoc; title?: string; lead?: string }>
): ApiGuideDoc {
  return {
    ...base,
    sections: parts.flatMap(({ anchor, doc, title, lead }) => [
      { id: anchor, title: title ?? doc.title, paragraphs: [lead ?? doc.summary] },
      ...doc.sections.map((sec) => ({ ...sec, id: `${anchor}-${sec.id}`, level: 3 as const })),
    ]),
  };
}

const conventions = mergeGuides(
  {
    kind: "guide",
    id: "conventions",
    protocol: "claw-v1",
    groupId: "start",
    groupTitle: "开始使用",
    title: "接入须知",
    summary: "所有接口共用的约定：怎么鉴权、带哪些请求头、返回什么格式。",
    nextSteps: [
      { docId: "claw-guide", title: "Claw 接入指南", description: "会话、文件、流式、追问、异步、多用户" },
      { docId: "ChatAgent", title: "ChatAgent 接口", description: "对话接口完整参数" },
    ],
  },
  [
    { anchor: "auth", doc: auth, title: "鉴权与 API Key" },
    { anchor: "headers", doc: commonHeaders, title: "请求头" },
    { anchor: "response", doc: responseFormat, title: "响应格式" },
  ]
);
// 去掉被合并篇内部重复的“一个 Key 服务多个用户”小节
conventions.sections = conventions.sections.filter((sec) => sec.id !== "auth-end-users");

const clawGuide = mergeGuides(
  {
    kind: "guide",
    id: "claw-guide",
    protocol: "claw-v1",
    groupId: "claw-guides",
    groupTitle: "Claw",
    title: "Claw 接入指南",
    summary: "从核心概念到常见集成任务：多轮会话、文件与产物、流式输出、智能体追问、长任务、多用户隔离，以及使用限制。按需跳到对应章节即可。",
    nextSteps: [
      { docId: "scenario-finance", title: "场景：合同审查", description: "上传、审查、追问、下载的完整链路" },
      { docId: "ChatAgent", title: "ChatAgent 接口", description: "对话接口完整参数" },
    ],
  },
  [
    { anchor: "concepts", doc: concepts },
    { anchor: "sessions", doc: guideSessions },
    { anchor: "files", doc: guideFiles },
    { anchor: "streaming", doc: guideStreaming },
    { anchor: "clarification", doc: guideClarification },
    { anchor: "async", doc: guideAsync },
    { anchor: "end-users", doc: guideEndUsers },
    { anchor: "limits", doc: limits, title: "使用限制", lead: "以下限制来自接口规格；调用频率超限返回 429，具体配额以平台为准。" },
  ]
);

/** 旧的独立指南 id → 合并后位置，用于改写“下一步”链接 */
const MERGED_TARGETS: Record<string, string> = {
  auth: "conventions#auth",
  "common-headers": "conventions#headers",
  "response-format": "conventions#response",
  limits: "claw-guide#limits",
  concepts: "claw-guide#concepts",
  "guide-sessions": "claw-guide#sessions",
  "guide-files": "claw-guide#files",
  "guide-streaming": "claw-guide#streaming",
  "guide-clarification": "claw-guide#clarification",
  "guide-async": "claw-guide#async",
  "guide-end-users": "claw-guide#end-users",
  "sse-events": "sse-events",
};

for (const doc of [overview, quickstart, scenarioFinance]) {
  doc.nextSteps = doc.nextSteps?.map((step) => ({ ...step, docId: MERGED_TARGETS[step.docId] ?? step.docId }));
}
overview.nextSteps = [
  { docId: "quickstart", title: "快速开始", description: "5 分钟完成第一次调用" },
  { docId: "conventions", title: "接入须知", description: "鉴权、请求头、响应格式、限制" },
  { docId: "claw-guide", title: "Claw 接入指南", description: "核心概念与常见集成任务" },
];

/** 概述页暂不上线（目前只有 Claw 一个模块） */
export const START_GUIDES: ApiGuideDoc[] = [quickstart, conventions];
export const CLAW_GUIDES: ApiGuideDoc[] = [clawGuide];
export const CLAW_SCENARIOS: ApiGuideDoc[] = [scenarioFinance];
export const CLAW_ERROR_GUIDES: ApiGuideDoc[] = [errorCodes];
export const CLAW_EVENT_GUIDES: ApiGuideDoc[] = [sseEvents];
