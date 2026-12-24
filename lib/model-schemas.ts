export type ModelCapabilityScore = 0 | 1 | 2;

export type ModelParamWidget = "slider" | "stepper" | "toggle";

export type ModelParamKey =
  | "temperature"
  | "top_p"
  | "max_tokens"
  | "top_k"
  | "frequency_penalty"
  | "deep_thinking"
  | "context_turns"
  | "current_time"
  | "sp_anti_leak";

export interface NumberParamSchema {
  key: ModelParamKey;
  type: "number";
  widget: Exclude<ModelParamWidget, "toggle">;
  label: string;
  description?: string;
  defaultValue: number;
  min: number;
  max: number;
  step: number;
  /**
   * Optional display formatting (e.g. 0.1234).
   */
  format?: (value: number) => string;
}

export interface BooleanParamSchema {
  key: ModelParamKey;
  type: "boolean";
  widget: "toggle";
  label: string;
  description?: string;
  defaultValue: boolean;
}

export type ModelParamSchema = NumberParamSchema | BooleanParamSchema;

export interface ModelCapabilitiesSchema {
  knowledge_base: ModelCapabilityScore; // RAG
  ontology: ModelCapabilityScore;
  terminology: ModelCapabilityScore;
  workflow: ModelCapabilityScore;
  plugins: ModelCapabilityScore; // Function Calling / Plugins
  mcp: ModelCapabilityScore;
  memory: ModelCapabilityScore; // Memory Variables - follows tool domain rules
}

export interface ModelSchema {
  id: string;
  displayName: string;
  category: "preset" | "exclusive";
  supportedParams: ModelParamSchema[];
  capabilities: ModelCapabilitiesSchema;
}

export type ModelParamValues = Partial<
  Record<ModelParamKey, number | boolean>
>;

/** 各处默认选中的模型。 */
export const DEFAULT_MODEL_ID = "Qwen4-35B-A3B";
/** 默认的备用模型。 */
export const DEFAULT_FALLBACK_MODEL_ID = "Qwen3.8-27B";

const twoDecimals = (value: number) => value.toFixed(2);

const temperature = (defaultValue: number): ModelParamSchema => ({
  key: "temperature", type: "number", widget: "slider", label: "温度", defaultValue, min: 0, max: 1, step: 0.01, format: twoDecimals,
});
const topP = (defaultValue: number): ModelParamSchema => ({
  key: "top_p", type: "number", widget: "slider", label: "Top P", defaultValue, min: 0, max: 1, step: 0.01, format: twoDecimals,
});
const maxTokens = (max: number): ModelParamSchema => ({
  key: "max_tokens", type: "number", widget: "stepper", label: "最大输出 Token 数", defaultValue: 8192, min: 1, max, step: 1,
});
const topK: ModelParamSchema = {
  key: "top_k", type: "number", widget: "stepper", label: "Top K", defaultValue: 20, min: 0, max: 100, step: 1,
};
const frequencyPenalty: ModelParamSchema = {
  key: "frequency_penalty", type: "number", widget: "stepper", label: "重复语句惩罚", defaultValue: 0, min: -2, max: 2, step: 0.1,
};
const deepThinking = (defaultValue: boolean): ModelParamSchema => ({
  key: "deep_thinking", type: "boolean", widget: "toggle", label: "深度思考开关", defaultValue,
});
const contextTurns: ModelParamSchema = {
  key: "context_turns", type: "number", widget: "stepper", label: "携带上下文轮数", defaultValue: 2, min: 0, max: 20, step: 1,
};

const FULL_CAPABILITIES: ModelCapabilitiesSchema = {
  knowledge_base: 2, ontology: 2, terminology: 2, workflow: 2, plugins: 2, mcp: 2, memory: 2,
};

function presetModel(id: string, supportedParams: ModelParamSchema[]): ModelSchema {
  return { id, displayName: id, category: "preset", supportedParams, capabilities: FULL_CAPABILITIES };
}

/** 默认值按不开深度思考时的推荐设置，开关联动见 ModelSelector。 */
const QWEN_PARAMS: ModelParamSchema[] = [
  temperature(0.7), topP(0.8), maxTokens(131072), topK, frequencyPenalty, deepThinking(false), contextTurns,
];

export const MODEL_SCHEMAS: Record<string, ModelSchema> = {
  "Qwen4-35B-A3B": presetModel("Qwen4-35B-A3B", QWEN_PARAMS),
  "Qwen3.8-27B": presetModel("Qwen3.8-27B", QWEN_PARAMS),
  "DeepSeek-V4.1-Flash": presetModel("DeepSeek-V4.1-Flash", [temperature(1), maxTokens(393216), deepThinking(true), contextTurns]),
  "GLM-5.4": presetModel("GLM-5.4", [temperature(1), maxTokens(131072), contextTurns]),
  // Kimi 的温度和 Top P 是固定值，不开放调整
  "Kimi-K3.1-Pro": presetModel("Kimi-K3.1-Pro", [maxTokens(131072), contextTurns]),
  "MiniMax-M3.1-Flash": presetModel("MiniMax-M3.1-Flash", [temperature(1), maxTokens(131072), contextTurns]),
  "Qwen4-Max": presetModel("Qwen4-Max", QWEN_PARAMS),
  "Qwen4-DPO": {
    id: "Qwen4-DPO",
    displayName: "Qwen4-DPO",
    category: "exclusive",
    supportedParams: [
      {
        key: "temperature",
        type: "number",
        widget: "slider",
        label: "温度",
        defaultValue: 0.99,
        min: 0,
        max: 1,
        step: 0.01,
        format: (v) => v.toFixed(2),
      },
      {
        key: "top_p",
        type: "number",
        widget: "slider",
        label: "Top P",
        defaultValue: 1,
        min: 0,
        max: 1,
        step: 0.01,
        format: (v) => v.toFixed(2),
      },
      {
        key: "context_turns",
        type: "number",
        widget: "stepper",
        label: "携带上下文轮数",
        defaultValue: 2,
        min: 0,
        max: 20,
        step: 1,
      },
    ],
    capabilities: {
      knowledge_base: 2,
      ontology: 2,
      terminology: 2,
      workflow: 1,
      plugins: 1,
      mcp: 2,
      memory: 1, // follows tool domain (min of workflow/plugins/mcp)
    },
  },
  "微调多模态感知大模型": {
    id: "微调多模态感知大模型",
    displayName: "微调多模态感知大模型",
    category: "exclusive",
    supportedParams: [
      {
        key: "temperature",
        type: "number",
        widget: "slider",
        label: "温度",
        defaultValue: 0.99,
        min: 0,
        max: 1,
        step: 0.01,
        format: (v) => v.toFixed(2),
      },
      {
        key: "top_p",
        type: "number",
        widget: "slider",
        label: "Top P",
        defaultValue: 1,
        min: 0,
        max: 1,
        step: 0.01,
        format: (v) => v.toFixed(2),
      },
      {
        key: "context_turns",
        type: "number",
        widget: "stepper",
        label: "携带上下文轮数",
        defaultValue: 2,
        min: 0,
        max: 20,
        step: 1,
      },
    ],
    capabilities: {
      knowledge_base: 2,
      ontology: 2,
      terminology: 2,
      workflow: 1,
      plugins: 1,
      mcp: 2,
      memory: 1, // follows tool domain (min of workflow/plugins/mcp)
    },
  },
  "DeepSeek-Distill": {
    id: "DeepSeek-Distill",
    displayName: "DeepSeek-Distill",
    category: "exclusive",
    supportedParams: [
      {
        key: "temperature",
        type: "number",
        widget: "slider",
        label: "温度",
        defaultValue: 0.99,
        min: 0,
        max: 1,
        step: 0.01,
        format: (v) => v.toFixed(2),
      },
      {
        key: "top_p",
        type: "number",
        widget: "slider",
        label: "Top P",
        defaultValue: 1,
        min: 0,
        max: 1,
        step: 0.01,
        format: (v) => v.toFixed(2),
      },
      {
        key: "context_turns",
        type: "number",
        widget: "stepper",
        label: "携带上下文轮数",
        defaultValue: 2,
        min: 0,
        max: 20,
        step: 1,
      },
    ],
    capabilities: {
      knowledge_base: 2,
      ontology: 2,
      terminology: 2,
      workflow: 2,
      plugins: 2,
      mcp: 2,
      memory: 2,
    },
  },

  /**
   * PRD Mock model for compatibility testing:
   * - NeoRoleplay-7B-Instruct
   * - only 4 params visible: temperature, top_p, max_tokens, context_turns
   * - hide: top_k, frequency_penalty, deep_thinking
   * - capabilities: RAG=1 (limited), Tools=0 (unsupported), MCP=2
   */
  "NeoRoleplay-7B-Instruct": {
    id: "NeoRoleplay-7B-Instruct",
    displayName: "NeoRoleplay-7B-Instruct",
    category: "preset",
    supportedParams: [
      {
        key: "temperature",
        type: "number",
        widget: "slider",
        label: "温度",
        defaultValue: 0.99,
        min: 0,
        max: 1,
        step: 0.01,
        format: (v) => v.toFixed(2),
      },
      {
        key: "max_tokens",
        type: "number",
        widget: "stepper",
        label: "最大输出 Token 数",
        defaultValue: 2048,
        min: 1,
        max: 4096,
        step: 1,
      },
    ],
    capabilities: {
      // 角色扮演微调：对知识域理解/引用能力受限；对工具域（规划与调用）较弱
      knowledge_base: 1,
      ontology: 1,
      terminology: 1,
      workflow: 0,
      plugins: 0,
      mcp: 0,
      memory: 0, // follows tool domain (min of workflow/plugins/mcp)
    },
  },
};

export function getModelSchema(modelId: string): ModelSchema {
  if (IMAGE_GENERATION_MODEL_IDS.includes(modelId as (typeof IMAGE_GENERATION_MODEL_IDS)[number])) {
    return {
      id: modelId,
      displayName: modelId,
      category: "preset",
      supportedParams: [],
      capabilities: { knowledge_base: 0, ontology: 0, terminology: 0, workflow: 0, plugins: 0, mcp: 0, memory: 0 },
    };
  }
  // 目录里没有的模型（已下架、自定义）沿用默认模型的参数，但保留自己的名称
  const base = MODEL_SCHEMAS[modelId] ?? { ...MODEL_SCHEMAS[DEFAULT_MODEL_ID], id: modelId, displayName: modelId };

  const normalizeToolDomain = (schema: ModelSchema): ModelSchema => {
    const { workflow, plugins, mcp } = schema.capabilities;
    // Tool domain must be consistent: workflow/plugins/mcp/memory share the same support level.
    // Use the weakest level as the unified tool score.
    const unifiedToolScore = Math.min(workflow, plugins, mcp) as ModelCapabilityScore;
    if (workflow === unifiedToolScore && plugins === unifiedToolScore && mcp === unifiedToolScore && schema.capabilities.memory === unifiedToolScore) {
      return schema;
    }
    return {
      ...schema,
      capabilities: {
        ...schema.capabilities,
        workflow: unifiedToolScore,
        plugins: unifiedToolScore,
        mcp: unifiedToolScore,
        memory: unifiedToolScore, // memory follows tool domain
      },
    };
  };

  // For "我的模型服务" group: capabilities can be random (but must be stable/deterministic).
  if (base.category === "exclusive") {
    const unstableIds = new Set(["Qwen4-DPO", "微调多模态感知大模型", "DeepSeek-Distill"]);
    if (unstableIds.has(base.id)) {
      const seed = hashStringToInt(base.id);
      const pick = (offset: number): ModelCapabilityScore => {
        const v = (seed + offset) % 3;
        return (v === 0 ? 0 : v === 1 ? 1 : 2) as ModelCapabilityScore;
      };
      const toolScore = pick(4);
      const randomized: ModelSchema = {
        ...base,
        capabilities: {
          knowledge_base: pick(1),
          ontology: pick(2),
          terminology: pick(3),
          // tool domain: one score drives all (workflow/plugins/mcp/memory)
          workflow: toolScore,
          plugins: toolScore,
          mcp: toolScore,
          memory: toolScore, // memory follows tool domain
        },
      };
      return normalizeToolDomain(randomized);
    }
  }

  return normalizeToolDomain(base);
}

export function getDefaultModelParams(modelId: string): ModelParamValues {
  const schema = getModelSchema(modelId);
  const defaults: ModelParamValues = {};
  for (const param of schema.supportedParams) {
    defaults[param.key] = param.defaultValue as any;
  }
  return defaults;
}

function hashStringToInt(input: string): number {
  // Simple deterministic hash for stable pseudo-randomization.
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export const PRESET_MODEL_IDS = Object.values(MODEL_SCHEMAS)
  .filter((m) => m.category === "preset")
  .map((m) => m.id);

export const EXCLUSIVE_MODEL_IDS = Object.values(MODEL_SCHEMAS)
  .filter((m) => m.category === "exclusive")
  .map((m) => m.id);

/** Publicly available image generation models shown in the multimodal picker. */
export const IMAGE_GENERATION_MODEL_IDS = [
  "qwen-image-3.0-pro",
  "qwen-image-3.0",
  "wan2.7-image-pro",
  "gpt-image-2.6-sunburst",
  "gpt-image-2.6-flare",
  "glm-image",
] as const;

/** Public image generation models available in the multimodal picker. */
export const MULTIMODAL_MODEL_IDS = IMAGE_GENERATION_MODEL_IDS;

