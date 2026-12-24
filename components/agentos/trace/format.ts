export function formatDurationMs(ms: number, unit?: "毫秒" | "秒"): string {
  const resolved = unit ?? (ms < 1000 ? "毫秒" : "秒");
  if (resolved === "毫秒") return `${Math.round(ms)} 毫秒`;
  return `${(ms / 1000).toFixed(2)} 秒`;
}

export function axisUnit(totalMs: number): "毫秒" | "秒" {
  return totalMs < 1000 ? "毫秒" : "秒";
}

export function formatOffsetMs(ms: number): string {
  return `第 ${(ms / 1000).toFixed(2)} 秒`;
}

export function formatTokenPair(inputTokens: number, outputTokens: number): string {
  return `输入 ${inputTokens} / 输出 ${outputTokens}`;
}

export function shortTraceId(id: string): string {
  return id.length > 12 ? `${id.slice(0, 12)}…` : id;
}
