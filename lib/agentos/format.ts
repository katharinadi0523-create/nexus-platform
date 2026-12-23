/** 大数按中文习惯缩写：12,345 → 1.2 万；340,000,000 → 3.40 亿。 */
export function formatCompact(value: number): string {
  const trim = (scaled: number) => String(Number(scaled.toFixed(scaled >= 100 ? 0 : 1)));
  if (value >= 100_000_000) return `${(value / 100_000_000).toFixed(2)} 亿`;
  if (value >= 10_000) return `${trim(value / 10_000)} 万`;
  return value.toLocaleString("zh-CN");
}

export function formatPercent(ratio: number, digits = 1): string {
  return `${(ratio * 100).toFixed(digits)}%`;
}

/** 列表里的时间：2026-12-23 09:41 */
export function formatDateTime(timestamp: number): string {
  const date = new Date(timestamp);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
