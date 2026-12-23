"use client";

import { createBrowserStore } from "@/lib/agentos/browser-store";
import { formatDateTime } from "@/lib/agentos/format";

/** 每个术语库里，同义词和专有名词各自的条数上限 */
export const TERM_ENTRY_LIMIT = 1000;

export type TermEntryKind = "synonym" | "term";

export interface TermEntry {
  id: string;
  /** 标准词，或专有名词 */
  word: string;
  /** 仅同义词有值 */
  synonyms: string[];
  /** 仅专有名词有值 */
  definition: string;
  updatedAt: string;
}

export type TermEntryInput = Pick<TermEntry, "word" | "synonyms" | "definition">;

export interface TermBank {
  id: string;
  name: string;
  description: string;
  creator: string;
  createdAt: string;
  updatedAt: string;
  entries: Record<TermEntryKind, TermEntry[]>;
}

export type TermBankInput = Pick<TermBank, "name" | "description">;

function synonyms(prefix: string, updatedAt: string, rows: [string, string[]][]): TermEntry[] {
  return rows.map(([word, items], index) => ({
    id: `${prefix}-s${index + 1}`,
    word,
    synonyms: items,
    definition: "",
    updatedAt,
  }));
}

function terms(prefix: string, updatedAt: string, rows: [string, string][]): TermEntry[] {
  return rows.map(([word, definition], index) => ({
    id: `${prefix}-t${index + 1}`,
    word,
    synonyms: [],
    definition,
    updatedAt,
  }));
}

const INITIAL: TermBank[] = [
  {
    id: "tb-medical",
    name: "医学检验术语",
    description: "检验科常用项目的标准名称、简称和释义，供检验报告解读和病历问答使用。",
    creator: "雷艳艳",
    createdAt: "2026-12-02 09:30",
    updatedAt: "2026-12-21 16:42",
    entries: {
      synonym: synonyms("tb-medical", "2026-12-21 16:42", [
        ["口服葡萄糖耐量试验", ["糖耐量", "耐糖量测试", "糖耐", "OGTT"]],
        ["糖化血红蛋白", ["糖化", "HbA1c", "GHb"]],
        ["空腹血糖", ["空腹血浆葡萄糖", "FPG", "FBG"]],
        ["血常规", ["全血细胞计数", "CBC"]],
        ["C 反应蛋白", ["CRP", "C-反应蛋白"]],
        ["降钙素原", ["PCT", "前降钙素"]],
        ["丙氨酸氨基转移酶", ["谷丙转氨酶", "ALT", "GPT"]],
        ["天门冬氨酸氨基转移酶", ["谷草转氨酶", "AST", "GOT"]],
        ["肌酐", ["血肌酐", "Cr", "SCr"]],
        ["低密度脂蛋白胆固醇", ["低密度脂蛋白", "LDL-C", "坏胆固醇"]],
        ["促甲状腺激素", ["TSH", "促甲状腺素"]],
        ["凝血酶原时间", ["PT"]],
      ]),
      term: terms("tb-medical", "2026-12-20 11:05", [
        ["妊娠期糖尿病", "妊娠期首次发现的糖代谢异常，通常在孕 24 至 28 周通过口服葡萄糖耐量试验筛查。"],
        ["危急值", "提示患者可能处于生命危险状态的检验结果，需要立即通知临床并记录。"],
        ["参考区间", "健康人群中 95% 个体的检验结果所在的范围，用来判断结果是否偏高或偏低。"],
        ["溶血标本", "红细胞破裂、血红蛋白释放到血清中的标本，会影响血钾等项目的结果。"],
      ]),
    },
  },
  {
    id: "tb-equipment",
    name: "设备运维术语",
    description: "机房和网络设备的规范叫法，统一工单、告警和值班记录里的不同写法。",
    creator: "邸若楠",
    createdAt: "2026-11-26 14:10",
    updatedAt: "2026-12-19 10:18",
    entries: {
      synonym: synonyms("tb-equipment", "2026-12-19 10:18", [
        ["不间断电源", ["UPS", "后备电源"]],
        ["核心交换机", ["核心交换", "汇聚核心"]],
        ["精密空调", ["机房空调", "恒温恒湿空调"]],
        ["配电柜", ["配电箱", "PDU 柜"]],
      ]),
      term: terms("tb-equipment", "2026-12-18 09:26", [
        ["平均修复时间", "从故障发生到恢复正常所用时间的平均值，用来衡量处置效率。"],
        ["双路供电", "设备同时接入两路独立电源，任意一路中断时仍能正常运行。"],
      ]),
    },
  },
  {
    id: "tb-document",
    name: "公文写作术语",
    description: "公文文种、格式要素和常用表述的规范写法。",
    creator: "赵士杰",
    createdAt: "2026-11-20 10:45",
    updatedAt: "2026-12-16 15:33",
    entries: {
      synonym: synonyms("tb-document", "2026-12-16 15:33", [
        ["发文字号", ["文号", "公文编号"]],
        ["主送机关", ["主送单位", "收文机关"]],
        ["附件说明", ["附件标注"]],
      ]),
      term: terms("tb-document", "2026-12-15 17:02", [
        ["请示", "向上级机关请求指示、批准时使用的文种，一文一事，必须事前行文。"],
        ["函", "不相隶属机关之间商洽工作、询问和答复问题、请求批准时使用的文种。"],
        ["会议纪要", "记载会议主要情况和议定事项的文种。"],
      ]),
    },
  },
  {
    id: "tb-finance",
    name: "财务核算术语",
    description: "会计科目、报表项目和内部简称对照。",
    creator: "周天野",
    createdAt: "2026-11-12 16:20",
    updatedAt: "2026-12-11 09:50",
    entries: {
      synonym: synonyms("tb-finance", "2026-12-11 09:50", [
        ["应收账款", ["应收款", "AR"]],
        ["应付账款", ["应付款", "AP"]],
        ["息税折旧摊销前利润", ["EBITDA"]],
      ]),
      term: terms("tb-finance", "2026-12-11 09:50", [
        ["权责发生制", "按收入和费用实际归属的期间确认，而不是按现金收付的时间确认。"],
      ]),
    },
  },
  {
    id: "tb-research",
    name: "科研项目术语",
    description: "",
    creator: "Rowan",
    createdAt: "2026-12-08 13:15",
    updatedAt: "2026-12-08 13:15",
    entries: { synonym: [], term: [] },
  },
];

const store = createBrowserStore<TermBank[]>("agentos.term-banks.v1", INITIAL);
export const useTermBanks = store.use;

const now = () => formatDateTime(Date.now());

let sequence = 0;
function newId(prefix: string) {
  sequence += 1;
  return `${prefix}-${Date.now().toString(36)}-${sequence}`;
}

export function termEntryCount(bank: TermBank) {
  return bank.entries.synonym.length + bank.entries.term.length;
}

export function addTermBank(input: TermBankInput, creator: string) {
  const time = now();
  store.set((banks) => [
    { id: newId("tb"), ...input, creator, createdAt: time, updatedAt: time, entries: { synonym: [], term: [] } },
    ...banks,
  ]);
}

export function updateTermBank(id: string, input: TermBankInput) {
  store.set((banks) => banks.map((bank) => (bank.id === id ? { ...bank, ...input, updatedAt: now() } : bank)));
}

export function removeTermBank(id: string) {
  store.set((banks) => banks.filter((bank) => bank.id !== id));
}

function changeEntries(bankId: string, kind: TermEntryKind, change: (entries: TermEntry[]) => TermEntry[]) {
  store.set((banks) =>
    banks.map((bank) =>
      bank.id === bankId
        ? { ...bank, updatedAt: now(), entries: { ...bank.entries, [kind]: change(bank.entries[kind]) } }
        : bank
    )
  );
}

export function addTermEntries(bankId: string, kind: TermEntryKind, inputs: TermEntryInput[]) {
  const updatedAt = now();
  const added = inputs.map((input) => ({ id: newId("entry"), ...input, updatedAt }));
  changeEntries(bankId, kind, (entries) => [...added, ...entries].slice(0, TERM_ENTRY_LIMIT));
}

export function updateTermEntry(bankId: string, kind: TermEntryKind, entryId: string, input: TermEntryInput) {
  changeEntries(bankId, kind, (entries) =>
    entries.map((entry) => (entry.id === entryId ? { ...entry, ...input, updatedAt: now() } : entry))
  );
}

export function removeTermEntries(bankId: string, kind: TermEntryKind, entryIds: string[]) {
  const removed = new Set(entryIds);
  changeEntries(bankId, kind, (entries) => entries.filter((entry) => !removed.has(entry.id)));
}
