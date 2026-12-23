import { TERM_ENTRY_LIMIT, type TermEntry, type TermEntryInput, type TermEntryKind } from "@/lib/mock/agentos/term-banks";
import { ENTRY_KIND_TEXT, WORD_MAX_LENGTH } from "./entry-kinds";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export interface ImportPreview {
  fileName: string;
  entries: TermEntryInput[];
  /** 重复、超长或超出上限而不导入的行数 */
  skipped: number;
  error?: string;
}

async function readRows(file: File): Promise<string[][]> {
  const { read, utils } = await import("xlsx");
  const workbook = /\.csv$/i.test(file.name)
    ? read(await file.text(), { type: "string", raw: true })
    : read(await file.arrayBuffer(), { type: "array" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: "", blankrows: false });
  return rows.map((row) => row.map((cell) => String(cell).trim()));
}

/** 第一列是词，后面的列是同义词或释义。表头行可有可无。 */
export async function parseImportFile(file: File, kind: TermEntryKind, existing: TermEntry[]): Promise<ImportPreview> {
  const fail = (error: string): ImportPreview => ({ fileName: file.name, entries: [], skipped: 0, error });
  if (!/\.(csv|xlsx)$/i.test(file.name)) return fail("仅支持 CSV、XLSX 格式");
  if (file.size > MAX_FILE_SIZE) return fail("文件不能超过 10 MB");

  let rows: string[][];
  try {
    rows = await readRows(file);
  } catch {
    return fail("文件无法读取，请检查文件内容");
  }

  const text = ENTRY_KIND_TEXT[kind];
  if (rows[0]?.[0] === text.wordLabel) rows = rows.slice(1);

  const used = new Set(existing.map((entry) => entry.word));
  const entries: TermEntryInput[] = [];
  let skipped = 0;
  for (const [word = "", ...rest] of rows) {
    const full = existing.length + entries.length >= TERM_ENTRY_LIMIT;
    if (!word || word.length > WORD_MAX_LENGTH || used.has(word) || full) {
      skipped += 1;
      continue;
    }
    used.add(word);
    if (kind === "synonym") {
      const items = rest.flatMap((cell) => cell.split(/[,，、;；]/)).map((item) => item.trim());
      entries.push({ word, synonyms: [...new Set(items)].filter((item) => item && item !== word), definition: "" });
    } else {
      entries.push({ word, synonyms: [], definition: rest.filter(Boolean).join("，") });
    }
  }

  if (entries.length === 0) {
    return { ...fail(skipped > 0 ? "文件里的词条都已存在或不符合要求" : "文件里没有词条"), skipped };
  }
  return { fileName: file.name, entries, skipped };
}
