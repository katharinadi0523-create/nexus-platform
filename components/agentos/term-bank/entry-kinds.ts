import type { TermEntryKind } from "@/lib/mock/agentos/term-banks";

export const WORD_MAX_LENGTH = 80;

/** 同义词和专有名词共用一套页面，差别只在这些文案。 */
export const ENTRY_KIND_TEXT: Record<
  TermEntryKind,
  { name: string; wordLabel: string; contentLabel: string; hint: string; templateRow: [string, string] }
> = {
  synonym: {
    name: "同义词",
    wordLabel: "标准词",
    contentLabel: "同义词",
    hint: "把同一个意思的不同说法归到一个标准词。",
    templateRow: ["口服葡萄糖耐量试验", "糖耐量、OGTT"],
  },
  term: {
    name: "专有名词",
    wordLabel: "专有名词",
    contentLabel: "释义",
    hint: "为业务里的专用名词补充释义。",
    templateRow: ["危急值", "提示患者可能处于生命危险状态的检验结果"],
  },
};
