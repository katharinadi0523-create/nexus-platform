/** 中英文之间留一个空格：“添加 Agent 配额”“添加使用人配额”。 */
export function spaceLatin(label: string) {
  return label.replace(/^(?=[A-Za-z])/, " ").replace(/(?<=[A-Za-z])$/, " ");
}
