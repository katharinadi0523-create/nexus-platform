const KEY_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** 生成一把 Key。明文只在生成时给一次，存下来的是打码后的。 */
export function createAccessKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return `af-${Array.from(bytes, (byte) => KEY_CHARS[byte % KEY_CHARS.length]).join("")}`;
}

export function maskAccessKey(key: string) {
  return `${key.slice(0, 7)}********${key.slice(-4)}`;
}
