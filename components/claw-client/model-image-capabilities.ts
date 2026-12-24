export type ImageInputCapability = "supported" | "unknown";

type ConfirmedImageModel = {
  providerId: string;
  modelIds: readonly string[];
  presetIds?: readonly string[];
};

// Only exact provider + model ID pairs maintained by the platform belong here.
// Keep unverified models unknown; a successful connection test does not confirm vision support.
const PLATFORM_CONFIRMED_IMAGE_MODELS: readonly ConfirmedImageModel[] = [
  { providerId: "qwen", modelIds: ["qwen4-35b-a3b", "qwen4-max", "qwen3.8-27b"], presetIds: ["Qwen4-35B-A3B", "Qwen4-Max", "Qwen3.8-27B"] },
  { providerId: "deepseek", modelIds: ["deepseek-flash", "deepseek-v4.1-flash"], presetIds: ["DeepSeek-V4.1-Flash"] },
  { providerId: "zhipu", modelIds: ["glm-5.4"], presetIds: ["GLM-5.4"] },
  { providerId: "kimi", modelIds: ["kimi-k3.1-pro", "kimi-k3"], presetIds: ["Kimi-K3.1-Pro"] },
  { providerId: "minimax", modelIds: ["minimax-m3.1-flash"], presetIds: ["MiniMax-M3.1-Flash"] },
];

export function getImageInputCapability(
  providerId: string | undefined,
  modelId: string | undefined,
): ImageInputCapability {
  const normalizedModelId = modelId?.trim().toLowerCase();
  const platformConfirmed = PLATFORM_CONFIRMED_IMAGE_MODELS.some(
    (item) => (item.providerId === providerId || (!providerId && item.presetIds?.some((id) => id.toLowerCase() === normalizedModelId)))
      && item.modelIds.some((id) => id.toLowerCase() === normalizedModelId),
  );

  return platformConfirmed ? "supported" : "unknown";
}

export function isPlatformConfirmedImageModel(providerId: string | undefined, modelId: string | undefined) {
  const normalizedModelId = modelId?.trim().toLowerCase();
  return PLATFORM_CONFIRMED_IMAGE_MODELS.some(
    (item) => (item.providerId === providerId || (!providerId && item.presetIds?.some((id) => id.toLowerCase() === normalizedModelId)))
      && item.modelIds.some((id) => id.toLowerCase() === normalizedModelId),
  );
}

export function isPlatformConfirmedPresetImageModel(presetId: string) {
  const normalizedPresetId = presetId.trim().toLowerCase();
  return PLATFORM_CONFIRMED_IMAGE_MODELS.some((item) =>
    item.presetIds?.some((id) => id.toLowerCase() === normalizedPresetId),
  );
}
