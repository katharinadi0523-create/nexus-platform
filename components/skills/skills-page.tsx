"use client";

import Link from "next/link";
import {
  ChangeEvent,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Plug,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  BadgeCheck,
  BellRing,
  Bot,
  Boxes,
  Building2,
  ChartColumn,
  ChartColumnIncreasing,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  FileCode2,
  FilePenLine,
  FileText,
  Folder,
  FolderOpen,
  Github,
  ListFilter,
  LoaderCircle,
  Mail,
  MessagesSquare,
  Ellipsis,
  Plus,
  PlugZap,
  Rocket,
  RefreshCw,
  Save,
  Server,
  Search,
  Share2,
  SlidersHorizontal,
  ShieldCheck,
  ScrollText,
  Sparkles,
  Star,
  TicketsPlane,
  Trash2,
  Upload,
  Wrench,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { SkillDetailDialogShell } from "@/components/skills/skill-detail-dialog-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SkillCredentialDialog } from "@/components/agentos/plaza/skill-credential-dialog";
import { SkillImportPage } from "@/components/skills/skill-import-page";
import { SkillCreateModal } from "@/components/skills/skill-create-modal";
import { SkillsPagination } from "@/components/skills/skills-pagination";
import type { GeneratedSkill } from "@/lib/agentos/generated-capabilities";
import { findSkillCredentialNeed } from "@/lib/mock/agentos/plaza";
import { SKILL_CREDENTIAL_TEMPLATES } from "@/lib/mock/credential-vault";
import {
  SkillHubV2Workbench,
  type SkillHubV2Seed,
} from "@/components/skill-ai-edit/skillhub-v2-workbench";
import { WorkOrderList } from "@/components/skillhub-v2/work-order-list";
import { INITIAL_WORK_ORDERS } from "@/components/skillhub-v2/mock-data";
import type { SkillDetailTab, SkillHubScreen } from "@/components/skill-ai-edit/types";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { MARKETPLACE_SKILL_DEPENDENCY_OPTIONS as DEPENDENCY_TOOL_OPTIONS, MARKETPLACE_SKILL_SEEDS as marketplaceSeeds } from "@/lib/mock/skills-marketplace";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

function getSkillMarkdownBody(content: string) {
  return content.replace(/^---\s*\n[\s\S]*?\n---\s*\n?/, "").trim();
}

type SkillSource = "template" | "blank" | "imported";
type SkillStatus = "draft" | "reviewing" | "published" | "reviewFailed";
type MarketplaceSourceType = "platform" | "org";
type MarketplaceSourceFilter = "all" | MarketplaceSourceType | "favorite";
type SkillsTab = "marketplace" | "mine";
type SkillsModuleView = "hub" | "management";
type MarketplaceSortMode = "downloads" | "updatedAt";
type SkillImportMode = "local" | "url";
type SkillImportUrlSource = "github" | "skills.sh" | "clawhub";
type SkillReleaseMode = "publish" | "update";
type PublishScope = "public" | "org";
type DependencyToolType = "mcp" | "plugin";
type LocalImportValidationStatus = "idle" | "validating" | "valid" | "invalid";
type AudienceCategory =
  | "ai"
  | "dev"
  | "efficiency"
  | "data"
  | "content"
  | "security"
  | "communication";
type AudienceCategoryFilter = "all" | AudienceCategory;

interface SkillFile {
  id: string;
  path: string;
  content: string;
}

interface SkillTemplate {
  id: string;
  name: string;
  author: string;
  publishedAt: string;
  publishedBy: string;
  version?: string;
  releaseNotes?: string;
  description: string;
  detailDescription?: string;
  usageInstructions?: string;
  category: string;
  scene?: string;
  inputExample?: string;
  outputExample?: string;
  sourceType: MarketplaceSourceType;
  audienceCategory: AudienceCategory;
  isFavorite: boolean;
  tags: string[];
  declaredDependencies?: SkillDependency[];
  downloads: number;
  favoriteCount?: number;
  references?: number;
  referencedAgents?: string[];
  boundToCEC: boolean;
  files: SkillFile[];
}

interface MySkill {
  id: string;
  name: string;
  /** 中文展示名；技能名称 name 为英文 */
  displayName: string;
  description: string;
  usageInstructions?: string;
  originalName?: string;
  originalDescription?: string;
  category: string;
  tags: string[];
  declaredDependencies: SkillDependency[];
  source: SkillSource;
  status: SkillStatus;
  createdBy: string;
  linkedCECClaws: string[];
  files: SkillFile[];
  activeFileId: string;
  openFileIds: string[];
  dirty: boolean;
  updatedAt: string;
  updatedBy: string;
  version?: string;
  publishedVersion?: string;
  publishScope: PublishScope;
  releaseNotes: string;
  publishedTemplateId?: string;
  hasPublishedHistory: boolean;
}

interface SkillBundle {
  schemaVersion: 1;
  name: string;
  description: string;
  displayName?: string;
  displayDescription?: string;
  usageInstructions?: string;
  category: string;
  tags: string[];
  declaredDependencies?: SkillDependency[];
  files: Array<Pick<SkillFile, "path" | "content">>;
}

interface SkillDependency {
  id: string;
  name: string;
  type: DependencyToolType;
}

interface LocalImportValidationResult {
  status: LocalImportValidationStatus;
  errors: string[];
  fileName: string;
  manifest?: {
    name: string;
    description: string;
  };
  displayName?: string;
  displayDescription?: string;
  usageInstructions?: string;
  category?: string;
  tags?: string[];
  declaredDependencies?: SkillDependency[];
  files?: Array<Pick<SkillFile, "path" | "content">>;
}

interface FileTreeNode {
  name: string;
  path: string;
  type: "folder" | "file";
  fileId?: string;
  skillId?: string;
  children: FileTreeNode[];
}

interface TreeFileEntry {
  fileId: string;
  path: string;
  skillId: string;
}

const CATEGORY_OPTIONS = [
  { value: "通用", label: "通用" },
  { value: "开发工具", label: "开发工具" },
  { value: "数据分析", label: "数据分析" },
  { value: "通讯协作", label: "通讯协作" },
  { value: "企业服务", label: "企业服务" },
  { value: "效率工具", label: "效率工具" },
  { value: "安全合规", label: "安全合规" },
];

const MY_SKILL_STATUS_FILTER_OPTIONS: Array<{ value: SkillStatus; label: string }> = [
  { value: "published", label: "已上架" },
  { value: "draft", label: "未上架" },
  { value: "reviewing", label: "审批中" },
  { value: "reviewFailed", label: "审批失败" },
];

const CEC_CLAW_INSTANCE = "华东专属 CEC-Claw";
const ALL_SKILLS_VALUE = "__all__";
const CURRENT_SKILL_EDITOR = "楠不难";
const IMPORT_URL_SOURCE_OPTIONS: Array<{
  value: SkillImportUrlSource;
  label: string;
  hint: string;
  icon: LucideIcon;
}> = [
  {
    value: "github",
    label: "从Github导入",
    hint: "从公开 GitHub 仓库导入技能",
    icon: Github,
  },
  {
    value: "skills.sh",
    label: "从skill.sh导入",
    hint: "从 skills.sh 链接导入技能",
    icon: Sparkles,
  },
  {
    value: "clawhub",
    label: "从Clawhub导入",
    hint: "从 Clawhub 链接导入技能",
    icon: Bot,
  },
];
const PUBLISH_SCOPE_OPTIONS: Array<{
  value: PublishScope;
  label: string;
  hint: string;
  icon: LucideIcon;
}> = [
  {
    value: "public",
    label: "公开发布",
    hint: "面向更大范围展示和使用",
    icon: BadgeCheck,
  },
  {
    value: "org",
    label: "组织发布",
    hint: "仅作为组织沉淀的内部资产发布",
    icon: Building2,
  },
];
const IMPORT_MAX_FILE_SIZE = 100 * 1024 * 1024;
const AGENT_REFERENCE_POOL = [
  "经营分析Agent",
  "项目周报Agent",
  "督办协同Agent",
  "采购审批Agent",
  "合同审阅Agent",
  "差旅报销Agent",
  "运行日报Agent",
  "设备巡检Agent",
  "会议纪要Agent",
  "舆情跟踪Agent",
  "通知分发Agent",
  "制度问答Agent",
  "投标检查Agent",
  "公文流转Agent",
  "经营复盘Agent",
  "预算执行Agent",
  "客服工单Agent",
  "项目协调Agent",
  "蓝信通知Agent",
  "值班信息Agent",
];

const SOURCE_FILTERS = [
  { value: "all", label: "全部" },
  { value: "platform", label: "平台精选" },
  { value: "org", label: "我的组织" },
  { value: "favorite", label: "我的收藏" },
] satisfies Array<{ value: MarketplaceSourceFilter; label: string }>;

const USER_CATEGORY_FILTERS = [
  { value: "all", label: "全部类型" },
  { value: "ai", label: "通用" },
  { value: "dev", label: "开发工具" },
  { value: "data", label: "数据分析" },
  { value: "communication", label: "通讯协作" },
  { value: "content", label: "企业服务" },
  { value: "efficiency", label: "效率工具" },
  { value: "security", label: "安全合规" },
] satisfies Array<{ value: AudienceCategoryFilter; label: string }>;

const INITIAL_SKILL_UPDATED_AT = "2026-03-25 09:15:00";

function formatNow() {
  const now = new Date();
  const pad = (value: number) => value.toString().padStart(2, "0");

  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/gi, "-")
    .replace(/^-+|-+$/g, "");
}

function createFile(path: string, content: string, prefix: string): SkillFile {
  return {
    id: `${prefix}-${slugify(path)}-${Math.random().toString(36).slice(2, 7)}`,
    path,
    content,
  };
}

function cloneFiles(files: SkillFile[], prefix: string) {
  return files.map((file) => createFile(file.path, file.content, prefix));
}

function createMySkill(input: {
  id: string;
  name: string;
  displayName?: string;
  description: string;
  usageInstructions?: string;
  originalName?: string;
  originalDescription?: string;
  category: string;
  tags: string[];
  declaredDependencies?: SkillDependency[];
  source: SkillSource;
  status?: SkillStatus;
  files: SkillFile[];
  createdBy?: string;
  linkedCECClaws?: string[];
  updatedBy?: string;
  version?: string;
  publishedVersion?: string;
  publishScope?: PublishScope;
  releaseNotes?: string;
  publishedTemplateId?: string;
  hasPublishedHistory?: boolean;
}) {
  const files = cloneFiles(input.files, input.id);
  const firstFileId = files[0]?.id ?? "";

  return {
    id: input.id,
    name: input.name,
    displayName: input.displayName ?? input.name,
    description: input.description,
    usageInstructions: input.usageInstructions,
    originalName: input.originalName,
    originalDescription: input.originalDescription,
    category: input.category,
    tags: [...input.tags],
    declaredDependencies: [...(input.declaredDependencies ?? [])],
    source: input.source,
    status: input.status ?? "draft",
    createdBy: input.createdBy ?? input.updatedBy ?? CURRENT_SKILL_EDITOR,
    linkedCECClaws: input.linkedCECClaws ?? [],
    files,
    activeFileId: firstFileId,
    openFileIds: firstFileId ? [firstFileId] : [],
    dirty: false,
    updatedAt: INITIAL_SKILL_UPDATED_AT,
    updatedBy: input.updatedBy ?? CURRENT_SKILL_EDITOR,
    version: input.version,
    publishedVersion:
      input.publishedVersion ?? (input.status === "published" ? input.version : undefined),
    publishScope: input.publishScope ?? "org",
    releaseNotes: input.releaseNotes ?? "",
    publishedTemplateId: input.publishedTemplateId,
    hasPublishedHistory: input.hasPublishedHistory ?? input.status === "published",
  } satisfies MySkill;
}

function buildReferencedAgents(seedIndex: number, count: number) {
  return Array.from({ length: count }, (_, offset) => {
    const poolIndex = (seedIndex + offset) % AGENT_REFERENCE_POOL.length;
    return AGENT_REFERENCE_POOL[poolIndex];
  });
}

const initialMarketplace: SkillTemplate[] = marketplaceSeeds.map((template, index) => {
  const references = Math.max(3, Math.min(16, Math.round(template.downloads / 420)));

  return {
    ...template,
    references,
    referencedAgents: buildReferencedAgents(index, references),
    files: cloneFiles(template.files, `seed-${template.id}`),
  };
});

const credentialMarketplaceSkills: SkillTemplate[] = SKILL_CREDENTIAL_TEMPLATES.map((template, index) => ({
  id: `cred-${template.id}`,
  name: template.skillDisplayName,
  author: "平台",
  publishedAt: "2026-12-20 10:00",
  publishedBy: "平台",
  version: "1.0",
  description: template.description,
  category: "效率工具",
  sourceType: "platform",
  audienceCategory: "efficiency",
  isFavorite: false,
  tags: ["需要凭证"],
  downloads: 120 + index * 8,
  boundToCEC: false,
  files: [
    {
      id: `cred-${template.id}-skill-md`,
      path: "SKILL.md",
      content: `---\nname: ${template.skillName}\ndescription: ${template.description}\n---\n\n${template.description}`,
    },
  ],
}));

function fromGeneratedSkill(skill: GeneratedSkill): MySkill {
  return {
    ...createMySkill({
      id: skill.id,
      name: skill.name,
      displayName: skill.displayName,
      description: skill.description,
      category: "效率工具",
      tags: [],
      source: "blank",
      files: skill.files.map((file) => ({ id: `${skill.id}-${file.path}`, ...file })),
    }),
    updatedAt: skill.createdAt,
  };
}

const initialMySkills: MySkill[] = [
  createMySkill({
    id: "my-xlsx",
    name: "xlsx",
    displayName: "表格治理助手",
    description:
      "为表格治理团队定制的 xlsx 技能，补充了数据清洗、公式检查与财务字段说明。",
    category: "数据分析",
    tags: ["Excel", "财务"],
    usageInstructions:
      "导入日报或财务类表格后，说明你希望核查或汇总的字段，技能会补充字段解释、清洗规则和结果汇总口径。",
    declaredDependencies: [DEPENDENCY_TOOL_OPTIONS[4]],
    source: "template",
    status: "published",
    version: "1.1",
    releaseNotes:
      "新增财务字段核查说明和异常单元格提示规则，适合日报与经营分析表的二次复核。",
    createdBy: "王晓宁",
    updatedBy: "王晓宁",
    files: marketplaceSeeds.find((skill) => skill.id === "xlsx")?.files ?? [],
    linkedCECClaws: [CEC_CLAW_INSTANCE],
    publishedTemplateId: "xlsx",
  }),
  createMySkill({
    id: "ops-summary",
    name: "ops-weekly-brief",
    displayName: "运营简报生成器",
    description: "面向每周经营复盘的内部技能草稿，聚焦周报结构化整理与摘要输出。",
    category: "通讯协作",
    tags: ["周报", "运营"],
    usageInstructions:
      "输入本周经营数据、重点事项和待协调问题，技能会整理成适合内部周会或领导复盘使用的运营简报结构。",
    source: "blank",
    status: "reviewing",
    version: "1.0",
    createdBy: "周媛",
    updatedBy: "周媛",
    files: [
      createFile(
        "START.md",
        `# START

1. 收集经营数据
2. 生成结构化摘要
3. 标记风险与待办
`,
        "my-ops"
      ),
      createFile(
        "SKILL.md",
        `---
name: ops-weekly
description: "沉淀经营周报模板与摘要规范。"
---

# Output
- 周重点
- 目标完成度
- 风险与资源请求
`,
        "my-ops"
      ),
      createFile(
        "scripts/render-report.ts",
        `export function renderWeeklySummary(items: string[]) {
  return items.map((item, index) => \`\${index + 1}. \${item}\`).join("\\n");
}
`,
        "my-ops"
      ),
    ],
  }),
  createMySkill({
    id: "ai-gov-writing",
    name: "ai-official-writing",
    displayName: "AI产线公文写作",
    description:
      "面向 AI 产线项目周报、立项请示、阶段汇报和会议通知的公文写作技能，统一结构、语气和审批口径。",
    category: "通讯协作",
    tags: ["公文", "AI产线", "请示", "汇报"],
    usageInstructions:
      "输入 AI 产线项目背景、阶段目标、当前进展和待决策事项，技能会生成请示、汇报或通知类正式文稿。",
    declaredDependencies: [DEPENDENCY_TOOL_OPTIONS[0], DEPENDENCY_TOOL_OPTIONS[4]],
    source: "blank",
    status: "published",
    version: "1.2",
    releaseNotes:
      "补充立项请示和阶段汇报双模板，统一公文语气与审批口径，并增强会议通知场景的结构化输出。",
    createdBy: "李晓晓",
    updatedBy: "李晓晓",
    linkedCECClaws: [CEC_CLAW_INSTANCE],
    files: [
      createFile(
        "START.md",
        `# START

1. 选择公文类型：请示 / 通知 / 周报 / 汇报
2. 补充背景、目标、进展、风险和待决策事项
3. 根据审批对象切换正式程度与措辞
`,
        "my-gov"
      ),
      createFile(
        "SKILL.md",
        `---
name: ai-official-writing
description: "为 AI 产线项目生成规范、正式、可审批的公文与汇报材料。"
---

# Writing Rules
- 先写背景和目标，再写进展、问题和请求
- 行文保持正式、简洁、可执行
- 对关键数字、时间节点和责任人做显式说明
- 涉及风险时同步给出缓释方案和决策建议
`,
        "my-gov"
      ),
      createFile(
        "templates/weekly-brief.md",
        `# AI产线周报

## 一、本周重点进展
## 二、关键指标与交付状态
## 三、存在问题
## 四、下周计划
## 五、需协调事项
`,
        "my-gov"
      ),
      createFile(
        "templates/meeting-notice.md",
        `# 会议通知

各相关单位：

兹定于 {{date}} 召开 AI 产线专题会，请围绕以下事项做好准备：
1. 阶段目标完成情况
2. 当前阻塞问题
3. 下阶段资源需求
`,
        "my-gov"
      ),
      createFile(
        "scripts/polish-official-tone.ts",
        `export function polishOfficialTone(content: string) {
  return content
    .replace(/我们/g, "项目组")
    .replace(/尽快/g, "按计划")
    .replace(/搞定/g, "完成");
}
`,
        "my-gov"
      ),
    ],
  }),
  createMySkill({
    id: "research-evidence-extractor",
    name: "research-evidence-extractor",
    displayName: "科研文献证据抽取",
    description:
      "面向农业科研论文与实验记录，抽取物种、样本、实验条件、关键结论和来源证据，输出可追溯的结构化结果。",
    category: "数据分析",
    tags: ["科研", "文献", "证据抽取", "农业"],
    usageInstructions:
      "上传论文、实验记录或给出研究主题，技能会调用学术检索与证据抽取流程，返回带原文位置的结构化结论。",
    declaredDependencies: [DEPENDENCY_TOOL_OPTIONS[0]],
    source: "blank",
    status: "published",
    version: "1.1",
    publishedVersion: "1.0",
    releaseNotes: "补充实验条件归一化规则，当前为尚未发布的管理版本。",
    createdBy: "李柯岩",
    updatedBy: "李柯岩",
    linkedCECClaws: [CEC_CLAW_INSTANCE],
    files: [
      createFile(
        "SKILL.md",
        `---
name: research-evidence-extractor
description: "从科研文献和实验记录中抽取结构化结论与来源证据。"
---

# Inputs
- 论文 PDF / 实验记录
- 研究主题与物种范围

# Outputs
- 研究对象与实验条件
- 关键结论
- 原文位置与证据片段
`,
        "research-evidence"
      ),
      createFile(
        "src/search.py",
        `def search_literature(query, year_range=None):
    return crossref.search(query=query, year_range=year_range)
`,
        "research-evidence"
      ),
      createFile(
        "src/evidence.py",
        `def extract_evidence(document):
    return {
        "species": find_species(document),
        "conditions": find_experiment_conditions(document),
        "claims": trace_claims_to_source(document),
    }
`,
        "research-evidence"
      ),
      createFile(
        "tests/test_rice_paper.py",
        `def test_rice_drought_evidence():
    result = extract_fixture("rice_drought_study.pdf")
    assert result["species"] == "Oryza sativa"
    assert all(item["source"] for item in result["claims"])
`,
        "research-evidence"
      ),
    ],
  }),
  createMySkill({
    id: "fastq-parser",
    name: "fastq-parser",
    displayName: "FASTQ解析",
    description:
      "按解析流水线对 FASTQ 测序文件做确定性解析：本体匹配格式与工具、解码与 QC、生成带来源证据的元数据，并写入可追溯血缘后入库。",
    category: "数据分析",
    tags: ["FASTQ", "测序", "解析", "质控", "农业"],
    usageInstructions:
      "上传已完成入库的 FASTQ 文件（或给出文件资产 ID）。技能会按固定顺序执行本体查询、预装工具解析、元数据生成与入库，不访问外网、不调用大模型。",
    source: "blank",
    status: "published",
    version: "1.0",
    publishedVersion: "1.0",
    releaseNotes:
      "首版对齐解析流水线：上传→本体→Skill→解析/QC→元数据→入库血缘，保证确定性与重试幂等。",
    createdBy: "李柯岩",
    updatedBy: "李柯岩",
    linkedCECClaws: [CEC_CLAW_INSTANCE],
    files: [
      createFile(
        "SKILL.md",
        `---
name: fastq-parser
description: "对 FASTQ 文件执行确定性解析流水线：本体匹配、解码与 QC、元数据生成、入库与血缘。"
runtime: deterministic
network: none
---

# 解析流水线（运行态）

1. 文件上传：引用原始文件资产与 SHA-256（原始层只读）
2. 本体查询：匹配格式定义 / 结构规则 / 元数据字段 / 解析规则 / 对应工具
3. 可用性判断：无可用算子则转 AI-SKILL 订单；有则继续
4. Skill 调用：仅使用系统预装工具，确定性执行，不联网
5. 文件解析：解码 + 结构化 + 质量检查 QC
6. 元数据生成：字段 + 来源证据 + 冲突 / 缺失项
7. 入库：沉淀文件资产 / 基础关系，并记录数据血缘

# 不变量
- 同一文件 + 同一 Skill 版本 → 两次结果一致
- 重试幂等：成功项不重复解析、不重复入库
- 原始文件只读，解析产物仅引用原始层
`,
        "fastq-parser"
      ),
      createFile(
        "src/main.py",
        `from ontology import match_fastq_operator
from parse import decode_and_qc
from metadata import build_metadata
from lineage import record_lineage, ingest

def run(file_asset):
    """Deterministic FASTQ parse pipeline. No LLM. No network."""
    operator = match_fastq_operator(file_asset)
    if operator is None:
        return {"status": "need_skill_order", "reason": "no_operator"}

    parsed = decode_and_qc(file_asset, operator)
    meta = build_metadata(file_asset, parsed, operator)
    lineage = record_lineage(file_asset, skill_id="fastq-parser", version="1.0", parsed=parsed)
    return ingest(file_asset, parsed, meta, lineage)
`,
        "fastq-parser"
      ),
      createFile(
        "src/ontology.py",
        `def match_fastq_operator(file_asset):
    """② 本体查询：用默认本体匹配格式 / 规则 / 工具。"""
    hint = (file_asset.get("format") or file_asset.get("ext") or "").lower()
    if hint not in {"fastq", "fq", "fastq.gz", "fq.gz"}:
        return None
    return {
        "format": "fastq",
        "tools": ["Bio.SeqIO", "fastqc"],
        "metadata_fields": ["read_count", "avg_length", "gc_content", "qc_pass", "species"],
        "parse_rule": "illumina_phred33",
    }
`,
        "fastq-parser"
      ),
      createFile(
        "src/parse.py",
        `from Bio import SeqIO

def decode_and_qc(file_asset, operator):
    """⑤ 文件解析：解码 + 结构化 + QC。"""
    path = file_asset["path"]
    records = list(SeqIO.parse(path, "fastq"))
    lengths = [len(r.seq) for r in records]
    avg_length = sum(lengths) / len(lengths) if lengths else 0
    qc_pass = bool(lengths) and min(lengths) >= 50
    return {
        "decode_ok": True,
        "record_count": len(records),
        "avg_length": round(avg_length, 2),
        "qc_pass": qc_pass,
        "errors": [] if qc_pass else ["avg_length_or_min_len_failed"],
    }
`,
        "fastq-parser"
      ),
      createFile(
        "src/metadata.py",
        `def build_metadata(file_asset, parsed, operator):
    """⑥ 元数据生成：字段 + 来源证据；源文件没有的信息不填（防幻觉）。"""
    return {
        "fields": {
            "read_count": parsed["record_count"],
            "avg_length": parsed["avg_length"],
            "qc_pass": parsed["qc_pass"],
            "species": None,
        },
        "evidence": {
            "read_count": {"source": "SeqIO.parse", "file_sha256": file_asset["sha256"]},
            "species": {"source": None, "note": "FASTQ 不含物种信息，保持 null"},
        },
        "conflicts": [],
        "missing": ["species"],
    }
`,
        "fastq-parser"
      ),
      createFile(
        "src/lineage.py",
        `def record_lineage(file_asset, skill_id, version, parsed):
    """⑦ 数据血缘：原始文件 → Skill 版本 → 解析任务 → 时间。"""
    return {
        "raw_file_id": file_asset["id"],
        "raw_sha256": file_asset["sha256"],
        "skill_id": skill_id,
        "skill_version": version,
        "parsed_ok": parsed.get("decode_ok") and parsed.get("qc_pass"),
        "layer": "parse_standardized",
    }

def ingest(file_asset, parsed, meta, lineage):
    return {
        "status": "ingested" if lineage["parsed_ok"] else "failed",
        "parsed": parsed,
        "metadata": meta,
        "lineage": lineage,
        "raw_readonly": True,
    }
`,
        "fastq-parser"
      ),
      createFile(
        "tests/test_fastq_pipeline.py",
        `def test_standard_fastq_pipeline():
    asset = {"id": "fa-001", "path": "samples/SRR000001.fastq", "sha256": "abc", "format": "fastq"}
    result = run(asset)
    assert result["status"] == "ingested"
    assert result["parsed"]["decode_ok"] is True
    assert result["metadata"]["fields"]["species"] is None
    assert result["lineage"]["skill_id"] == "fastq-parser"

def test_deterministic_same_input():
    asset = {"id": "fa-001", "path": "samples/SRR000001.fastq", "sha256": "abc", "format": "fastq"}
    assert run(asset) == run(asset)
`,
        "fastq-parser"
      ),
      createFile(
        "samples/SRR000001.fastq",
        `@SEQ_ID
GATTTGGGGTTCAAAGCAGTATCGATCAAATAGTAAATCCATTTGTTCAACTCACAGTTT
+
!''*((((***+))%%%++)(%%%%).1***-+*''))**55CCF>>>>>>CCCCCCC65
`,
        "fastq-parser"
      ),
    ],
  }),
  createMySkill({
    id: "mcp-sync-assistant",
    name: "mcp-sync-assistant",
    displayName: "MCP接口联调助手",
    description:
      "帮助研发团队沉淀 MCP 服务联调脚本、接口约定和问题排查记录，适合多系统联调阶段快速复用。",
    category: "开发工具",
    tags: ["MCP", "联调", "接口", "排障"],
    usageInstructions:
      "输入联调环境、接口名称、异常回包和预期结果，技能会输出排查步骤、问题记录和联调结论，便于团队复盘。",
    source: "imported",
    status: "reviewFailed",
    version: "1.1",
    releaseNotes:
      "尝试补充跨系统联调问题记录模板和错误码归因规则，但当前版本仍存在术语不统一问题，待修订后重新提交。",
    createdBy: "赵明",
    updatedBy: "赵明",
    files: [
      createFile(
        "START.md",
        `# START

1. 确认待联调接口和环境
2. 补充鉴权方式与参数样例
3. 记录错误码、回包与排查动作
`,
        "my-mcp"
      ),
      createFile(
        "SKILL.md",
        `---
name: mcp-sync-assistant
description: "沉淀 MCP 联调流程、检查单和问题记录。"
---

# Workflow
- 先校验入参与环境变量
- 对比预期回包与实际回包
- 将排查结果整理成可复用结论
`,
        "my-mcp"
      ),
      createFile(
        "checklists/debug-checklist.md",
        `- 网关地址是否正确
- Token 是否过期
- Tool schema 是否同步
- 超时和重试策略是否符合预期
`,
        "my-mcp"
      ),
      createFile(
        "scripts/mock-request.ts",
        `export async function mockRequest(toolName: string) {
  return { toolName, status: "ok", latency: 128 };
}
`,
        "my-mcp"
      ),
    ],
  }),
  createMySkill({
    id: "quality-review-assistant",
    name: "quality-review-assistant",
    displayName: "质检审校助手",
    description:
      "用于对外材料、项目方案和交付文档进行一致性检查、敏感词审校和格式复核，适合上线前最后一轮质检。",
    category: "安全合规",
    tags: ["质检", "审校", "合规"],
    usageInstructions:
      "上传对外材料或项目方案后，说明本次审校重点，技能会从格式、表述一致性和敏感词角度给出问题清单。",
    declaredDependencies: [DEPENDENCY_TOOL_OPTIONS[0]],
    source: "template",
    status: "draft",
    version: "1.0",
    createdBy: "刘婧",
    updatedBy: "刘婧",
    files: [
      createFile(
        "START.md",
        `# START

1. 导入待审校文档
2. 指定审校标准：格式 / 敏感词 / 表述一致性
3. 输出问题清单和修订建议
`,
        "my-review"
      ),
      createFile(
        "SKILL.md",
        `---
name: quality-review-assistant
description: "检查交付文档中的格式、表述和合规问题。"
---

# Review Focus
- 标题层级是否一致
- 术语与命名是否统一
- 是否存在不宜对外披露的描述
`,
        "my-review"
      ),
      createFile(
        "templates/review-report.md",
        `# 审校报告

## 问题概览
## 高优先级修改项
## 一般修改建议
## 建议责任人
`,
        "my-review"
      ),
    ],
  }),
];

function buildFileTree(files: TreeFileEntry[]) {
  const nodes: FileTreeNode[] = [];

  files.forEach((file) => {
    const segments = file.path.split("/").filter(Boolean);
    let currentLevel = nodes;
    let currentPath = "";

    segments.forEach((segment, index) => {
      currentPath = currentPath ? `${currentPath}/${segment}` : segment;
      const existing = currentLevel.find((node) => node.path === currentPath);

      if (existing) {
        currentLevel = existing.children;
        return;
      }

      const node: FileTreeNode = {
        name: segment,
        path: currentPath,
        type: index === segments.length - 1 ? "file" : "folder",
        fileId: index === segments.length - 1 ? file.fileId : undefined,
        skillId: index === segments.length - 1 ? file.skillId : undefined,
        children: [],
      };

      currentLevel.push(node);
      currentLevel = node.children;
    });
  });

  const sortNodes = (tree: FileTreeNode[]): FileTreeNode[] =>
    [...tree]
      .sort((left, right) => {
        if (left.type !== right.type) {
          return left.type === "folder" ? -1 : 1;
        }
        return left.name.localeCompare(right.name, "zh-CN");
      })
      .map((node) => ({
        ...node,
        children: sortNodes(node.children),
      }));

  return sortNodes(nodes);
}

function fileIcon(path: string) {
  const lowerPath = path.toLowerCase();
  if (
    lowerPath.endsWith(".ts") ||
    lowerPath.endsWith(".tsx") ||
    lowerPath.endsWith(".js") ||
    lowerPath.endsWith(".jsx") ||
    lowerPath.endsWith(".json") ||
    lowerPath.endsWith(".css")
  ) {
    return FileCode2;
  }

  return FileText;
}

function serializeSkillBundle(
  skill: Pick<
    MySkill,
    | "name"
    | "description"
    | "usageInstructions"
    | "category"
    | "tags"
    | "declaredDependencies"
    | "files"
  >
): string {
  const bundle: SkillBundle = {
    schemaVersion: 1,
    name: skill.name,
    description: skill.description,
    displayName: skill.name,
    displayDescription: skill.description,
    usageInstructions: skill.usageInstructions,
    category: skill.category,
    tags: [...skill.tags],
    declaredDependencies: [...skill.declaredDependencies],
    files: skill.files.map((file) => ({
      path: file.path,
      content: file.content,
    })),
  };

  return JSON.stringify(bundle, null, 2);
}

function downloadBlobFile(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

async function exportSkillArchive(
  filename: string,
  skill: Pick<
    MySkill,
    | "name"
    | "description"
    | "usageInstructions"
    | "category"
    | "tags"
    | "declaredDependencies"
    | "files"
  >
) {
  const JSZip = (await import("jszip")).default;
  const zip = new JSZip();

  skill.files.forEach((file) => {
    zip.file(file.path, file.content);
  });

  zip.file(".skillhub.json", serializeSkillBundle(skill));

  const blob = await zip.generateAsync({ type: "blob" });
  downloadBlobFile(filename, blob);
}

function uniqueName(name: string, existingNames: string[]) {
  let candidate = name;
  let counter = 2;

  while (existingNames.includes(candidate)) {
    candidate = `${name} ${counter}`;
    counter += 1;
  }

  return candidate;
}

function normalizeImportedPath(path: string) {
  const sanitized = path.replace(/^\.?\//, "");
  const segments = sanitized.split("/").filter(Boolean);
  return segments.join("/") || "SKILL.md";
}

function extractYamlValue(rawValue: string) {
  const value = rawValue.trim();

  if (!value) {
    return "";
  }

  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1).trim();
  }

  return value;
}

function parseSkillFrontmatter(content: string) {
  if (!content.trim()) {
    return { error: "导入失败：SKILL.md 内容为空或无法正常读取" };
  }

  const frontmatterMatch = content.match(/^---\s*\r?\n([\s\S]*?)\r?\n---/);
  if (!frontmatterMatch) {
    return { error: "导入失败：SKILL.md 格式不符合 YAML 规范" };
  }

  const yamlLines = frontmatterMatch[1].split(/\r?\n/);
  const fields = new Map<string, string>();

  for (const line of yamlLines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separatorIndex = line.indexOf(":");
    if (separatorIndex <= 0) {
      return { error: "导入失败：SKILL.md 格式不符合 YAML 规范" };
    }

    const key = line.slice(0, separatorIndex).trim();
    const value = line.slice(separatorIndex + 1);

    if (!key) {
      return { error: "导入失败：SKILL.md 格式不符合 YAML 规范" };
    }

    fields.set(key, extractYamlValue(value));
  }

  const name = fields.get("name")?.trim() ?? "";
  const description = fields.get("description")?.trim() ?? "";
  const yamlUsage =
    fields.get("usageInstructions")?.trim() || fields.get("usage")?.trim() || "";
  const body = content.replace(/^---\s*\r?\n[\s\S]*?\r?\n---\s*/, "").trim();

  if (!name) {
    return { error: "导入失败：SKILL.md 中缺少 技能名称（name）" };
  }

  if (!description) {
    return { error: "导入失败：SKILL.md 中缺少 技能描述（description）" };
  }

  return {
    name,
    description,
    usageInstructions: yamlUsage || body,
  };
}

function buildImportValidationError(error: string): LocalImportValidationResult {
  return {
    status: "invalid",
    errors: [error],
    fileName: "",
  };
}

function getImportUrlSourceLabel(source: SkillImportUrlSource) {
  switch (source) {
    case "github":
      return "GitHub";
    case "skills.sh":
      return "skills.sh";
    default:
      return "Clawhub";
  }
}

function inferSkillImportUrlSource(value: string): SkillImportUrlSource | null {
  try {
    const url = new URL(value);
    const hostname = url.hostname.replace(/^www\./, "").toLowerCase();

    if (hostname === "github.com") {
      return "github";
    }

    if (hostname === "skills.sh") {
      return "skills.sh";
    }

    if (hostname === "clawhub.ai") {
      return "clawhub";
    }

    return null;
  } catch {
    return null;
  }
}

function formatImportedSkillName(rawSegment: string) {
  const decoded = decodeURIComponent(rawSegment).replace(/[-_]+/g, " ").trim();
  return decoded || "imported skill";
}

function extractSkillNameFromUrl(url: URL, source: SkillImportUrlSource) {
  const segments = url.pathname.split("/").filter(Boolean);

  if (source === "github") {
    return formatImportedSkillName(segments[1] ?? segments.at(-1) ?? "github-skill");
  }

  return formatImportedSkillName(segments.at(-1) ?? "imported-skill");
}

function isValidSkillImportUrlPath(url: URL, source: SkillImportUrlSource) {
  const segments = url.pathname.split("/").filter(Boolean);

  if (source === "github") {
    return segments.length === 2;
  }

  if (source === "skills.sh") {
    return segments.length >= 3;
  }

  return segments.length >= 2 && segments.length <= 3;
}

function getImportUrlPlaceholder() {
  return "请输入技能链接";
}

function getImportUrlHint(source: SkillImportUrlSource) {
  if (source === "github") {
    return "仅接受仓库地址，不支持主页、issue、pull request 或子路径链接。";
  }

  return `当前将按 ${getImportUrlSourceLabel(source)} 来源解析技能，并复用本地导入的结构校验规则。`;
}

function filterDependencyOptionsByQuery(query: string) {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) {
    return DEPENDENCY_TOOL_OPTIONS;
  }

  return DEPENDENCY_TOOL_OPTIONS.filter((item) =>
    [item.name, item.type === "mcp" ? "mcp" : "插件"].join(" ").toLowerCase().includes(normalizedQuery)
  );
}

function getSkillImportUrlError(value: string, source: SkillImportUrlSource) {
  const normalizedValue = value.trim();

  if (!normalizedValue) {
    return "";
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(normalizedValue);
  } catch {
    return "请输入有效的 URL 地址";
  }

  const inferredImportUrlSource = inferSkillImportUrlSource(normalizedValue);
  if (!inferredImportUrlSource) {
    return "仅支持 GitHub、skills.sh 或 Clawhub 链接";
  }

  if (inferredImportUrlSource !== source) {
    return `当前选择的是 ${getImportUrlSourceLabel(source)} 导入，请填写对应来源链接`;
  }

  if (!isValidSkillImportUrlPath(parsedUrl, source)) {
    if (source === "github") {
      return "GitHub 导入请填写完整仓库链接，例如 github.com/org/repo";
    }

    if (source === "skills.sh") {
      return "skills.sh 导入请填写完整 skill 链接，例如 skills.sh/org/repo/skill";
    }

    return "Clawhub 导入请填写完整 skill 链接，例如 clawhub.ai/author/skill";
  }

  return "";
}

async function validateLocalImportArchive(file: File): Promise<LocalImportValidationResult> {
  const lowerName = file.name.toLowerCase();
  const isZipLike = lowerName.endsWith(".zip");

  if (!isZipLike) {
    return buildImportValidationError("仅支持导入 .zip文件");
  }

  if (file.size > IMPORT_MAX_FILE_SIZE) {
    return buildImportValidationError("文件大小超过 100MB，暂不支持导入");
  }

  try {
    const JSZip = (await import("jszip")).default;
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    const zipEntries = Object.values(zip.files).filter(
      (entry) =>
        !entry.dir &&
        !entry.name.startsWith("__MACOSX/") &&
        !entry.name.endsWith(".DS_Store")
    );

    const rootSkillEntry = zipEntries.find((entry) => /^SKILL\.md$/i.test(normalizeImportedPath(entry.name)));
    if (!rootSkillEntry) {
      return buildImportValidationError("导入失败：压缩包根目录下未检测到 SKILL.md 文件");
    }

    let skillMarkdown = "";
    try {
      skillMarkdown = await rootSkillEntry.async("string");
    } catch {
      return buildImportValidationError("导入失败：SKILL.md 内容为空或无法正常读取");
    }

    if (!skillMarkdown.trim()) {
      return buildImportValidationError("导入失败：SKILL.md 内容为空或无法正常读取");
    }

    const frontmatter = parseSkillFrontmatter(skillMarkdown);
    if ("error" in frontmatter) {
      return buildImportValidationError(frontmatter.error);
    }

    const metadataEntry = zipEntries.find((entry) => normalizeImportedPath(entry.name) === ".skillhub.json");
    let metadata: Partial<SkillBundle> | null = null;

    if (metadataEntry) {
      try {
        metadata = JSON.parse(await metadataEntry.async("string")) as Partial<SkillBundle>;
      } catch {
        metadata = null;
      }
    }

    const files = await Promise.all(
      zipEntries
        .filter((entry) => normalizeImportedPath(entry.name) !== ".skillhub.json")
        .map(async (entry, index) => ({
          path: normalizeImportedPath(entry.name || `file-${index + 1}.md`),
          content: await entry.async("string"),
        }))
    );

    return {
      status: "valid",
      errors: [],
      fileName: file.name,
      manifest: {
        name: frontmatter.name,
        description: frontmatter.description,
      },
      displayName:
        typeof metadata?.displayName === "string"
          ? metadata.displayName
          : typeof metadata?.name === "string"
            ? metadata.name
            : "",
      displayDescription:
        typeof metadata?.displayDescription === "string"
          ? metadata.displayDescription
          : typeof metadata?.description === "string"
            ? metadata.description
            : "",
      usageInstructions:
        typeof metadata?.usageInstructions === "string" && metadata.usageInstructions.trim()
          ? metadata.usageInstructions
          : frontmatter.usageInstructions,
      category: metadata?.category ?? "通用",
      tags: Array.isArray(metadata?.tags) ? metadata.tags : ["压缩包导入"],
      declaredDependencies: Array.isArray(metadata?.declaredDependencies)
        ? metadata.declaredDependencies.filter(
            (item): item is SkillDependency =>
              Boolean(item && typeof item.id === "string" && typeof item.name === "string")
          )
        : [],
      files,
    };
  } catch {
    return buildImportValidationError("文件解析失败，请检查压缩包是否损坏后重试");
  }
}

type AudienceVisualMeta = {
  label: string;
  icon: LucideIcon;
  badgeClass: string;
};

const AUDIENCE_VISUAL_META: Record<AudienceCategory, AudienceVisualMeta> = {
  ai: {
    label: "通用",
    icon: Bot,
    badgeClass: "border-[#e2e8f0] bg-[#f5f9ff] text-[#334155]",
  },
  dev: {
    label: "开发工具",
    icon: Wrench,
    badgeClass: "border-[#e2e8f0] bg-[#f5f9ff] text-[#334155]",
  },
  data: {
    label: "数据分析",
    icon: ChartColumn,
    badgeClass: "border-[#e2e8f0] bg-[#f5f9ff] text-[#334155]",
  },
  communication: {
    label: "通讯协作",
    icon: MessagesSquare,
    badgeClass: "border-[#e2e8f0] bg-[#f5f9ff] text-[#334155]",
  },
  content: {
    label: "企业服务",
    icon: Building2,
    badgeClass: "border-[#e2e8f0] bg-[#f5f9ff] text-[#334155]",
  },
  efficiency: {
    label: "效率工具",
    icon: Sparkles,
    badgeClass: "border-[#e2e8f0] bg-[#f5f9ff] text-[#334155]",
  },
  security: {
    label: "安全合规",
    icon: ShieldCheck,
    badgeClass: "border-[#e2e8f0] bg-[#f5f9ff] text-[#334155]",
  },
};

/** 应用广场卡片 — 白底、4px 圆角、轻阴影（plaza-page.md + SKILL 主色 hover） */
const SKILLS_PLAZA_CARD_CLASS =
  "rounded border border-[#e2e8f0] bg-[#ffffff] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_-16px_rgba(39,115,255,0.14)]";

function getMarketplaceSourceText(skill: SkillTemplate) {
  return skill.sourceType === "platform" ? "Agent Foundry官方" : `${skill.publishedBy || skill.author}@某组织`;
}

function getMySkillSourceText(skill: Pick<MySkill, "source">) {
  return skill.source === "template"
    ? "模板导入"
    : skill.source === "imported"
      ? "本地导入"
      : "空白创建";
}

function formatSkillVersion(version?: string) {
  return `v${version ?? "1.0"}`;
}

function isValidVersion(version: string) {
  return /^\d+(?:\.\d+){1,2}$/.test(version.trim());
}

function compareVersions(left: string, right: string) {
  const leftParts = left.split(".").map((segment) => Number(segment));
  const rightParts = right.split(".").map((segment) => Number(segment));
  const maxLength = Math.max(leftParts.length, rightParts.length);

  for (let index = 0; index < maxLength; index += 1) {
    const leftValue = leftParts[index] ?? 0;
    const rightValue = rightParts[index] ?? 0;

    if (leftValue !== rightValue) {
      return leftValue - rightValue;
    }
  }

  return 0;
}

function suggestNextVersion(version?: string) {
  const currentVersion = version?.trim() || "1.0";
  if (!isValidVersion(currentVersion)) {
    return "1.1";
  }

  const segments = currentVersion.split(".").map((segment) => Number(segment));
  const lastIndex = segments.length - 1;
  segments[lastIndex] += 1;

  return segments.join(".");
}

function hasPublishedHistory(
  skill: Pick<MySkill, "status" | "publishedTemplateId" | "hasPublishedHistory">
) {
  return skill.status === "published" || skill.hasPublishedHistory || Boolean(skill.publishedTemplateId);
}

function getSkillReleaseActionMeta(
  skill: Pick<MySkill, "status" | "publishedTemplateId" | "hasPublishedHistory">
) {
  if (skill.status === "reviewing") {
    return {
      mode: (hasPublishedHistory(skill) ? "update" : "publish") as const,
      label: "审核中",
      icon: Clock3,
      disabled: true,
    };
  }

  if (!hasPublishedHistory(skill)) {
    return {
      mode: "publish" as const,
      label: "发布",
      icon: Rocket,
      disabled: false,
    };
  }

  return {
    mode: "update" as const,
    label: skill.status === "published" ? "更新" : "更新发布",
    icon: Upload,
    disabled: false,
  };
}

function getSkillStatusMeta(status: SkillStatus) {
  switch (status) {
    case "published":
      return {
        label: "已上架",
        icon: BadgeCheck,
        className: "text-emerald-700",
        dotClass: "bg-[#0cbf92]",
      };
    case "reviewing":
      return {
        label: "审批中",
        icon: Clock3,
        className: "text-sky-700",
        dotClass: "bg-[#184ff2]",
      };
    case "reviewFailed":
      return {
        label: "审批失败",
        icon: X,
        className: "text-rose-700",
        dotClass: "bg-[#e52e2d]",
      };
    default:
      return {
        label: "未上架",
        icon: FilePenLine,
        className: "text-amber-700",
        dotClass: "bg-[#9ca3b8]",
      };
  }
}

/** Arco `.arco-tag` + checked：已上架 green；其余 grey（对齐 Arco Tag green / gray checked） */
function getSkillStatusArcoTagClass(status: SkillStatus): string {
  if (status === "published") {
    return "border border-transparent bg-[#e8ffea] text-[#009a29]";
  }

  return "border border-transparent bg-[#f2f3f5] text-[#86909c]";
}

const SKILL_STATUS_ARCO_TAG_FRAME =
  "inline-flex h-5 items-center gap-1 rounded-sm border border-transparent px-1 text-xs font-normal leading-[18px] whitespace-nowrap";

/** 胶囊筛选：轨道与页面底一致，仅选中项白底（参考应用广场） */
function getSkillsPlazaCapsuleFilterClass(active: boolean) {
  if (!active) {
    return "border-0 bg-transparent px-3 py-1 text-[13px] leading-6 text-[#6e7b8d] hover:text-[#334155]";
  }

  return "rounded-full border-0 bg-white px-3 py-1 text-[13px] font-medium leading-6 text-[#2773ff] shadow-[0_1px_2px_rgba(15,23,42,0.06)]";
}

function getMarketplaceSourceFilterClass(_filterValue: MarketplaceSourceFilter, active: boolean) {
  return getSkillsPlazaCapsuleFilterClass(active);
}

function getAudienceFilterClass(_filterValue: AudienceCategoryFilter, active: boolean) {
  return getSkillsPlazaCapsuleFilterClass(active);
}


function getMarketplaceSkillIcon(skill: Pick<SkillTemplate, "name" | "audienceCategory">): LucideIcon {
  if (skill.name.includes("公文")) {
    return FilePenLine;
  }

  if (skill.name.includes("制度") || skill.name.includes("流程")) {
    return ScrollText;
  }

  if (skill.name.includes("问数")) {
    return ChartColumnIncreasing;
  }

  if (skill.name.includes("邮件")) {
    return Mail;
  }

  if (skill.name.includes("通知")) {
    return BellRing;
  }

  if (skill.name.includes("差旅") || skill.name.includes("报销")) {
    return TicketsPlane;
  }

  return AUDIENCE_VISUAL_META[skill.audienceCategory].icon;
}

function hasChineseText(value: string) {
  return /[\u4e00-\u9fff]/.test(value);
}

function mapEditorCategoryToAudienceCategory(category: string): AudienceCategory {
  switch (category) {
    case "通用":
      return "ai";
    case "开发工具":
      return "dev";
    case "数据分析":
      return "data";
    case "通讯协作":
      return "communication";
    case "企业服务":
      return "content";
    case "安全合规":
      return "security";
    default:
      return "efficiency";
  }
}

export interface SkillsPageProps {
  moduleView?: SkillsModuleView;
  /** 嵌入 my-claw 等壳时隐藏外层页面标题/多余 padding */
  embedded?: boolean;
  /** 个人工作台能力页的独立标题与紧凑筛选布局 */
  capabilityWorkspace?: boolean;
  viewSwitcher?: ReactNode;
  onPersonalImportSkill?: () => void;
  onCreatePersonalSkill?: () => void;
  onOpenManagement?: () => void;
  managementCount?: number;
  /** 从 API 创建的技能，排在列表最前 */
  generatedSkills?: GeneratedSkill[];
  /** 从链接直接打开某个技能的详情 */
  initialDetail?: { skillId: string; tab: SkillDetailTab };
  /** 打开、切换页签和返回列表时通知外层，用来更新地址 */
  onDetailChange?: (detail: { skillId: string; tab: SkillDetailTab } | null) => void;
}

/** Embeddable skills hub/management UI. Route entry is the default export below. */
export function SkillsPage({
  moduleView = "hub",
  embedded = false,
  capabilityWorkspace = false,
  viewSwitcher,
  onPersonalImportSkill,
  onCreatePersonalSkill,
  onOpenManagement,
  managementCount,
  generatedSkills,
  initialDetail,
  onDetailChange,
}: SkillsPageProps) {
  const [activeTab, setActiveTab] = useState<SkillsTab>(
    moduleView === "management" ? "mine" : "marketplace"
  );
  const [marketplaceSkills, setMarketplaceSkills] = useState<SkillTemplate[]>(
    capabilityWorkspace ? [...credentialMarketplaceSkills, ...initialMarketplace] : initialMarketplace
  );
  const [pendingCredentialSkill, setPendingCredentialSkill] = useState<SkillTemplate | null>(null);
  const [mySkills, setMySkills] = useState<MySkill[]>(() => [
    ...(generatedSkills ?? []).map(fromGeneratedSkill),
    ...initialMySkills,
  ]);
  const [selectedSkillId, setSelectedSkillId] = useState(initialMySkills[0]?.id ?? "");
  const [focusedSkillId, setFocusedSkillId] = useState(initialMySkills[0]?.id ?? "");
  const [marketSearch, setMarketSearch] = useState("");
  const [mySkillSearch, setMySkillSearch] = useState("");
  const [selectedMarketplaceDetailId, setSelectedMarketplaceDetailId] = useState("");
  const [openedDetail] = useState(() =>
    initialDetail && mySkills.some((skill) => skill.id === initialDetail.skillId) ? initialDetail : null
  );
  const [selectedMySkillDetailId, setSelectedMySkillDetailId] = useState(openedDetail?.skillId ?? "");
  const [skillHubV2Screen, setSkillHubV2Screen] = useState<SkillHubScreen | null>(
    openedDetail ? { kind: "detail", ...openedDetail } : null
  );
  const openSkillId = skillHubV2Screen?.kind === "detail" ? skillHubV2Screen.skillId : "";
  const openSkillTab = skillHubV2Screen?.kind === "detail" ? skillHubV2Screen.tab : "files";

  useEffect(() => {
    onDetailChange?.(openSkillId ? { skillId: openSkillId, tab: openSkillTab } : null);
  }, [onDetailChange, openSkillId, openSkillTab]);
  const [managementSubTab, setManagementSubTab] = useState<"skills" | "work-orders">("skills");
  const [mySkillStatusFilters, setMySkillStatusFilters] = useState<SkillStatus[]>([]);
  const [draftMySkillStatusFilters, setDraftMySkillStatusFilters] = useState<SkillStatus[]>([]);
  const [mySkillStatusFilterOpen, setMySkillStatusFilterOpen] = useState(false);
  const [mySkillCreatorFilters, setMySkillCreatorFilters] = useState<string[]>([]);
  const [draftMySkillCreatorFilters, setDraftMySkillCreatorFilters] = useState<string[]>([]);
  const [mySkillCreatorFilterOpen, setMySkillCreatorFilterOpen] = useState(false);
  const [mySkillUpdatedSort, setMySkillUpdatedSort] = useState<"none" | "asc" | "desc">("none");
  const [mySkillPage, setMySkillPage] = useState(1);
  const [mySkillPageSize, setMySkillPageSize] = useState(10);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [marketSourceFilter, setMarketSourceFilter] = useState<MarketplaceSourceFilter>("all");
  const [marketSortMode, setMarketSortMode] = useState<MarketplaceSortMode>(
    capabilityWorkspace ? "updatedAt" : "downloads"
  );
  const [audienceCategoryFilter, setAudienceCategoryFilter] =
    useState<AudienceCategoryFilter>("all");
  const [fileSearch, setFileSearch] = useState("");
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [updateTargetSkillId, setUpdateTargetSkillId] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTargetSkillId, setDeleteTargetSkillId] = useState("");
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importUpdateTargetId, setImportUpdateTargetId] = useState("");
  const [importMode, setImportMode] = useState<SkillImportMode>("local");
  const [importUrlSource, setImportUrlSource] = useState<SkillImportUrlSource>("github");
  const [importUrlValue, setImportUrlValue] = useState("");
  const [urlImportValidation, setUrlImportValidation] = useState<LocalImportValidationResult>({
    status: "idle",
    errors: [],
    fileName: "",
  });
  const [urlImportDisplayName, setUrlImportDisplayName] = useState("");
  const [urlImportDisplayDescription, setUrlImportDisplayDescription] = useState("");
  const [urlImportUsageInstructions, setUrlImportUsageInstructions] = useState("");
  const [localImportFile, setLocalImportFile] = useState<File | null>(null);
  const [localImportValidation, setLocalImportValidation] = useState<LocalImportValidationResult>({
    status: "idle",
    errors: [],
    fileName: "",
  });
  const [localImportDisplayName, setLocalImportDisplayName] = useState("");
  const [localImportDisplayDescription, setLocalImportDisplayDescription] = useState("");
  const [localImportUsageInstructions, setLocalImportUsageInstructions] = useState("");
  const [importDependencyEnabled, setImportDependencyEnabled] = useState(false);
  const [selectedDependencyIds, setSelectedDependencyIds] = useState<string[]>([]);
  const [dependencyPopoverOpen, setDependencyPopoverOpen] = useState(false);
  const [dependencySearch, setDependencySearch] = useState("");
  const [importPublishScope, setImportPublishScope] = useState<PublishScope>("public");
  const [importSkillTypes, setImportSkillTypes] = useState<string[]>([]);
  const [importReleaseNotes, setImportReleaseNotes] = useState("");
  const [remoteImportLoading, setRemoteImportLoading] = useState(false);
  const [updateVersionInput, setUpdateVersionInput] = useState("");
  const [releaseMode, setReleaseMode] = useState<SkillReleaseMode>("publish");
  const [releaseImportMode, setReleaseImportMode] = useState<SkillImportMode>("local");
  const [releaseImportUrlSource, setReleaseImportUrlSource] = useState<SkillImportUrlSource>("github");
  const [releaseImportUrlValue, setReleaseImportUrlValue] = useState("");
  const [releaseImportFile, setReleaseImportFile] = useState<File | null>(null);
  const [releaseImportValidation, setReleaseImportValidation] = useState<LocalImportValidationResult>({
    status: "idle",
    errors: [],
    fileName: "",
  });
  const [releaseRemoteImportLoading, setReleaseRemoteImportLoading] = useState(false);
  const [releaseDisplayNameInput, setReleaseDisplayNameInput] = useState("");
  const [releaseDisplayDescriptionInput, setReleaseDisplayDescriptionInput] = useState("");
  const [releaseNotesInput, setReleaseNotesInput] = useState("");
  const [releaseScope, setReleaseScope] = useState<PublishScope>("org");
  const [releaseCategory, setReleaseCategory] = useState("通用");
  const importInputRef = useRef<HTMLInputElement>(null);
  const releaseImportInputRef = useRef<HTMLInputElement>(null);
  const reviewApprovalTimersRef = useRef<Record<string, number>>({});
  const useUnifiedSkillsManagementView = true;

  const deferredMarketSearch = useDeferredValue(marketSearch);
  const deferredMySkillSearch = useDeferredValue(mySkillSearch);
  const deferredFileSearch = useDeferredValue(fileSearch);
  const isAllSkillsSelected = selectedSkillId === ALL_SKILLS_VALUE;
  const isHubModule = moduleView === "hub";
  const isManagementModule = moduleView === "management";
  useEffect(() => {
    if (selectedMarketplaceDetailId && !marketplaceSkills.some((skill) => skill.id === selectedMarketplaceDetailId)) {
      setSelectedMarketplaceDetailId("");
    }
  }, [marketplaceSkills, selectedMarketplaceDetailId]);

  useEffect(() => {
    if (selectedMySkillDetailId && !mySkills.some((skill) => skill.id === selectedMySkillDetailId)) {
      setSelectedMySkillDetailId("");
    }
  }, [mySkills, selectedMySkillDetailId]);

  useEffect(
    () => () => {
      Object.values(reviewApprovalTimersRef.current).forEach((timerId) => {
        window.clearTimeout(timerId);
      });
      reviewApprovalTimersRef.current = {};
    },
    []
  );

  const activeSkill = useMemo(
    () =>
      isAllSkillsSelected
        ? mySkills.find((skill) => skill.id === focusedSkillId) ?? mySkills[0] ?? null
        : mySkills.find((skill) => skill.id === selectedSkillId) ?? mySkills[0] ?? null,
    [focusedSkillId, isAllSkillsSelected, mySkills, selectedSkillId]
  );

  const updateTargetSkill = useMemo(
    () => mySkills.find((skill) => skill.id === updateTargetSkillId) ?? null,
    [mySkills, updateTargetSkillId]
  );
  const deleteTargetSkill = useMemo(
    () => mySkills.find((skill) => skill.id === deleteTargetSkillId) ?? null,
    [deleteTargetSkillId, mySkills]
  );

  const updateCurrentVersion = updateTargetSkill?.version ?? "1.0";
  const isPublishRelease = releaseMode === "publish";
  const updateVersionError = useMemo(() => {
    if (!updateTargetSkill) {
      return "";
    }

    const nextVersion = updateVersionInput.trim();
    if (!nextVersion) {
      return "";
    }

    if (!isValidVersion(nextVersion)) {
      return "版本号格式需为 1.1 或 1.1.2";
    }

    if (isPublishRelease) {
      if (compareVersions(nextVersion, "1.0") < 0) {
        return `首次发布请填写不低于${formatSkillVersion("1.0")}的版本号`;
      }
      return "";
    }

    if (compareVersions(nextVersion, updateCurrentVersion) <= 0) {
      return `请填写高于${formatSkillVersion(updateCurrentVersion)}的版本号`;
    }

    return "";
  }, [isPublishRelease, updateCurrentVersion, updateTargetSkill, updateVersionInput]);
  const normalizedImportUrl = importUrlValue.trim();
  const importUrlError = useMemo(
    () => getSkillImportUrlError(normalizedImportUrl, importUrlSource),
    [importUrlSource, normalizedImportUrl]
  );
  const normalizedReleaseImportUrl = releaseImportUrlValue.trim();
  const releaseImportUrlError = useMemo(
    () => getSkillImportUrlError(normalizedReleaseImportUrl, releaseImportUrlSource),
    [normalizedReleaseImportUrl, releaseImportUrlSource]
  );
  const selectedDeclaredDependencies = useMemo(
    () => DEPENDENCY_TOOL_OPTIONS.filter((item) => selectedDependencyIds.includes(item.id)),
    [selectedDependencyIds]
  );
  const filteredDependencyOptions = useMemo(() => {
    return filterDependencyOptionsByQuery(dependencySearch);
  }, [dependencySearch]);
  const canConfirmLocalImport = localImportValidation.status === "valid";
  const importNameError = useMemo(() => {
    const nextName = localImportDisplayName.trim();
    if (!nextName) {
      return "";
    }
    if (!/^[A-Za-z\u4e00-\u9fa5][A-Za-z0-9\u4e00-\u9fa5_.-]*$/.test(nextName)) {
      return "支持字母、中文、数字、下划线 (_)、中划线 (-)、点 (.)，以字母或中文开头";
    }
    if (mySkills.some((skill) => {
      if (importUpdateTargetId && skill.id === importUpdateTargetId) {
        return false;
      }
      return skill.name === nextName || skill.displayName === nextName;
    })) {
      return "不可与已有名称重复";
    }
    return "";
  }, [localImportDisplayName, mySkills, importUpdateTargetId]);
  const canSubmitSkillImport = Boolean(
    localImportDisplayName.trim() &&
      !importNameError &&
      canConfirmLocalImport &&
      importSkillTypes.length > 0 &&
      importSkillTypes.length <= 2 &&
      importReleaseNotes.trim()
  );
  const isLocalImportParsed = Boolean(
    localImportValidation.status === "valid" && localImportValidation.manifest
  );
  const isUrlImportParsed = Boolean(urlImportValidation.status === "valid" && urlImportValidation.manifest);
  const canParseUrlImport = Boolean(normalizedImportUrl && !importUrlError && !remoteImportLoading);
  const canConfirmUrlImport = isUrlImportParsed && !remoteImportLoading;
  const canSubmitRelease = Boolean(
    updateTargetSkill &&
      releaseDisplayNameInput.trim() &&
      releaseDisplayDescriptionInput.trim() &&
      (isPublishRelease
        ? true
        : releaseImportMode === "local"
          ? Boolean(updateVersionInput.trim() && !updateVersionError && releaseImportValidation.status === "valid")
          : Boolean(
              updateVersionInput.trim() &&
                !updateVersionError &&
                normalizedReleaseImportUrl &&
                !releaseImportUrlError &&
                !releaseRemoteImportLoading
            ))
  );

  const activeFile = useMemo(
    () => activeSkill?.files.find((file) => file.id === activeSkill.activeFileId) ?? null,
    [activeSkill]
  );
  const selectedMarketplaceDetail = useMemo(
    () => marketplaceSkills.find((skill) => skill.id === selectedMarketplaceDetailId) ?? null,
    [marketplaceSkills, selectedMarketplaceDetailId]
  );
  const selectedMySkillDetail = useMemo(
    () => mySkills.find((skill) => skill.id === selectedMySkillDetailId) ?? null,
    [mySkills, selectedMySkillDetailId]
  );
  const skillHubV2Seed = useMemo<SkillHubV2Seed | undefined>(() => {
    if (!selectedMySkillDetail) return undefined;
    return {
      id: selectedMySkillDetail.id,
      name: selectedMySkillDetail.name,
      displayName: selectedMySkillDetail.displayName,
      description: selectedMySkillDetail.description,
      owner: selectedMySkillDetail.createdBy,
      updatedAt: selectedMySkillDetail.updatedAt,
      status:
        selectedMySkillDetail.status === "reviewFailed"
          ? "failed"
          : selectedMySkillDetail.status,
      version: selectedMySkillDetail.version,
      publishedVersion: selectedMySkillDetail.publishedVersion,
      usageInstructions: selectedMySkillDetail.usageInstructions?.trim() || "暂未填写使用说明",
      files: selectedMySkillDetail.files.map((file) => ({
        path: file.path,
        content: file.content,
      })),
    };
  }, [selectedMySkillDetail]);
  const selectedMySkillPublishedTemplate = useMemo(
    () =>
      selectedMySkillDetail?.publishedTemplateId
        ? marketplaceSkills.find((skill) => skill.id === selectedMySkillDetail.publishedTemplateId) ?? null
        : null,
    [marketplaceSkills, selectedMySkillDetail]
  );
  const deleteTargetAudienceCategory = deleteTargetSkill
    ? mapEditorCategoryToAudienceCategory(deleteTargetSkill.category)
    : null;
  const deleteTargetAudienceMeta = deleteTargetAudienceCategory
    ? AUDIENCE_VISUAL_META[deleteTargetAudienceCategory]
    : null;
  const DeleteTargetIcon =
    deleteTargetSkill && deleteTargetAudienceCategory
      ? getMarketplaceSkillIcon({
          name: deleteTargetSkill.name,
          audienceCategory: deleteTargetAudienceCategory,
        })
      : FilePenLine;
  const deleteTargetStatusMeta = deleteTargetSkill
    ? getSkillStatusMeta(deleteTargetSkill.status)
    : null;
  const DeleteTargetStatusIcon = deleteTargetStatusMeta?.icon ?? FilePenLine;

  const filteredMarketplaceSkills = useMemo(() => {
    const query = deferredMarketSearch.trim().toLowerCase();

    return marketplaceSkills
      .filter((skill) => {
        const matchesSource =
          marketSourceFilter === "all"
            ? true
            : marketSourceFilter === "favorite"
              ? skill.isFavorite
              : skill.sourceType === marketSourceFilter;
        const matchesAudience =
          audienceCategoryFilter === "all" || skill.audienceCategory === audienceCategoryFilter;

        if (!query) {
          return matchesSource && matchesAudience;
        }

        const matchesQuery = [skill.name, skill.description, skill.category, skill.tags.join(" ")]
          .join(" ")
          .toLowerCase()
          .includes(query);

        return matchesSource && matchesAudience && matchesQuery;
      })
      .sort((left, right) => {
        if (marketSortMode === "updatedAt") {
          const updatedDelta = right.publishedAt.localeCompare(left.publishedAt, "zh-CN");
          if (updatedDelta !== 0) {
            return updatedDelta;
          }
        } else {
          const downloadDelta = right.downloads - left.downloads;
          if (downloadDelta !== 0) {
            return downloadDelta;
          }
        }

        const chineseDelta = Number(hasChineseText(right.name)) - Number(hasChineseText(left.name));
        if (chineseDelta !== 0) {
          return chineseDelta;
        }

        return left.name.localeCompare(right.name, "zh-CN");
      });
  }, [audienceCategoryFilter, deferredMarketSearch, marketSortMode, marketplaceSkills, marketSourceFilter]);
  const mySkillCreatorOptions = useMemo(
    () => Array.from(new Set(mySkills.map((skill) => skill.createdBy).filter(Boolean))),
    [mySkills]
  );

  const filteredMySkills = useMemo(() => {
    const query = deferredMySkillSearch.trim().toLowerCase();
    const scopedSkills = mySkills.filter((skill) => {
      const matchesStatus =
        mySkillStatusFilters.length === 0 || mySkillStatusFilters.includes(skill.status);
      const matchesCreator =
        mySkillCreatorFilters.length === 0 || mySkillCreatorFilters.includes(skill.createdBy);
      const matchesQuery =
        !query ||
        [skill.name, skill.displayName, skill.description, skill.category, skill.tags.join(" ")]
          .join(" ")
          .toLowerCase()
          .includes(query);
      return matchesStatus && matchesCreator && matchesQuery;
    });

    if (mySkillUpdatedSort === "none") {
      return scopedSkills;
    }

    return [...scopedSkills].sort((left, right) => {
      const delta = left.updatedAt.localeCompare(right.updatedAt);
      return mySkillUpdatedSort === "asc" ? delta : -delta;
    });
  }, [
    deferredMySkillSearch,
    mySkillCreatorFilters,
    mySkillStatusFilters,
    mySkillUpdatedSort,
    mySkills,
  ]);

  const paginatedMySkills = useMemo(() => {
    const safePage = Math.max(1, Math.min(mySkillPage, Math.max(1, Math.ceil(filteredMySkills.length / mySkillPageSize))));
    const start = (safePage - 1) * mySkillPageSize;
    return filteredMySkills.slice(start, start + mySkillPageSize);
  }, [filteredMySkills, mySkillPage, mySkillPageSize]);

  const visibleFiles = useMemo<TreeFileEntry[]>(() => {
    const scopedSkills = isAllSkillsSelected ? mySkills : activeSkill ? [activeSkill] : [];
    if (scopedSkills.length === 0) {
      return [];
    }

    const query = deferredFileSearch.trim().toLowerCase();
    const files = scopedSkills.flatMap((skill) =>
      skill.files.map((file) => ({
        fileId: file.id,
        skillId: skill.id,
        path: isAllSkillsSelected ? `${skill.name}/${file.path}` : file.path,
      }))
    );

    if (!query) {
      return files;
    }

    return files.filter((file) => file.path.toLowerCase().includes(query));
  }, [activeSkill, deferredFileSearch, isAllSkillsSelected, mySkills]);

  const fileTree = useMemo(() => buildFileTree(visibleFiles), [visibleFiles]);

  const updateSkill = (skillId: string, updater: (skill: MySkill) => MySkill) => {
    setMySkills((current) =>
      current.map((skill) => (skill.id === skillId ? updater(skill) : skill))
    );
  };

  const selectSkill = (skillId: string) => {
    setSelectedSkillId(skillId);
    if (skillId !== ALL_SKILLS_VALUE) {
      setFocusedSkillId(skillId);
    }
    setFileSearch("");
  };

  const selectFile = (fileId: string, skillId: string) => {
    if (!skillId) {
      return;
    }

    setFocusedSkillId(skillId);
    updateSkill(skillId, (skill) => ({
      ...skill,
      activeFileId: fileId,
      openFileIds: skill.openFileIds.includes(fileId)
        ? skill.openFileIds
        : [...skill.openFileIds, fileId],
    }));
  };

  const closeFile = (fileId: string, skillId: string) => {
    if (!skillId) {
      return;
    }

    setFocusedSkillId(skillId);
    updateSkill(skillId, (skill) => {
      const nextOpenFileIds = skill.openFileIds.filter((openFileId) => openFileId !== fileId);
      const nextActiveFileId =
        skill.activeFileId === fileId
          ? nextOpenFileIds[0] ?? skill.files.find((file) => file.id !== fileId)?.id ?? ""
          : skill.activeFileId;

      return {
        ...skill,
        openFileIds: nextOpenFileIds,
        activeFileId: nextActiveFileId,
      };
    });
  };

  const updateActiveFileContent = (content: string) => {
    if (!activeSkill || !activeFile) {
      return;
    }

    updateSkill(activeSkill.id, (skill) => ({
      ...skill,
      dirty: true,
      files: skill.files.map((file) => (file.id === activeFile.id ? { ...file, content } : file)),
    }));
  };

  const updateActiveSkillField = (field: keyof Pick<MySkill, "name" | "description" | "category">, value: string) => {
    if (!activeSkill) {
      return;
    }

    updateSkill(activeSkill.id, (skill) => ({
      ...skill,
      [field]: value,
      dirty: true,
    }));
  };

  const handleSave = () => {
    if (!activeSkill) {
      return;
    }

    updateSkill(activeSkill.id, (skill) => ({
      ...skill,
      dirty: false,
      updatedAt: formatNow(),
      updatedBy: CURRENT_SKILL_EDITOR,
    }));

    toast.success(`已保存技能：${activeSkill.name}`);
  };

  const handlePublish = () => {
    if (!activeSkill) {
      return;
    }

    openReleaseDialog(activeSkill.id);
  };

  const buildMarketplaceSkillTemplate = useCallback(
    (skillToPublish: MySkill, currentMarketplace: SkillTemplate[]) => {
      const publishedId = skillToPublish.publishedTemplateId ?? `${skillToPublish.id}-published`;
      const existingTemplate = currentMarketplace.find((item) => item.id === publishedId);

      const publishedTemplate: SkillTemplate = {
        id: publishedId,
        name: skillToPublish.name,
        author: existingTemplate?.author ?? "我的技能",
        publishedAt: formatNow(),
        publishedBy: CURRENT_SKILL_EDITOR,
        version: skillToPublish.version,
        releaseNotes: skillToPublish.releaseNotes,
        description: skillToPublish.description,
        usageInstructions: skillToPublish.usageInstructions,
        category: skillToPublish.category,
        sourceType: existingTemplate?.sourceType ?? "org",
        audienceCategory: mapEditorCategoryToAudienceCategory(skillToPublish.category),
        isFavorite: existingTemplate?.isFavorite ?? false,
        tags: skillToPublish.tags,
        declaredDependencies: skillToPublish.declaredDependencies,
        downloads: existingTemplate?.downloads ?? 0,
        favoriteCount: existingTemplate?.favoriteCount ?? 0,
        references: existingTemplate?.references ?? 0,
        referencedAgents: existingTemplate?.referencedAgents ?? [],
        boundToCEC: false,
        files: cloneFiles(skillToPublish.files, `published-${publishedId}`),
      };

      return {
        publishedId,
        publishedTemplate,
      };
    },
    []
  );

  const approveReviewingSkill = useCallback((skillId: string, expectedVersion: string) => {
    let approvedSkill: MySkill | null = null;

    setMySkills((current) => {
      const target = current.find((item) => item.id === skillId);
      if (!target || target.status !== "reviewing" || target.version !== expectedVersion) {
        return current;
      }

      approvedSkill = {
        ...target,
        status: "published",
        updatedAt: formatNow(),
        updatedBy: CURRENT_SKILL_EDITOR,
        dirty: false,
        hasPublishedHistory: true,
        publishedVersion: target.version,
        publishedTemplateId: target.publishedTemplateId ?? `${target.id}-published`,
      };

      return [approvedSkill, ...current.filter((item) => item.id !== skillId)];
    });

    if (!approvedSkill) {
      return;
    }

    setMarketplaceSkills((current) => {
      const { publishedId, publishedTemplate } = buildMarketplaceSkillTemplate(
        approvedSkill,
        current
      );
      const exists = current.some((item) => item.id === publishedId);

      if (exists) {
        return current.map((item) => (item.id === publishedId ? publishedTemplate : item));
      }

      return [publishedTemplate, ...current];
    });

    toast.success(
      `审核通过，已上架：${approvedSkill.name} ${formatSkillVersion(approvedSkill.version)}`
    );
  }, [buildMarketplaceSkillTemplate]);

  useEffect(() => {
    const activeReviewKeys = new Set<string>();

    mySkills.forEach((skill) => {
      if (skill.status !== "reviewing") {
        return;
      }

      const reviewKey = `${skill.id}:${skill.version ?? "1.0"}`;
      activeReviewKeys.add(reviewKey);

      if (reviewApprovalTimersRef.current[reviewKey]) {
        return;
      }

      reviewApprovalTimersRef.current[reviewKey] = window.setTimeout(() => {
        approveReviewingSkill(skill.id, skill.version ?? "1.0");
        delete reviewApprovalTimersRef.current[reviewKey];
      }, 5000);
    });

    Object.entries(reviewApprovalTimersRef.current).forEach(([reviewKey, timerId]) => {
      if (activeReviewKeys.has(reviewKey)) {
        return;
      }

      window.clearTimeout(timerId);
      delete reviewApprovalTimersRef.current[reviewKey];
    });
  }, [approveReviewingSkill, mySkills]);

  const openReleaseDialog = (skillId: string) => {
    const skill = mySkills.find((item) => item.id === skillId);
    if (!skill) {
      return;
    }

    const nextMode = getSkillReleaseActionMeta(skill).mode;
    setUpdateTargetSkillId(skillId);
    setReleaseMode(nextMode);
    setUpdateVersionInput(
      nextMode === "publish"
        ? isValidVersion(skill.version ?? "") && compareVersions(skill.version ?? "1.0", "1.0") >= 0
          ? (skill.version ?? "1.0")
          : "1.0"
        : suggestNextVersion(skill.version)
    );
    setReleaseImportMode("local");
    setReleaseImportUrlSource("github");
    setReleaseImportUrlValue("");
    setReleaseImportFile(null);
    setReleaseImportValidation({
      status: "idle",
      errors: [],
      fileName: "",
    });
    setReleaseRemoteImportLoading(false);
    setReleaseDisplayNameInput(skill.displayName || skill.name);
    setReleaseDisplayDescriptionInput(skill.description);
    setReleaseNotesInput(skill.releaseNotes ?? "");
    setReleaseScope(skill.publishScope ?? "org");
    setReleaseCategory(skill.category);
    setUpdateDialogOpen(true);
  };

  const openReleaseDialogFromDetail = (skillId: string) => {
    setSelectedSkillId(skillId);
    setFocusedSkillId(skillId);
    setSelectedMySkillDetailId(skillId);
    openReleaseDialog(skillId);
  };

  const handleSubmitRelease = async () => {
    const skill = updateTargetSkill;
    if (!skill) {
      toast.error("未找到需要更新的技能");
      return;
    }

    if (!canSubmitRelease) {
      return;
    }

    const nextVersion = isPublishRelease ? "1.0" : updateVersionInput.trim();
    const nextDisplayName = releaseDisplayNameInput.trim() || skill.displayName || skill.name;
    const nextDisplayDescription = releaseDisplayDescriptionInput.trim() || skill.description;
    const nextReleaseNotes = isPublishRelease ? "" : releaseNotesInput.trim();

    let importedPayload:
      | {
          tags: string[];
          declaredDependencies: SkillDependency[];
          files: Array<Pick<SkillFile, "path" | "content">>;
        }
      | null = null;

    if (!isPublishRelease) {
      if (releaseImportMode === "local") {
        if (
          releaseImportValidation.status !== "valid" ||
          !releaseImportValidation.manifest ||
          !releaseImportValidation.files
        ) {
          return;
        }

        importedPayload = {
          tags: releaseImportValidation.tags ?? skill.tags,
          declaredDependencies: releaseImportValidation.declaredDependencies ?? skill.declaredDependencies,
          files: releaseImportValidation.files,
        };
      } else {
        if (!normalizedReleaseImportUrl || releaseImportUrlError) {
          return;
        }

        let parsedUrl: URL;
        try {
          parsedUrl = new URL(normalizedReleaseImportUrl);
        } catch {
          toast.error(
            releaseImportUrlSource === "github"
              ? "请输入合法的 GitHub 仓库地址"
              : `请输入合法的 ${getImportUrlSourceLabel(releaseImportUrlSource)} 技能链接`
          );
          return;
        }

        setReleaseRemoteImportLoading(true);

        try {
          await new Promise((resolve) => window.setTimeout(resolve, 650));

          const inaccessibleHint = /private|not[-_]?found|404/i.test(parsedUrl.toString());
          if (inaccessibleHint) {
            toast.error(
              releaseImportUrlSource === "github"
                ? "无法访问该仓库，请确保地址正确且状态为公开"
                : `无法访问该技能，请确保链接正确且可公开访问`
            );
            return;
          }

          const remotePayload = buildImportedSkillPayloadFromUrl(
            normalizedReleaseImportUrl,
            releaseImportUrlSource,
            skill.name
          );

          importedPayload = {
            tags: remotePayload.tags,
            declaredDependencies: remotePayload.declaredDependencies,
            files: remotePayload.files,
          };
        } finally {
          setReleaseRemoteImportLoading(false);
        }
      }
    }

    setMySkills((current) => {
      const target = current.find((item) => item.id === skill.id);
      if (!target) {
        return current;
      }

      const nextFiles = importedPayload
        ? importedPayload.files.map((file, index) =>
            createFile(file.path || `file-${index + 1}.md`, file.content, `release-${target.id}`)
          )
        : target.files;
      const nextActiveFileId = nextFiles[0]?.id ?? target.activeFileId;

      const reviewingSkill = {
        ...target,
        status: "reviewing" as const,
        name: nextDisplayName,
        version: nextVersion,
        category: releaseCategory,
        description: nextDisplayDescription,
        tags: importedPayload?.tags ?? target.tags,
        declaredDependencies: importedPayload?.declaredDependencies ?? target.declaredDependencies,
        files: nextFiles,
        activeFileId: nextActiveFileId,
        openFileIds: nextActiveFileId ? [nextActiveFileId] : [],
        updatedAt: formatNow(),
        updatedBy: CURRENT_SKILL_EDITOR,
        publishScope: releaseScope,
        releaseNotes: nextReleaseNotes,
        dirty: false,
        hasPublishedHistory: hasPublishedHistory(target),
      };

      return [reviewingSkill, ...current.filter((item) => item.id !== skill.id)];
    });

    setUpdateDialogOpen(false);
    resetReleaseDraft();

    if (releaseMode === "publish") {
      toast.success(`已提交发布审核：${nextDisplayName} ${formatSkillVersion(nextVersion)}`);
      return;
    }

    toast.success(
      hasPublishedHistory(skill) && skill.status !== "published"
        ? `已提交更新发布审核：${nextDisplayName} ${formatSkillVersion(nextVersion)}`
        : `已提交更新审核：${nextDisplayName} ${formatSkillVersion(nextVersion)}`
    );
  };

  const handleAddFile = () => {
    if (!activeSkill) {
      return;
    }

    const nextIndex = activeSkill.files.length + 1;
    const nextFile = createFile(
      `draft-${nextIndex}.md`,
      `# draft-${nextIndex}

在这里补充新的模板说明或脚本设计。
`,
      `draft-${activeSkill.id}`
    );

    updateSkill(activeSkill.id, (skill) => ({
      ...skill,
      dirty: true,
      files: [...skill.files, nextFile],
      activeFileId: nextFile.id,
      openFileIds: [...skill.openFileIds, nextFile.id],
    }));

    toast.success(`已新增文件：${nextFile.path}`);
  };

  const handleDownloadTemplate = async (template: SkillTemplate) => {
    try {
      await exportSkillArchive(`${template.name}.zip`, {
        name: template.name,
        description: template.description,
        category: template.category,
        tags: template.tags,
        declaredDependencies: template.declaredDependencies ?? [],
        files: template.files,
      });

      setMarketplaceSkills((current) => current.map((skill) => skill.id === template.id ? { ...skill, downloads: skill.downloads + 1 } : skill));
      toast.success(`已下载技能：${template.name}`);
    } catch {
      toast.error("导出失败，请稍后重试");
    }
  };

  const handleAddTemplateToMine = (template: SkillTemplate) => {
    const isAlreadyAdded = (skill: MySkill) =>
      skill.publishedTemplateId === template.id || skill.id === `market-${template.id}`;

    if (mySkills.some(isAlreadyAdded)) {
      return;
    }

    if (capabilityWorkspace && findSkillCredentialNeed(template.name, template.id) && pendingCredentialSkill?.id !== template.id) {
      setPendingCredentialSkill(template);
      return;
    }

    const addedSkill = createMySkill({
      id: `market-${template.id}`,
      name: template.name,
      displayName: template.name,
      description: template.description,
      usageInstructions: template.usageInstructions,
      category: template.category,
      tags: template.tags,
      declaredDependencies: template.declaredDependencies,
      source: "template",
      status: "draft",
      version: template.version,
      files: template.files,
    });

    setMySkills((current) =>
      current.some(isAlreadyAdded) ? current : [addedSkill, ...current]
    );
    toast.success(`已添加「${template.name}」到我的技能`);
    setPendingCredentialSkill(null);
  };

  const isTemplateAdded = (template: SkillTemplate) =>
    mySkills.some((skill) => skill.publishedTemplateId === template.id || skill.id === `market-${template.id}`);

  const handleToggleFavorite = (templateId: string) => {
    let nextFavorite = false;

    setMarketplaceSkills((current) =>
      current.map((skill) => {
        if (skill.id !== templateId) {
          return skill;
        }

        nextFavorite = !skill.isFavorite;

        return {
          ...skill,
          isFavorite: nextFavorite,
          favoriteCount: Math.max(0, (skill.favoriteCount ?? 0) + (nextFavorite ? 1 : -1)),
        };
      })
    );

    toast.success(nextFavorite ? "已加入收藏" : "已取消收藏");
  };

  const handleExportMySkill = async (skillId: string) => {
    const skill = mySkills.find((item) => item.id === skillId);
    if (!skill) {
      return;
    }

    try {
      await exportSkillArchive(`${skill.name}.zip`, {
        name: skill.name,
        description: skill.description,
        category: skill.category,
        tags: skill.tags,
        declaredDependencies: skill.declaredDependencies,
        files: skill.files,
      });

      toast.success(`已导出技能：${skill.name}`);
    } catch {
      toast.error("导出失败，请稍后重试");
    }
  };

  const handleDeleteMySkill = (skillId: string) => {
    const skill = mySkills.find((item) => item.id === skillId);
    if (!skill) {
      return;
    }

    setDeleteTargetSkillId(skillId);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDeleteMySkill = () => {
    const skill = deleteTargetSkill;
    if (!skill) {
      return;
    }

    setMySkills((current) => {
      const nextSkills = current.filter((item) => item.id !== skill.id);
      const fallbackSkillId = nextSkills[0]?.id ?? "";

      setSelectedSkillId((currentSelected) => {
        if (currentSelected === ALL_SKILLS_VALUE) {
          return nextSkills.length > 0 ? ALL_SKILLS_VALUE : "";
        }

        return currentSelected === skill.id ? fallbackSkillId : currentSelected;
      });

      setFocusedSkillId((currentFocused) =>
        currentFocused === skill.id ? fallbackSkillId : currentFocused
      );

      return nextSkills;
    });

    setDeleteDialogOpen(false);
    setDeleteTargetSkillId("");
    setSelectedMySkillDetailId((current) => (current === skill.id ? "" : current));
    toast.success(`已删除技能：${skill.name}`);
  };

  const handleOfflineMySkill = (skillId: string) => {
    const skill = mySkills.find((item) => item.id === skillId);
    if (!skill) {
      return;
    }

    if (skill.status !== "published") {
      toast.info("仅已上架的技能 支持下架");
      return;
    }

    const confirmed = window.confirm(`确认下架技能「${skill.name}」吗？下架后将不再对外展示。`);
    if (!confirmed) {
      return;
    }

    setMySkills((current) =>
      current.map((item) =>
        item.id === skillId
          ? {
              ...item,
              status: "draft",
              updatedAt: formatNow(),
              updatedBy: CURRENT_SKILL_EDITOR,
            }
          : item
      )
    );

    if (skill.publishedTemplateId) {
      setMarketplaceSkills((current) =>
        current.filter(
          (item) => !(item.id === skill.publishedTemplateId && item.sourceType === "org")
        )
      );
    }

    toast.success(`已下架技能：${skill.name}，当前已转为未发布`);
  };

  const openMarketplaceDetail = (skillId: string) => {
    setSelectedMarketplaceDetailId(skillId);
  };

  const closeMarketplaceDetail = () => {
    setSelectedMarketplaceDetailId("");
  };

  const openMySkillDetail = (skillId: string) => {
    setSelectedMySkillDetailId(skillId);
    setSkillHubV2Screen({ kind: "detail", skillId, tab: "overview" });
  };

  const closeMySkillDetail = () => {
    setSelectedMySkillDetailId("");
    setSkillHubV2Screen(null);
  };

  const openSkillHubV2Create = () => {
    setSelectedMySkillDetailId("");
    setSkillHubV2Screen({ kind: "workspace", mode: "create" });
  };

  const openSkillHubV2WorkOrder = (workOrderId: string) => {
    const workOrder = INITIAL_WORK_ORDERS.find((item) => item.id === workOrderId);
    setSelectedMySkillDetailId("");
    setSkillHubV2Screen({
      kind: "workspace",
      mode: workOrder?.type ?? "optimize",
      workOrderId,
      skillId: workOrder?.skillId,
    });
  };

  const resetImportDraft = () => {
    setImportMode("local");
    setImportUrlSource("github");
    setImportUrlValue("");
    setUrlImportValidation({
      status: "idle",
      errors: [],
      fileName: "",
    });
    setUrlImportDisplayName("");
    setUrlImportDisplayDescription("");
    setUrlImportUsageInstructions("");
    setLocalImportFile(null);
    setLocalImportValidation({
      status: "idle",
      errors: [],
      fileName: "",
    });
    setLocalImportDisplayName("");
    setLocalImportDisplayDescription("");
    setLocalImportUsageInstructions("");
    setImportDependencyEnabled(false);
    setSelectedDependencyIds([]);
    setDependencySearch("");
    setDependencyPopoverOpen(false);
    setRemoteImportLoading(false);
    setImportPublishScope("public");
    setImportSkillTypes([]);
    setImportReleaseNotes("");
    setImportUpdateTargetId("");
  };

  const openImportDialog = () => {
    resetImportDraft();
    setImportDialogOpen(true);
  };

  const openCreateModal = () => {
    resetImportDraft();
    setCreateModalOpen(true);
  };

  const handleConfirmCreateModal = () => {
    if (
      localImportValidation.status !== "valid" ||
      !localImportValidation.manifest ||
      !localImportValidation.files
    ) {
      return;
    }

    const nextDisplayName =
      localImportDisplayName.trim() || localImportValidation.manifest.name;
    const nextDisplayDescription =
      localImportDisplayDescription.trim() || localImportValidation.manifest.description;
    const nextFiles = localImportValidation.files.map((file, index) =>
      createFile(file.path || `file-${index + 1}.md`, file.content, "create-zip")
    );

    const createdSkill = createMySkill({
      id: `${slugify(localImportValidation.manifest.name)}-${Date.now()}`,
      name: nextDisplayName,
      displayName: nextDisplayName,
      description: nextDisplayDescription,
      usageInstructions: localImportUsageInstructions.trim(),
      originalName: localImportValidation.manifest.name,
      originalDescription: localImportValidation.manifest.description,
      category: localImportValidation.category ?? "通用",
      tags: localImportValidation.tags ?? ["压缩包导入"],
      declaredDependencies: localImportValidation.declaredDependencies ?? [],
      source: "imported",
      status: "draft",
      version: "1.0",
      files: nextFiles,
    });

    setMySkills((current) => [createdSkill, ...current]);
    setMySkillPage(1);
    setCreateModalOpen(false);
    resetImportDraft();
    toast.success(`已创建技能：${createdSkill.name}`);
  };

  const openImportUpdate = (skillId: string) => {
    resetImportDraft();
    setImportUpdateTargetId(skillId);
    setImportDialogOpen(true);
  };

  const resetUrlImportParsedState = () => {
    setUrlImportValidation({
      status: "idle",
      errors: [],
      fileName: "",
    });
    setUrlImportDisplayName("");
    setUrlImportDisplayDescription("");
    setUrlImportUsageInstructions("");
  };

  const resetReleaseDraft = () => {
    setUpdateTargetSkillId("");
    setUpdateVersionInput("");
    setReleaseImportMode("local");
    setReleaseImportUrlSource("github");
    setReleaseImportUrlValue("");
    setReleaseImportFile(null);
    setReleaseImportValidation({
      status: "idle",
      errors: [],
      fileName: "",
    });
    setReleaseRemoteImportLoading(false);
    setReleaseDisplayNameInput("");
    setReleaseDisplayDescriptionInput("");
    setReleaseNotesInput("");
    setReleaseScope("org");
    setReleaseCategory("通用");
    setReleaseMode("publish");
  };

  const finalizeImportedSkill = (importedSkill: MySkill, successMessage: string) => {
    setMySkills((current) => [importedSkill, ...current]);
    setMySkillStatusFilters([]);
    setDraftMySkillStatusFilters([]);
    setMySkillSearch("");
    setSelectedSkillId(importedSkill.id);
    setFocusedSkillId(importedSkill.id);
    setActiveTab("mine");
    setImportDialogOpen(false);
    resetImportDraft();
    toast.success(successMessage);
  };

  const buildImportedSkillPayloadFromUrl = (
    urlValue: string,
    source: SkillImportUrlSource,
    nameOverride?: string
  ) => {
    const parsedUrl = new URL(urlValue);
    const sourceLabel = getImportUrlSourceLabel(source);
    const displayName = nameOverride ?? extractSkillNameFromUrl(parsedUrl, source);
    const filePrefix = `import-url-${slugify(displayName)}`;

    return {
      name: displayName,
      description: `从${sourceLabel}链接导入的 技能草稿，可继续补充说明、模板和脚本内容。`,
      category: "通用",
      tags: [sourceLabel, "URL导入"],
      declaredDependencies: [] as SkillDependency[],
      files: [
        {
          path: "SKILL.md",
          content: `---
name: "${displayName}"
description: "Imported from ${sourceLabel}"
source_url: "${parsedUrl.toString()}"
---

# ${displayName}

## 来源
- 类型：${sourceLabel}
- 链接：${parsedUrl.toString()}

## 后续补充
- 在这里完善技能描述
- 补充触发条件与输入输出要求
- 增加模板、脚本或参考资料
`,
        },
        {
          path: "SOURCE.md",
          content: `# 来源信息

- 来源类型：${sourceLabel}
- 导入链接：${parsedUrl.toString()}
- 导入时间：${formatNow()}

请在导入后校验目录结构、说明文档和脚本内容是否完整。
`,
        },
      ],
      filePrefix,
    };
  };

  const validateUrlImport = async (
    urlValue: string,
    source: SkillImportUrlSource
  ): Promise<LocalImportValidationResult> => {
    const sourceLabel = getImportUrlSourceLabel(source);
    const urlError = getSkillImportUrlError(urlValue.trim(), source);

    if (urlError) {
      return buildImportValidationError(
        source === "github" ? "请输入合法的 GitHub 仓库地址" : `请输入合法的 ${sourceLabel} 技能链接`
      );
    }

    const parsedUrl = new URL(urlValue.trim());
    await new Promise((resolve) => window.setTimeout(resolve, 650));

    const inaccessibleHint = /private|not[-_]?found|404/i.test(parsedUrl.toString());
    if (inaccessibleHint) {
      return buildImportValidationError(
        source === "github"
          ? "无法访问该仓库，请确保地址正确且状态为公开"
          : "无法访问该技能，请确保链接正确且可公开访问"
      );
    }

    const remotePayload = buildImportedSkillPayloadFromUrl(urlValue.trim(), source);
    const rootSkillFile = remotePayload.files.find((file) => file.path === "SKILL.md");
    if (!rootSkillFile) {
      return buildImportValidationError("导入失败：压缩包根目录下未检测到 SKILL.md 文件");
    }

    if (!rootSkillFile.content.trim()) {
      return buildImportValidationError("导入失败：SKILL.md 内容为空或无法正常读取");
    }

    const frontmatter = parseSkillFrontmatter(rootSkillFile.content);
    if ("error" in frontmatter) {
      return buildImportValidationError(frontmatter.error);
    }

    return {
      status: "valid",
      errors: [],
      fileName: parsedUrl.toString(),
      manifest: {
        name: frontmatter.name,
        description: frontmatter.description,
      },
      displayName: "",
      displayDescription: "",
      usageInstructions: "",
      category: remotePayload.category,
      tags: remotePayload.tags,
      declaredDependencies: remotePayload.declaredDependencies,
      files: remotePayload.files,
    };
  };

  const handleLocalImportFileSelection = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);
    if (selectedFiles.length === 0) {
      return;
    }

    try {
      await processLocalImportFile(selectedFiles[0]);
    } finally {
      event.target.value = "";
    }
  };

  const processLocalImportFile = async (importFile: File) => {
    setLocalImportFile(importFile);
    setLocalImportValidation({
      status: "validating",
      errors: [],
      fileName: importFile.name,
    });

    const validationResult = await validateLocalImportArchive(importFile);
    setLocalImportValidation(validationResult);
    if (validationResult.status === "valid") {
      setLocalImportDisplayName(
        validationResult.displayName || validationResult.manifest?.name || ""
      );
      setLocalImportDisplayDescription(
        validationResult.displayDescription || validationResult.manifest?.description || ""
      );
      setLocalImportUsageInstructions(validationResult.usageInstructions || "");
    }
  };

  const handleReleaseImportFileSelection = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);
    if (selectedFiles.length === 0) {
      return;
    }

    const importFile = selectedFiles[0];
    setReleaseImportFile(importFile);
    setReleaseImportValidation({
      status: "validating",
      errors: [],
      fileName: importFile.name,
    });

    try {
      const validationResult = await validateLocalImportArchive(importFile);
      setReleaseImportValidation(validationResult);
    } finally {
      event.target.value = "";
    }
  };

  const handleConfirmLocalImport = () => {
    if (
      localImportValidation.status !== "valid" ||
      !localImportValidation.manifest ||
      !localImportValidation.files ||
      !canSubmitSkillImport
    ) {
      return;
    }

    const nextDisplayName = localImportDisplayName.trim();
    const nextDisplayDescription =
      localImportDisplayDescription.trim() || localImportValidation.manifest.description;
    const nextFiles = localImportValidation.files.map((file, index) =>
      createFile(file.path || `file-${index + 1}.md`, file.content, "import-zip")
    );
    const nextDependencies = [
      ...(localImportValidation.declaredDependencies ?? []),
      ...selectedDeclaredDependencies.filter(
        (dependency) =>
          !(localImportValidation.declaredDependencies ?? []).some(
            (existing) => existing.id === dependency.id
          )
      ),
    ];

    const updateTarget = mySkills.find((skill) => skill.id === importUpdateTargetId);
    if (updateTarget) {
      const nextVersion = suggestNextVersion(updateTarget.version);
      const nextActiveFileId = nextFiles[0]?.id ?? "";
      setMySkills((current) =>
        current.map((skill) =>
          skill.id === updateTarget.id
            ? {
                ...skill,
                name: nextDisplayName,
                displayName: nextDisplayName,
                description: nextDisplayDescription,
                usageInstructions: localImportUsageInstructions.trim(),
                originalName: localImportValidation.manifest?.name,
                originalDescription: localImportValidation.manifest?.description,
                category: importSkillTypes[0] ?? localImportValidation.category ?? skill.category,
                tags:
                  importSkillTypes.length > 0
                    ? importSkillTypes
                    : (localImportValidation.tags ?? skill.tags),
                declaredDependencies: nextDependencies,
                version: nextVersion,
                publishedVersion:
                  skill.publishedVersion ??
                  (skill.status === "published" ? skill.version : skill.publishedVersion),
                publishScope: importPublishScope,
                releaseNotes: importReleaseNotes.trim(),
                files: nextFiles,
                activeFileId: nextActiveFileId,
                openFileIds: nextActiveFileId ? [nextActiveFileId] : [],
                updatedAt: formatNow(),
                updatedBy: CURRENT_SKILL_EDITOR,
                dirty: false,
              }
            : skill
        )
      );
      setImportDialogOpen(false);
      resetImportDraft();
      toast.success(`更新包已导入，生成 v${nextVersion} 草稿`);
      return;
    }

    const importedSkill = createMySkill({
      id: `${slugify(localImportValidation.manifest.name)}-${Date.now()}`,
      name: nextDisplayName,
      displayName: nextDisplayName,
      description: nextDisplayDescription,
      usageInstructions: localImportUsageInstructions.trim(),
      originalName: localImportValidation.manifest.name,
      originalDescription: localImportValidation.manifest.description,
      category: importSkillTypes[0] ?? localImportValidation.category ?? "通用",
      tags: importSkillTypes.length > 0 ? importSkillTypes : (localImportValidation.tags ?? ["压缩包导入"]),
      declaredDependencies: nextDependencies,
      source: "imported",
      version: "1.0",
      publishScope: importPublishScope,
      releaseNotes: importReleaseNotes.trim(),
      files: nextFiles,
    });

    finalizeImportedSkill(importedSkill, `已导入技能：${importedSkill.name}`);
  };

  const handleParseImportFromUrl = async () => {
    if (!normalizedImportUrl) {
      return;
    }

    setRemoteImportLoading(true);
    setUrlImportValidation({
      status: "validating",
      errors: [],
      fileName: normalizedImportUrl,
    });

    try {
      const validationResult = await validateUrlImport(normalizedImportUrl, importUrlSource);
      setUrlImportValidation(validationResult);
      if (validationResult.status === "valid") {
        setUrlImportDisplayName(validationResult.displayName ?? "");
        setUrlImportDisplayDescription(validationResult.displayDescription ?? "");
        setUrlImportUsageInstructions(validationResult.usageInstructions ?? "");
      } else {
        setUrlImportDisplayName("");
        setUrlImportDisplayDescription("");
        setUrlImportUsageInstructions("");
      }
    } finally {
      setRemoteImportLoading(false);
    }
  };

  const handleConfirmImportFromUrl = () => {
    if (urlImportValidation.status !== "valid" || !urlImportValidation.manifest || !urlImportValidation.files) {
      return;
    }

    const nextDisplayName = urlImportDisplayName.trim() || urlImportValidation.manifest.name;
    const nextDisplayDescription =
      urlImportDisplayDescription.trim() || urlImportValidation.manifest.description;
    const name = uniqueName(
      nextDisplayName,
      mySkills.map((skill) => skill.name)
    );

    const importedSkill = createMySkill({
      id: `${slugify(urlImportValidation.manifest.name)}-${Date.now()}`,
      name,
      description: nextDisplayDescription,
      usageInstructions: urlImportUsageInstructions.trim(),
      originalName: urlImportValidation.manifest.name,
      originalDescription: urlImportValidation.manifest.description,
      category: urlImportValidation.category ?? "通用",
      tags: urlImportValidation.tags ?? [getImportUrlSourceLabel(importUrlSource), "URL导入"],
      declaredDependencies: urlImportValidation.declaredDependencies ?? [],
      source: "imported",
      files: urlImportValidation.files.map((file, index) =>
        createFile(file.path || `file-${index + 1}.md`, file.content, "import-url")
      ),
    });

    finalizeImportedSkill(
      importedSkill,
      `已从 ${getImportUrlSourceLabel(importUrlSource)} 导入技能：${importedSkill.name}`
    );
  };

  const toggleDependencySelection = (dependencyId: string) => {
    setSelectedDependencyIds((current) =>
      current.includes(dependencyId)
        ? current.filter((item) => item !== dependencyId)
        : [...current, dependencyId]
    );
  };

  const toggleImportSkillType = (value: string) => {
    setImportSkillTypes((current) => {
      if (current.includes(value)) {
        return current.filter((item) => item !== value);
      }
      if (current.length >= 2) {
        return current;
      }
      return [...current, value];
    });
  };

  const toggleFolder = (path: string) => {
    setExpandedFolders((current) => ({
      ...current,
      [path]: !(current[path] ?? true),
    }));
  };

  const renderTree = (nodes: FileTreeNode[], depth = 0) =>
    nodes.map((node) => {
      if (node.type === "folder") {
        const isExpanded = expandedFolders[node.path] ?? true;

        return (
          <div key={node.path}>
            <button
              type="button"
              onClick={() => toggleFolder(node.path)}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-slate-700 transition-colors hover:bg-slate-100"
              style={{ paddingLeft: `${depth * 16 + 8}px` }}
            >
              {isExpanded ? (
                <ChevronDown className="h-4 w-4 text-slate-400" />
              ) : (
                <ChevronRight className="h-4 w-4 text-slate-400" />
              )}
              {isExpanded ? (
                <FolderOpen className="h-4 w-4 text-sky-600" />
              ) : (
                <Folder className="h-4 w-4 text-slate-500" />
              )}
              <span className="truncate">{node.name}</span>
            </button>
            {isExpanded ? <div>{renderTree(node.children, depth + 1)}</div> : null}
          </div>
        );
      }

      const Icon = fileIcon(node.name);
      const isActive = activeSkill?.activeFileId === node.fileId;

      return (
        <button
          key={node.path}
          type="button"
          onClick={() => node.fileId && node.skillId && selectFile(node.fileId, node.skillId)}
          className={cn(
            "flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm transition-colors",
            isActive
              ? "bg-slate-100 text-slate-950"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          )}
          style={{ paddingLeft: `${depth * 16 + 24}px` }}
        >
          <Icon className="h-4 w-4 text-slate-500" />
          <span className="truncate">{node.name}</span>
        </button>
      );
    });

  const activeFileLineCount = activeFile ? activeFile.content.split("\n").length : 0;
  const activeFileCharCount = activeFile?.content.length ?? 0;
  const totalMySkillFileCount = useMemo(
    () => mySkills.reduce((total, skill) => total + skill.files.length, 0),
    [mySkills]
  );

  const renderMarketplaceDetailPage = (skill: SkillTemplate, showBackButton = true) => {
    const audienceMeta = AUDIENCE_VISUAL_META[skill.audienceCategory];
    const SkillIcon = getMarketplaceSkillIcon(skill);
    const dependencyCount = skill.declaredDependencies?.length ?? 0;
    const shouldShowScenarioBlock = Boolean(
      skill.scene?.trim() || skill.inputExample?.trim() || skill.outputExample?.trim()
    );
    const skillMdContent = skill.files.find((file) => file.path.replace(/^\.\//, "") === "SKILL.md")?.content;
    const alreadyAdded = isTemplateAdded(skill);

    return (
      <section className={cn("relative min-h-[calc(100vh-56px)] bg-white", !isHubModule && "-m-6")}>
        <div className="flex h-[56px] items-center justify-between border-b border-[#ebeef5] px-6">
          {showBackButton ? (
            <button
              type="button"
              onClick={closeMarketplaceDetail}
              className="inline-flex items-center gap-2 text-[16px] font-semibold text-[#0f131f] transition-colors hover:text-[#184ff2]"
            >
              <span className="inline-flex size-7 items-center justify-center rounded-[4px] border border-[#dfe2eb] bg-white text-[#292f42]">
                <ChevronLeft className="size-4" />
              </span>
              <span>{isHubModule && !capabilityWorkspace ? "返回" : "技能广场"}</span>
            </button>
          ) : (
            <div />
          )}
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-8 rounded-[4px] border-[#c3c7d4] bg-white px-3 text-[14px] font-normal text-[#292f42] shadow-none hover:bg-[#f5f7fc]"
              onClick={() => handleToggleFavorite(skill.id)}
            >
              <Star
                className={cn(
                  "mr-1.5 size-4",
                  skill.isFavorite ? "fill-[#ffb400] text-[#ffb400]" : "text-[#646c85]"
                )}
              />
              {skill.isFavorite ? "已收藏" : "收藏"}
            </Button>
            <Button
              type="button"
              className="h-8 rounded-[4px] bg-[#184ff2] px-4 text-[14px] font-normal text-white shadow-none hover:bg-[#1340cc]"
              onClick={() => {
                void handleDownloadTemplate(skill);
              }}
            >
              <Download className="mr-1.5 size-4" />
              下载
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={alreadyAdded}
              className={cn(
                "h-8 rounded-[4px] px-3 text-[14px] font-normal shadow-none",
                alreadyAdded
                  ? "border-[#c7ebd9] bg-[#eefaf3] text-[#009a29]"
                  : "border-[#c3c7d4] bg-white text-[#292f42] hover:bg-[#f5f7fc]"
              )}
              onClick={() => handleAddTemplateToMine(skill)}
            >
              {!alreadyAdded ? <Plus className="mr-1 size-4" /> : null}
              {alreadyAdded ? "已添加" : "添加到我的技能"}
            </Button>
          </div>
        </div>

        <div className="mx-auto max-w-[820px] space-y-6 px-6 py-8">
          <div className="flex items-start gap-5">
            <div className="flex size-16 shrink-0 items-center justify-center rounded-[12px] bg-[#00b8a9] text-white">
              <SkillIcon className="size-8" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-[24px] font-semibold leading-[32px] text-[#0f131f]">
                  {skill.name}
                </h1>
                <span className="rounded-[4px] bg-[#f2f3f5] px-2 py-0.5 text-[12px] text-[#4e5969]">
                  {skill.category || audienceMeta.label}
                </span>
              </div>
              <p className="mt-2.5 text-[14px] leading-[22px] text-[#4e5969]">
                {skill.detailDescription ?? skill.description}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-[12px] text-[#646c85]">
                <span>{getMarketplaceSourceText(skill)}</span>
                <span className="text-[#dfe2eb]">|</span>
                <span>更新于 {skill.publishedAt}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-[#ebeef5] rounded-[8px] border border-[#ebeef5] bg-white py-3.5">
            <div className="flex flex-col items-center gap-1 px-4 text-center">
              <BadgeCheck className="size-4 text-[#646c85]" />
              <span className="text-[13px] font-medium text-[#292f42]">
                {formatSkillVersion(skill.version)}
              </span>
            </div>
            <div className="flex flex-col items-center gap-1 px-4 text-center">
              <Download className="size-4 text-[#646c85]" />
              <span className="text-[13px] font-medium tabular-nums text-[#292f42]">
                {skill.downloads.toLocaleString()}次下载
              </span>
            </div>
            <div className="flex flex-col items-center gap-1 px-4 text-center">
              <Star className="size-4 text-[#646c85]" />
              <span className="text-[13px] font-medium tabular-nums text-[#292f42]">
                {(skill.favoriteCount ?? 0).toLocaleString()}人收藏
              </span>
            </div>
          </div>

          {dependencyCount ? (
            <div className="flex flex-wrap items-center gap-2 rounded-[8px] border border-[#ebeef5] bg-[#fafbfd] px-4 py-3">
              <span className="text-[12px] font-medium text-[#646c85]">依赖声明：</span>
              {skill.declaredDependencies?.map((dependency) => (
                <span
                  key={`${skill.id}-${dependency.id}`}
                  className="rounded-[4px] border border-[#dfe2eb] bg-white px-2.5 py-0.5 text-[12px] text-[#292f42]"
                >
                  {dependency.name}
                </span>
              ))}
            </div>
          ) : null}

          <div className="border-t border-[#ebeef5] pt-6 text-[14px] leading-[24px] text-[#292f42]">
            {skillMdContent && getSkillMarkdownBody(skillMdContent) ? (
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  h1: ({ children }) => (
                    <h2 className="mt-6 mb-3 text-[18px] font-semibold text-[#0f131f] first:mt-0">
                      {children}
                    </h2>
                  ),
                  h2: ({ children }) => (
                    <h3 className="mt-5 mb-2.5 text-[16px] font-semibold text-[#0f131f]">
                      {children}
                    </h3>
                  ),
                  h3: ({ children }) => (
                    <h4 className="mt-4 mb-2 text-[14px] font-semibold text-[#0f131f]">
                      {children}
                    </h4>
                  ),
                  p: ({ children }) => <p className="my-2.5 whitespace-pre-wrap text-[#292f42]">{children}</p>,
                  ul: ({ children }) => <ul className="my-2.5 list-disc space-y-1.5 pl-5 text-[#292f42]">{children}</ul>,
                  ol: ({ children }) => <ol className="my-2.5 list-decimal space-y-1.5 pl-5 text-[#292f42]">{children}</ol>,
                  li: ({ children }) => <li className="pl-1">{children}</li>,
                  code: ({ children }) => (
                    <code className="rounded bg-[#f5f7fc] px-1.5 py-0.5 font-mono text-[12px] text-[#184ff2]">
                      {children}
                    </code>
                  ),
                  blockquote: ({ children }) => (
                    <blockquote className="my-3 border-l-2 border-[#184ff2] pl-3 text-[#4e5969]">
                      {children}
                    </blockquote>
                  ),
                  hr: () => <hr className="my-4 border-[#ebeef5]" />,
                }}
              >
                {getSkillMarkdownBody(skillMdContent)}
              </ReactMarkdown>
            ) : (
              <p className="py-4 text-[#86909c]">该 Skill 暂未提供 SKILL.md 正文内容。</p>
            )}
          </div>

          {skill.usageInstructions?.trim() ? (
            <div className="rounded-[8px] border border-[#ebeef5] bg-[#fafbfd] p-4">
              <div className="text-[14px] font-semibold text-[#0f131f]">使用说明</div>
              <p className="mt-2 text-[13px] leading-[22px] text-[#4e5969]">
                {skill.usageInstructions.trim()}
              </p>
            </div>
          ) : null}

          {shouldShowScenarioBlock ? (
            <div className="grid gap-4 sm:grid-cols-3">
              {skill.scene?.trim() ? (
                <div className="rounded-[8px] border border-[#ebeef5] bg-[#fafbfd] p-4">
                  <div className="text-[12px] font-semibold text-[#646c85]">适用场景</div>
                  <div className="mt-1.5 text-[13px] text-[#0f131f]">{skill.scene}</div>
                </div>
              ) : null}
              {skill.inputExample?.trim() ? (
                <div className="rounded-[8px] border border-[#ebeef5] bg-[#fafbfd] p-4">
                  <div className="text-[12px] font-semibold text-[#646c85]">输入示例</div>
                  <div className="mt-1.5 text-[13px] leading-6 text-[#4e5969]">{skill.inputExample}</div>
                </div>
              ) : null}
              {skill.outputExample?.trim() ? (
                <div className="rounded-[8px] border border-[#ebeef5] bg-[#fafbfd] p-4">
                  <div className="text-[12px] font-semibold text-[#646c85]">输出示例</div>
                  <div className="mt-1.5 text-[13px] leading-6 text-[#4e5969]">{skill.outputExample}</div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>
    );
  };

  const renderMarketplaceDetailDialog = (skill: SkillTemplate) => {
    const SkillIcon = getMarketplaceSkillIcon(skill);
    const audienceMeta = AUDIENCE_VISUAL_META[skill.audienceCategory];
    const skillMdContent = skill.files.find((file) => file.path.replace(/^\.\//, "") === "SKILL.md")?.content;
    const alreadyAdded = isTemplateAdded(skill);

    return <SkillDetailDialogShell
      open
      onOpenChange={(open) => { if (!open) closeMarketplaceDetail(); }}
      name={skill.name}
      description={skill.detailDescription ?? skill.description}
      icon={<SkillIcon className="size-6" />}
      badge={<span className={cn("rounded px-2 py-0.5 text-xs font-medium", audienceMeta.badgeClass)}>{skill.category || audienceMeta.label}</span>}
      titleActions={<>
        <Button type="button" variant="outline" size="sm" onClick={() => handleToggleFavorite(skill.id)}><Star className={cn("mr-2 size-4", skill.isFavorite && "fill-amber-100 text-amber-600")} />{skill.isFavorite ? "已收藏" : "收藏"}</Button>
        <Button type="button" size="sm" disabled={alreadyAdded} onClick={() => handleAddTemplateToMine(skill)}>{alreadyAdded ? "已添加" : "添加到我的技能"}</Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button type="button" variant="outline" size="icon" className="size-9 shrink-0" aria-label="更多操作" title="更多操作"><Ellipsis className="size-4" /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="bottom" className="z-[110] w-40"><DropdownMenuItem onSelect={() => { void handleDownloadTemplate(skill); }}><Download className="size-4" />下载</DropdownMenuItem></DropdownMenuContent>
        </DropdownMenu>
      </>}
      byline={<><span className="font-medium text-slate-700">{getMarketplaceSourceText(skill)}</span><span className="mx-2 text-slate-300">|</span>更新于 {skill.publishedAt}</>}
      stats={[
        { label: formatSkillVersion(skill.version), icon: <BadgeCheck className="size-4" /> },
        { label: `${skill.downloads.toLocaleString()}次下载`, icon: <Download className="size-4" /> },
        { label: `${(skill.favoriteCount ?? 0).toLocaleString()}人收藏`, icon: <Star className="size-4" /> },
      ]}
      metadata={[]}
    >
      <div className="text-sm leading-6 text-slate-700">
        {skillMdContent && getSkillMarkdownBody(skillMdContent) ? <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
          h1: ({ children }) => <h4 className="mb-3 mt-1 text-lg font-semibold text-slate-900">{children}</h4>,
          h2: ({ children }) => <h5 className="mb-2 mt-4 text-base font-semibold text-slate-900">{children}</h5>,
          h3: ({ children }) => <h6 className="mb-2 mt-3 font-semibold text-slate-900">{children}</h6>,
          p: ({ children }) => <p className="my-2 whitespace-pre-wrap">{children}</p>,
          ul: ({ children }) => <ul className="my-2 list-disc space-y-1 pl-5">{children}</ul>,
          ol: ({ children }) => <ol className="my-2 list-decimal space-y-1 pl-5">{children}</ol>,
          li: ({ children }) => <li className="pl-1">{children}</li>,
          code: ({ children }) => <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[12px]">{children}</code>,
        }}>{getSkillMarkdownBody(skillMdContent)}</ReactMarkdown> : <p className="py-4 text-slate-400">该 Skill 暂未提供 SKILL.md 正文内容。</p>}
      </div>
    </SkillDetailDialogShell>;
  };

  const renderMySkillDetailPage = (skill: MySkill) => {
    const audienceCategory = mapEditorCategoryToAudienceCategory(skill.category);
    const audienceMeta = AUDIENCE_VISUAL_META[audienceCategory];
    const SkillIcon = getMarketplaceSkillIcon({ name: skill.name, audienceCategory });
    const statusMeta = getSkillStatusMeta(skill.status);
    const StatusIcon = statusMeta.icon;
    const releaseAction = getSkillReleaseActionMeta(skill);
    const linkedTemplate = selectedMySkillPublishedTemplate;
    const downloadsValue = linkedTemplate?.downloads ?? 0;
    const dependencyCount = skill.declaredDependencies.length;
    const shouldShowReleaseNotes =
      compareVersions(skill.version ?? "1.0", "1.0") > 0 && Boolean(skill.releaseNotes?.trim());
    return (
      <section className="relative overflow-hidden rounded-[28px] border border-slate-200/80 bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.94))] shadow-[0_30px_64px_-44px_rgba(15,23,42,0.28)]">
        <div aria-hidden className="absolute inset-0">
          <div className="skills-ambient-orb absolute left-[-3rem] top-0 h-28 w-28 rounded-full bg-indigo-200/18 blur-3xl" />
          <div className="skills-ambient-orb skills-ambient-orb-delay absolute right-[-2rem] top-10 h-32 w-32 rounded-full bg-emerald-200/16 blur-3xl" />
        </div>

        <div className="relative space-y-5 px-5 py-5 md:px-6">
          <Button
            variant="ghost"
            className="h-9 w-fit rounded-2xl px-3 text-slate-600 hover:bg-slate-100 hover:text-slate-950"
            onClick={closeMySkillDetail}
          >
            <ArrowLeft className="h-4 w-4" />
            返回 技能管理
          </Button>

          <div className="space-y-5">
            <div className="rounded-[26px] border border-white/90 bg-white/86 p-5 shadow-[0_24px_50px_-40px_rgba(15,23,42,0.22)]">
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[20px] border border-slate-200/80 bg-slate-50/95 text-slate-700">
                  <SkillIcon className="h-6 w-6" />
                </div>
                <div className="min-w-0 flex-1 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex w-fit max-w-full min-w-0 items-center gap-2">
                      <h1 className="skills-display min-w-0 max-w-full shrink break-words text-[2rem] leading-tight text-slate-950">
                        {skill.name}
                      </h1>
                      <Badge
                        variant="outline"
                        className={cn(
                          "inline-flex h-7 shrink-0 items-center rounded-full px-3 text-[12px] font-semibold",
                          audienceMeta.badgeClass
                        )}
                      >
                        {skill.category}
                      </Badge>
                    </div>
                    <span
                      className={cn(
                        SKILL_STATUS_ARCO_TAG_FRAME,
                        getSkillStatusArcoTagClass(skill.status)
                      )}
                    >
                      <StatusIcon className="h-3 w-3 shrink-0" />
                      {statusMeta.label}
                    </span>
                  </div>
                  <p className="max-w-4xl text-[15px] leading-7 text-slate-600">{skill.description}</p>
                  <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
                    <span className="font-medium text-slate-700">创建人 {skill.createdBy}</span>
                    <span className="text-slate-300">·</span>
                    <span>{getMySkillSourceText(skill)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-3 border-t border-slate-200/70 pt-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-slate-50/85 px-3 py-1.5 text-sm text-slate-600">
                    <span className="font-medium text-slate-900">{formatSkillVersion(skill.version)}</span>
                    <span>版本</span>
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-slate-50/85 px-3 py-1.5 text-sm text-slate-600">
                    <span className="font-medium text-slate-900">
                      {linkedTemplate ? downloadsValue.toLocaleString() : "--"}
                    </span>
                    <span>下载</span>
                  </div>
                  {dependencyCount ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-slate-500">依赖声明</span>
                      {skill.declaredDependencies.map((dependency) => (
                        <span
                          key={`${skill.id}-${dependency.id}`}
                          className="rounded-full border border-sky-200/80 bg-sky-50/80 px-2.5 py-1 text-xs font-medium text-sky-700"
                        >
                          {dependency.name}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    className="h-11 rounded-2xl border-slate-200/80 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-950"
                    onClick={() => handleExportMySkill(skill.id)}
                  >
                    导出 .zip
                  </Button>
                  <Button
                    variant="outline"
                    className="h-11 rounded-2xl border-slate-200/80 bg-white text-[#2773ff] hover:bg-[#f0f6fe] hover:text-[#2f5fbf] disabled:text-slate-300"
                    onClick={() => openReleaseDialogFromDetail(skill.id)}
                    disabled={releaseAction.disabled}
                  >
                    {releaseAction.label}
                  </Button>
                  <Button
                    variant="outline"
                    className="h-11 rounded-2xl border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                    onClick={() => handleOfflineMySkill(skill.id)}
                    disabled={skill.status !== "published"}
                  >
                    下架
                  </Button>
                  <Button
                    variant="outline"
                    className="h-11 rounded-2xl border-rose-200/80 bg-white text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    onClick={() => handleDeleteMySkill(skill.id)}
                  >
                    删除
                  </Button>
                </div>
              </div>
            </div>

            <div className="rounded-[26px] border border-slate-200/80 bg-white/92 p-5 shadow-[0_24px_50px_-40px_rgba(15,23,42,0.18)]">
              {shouldShowReleaseNotes ? (
                <div className="mb-5 rounded-[20px] border border-slate-200/80 bg-slate-50/80 px-4 py-4">
                  <div className="text-base font-semibold text-slate-950">更新说明</div>
                  <div className="mt-3 text-sm leading-7 text-slate-600">{skill.releaseNotes}</div>
                </div>
              ) : null}

              <div className="text-base font-semibold text-slate-950">使用说明</div>
              <div className="mt-4 rounded-[20px] border border-slate-200/80 bg-slate-50/80 px-4 py-4 text-sm leading-7 text-slate-600">
                {skill.usageInstructions?.trim() || "暂未填写使用说明"}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  };

  return (
    <div
      className={cn(
        "skills-page relative",
        embedded
          ? "space-y-0 bg-transparent pb-0"
          : Boolean(skillHubV2Screen) || importDialogOpen
            ? "pb-0"
            : "pb-4",
        !embedded &&
          (Boolean(skillHubV2Screen) || importDialogOpen
            ? "space-y-0"
            : isManagementModule
              ? "space-y-4"
              : "space-y-6"),
        isHubModule && "skills-hub-cecloud bg-transparent",
        isHubModule && !embedded && "min-h-[calc(100dvh-5rem)]",
        isManagementModule && !isHubModule && !embedded && "bg-white",
        isManagementModule &&
          !isHubModule &&
          !embedded &&
          !skillHubV2Screen &&
          !importDialogOpen &&
          "min-h-[calc(100dvh-5rem)]",
        (Boolean(skillHubV2Screen) || importDialogOpen) &&
          !embedded &&
          "h-[calc(100dvh-66px)] min-h-0 overflow-hidden"
      )}
    >
      {!embedded ? (
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] overflow-hidden">
        {isHubModule ? (
          <>
            <div className="skills-ambient-orb absolute left-[4%] top-6 h-56 w-56 rounded-full bg-[#f0f6fe] blur-3xl" />
            <div className="skills-ambient-orb skills-ambient-orb-delay absolute right-[8%] top-16 h-64 w-64 rounded-full bg-[#dbe7f4]/35 blur-3xl" />
          </>
        ) : isManagementModule ? null : (
          <>
            <div className="skills-ambient-orb absolute left-[6%] top-8 h-56 w-56 rounded-full bg-cyan-200/35 blur-3xl" />
            <div className="skills-ambient-orb skills-ambient-orb-delay absolute right-[8%] top-24 h-64 w-64 rounded-full bg-emerald-200/30 blur-3xl" />
            <div className="skills-ambient-orb skills-ambient-orb-slow absolute left-[34%] top-36 h-48 w-48 rounded-full bg-slate-200/45 blur-3xl" />
          </>
        )}
      </div>
      ) : null}

      <input
        ref={importInputRef}
        type="file"
        accept=".zip,application/zip"
        className="hidden"
        onChange={handleLocalImportFileSelection}
      />

      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className={cn(
          Boolean(skillHubV2Screen) || importDialogOpen
            ? "h-full min-h-0 gap-0 space-y-0"
            : isManagementModule
              ? "space-y-0"
              : "space-y-5"
        )}
      >
        {isHubModule ? (
          <TabsContent value="marketplace" className="mt-0 space-y-0">
          {selectedMarketplaceDetail && !embedded ? renderMarketplaceDetailPage(selectedMarketplaceDetail) : (
            <>
          <div
            className={cn(
              "skills-plaza-canvas relative",
              embedded && "!min-h-0 !px-0 !pt-0"
            )}
          >
            {capabilityWorkspace ? (
              <>
            <div
              className={cn(
                "skills-plaza-filter-top flex flex-col gap-3 lg:flex-row lg:flex-nowrap lg:items-center lg:justify-between",
                embedded && !capabilityWorkspace && "lg:justify-end"
              )}
            >
              {!embedded || capabilityWorkspace ? (
              <div className="min-w-0 flex-1">
                <span
                  className={cn(
                    "skills-plaza-gradient-title skills-display inline-block text-[1.75rem] font-bold leading-tight tracking-tight",
                    capabilityWorkspace && "text-[22px] font-semibold tracking-normal text-slate-900"
                  )}
                  style={capabilityWorkspace ? { backgroundImage: "none", WebkitTextFillColor: "currentColor", color: "#0f172a" } : undefined}
                >
                  {viewSwitcher ?? "技能广场"}
                </span>
                <p className="mt-1 max-w-xl text-[13px] leading-5 text-[#6e7b8d]">
                  {capabilityWorkspace
                    ? "查看已发布技能的说明，添加所需技能并在我的技能中管理。"
                    : "发现、筛选并复用组织内外的标准化技能资产，沉淀为可治理、可扩展的智能体能力。"}
                </p>
              </div>
              ) : null}
              <div className="flex w-full min-w-0 flex-wrap items-center justify-end gap-2 lg:w-auto lg:flex-nowrap">
                <div className="relative order-1 w-full min-w-0 shrink-0 lg:order-none lg:w-[min(320px,100%)]">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6e7b8d]" />
                  <Input
                    value={marketSearch}
                    onChange={(event) => setMarketSearch(event.target.value)}
                    placeholder="搜索 技能名称、类目或标签"
                    className={cn(
                      "h-7 w-full rounded border border-[#e2e8f0] bg-white pl-8 pr-2.5 text-[13px] leading-7 text-[#1e293b] placeholder:text-[#6e7b8d] shadow-none focus-visible:border-[#2773ff]/40 focus-visible:ring-1 focus-visible:ring-[#2773ff]/20",
                      capabilityWorkspace && "h-9 rounded-md pl-9 shadow-none"
                    )}
                  />
                </div>
                {capabilityWorkspace && onOpenManagement ? (
                  <Button type="button" variant="outline" className="order-2 h-9 shrink-0 rounded-md border-slate-200 bg-white px-3 text-[13px] lg:order-none" onClick={onOpenManagement}>
                    <SlidersHorizontal className="mr-1.5 size-4" />我的技能（{managementCount ?? 0}）
                  </Button>
                ) : null}
                {capabilityWorkspace && onPersonalImportSkill ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button type="button" className="order-3 h-9 shrink-0 rounded-md bg-[#2773ff] px-3 text-[13px] text-white hover:bg-blue-700 lg:order-none">
                        <Plus className="mr-1 size-4" />自定义技能<ChevronDown className="ml-1 size-3.5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuItem onSelect={onCreatePersonalSkill}>创建技能</DropdownMenuItem>
                      <DropdownMenuItem onSelect={onPersonalImportSkill}>导入技能</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : null}
              </div>
            </div>

              <div className="mt-4 space-y-2">
                <nav className="flex flex-wrap items-center gap-0.5" aria-label="技能来源筛选">
                  {SOURCE_FILTERS.filter((filter) => filter.value !== "platform").map((filter) => (
                    <button
                      key={filter.value}
                      type="button"
                      aria-pressed={marketSourceFilter === filter.value}
                      onClick={() => setMarketSourceFilter(filter.value)}
                      className={cn(
                        "shrink-0",
                        getMarketplaceSourceFilterClass(
                          filter.value,
                          marketSourceFilter === filter.value
                        )
                      )}
                    >
                      {filter.label}
                    </button>
                  ))}
                </nav>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <nav className="flex flex-wrap items-center gap-0.5" aria-label="技能类别筛选">
                    {USER_CATEGORY_FILTERS.map((filter) => (
                      <button
                        key={filter.value}
                        type="button"
                        aria-pressed={audienceCategoryFilter === filter.value}
                        onClick={() => setAudienceCategoryFilter(filter.value)}
                        className={cn(
                          "shrink-0",
                          getAudienceFilterClass(
                            filter.value,
                            audienceCategoryFilter === filter.value
                          )
                        )}
                      >
                        {filter.label}
                      </button>
                    ))}
                  </nav>
                  <Select
                    ariaLabel="技能排序方式"
                    value={marketSortMode}
                    onValueChange={(value) => setMarketSortMode(value as MarketplaceSortMode)}
                    options={[
                      { value: "updatedAt", label: "最新发布" },
                      { value: "downloads", label: "下载量" },
                    ]}
                    className="h-8 w-[132px] rounded-md border-slate-200 bg-white px-2.5 text-[13px] shadow-none"
                  />
                </div>
              </div>
              </>
            ) : (
              <div className="space-y-4">
                {!embedded && viewSwitcher !== null ? (
                  <h1 className="text-[28px] font-semibold leading-[36px] tracking-tight text-[#0f131f]">
                    {viewSwitcher ?? (
                      <>
                        <span className="bg-gradient-to-r from-[#2d8cff] to-[#184ff2] bg-clip-text text-transparent">
                          技能工具
                        </span>
                        <span>聚广场，赋能新体验</span>
                      </>
                    )}
                  </h1>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative w-[240px]">
                      <Input
                        value={marketSearch}
                        onChange={(event) => setMarketSearch(event.target.value)}
                        placeholder="搜索技能名称"
                        className="h-8 rounded-[4px] border border-[#c3c7d4] bg-white pr-8 pl-3 text-[14px] text-[#0f131f] placeholder:text-[#9ca3b8] shadow-none focus-visible:border-[#184ff2] focus-visible:ring-0"
                      />
                      <Search className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-[#646c85]" />
                    </div>
                    <Select
                      ariaLabel="技能排序方式"
                      value={marketSortMode}
                      onValueChange={(value) => setMarketSortMode(value as MarketplaceSortMode)}
                      options={[
                        { value: "updatedAt", label: "最新发布" },
                        { value: "downloads", label: "下载量" },
                      ]}
                      className="h-8 w-[112px] rounded-[4px] border-[#c3c7d4] bg-white px-3 text-[14px] text-[#292f42] shadow-none"
                    />
                  </div>
                  {!embedded ? (
                    <Button
                      type="button"
                      onClick={openCreateModal}
                      className="h-8 rounded-[4px] bg-[#184ff2] px-4 text-[14px] font-normal text-white shadow-none hover:bg-[#1340cc]"
                    >
                      <Plus className="mr-1 size-4" />
                      创建技能
                    </Button>
                  ) : null}
                </div>

                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {SOURCE_FILTERS.map((filter) => {
                      const active = marketSourceFilter === filter.value;
                      return (
                        <button
                          key={filter.value}
                          type="button"
                          onClick={() => setMarketSourceFilter(filter.value)}
                          className={cn(
                            "rounded-full px-3 py-1 text-[14px] leading-[22px] transition-colors",
                            active
                              ? "bg-[#edf5ff] font-medium text-[#184ff2]"
                              : "bg-transparent font-normal text-[#4e5969] hover:bg-white/70 hover:text-[#0f131f]"
                          )}
                        >
                          {filter.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {USER_CATEGORY_FILTERS.map((filter) => {
                      const active = audienceCategoryFilter === filter.value;
                      return (
                        <button
                          key={filter.value}
                          type="button"
                          onClick={() => setAudienceCategoryFilter(filter.value)}
                          className={cn(
                            "rounded-full px-3 py-1 text-[14px] leading-[22px] transition-colors",
                            active
                              ? "bg-[#edf5ff] font-medium text-[#184ff2]"
                              : "bg-transparent font-normal text-[#4e5969] hover:bg-white/70 hover:text-[#0f131f]"
                          )}
                        >
                          {filter.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

          {filteredMarketplaceSkills.length > 0 ? (
            <div className="mt-5 grid auto-rows-fr grid-cols-1 items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredMarketplaceSkills.map((skill, index) => {
                const audienceMeta = AUDIENCE_VISUAL_META[skill.audienceCategory];
                const SkillIcon = getMarketplaceSkillIcon(skill);
                const inMine = mySkills.some(
                  (mySkill) =>
                    mySkill.publishedTemplateId === skill.id ||
                    mySkill.id === `market-${skill.id}`
                );
                const depCount = skill.declaredDependencies?.length ?? 0;

                return (
                  <article
                    key={skill.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => openMarketplaceDetail(skill.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        openMarketplaceDetail(skill.id);
                      }
                    }}
                    className={cn(
                      "skills-marketplace-card skills-stagger group relative flex h-full min-h-[196px] w-full cursor-pointer flex-col rounded-[8px] border border-[#dfe2eb] bg-white p-5 text-left transition-all duration-150 hover:border-[#184ff2] hover:shadow-[0_4px_16px_rgba(24,79,242,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184ff2]/30"
                    )}
                    style={{ animationDelay: `${index * 35}ms` }}
                  >
                    {skill.sourceType === "platform" ? (
                      <span className="absolute top-0 right-0 rounded-tr-[7px] rounded-bl-[8px] bg-[#184ff2] px-2.5 py-0.5 text-[11px] font-medium text-white">
                        平台精选
                      </span>
                    ) : null}

                    <div className="relative flex h-full flex-col">
                      <div className="flex items-start gap-3">
                        <div className="flex size-[44px] shrink-0 items-center justify-center rounded-[8px] bg-[#00b8a9] text-white">
                          <SkillIcon className="size-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline gap-2 pr-14">
                            <h3 className="truncate text-[16px] font-semibold leading-[24px] text-[#0f131f]">
                              {skill.name}
                            </h3>
                            <span className="shrink-0 text-[12px] text-[#646c85]">
                              {formatSkillVersion(skill.version)}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] leading-[18px] text-[#646c85]">
                            {skill.sourceType === "platform" ? (
                              <span>{getMarketplaceSourceText(skill)}</span>
                            ) : (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <span
                                      className="cursor-help hover:text-[#184ff2]"
                                      onClick={(event) => event.stopPropagation()}
                                    >
                                      {getMarketplaceSourceText(skill)}
                                    </span>
                                  </TooltipTrigger>
                                  <TooltipContent side="top" className="text-xs">
                                    <div>创建人：{skill.publishedBy || skill.author}</div>
                                    <div>所属组织：{skill.author || "中国电子云/研发中心"}</div>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                            <span className="text-[#dfe2eb]">|</span>
                            <span>{skill.publishedAt} 更新</span>
                          </div>
                        </div>
                      </div>

                      <p className="mt-3 line-clamp-2 min-h-[44px] text-[13px] leading-[22px] text-[#4e5969]">
                        {skill.description}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        <span className="rounded-[2px] bg-[#f2f3f5] px-2 py-0.5 text-[12px] text-[#4e5969]">
                          {audienceMeta.label}
                        </span>
                        {skill.tags.slice(0, 1).map((tag) => (
                          <span
                            key={`${skill.id}-${tag}`}
                            className="rounded-[2px] bg-[#f2f3f5] px-2 py-0.5 text-[12px] text-[#4e5969]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      <div className="mt-auto flex items-center justify-between pt-3.5 text-[12px] text-[#646c85]">
                        <div className="flex items-center gap-4">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              handleToggleFavorite(skill.id);
                            }}
                            aria-label={skill.isFavorite ? "取消收藏" : "收藏"}
                            className="inline-flex items-center gap-1 transition-colors hover:text-[#0f131f]"
                          >
                            <Star
                              className={cn(
                                "size-3.5",
                                skill.isFavorite
                                  ? "fill-[#ffb400] text-[#ffb400]"
                                  : "text-[#646c85]"
                              )}
                            />
                            <span className="tabular-nums">
                              {(skill.favoriteCount ?? 234).toLocaleString()}
                            </span>
                          </button>

                          <span className="inline-flex items-center gap-1">
                            <Download className="size-3.5 text-[#646c85]" />
                            <span className="tabular-nums">{skill.downloads.toLocaleString()}</span>
                          </span>

                          {depCount > 0 ? (
                            <span className="inline-flex items-center gap-1">
                              <Wrench className="size-3.5 text-[#646c85]" />
                              <span>{depCount}个组件</span>
                            </span>
                          ) : null}
                        </div>

                        <div className="flex items-center gap-2">
                          {capabilityWorkspace ? (
                            <button
                              type="button"
                              disabled={inMine}
                              className={cn(
                                "inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[12px] font-medium transition",
                                inMine
                                  ? "cursor-default bg-[#eefaf3] text-[#009a29]"
                                  : "bg-[#184ff2] text-white hover:bg-[#1340cc]"
                              )}
                              onClick={(event) => {
                                event.stopPropagation();
                                handleAddTemplateToMine(skill);
                              }}
                            >
                              {!inMine ? <Plus className="size-3" /> : null}
                              {inMine ? "已添加" : "添加"}
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              if (typeof navigator !== "undefined" && navigator.clipboard) {
                                void navigator.clipboard.writeText(window.location.href);
                              }
                              toast.success(`已复制「${skill.name}」分享链接`);
                            }}
                            aria-label="分享技能"
                            title="复制分享链接"
                            className="inline-flex size-6 items-center justify-center rounded text-[#646c85] transition-colors hover:bg-[#f5f7fc] hover:text-[#184ff2]"
                          >
                            <Share2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="mt-6 rounded-[8px] border border-dashed border-[#dfe2eb] bg-white px-6 py-16 text-center text-sm leading-6 text-[#646c85]">
              当前筛选条件下没有匹配的技能模板，试试切换来源、类型或搜索关键词。
            </div>
          )}
          </div>
            </>
          )}
          </TabsContent>
        ) : null}

        {embedded && selectedMarketplaceDetail ? renderMarketplaceDetailDialog(selectedMarketplaceDetail) : null}

        {pendingCredentialSkill ? (
          <SkillCredentialDialog
            open
            skillName={pendingCredentialSkill.name}
            skillId={pendingCredentialSkill.id}
            personal={embedded}
            onClose={() => setPendingCredentialSkill(null)}
            onConfirm={() => handleAddTemplateToMine(pendingCredentialSkill)}
          />
        ) : null}

        {isManagementModule ? (
          <TabsContent
            value="mine"
            className={
              Boolean(skillHubV2Screen) || importDialogOpen
                ? "mt-0 h-full min-h-0 space-y-0 overflow-hidden"
                : "mt-0 space-y-0"
            }
          >

          {useUnifiedSkillsManagementView ? (
            <>
            {importDialogOpen ? (
              <SkillImportPage
                name={localImportDisplayName}
                onNameChange={setLocalImportDisplayName}
                nameError={importNameError}
                description={localImportDisplayDescription}
                onDescriptionChange={setLocalImportDisplayDescription}
                usageInstructions={localImportUsageInstructions}
                onUsageInstructionsChange={setLocalImportUsageInstructions}
                fileName={localImportFile?.name ?? localImportValidation.fileName}
                parsedName={localImportValidation.manifest?.name}
                parsedDescription={localImportValidation.manifest?.description}
                validationStatus={localImportValidation.status}
                validationError={localImportValidation.errors[0]}
                onPickFile={() => importInputRef.current?.click()}
                onDropFile={processLocalImportFile}
                onClearFile={() => {
                  setLocalImportFile(null);
                  setLocalImportValidation({
                    status: "idle",
                    errors: [],
                    fileName: "",
                  });
                  setLocalImportDisplayName("");
                  setLocalImportDisplayDescription("");
                  setLocalImportUsageInstructions("");
                  setSelectedDependencyIds([]);
                  setDependencySearch("");
                  setImportPublishScope("public");
                  setImportSkillTypes([]);
                  setImportReleaseNotes("");
                }}
                selectedDependencies={selectedDeclaredDependencies}
                filteredDependencies={filteredDependencyOptions}
                selectedDependencyIds={selectedDependencyIds}
                onToggleDependency={toggleDependencySelection}
                dependencySearch={dependencySearch}
                onDependencySearchChange={setDependencySearch}
                publishScope={importPublishScope}
                onPublishScopeChange={setImportPublishScope}
                skillTypes={importSkillTypes}
                onToggleSkillType={toggleImportSkillType}
                releaseNotes={importReleaseNotes}
                onReleaseNotesChange={setImportReleaseNotes}
                canSubmit={canSubmitSkillImport}
                onSubmit={handleConfirmLocalImport}
                onCancel={() => {
                  setImportDialogOpen(false);
                  resetImportDraft();
                }}
              />
            ) : skillHubV2Screen ? (
              <SkillHubV2Workbench
                key={selectedMySkillDetailId || "new"}
                initialScreen={skillHubV2Screen}
                seedSkill={skillHubV2Seed}
                onExit={closeMySkillDetail}
                onRequestImportUpdate={openImportUpdate}
                enableAiEdit
                onScreenChange={setSkillHubV2Screen}
                onSkillCreated={(created) => {
                  setMySkills((current) => {
                    if (current.some((skill) => skill.id === created.id)) {
                      return current;
                    }
                    return [
                      createMySkill({
                        id: created.id,
                        name: created.name,
                        displayName: created.displayName ?? created.name,
                        description: created.description,
                        usageInstructions: created.usageInstructions,
                        category: "数据分析",
                        tags: ["GFF", "基因注释", "解析", "农业"],
                        source: "blank",
                        status: "draft",
                        version: "1.0",
                        releaseNotes:
                          "AI 创建首版：本地无 GFF Skill，按本体 Object Type「GeneAnnotation」装配解析器。",
                        createdBy: "邸若楠",
                        updatedBy: "邸若楠",
                        files: created.files.map((file) => ({ ...file, id: file.path })),
                      }),
                      ...current,
                    ];
                  });
                }}
              />
            ) : selectedMySkillDetail ? renderMySkillDetailPage(selectedMySkillDetail) : (
            <div className="min-h-[calc(100vh-56px)] bg-white">
                {/* PageHeader: 80px 高度，底部分割线 */}
                <div className="flex h-[80px] items-center justify-between border-b border-[#dfe2eb] bg-white px-6">
                  <h1 className="text-[20px] font-semibold leading-[30px] text-[#0f131f]">
                    技能管理
                  </h1>
                  <div className="inline-flex items-center rounded-[4px] border border-[#dfe2eb] bg-[#f5f7fc] p-0.5 text-[13px]">
                    <button
                      type="button"
                      onClick={() => setManagementSubTab("skills")}
                      className={cn(
                        "inline-flex h-7 items-center gap-1.5 rounded-[3px] px-3 transition-colors",
                        managementSubTab === "skills"
                          ? "bg-white font-semibold text-[#184ff2] shadow-[0_1px_2px_rgba(15,19,31,0.06)]"
                          : "text-[#646c85] hover:text-[#0f131f]"
                      )}
                    >
                      <span>技能列表</span>
                      <span className="text-[11px] opacity-80">{mySkills.length}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setManagementSubTab("work-orders")}
                      className={cn(
                        "inline-flex h-7 items-center gap-1.5 rounded-[3px] px-3 transition-colors",
                        managementSubTab === "work-orders"
                          ? "bg-white font-semibold text-[#184ff2] shadow-[0_1px_2px_rgba(15,19,31,0.06)]"
                          : "text-[#646c85] hover:text-[#0f131f]"
                      )}
                    >
                      <span>工单</span>
                      <span className="rounded bg-[#edf5ff] px-1.5 py-0.5 text-[11px] font-medium text-[#184ff2]">
                        {INITIAL_WORK_ORDERS.filter((item) => item.status !== "completed").length}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="p-6">
                {managementSubTab === "skills" ? (
                  <>
                {/* 操作区: 左侧 220px 搜索框 + 32px 刷新按钮；右侧 + 创建技能 */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <div className="relative w-[220px]">
                      <Input
                        value={mySkillSearch}
                        onChange={(event) => {
                          setMySkillSearch(event.target.value);
                          setMySkillPage(1);
                        }}
                        placeholder="搜索技能名称"
                        className="h-8 rounded-[4px] border border-[#c3c7d4] bg-white pr-8 pl-3 text-[14px] text-[#0f131f] placeholder:text-[#9ca3b8] shadow-none focus-visible:border-[#184ff2] focus-visible:ring-0"
                      />
                      <Search className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-[#646c85]" />
                    </div>
                    <button
                      type="button"
                      aria-label="刷新列表"
                      className="inline-flex size-8 shrink-0 items-center justify-center rounded-[4px] border border-[#c3c7d4] bg-white text-[#292f42] transition-colors hover:bg-[#f5f7fc]"
                      onClick={() => toast.success("刷新成功")}
                    >
                      <RefreshCw className="size-4" />
                    </button>
                  </div>

                  <div className="flex items-center">
                    <button
                      type="button"
                      onClick={openCreateModal}
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-l-[4px] bg-[#184ff2] pr-3 pl-4 text-[14px] font-normal text-white transition-colors hover:bg-[#1340cc]"
                    >
                      <Plus className="size-4" />
                      <span>创建技能</span>
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          aria-label="更多创建方式"
                          className="inline-flex h-8 w-7 cursor-pointer items-center justify-center rounded-r-[4px] border-l border-white/25 bg-[#184ff2] text-white transition-colors hover:bg-[#1340cc]"
                        >
                          <ChevronDown className="size-3.5" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-60 rounded-[6px] p-1.5">
                        <DropdownMenuItem
                          className="items-start gap-2.5 rounded-[4px] p-2.5"
                          onSelect={openCreateModal}
                        >
                          <Upload className="mt-0.5 size-4 text-[#184ff2]" />
                          <div>
                            <div className="text-[13px] font-medium text-[#0f131f]">上传技能包（.zip）</div>
                            <div className="text-[11px] text-[#646c85]">快速解析 SKILL.md 并创建技能</div>
                          </div>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="items-start gap-2.5 rounded-[4px] p-2.5"
                          onSelect={openImportDialog}
                        >
                          <SlidersHorizontal className="mt-0.5 size-4 text-[#646c85]" />
                          <div>
                            <div className="text-[13px] font-medium text-[#0f131f]">高级导入配置</div>
                            <div className="text-[11px] text-[#646c85]">配置依赖声明、可见范围与标签</div>
                          </div>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild className="items-start gap-2.5 rounded-[4px] p-2.5">
                          <Link href="/skills-management/from-api">
                            <Plug className="mt-0.5 size-4 text-[#184ff2]" />
                            <div>
                              <div className="text-[13px] font-medium text-[#0f131f]">从 API 创建</div>
                              <div className="text-[11px] text-[#646c85]">放一份接口文档，做成技能</div>
                            </div>
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="items-start gap-2.5 rounded-[4px] p-2.5"
                          onSelect={openSkillHubV2Create}
                        >
                          <Sparkles className="mt-0.5 size-4 text-[#184ff2]" />
                          <div>
                            <div className="text-[13px] font-medium text-[#0f131f]">AI 创建</div>
                            <div className="text-[11px] text-[#646c85]">通过 Claw 对话生成首个技能版本</div>
                          </div>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <Table className="min-w-[1040px] table-fixed">
                    <TableHeader className="bg-white">
                      <TableRow className="border-b border-[#dfe2eb] hover:bg-white">
                        <TableHead className="h-[40px] w-[200px] px-4 text-left text-[14px] font-medium text-[#0f131f]">
                          技能名称
                        </TableHead>
                        <TableHead className="h-[40px] w-[115px] px-4 text-left text-[14px] font-medium text-[#0f131f]">
                          <div className="inline-flex items-center gap-1.5">
                            <span>上架状态</span>
                            <Popover
                              open={mySkillStatusFilterOpen}
                              onOpenChange={(open) => {
                                setMySkillStatusFilterOpen(open);
                                if (open) setDraftMySkillStatusFilters(mySkillStatusFilters);
                              }}
                            >
                              <PopoverTrigger asChild>
                                <button
                                  type="button"
                                  aria-label="筛选上架状态"
                                  className={cn(
                                    "inline-flex size-5 items-center justify-center rounded text-[#646c85] transition-colors hover:bg-[#f5f7fc] hover:text-[#0f131f]",
                                    mySkillStatusFilters.length > 0 && "text-[#184ff2]"
                                  )}
                                >
                                  <ListFilter className="size-3.5" />
                                </button>
                              </PopoverTrigger>
                              <PopoverContent
                                align="start"
                                className="w-[196px] rounded-[6px] border-[#dfe2eb] p-0 shadow-md"
                              >
                                <div className="space-y-2 p-3">
                                  {MY_SKILL_STATUS_FILTER_OPTIONS.map((option) => {
                                    const checked = draftMySkillStatusFilters.includes(option.value);
                                    return (
                                      <label
                                        key={option.value}
                                        className="flex cursor-pointer items-center gap-2 text-[13px] text-[#292f42]"
                                      >
                                        <Checkbox
                                          checked={checked}
                                          onCheckedChange={(next) => {
                                            setDraftMySkillStatusFilters((current) =>
                                              next === true
                                                ? current.includes(option.value)
                                                  ? current
                                                  : [...current, option.value]
                                                : current.filter((value) => value !== option.value)
                                            );
                                          }}
                                        />
                                        <span>{option.label}</span>
                                      </label>
                                    );
                                  })}
                                </div>
                                <div className="flex items-center justify-end gap-2 border-t border-[#ebeef5] px-3 py-2">
                                  <button
                                    type="button"
                                    className="h-7 rounded px-2 text-xs font-medium text-[#646c85] hover:bg-[#f5f7fc]"
                                    onClick={() => setDraftMySkillStatusFilters([])}
                                  >
                                    重置
                                  </button>
                                  <button
                                    type="button"
                                    className="h-7 rounded-[4px] bg-[#184ff2] px-3 text-xs font-medium text-white hover:bg-[#1340cc]"
                                    onClick={() => {
                                      setMySkillStatusFilters(draftMySkillStatusFilters);
                                      setMySkillPage(1);
                                      setMySkillStatusFilterOpen(false);
                                    }}
                                  >
                                    确定
                                  </button>
                                </div>
                              </PopoverContent>
                            </Popover>
                          </div>
                        </TableHead>
                        <TableHead className="h-[40px] px-4 text-left text-[14px] font-medium text-[#0f131f]">
                          描述
                        </TableHead>
                        <TableHead className="h-[40px] w-[115px] px-4 text-left text-[14px] font-medium text-[#0f131f]">
                          <div className="inline-flex items-center gap-1.5">
                            <span>创建人</span>
                            <Popover
                              open={mySkillCreatorFilterOpen}
                              onOpenChange={(open) => {
                                setMySkillCreatorFilterOpen(open);
                                if (open) setDraftMySkillCreatorFilters(mySkillCreatorFilters);
                              }}
                            >
                              <PopoverTrigger asChild>
                                <button
                                  type="button"
                                  aria-label="筛选创建人"
                                  className={cn(
                                    "inline-flex size-5 items-center justify-center rounded text-[#646c85] transition-colors hover:bg-[#f5f7fc] hover:text-[#0f131f]",
                                    mySkillCreatorFilters.length > 0 && "text-[#184ff2]"
                                  )}
                                >
                                  <ListFilter className="size-3.5" />
                                </button>
                              </PopoverTrigger>
                              <PopoverContent
                                align="start"
                                className="w-[196px] rounded-[6px] border-[#dfe2eb] p-0 shadow-md"
                              >
                                <div className="max-h-56 space-y-2 overflow-y-auto p-3">
                                  {mySkillCreatorOptions.map((creator) => {
                                    const checked = draftMySkillCreatorFilters.includes(creator);
                                    return (
                                      <label
                                        key={creator}
                                        className="flex cursor-pointer items-center gap-2 text-[13px] text-[#292f42]"
                                      >
                                        <Checkbox
                                          checked={checked}
                                          onCheckedChange={(next) => {
                                            setDraftMySkillCreatorFilters((current) =>
                                              next === true
                                                ? current.includes(creator)
                                                  ? current
                                                  : [...current, creator]
                                                : current.filter((item) => item !== creator)
                                            );
                                          }}
                                        />
                                        <span className="truncate">{creator}</span>
                                      </label>
                                    );
                                  })}
                                </div>
                                <div className="flex items-center justify-end gap-2 border-t border-[#ebeef5] px-3 py-2">
                                  <button
                                    type="button"
                                    className="h-7 rounded px-2 text-xs font-medium text-[#646c85] hover:bg-[#f5f7fc]"
                                    onClick={() => setDraftMySkillCreatorFilters([])}
                                  >
                                    重置
                                  </button>
                                  <button
                                    type="button"
                                    className="h-7 rounded-[4px] bg-[#184ff2] px-3 text-xs font-medium text-white hover:bg-[#1340cc]"
                                    onClick={() => {
                                      setMySkillCreatorFilters(draftMySkillCreatorFilters);
                                      setMySkillPage(1);
                                      setMySkillCreatorFilterOpen(false);
                                    }}
                                  >
                                    确定
                                  </button>
                                </div>
                              </PopoverContent>
                            </Popover>
                          </div>
                        </TableHead>
                        <TableHead className="h-[40px] w-[176px] px-4 text-left text-[14px] font-medium text-[#0f131f]">
                          <button
                            type="button"
                            onClick={() =>
                              setMySkillUpdatedSort((prev) =>
                                prev === "none" ? "desc" : prev === "desc" ? "asc" : "none"
                              )
                            }
                            className="inline-flex items-center gap-1.5 text-left transition-colors hover:text-[#184ff2]"
                          >
                            <span>更新时间</span>
                            {mySkillUpdatedSort === "asc" ? (
                              <ArrowUp className="size-3.5 text-[#184ff2]" />
                            ) : mySkillUpdatedSort === "desc" ? (
                              <ArrowDown className="size-3.5 text-[#184ff2]" />
                            ) : (
                              <ArrowUpDown className="size-3.5 text-[#86909c]" />
                            )}
                          </button>
                        </TableHead>
                        <TableHead className="h-[40px] w-[156px] px-4 text-left text-[14px] font-medium text-[#0f131f]">
                          操作
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedMySkills.length === 0 ? (
                        <TableRow className="border-0 hover:bg-transparent">
                          <TableCell colSpan={6} className="px-6 py-16 text-center">
                            <div className="mx-auto max-w-md space-y-3">
                              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded border border-[#dfe2eb] bg-[#f5f7fc] text-[#646c85]">
                                <Search className="h-5 w-5" />
                              </div>
                              <div className="text-base font-semibold text-[#0f131f]">暂无匹配结果</div>
                              <p className="text-sm leading-6 text-[#646c85]">
                                没有匹配的技能，试试换个关键词，或者点击右上角创建技能。
                              </p>
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : (
                        paginatedMySkills.map((skill) => {
                          const statusMeta = getSkillStatusMeta(skill.status);
                          const isReviewing = skill.status === "reviewing";
                          const isPublished = skill.status === "published";

                          return (
                            <TableRow
                              key={skill.id}
                              className="h-[64px] border-b border-[#dfe2eb] bg-white transition-colors hover:bg-[#f9fafc]"
                            >
                              <TableCell className="h-[64px] px-4 py-3 align-middle">
                                <div className="flex items-center gap-2">
                                  <div className="flex size-[40px] shrink-0 items-center justify-center rounded-[6px] bg-[#fff5ed]">
                                    <img
                                      src="/icons/skill-thumb-ue.svg"
                                      alt=""
                                      className="size-5 shrink-0"
                                    />
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => openMySkillDetail(skill.id)}
                                    className="min-w-0 truncate text-left text-[14px] font-semibold leading-[22px] text-[#292f42] transition-colors hover:text-[#184ff2]"
                                    title={skill.name}
                                  >
                                    {skill.name}
                                  </button>
                                </div>
                              </TableCell>

                              <TableCell className="h-[64px] px-4 py-3 align-middle whitespace-nowrap">
                                <div className="inline-flex items-center gap-2 text-[14px] leading-[22px] text-[#292f42]">
                                  <span
                                    className={cn(
                                      "size-[8px] shrink-0 rounded-full",
                                      statusMeta.dotClass
                                    )}
                                  />
                                  <span>{statusMeta.label}</span>
                                </div>
                              </TableCell>

                              <TableCell className="h-[64px] px-4 py-3 align-middle text-[14px] leading-[22px] text-[#292f42]">
                                <p className="line-clamp-2" title={skill.description}>
                                  {skill.description}
                                </p>
                              </TableCell>

                              <TableCell className="h-[64px] px-4 py-3 align-middle whitespace-nowrap text-[14px] leading-[22px] text-[#292f42]">
                                <span className="truncate">{skill.createdBy}</span>
                              </TableCell>

                              <TableCell className="h-[64px] px-4 py-3 align-middle whitespace-nowrap text-[14px] leading-[22px] tabular-nums text-[#292f42]">
                                {skill.updatedAt}
                              </TableCell>

                              <TableCell className="h-[64px] px-4 py-3 align-middle whitespace-nowrap">
                                <div className="flex items-center gap-4 text-[14px] leading-[22px]">
                                  <button
                                    type="button"
                                    disabled={isReviewing}
                                    onClick={() => openImportUpdate(skill.id)}
                                    className={cn(
                                      "transition-colors",
                                      isReviewing
                                        ? "cursor-not-allowed text-[#9ca3b8]"
                                        : "cursor-pointer text-[#184ff2] hover:underline"
                                    )}
                                  >
                                    更新
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isReviewing}
                                    onClick={() =>
                                      isPublished
                                        ? handleOfflineMySkill(skill.id)
                                        : openReleaseDialog(skill.id)
                                    }
                                    className={cn(
                                      "transition-colors",
                                      isReviewing
                                        ? "cursor-not-allowed text-[#9ca3b8]"
                                        : "cursor-pointer text-[#184ff2] hover:underline"
                                    )}
                                  >
                                    {isPublished ? "下架" : "上架"}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isReviewing || isPublished}
                                    onClick={() => handleDeleteMySkill(skill.id)}
                                    className={cn(
                                      "transition-colors",
                                      isReviewing || isPublished
                                        ? "cursor-not-allowed text-[#9ca3b8]"
                                        : "cursor-pointer text-[#184ff2] hover:underline"
                                    )}
                                  >
                                    删除
                                  </button>
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </div>

                <SkillsPagination
                  total={filteredMySkills.length}
                  page={mySkillPage}
                  pageSize={mySkillPageSize}
                  onPageChange={setMySkillPage}
                  onPageSizeChange={setMySkillPageSize}
                />
                  </>
                ) : (
                  <WorkOrderList
                    workOrders={INITIAL_WORK_ORDERS}
                    onOpenWorkOrder={openSkillHubV2WorkOrder}
                  />
                )}
                </div>
            </div>
	            )}

              <Dialog
                open={deleteDialogOpen}
                onOpenChange={(open) => {
                  setDeleteDialogOpen(open);
                  if (!open) {
                    setDeleteTargetSkillId("");
                  }
                }}
              >
                <DialogContent
                  showCloseButton={false}
                  className="max-w-[560px] border-white/90 bg-transparent p-0 shadow-none"
                >
                  <div className="relative overflow-hidden rounded-[30px] border border-white/90 bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.95))] shadow-[0_34px_70px_-38px_rgba(15,23,42,0.34)]">
                    <div aria-hidden className="absolute inset-0">
                      <div className="skills-ambient-orb absolute left-[-2rem] top-[-2rem] h-24 w-24 rounded-full bg-rose-200/30 blur-3xl" />
                      <div className="skills-ambient-orb skills-ambient-orb-delay absolute right-[-1rem] top-10 h-28 w-28 rounded-full bg-amber-200/20 blur-3xl" />
                    </div>

                    <div className="relative border-b border-slate-200/70 bg-[linear-gradient(135deg,rgba(255,241,242,0.92),rgba(255,255,255,0.96)_58%,rgba(255,247,237,0.88))] px-6 py-5">
                      <DialogClose asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="absolute right-4 top-4 h-9 w-9 rounded-2xl text-slate-500 hover:bg-white/70 hover:text-slate-900"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </DialogClose>

                      <DialogHeader className="max-w-[440px] gap-2 text-left">
                        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-rose-200/80 bg-white/78 px-3 py-1 text-[12px] font-semibold text-rose-700 shadow-[0_14px_26px_-22px_rgba(244,63,94,0.35)]">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          高风险操作
                        </div>
                        <DialogTitle className="skills-display text-[1.6rem] leading-tight text-slate-950">
                          删除Skill
                        </DialogTitle>
                        <DialogDescription className="text-sm leading-6 text-slate-500">
                          删除后，该Skill不可找回，不可恢复，是否确认？（建议您删除前自行导出.zip保留备份）
                        </DialogDescription>
                      </DialogHeader>
                    </div>

                    <div className="relative space-y-4 px-6 py-5">
                      {deleteTargetSkill ? (
                        <>
                          <div className="overflow-hidden rounded-[26px] border border-white/90 bg-[linear-gradient(135deg,rgba(255,255,255,0.98),rgba(248,250,252,0.88))] shadow-[0_18px_36px_-28px_rgba(15,23,42,0.22)]">
                            <div className="flex items-start gap-4 px-4 py-4">
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[18px] border border-rose-100/80 bg-white/88 text-slate-700 shadow-[0_14px_30px_-26px_rgba(15,23,42,0.3)]">
                                <DeleteTargetIcon className="h-4 w-4" />
                              </div>
                              <div className="min-w-0 flex-1 space-y-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <div className="skills-display min-w-0 flex-1 text-[1.18rem] leading-7 text-slate-950">
                                    <span className="block truncate">{deleteTargetSkill.name}</span>
                                  </div>
                                  {deleteTargetAudienceMeta ? (
                                    <Badge
                                      variant="outline"
                                      className={cn(
                                        "inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold",
                                        deleteTargetAudienceMeta.badgeClass
                                      )}
                                    >
                                      {deleteTargetAudienceMeta.label}
                                    </Badge>
                                  ) : null}
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-[13px] text-slate-500">
                                  {deleteTargetStatusMeta ? (
                                    <span
                                      className={cn(
                                        "inline-flex items-center gap-1.5 font-medium",
                                        deleteTargetStatusMeta.className
                                      )}
                                    >
                                      <DeleteTargetStatusIcon className="h-3.5 w-3.5" />
                                      {deleteTargetStatusMeta.label}
                                    </span>
                                  ) : null}
                                  <span className="text-slate-300">·</span>
                                  <span>
                                    最近更新于 {deleteTargetSkill.updatedAt}（{deleteTargetSkill.updatedBy}）
                                  </span>
                                </div>
                                <p className="line-clamp-2 text-[13px] leading-6 text-slate-600">
                                  {deleteTargetSkill.description}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="rounded-[24px] border border-rose-200/80 bg-[linear-gradient(135deg,rgba(255,241,242,0.82),rgba(255,255,255,0.95))] px-4 py-4">
                            <div className="text-sm font-semibold text-slate-900">删除后将同步移除</div>
                            <div className="mt-3 flex flex-wrap gap-2">
                              <div className="rounded-full border border-white/90 bg-white/90 px-3 py-1.5 text-xs text-slate-600">
                                当前技能 文件
                              </div>
                              <div className="rounded-full border border-white/90 bg-white/90 px-3 py-1.5 text-xs text-slate-600">
                                本地版本记录
                              </div>
                              <div className="rounded-full border border-white/90 bg-white/90 px-3 py-1.5 text-xs text-slate-600">
                                管理页展示记录
                              </div>
                            </div>
                          </div>
                        </>
                      ) : null}
                    </div>

                    <DialogFooter className="border-t border-slate-200/70 px-6 py-4">
                      <DialogClose asChild>
                        <Button
                          variant="outline"
                          className="rounded-2xl border-slate-200/80 bg-white hover:bg-slate-50"
                        >
                          取消
                        </Button>
                      </DialogClose>
                      <Button
                        className="rounded-2xl bg-rose-600 text-white shadow-[0_20px_34px_-22px_rgba(225,29,72,0.65)] hover:bg-rose-500"
                        onClick={handleConfirmDeleteMySkill}
                      >
                        <Trash2 className="h-4 w-4" />
                        确认
                      </Button>
                    </DialogFooter>
                  </div>
                </DialogContent>
              </Dialog>

              <Dialog
                open={updateDialogOpen}
                onOpenChange={(open) => {
                  setUpdateDialogOpen(open);
                  if (!open) {
                    resetReleaseDraft();
                  }
                }}
              >
                <DialogContent className="!w-[min(1180px,calc(100vw-2rem))] !max-w-none max-h-[90vh] overflow-hidden rounded-[28px] border-white/90 bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.95))] p-0 shadow-[0_30px_60px_-32px_rgba(15,23,42,0.35)]">
                  <div className="flex max-h-[90vh] flex-col overflow-hidden rounded-[28px]">
                    <div className="border-b border-slate-200/70 bg-[linear-gradient(135deg,rgba(240,249,255,0.95),rgba(255,255,255,0.96)_55%,rgba(236,253,245,0.9))] px-6 py-5">
                      <DialogHeader className="gap-1 text-left">
                        <DialogTitle className="skills-display text-[1.5rem] text-slate-950">
                          {releaseMode === "publish"
                            ? "提交技能 发布"
                            : hasPublishedHistory(
                                updateTargetSkill ?? {
                                  status: "draft",
                                  publishedTemplateId: undefined,
                                  hasPublishedHistory: false,
                                }
                              )
                              && updateTargetSkill?.status !== "published"
                              ? "提交技能 更新发布"
                              : "提交技能 更新"}
                        </DialogTitle>
                        <DialogDescription className="text-sm leading-6 text-slate-500">
                          {isPublishRelease
                            ? "补充展示信息、发布范围与 技能类型。首次发布将默认以 v1.0 提交审核。"
                            : "补充展示信息、版本、发布说明与发布配置。提交后会进入审核中状态。"}
                        </DialogDescription>
                      </DialogHeader>
                    </div>

                    <div className="space-y-5 overflow-y-auto px-6 py-5">
                      {releaseMode === "update" ? (
                        <>
                          <input
                            ref={releaseImportInputRef}
                            type="file"
                            accept=".zip,application/zip"
                            className="hidden"
                            onChange={handleReleaseImportFileSelection}
                          />

                          <Tabs
                            value={releaseImportMode}
                            onValueChange={(value) => setReleaseImportMode(value as SkillImportMode)}
                            className="space-y-4"
                          >
                            <TabsList className="grid h-auto w-full max-w-[320px] grid-cols-2 rounded-[18px] bg-slate-100/90 p-1">
                              <TabsTrigger value="local" className="rounded-[14px] py-2.5 text-sm">
                                zip上传
                              </TabsTrigger>
                              <TabsTrigger value="url" className="rounded-[14px] py-2.5 text-sm">
                                链接上传
                              </TabsTrigger>
                            </TabsList>

                            <TabsContent value="local" className="mt-0 space-y-4">
                              <div className="rounded-[24px] border border-slate-200/80 bg-white/92 p-5 shadow-[0_22px_42px_-34px_rgba(15,23,42,0.18)]">
                                <div className="text-sm font-semibold text-slate-900">更新包</div>
                                <div className="mt-2 text-sm leading-6 text-slate-500">
                                  支持通过本地 `.zip` 技能包替换当前技能内容，并沿用原技能 ID 进入新版本审核。
                                </div>

                                <div className="mt-5 rounded-[22px] border border-dashed border-slate-200/90 bg-[linear-gradient(135deg,rgba(248,250,252,0.95),rgba(255,255,255,0.92))] p-5">
                                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                                    <div className="space-y-1">
                                      <div className="text-sm font-medium text-slate-900">
                                        {releaseImportFile ? releaseImportFile.name : "尚未选择更新包"}
                                      </div>
                                      <div className="text-xs text-slate-500">
                                        {releaseImportValidation.status === "validating"
                                          ? "正在校验压缩包结构和 SKILL.md 内容..."
                                          : releaseImportValidation.status === "valid"
                                            ? "校验通过，可提交更新"
                                            : releaseImportValidation.status === "invalid"
                                              ? releaseImportValidation.errors[0]
                                              : "请先选择更新 zip 包"}
                                      </div>
                                    </div>
                                    <Button
                                      type="button"
                                      className="h-11 rounded-2xl bg-slate-950 px-5 text-white hover:bg-slate-800"
                                      onClick={() => releaseImportInputRef.current?.click()}
                                    >
                                      <Upload className="h-4 w-4" />
                                      选择更新包
                                    </Button>
                                  </div>
                                </div>

                                {releaseImportValidation.status === "valid" && releaseImportValidation.manifest ? (
                                  <div className="mt-4 rounded-[18px] border border-emerald-200/80 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-800">
                                    <div className="font-medium">{releaseImportValidation.manifest.name}</div>
                                    <div className="mt-1 text-xs leading-5 text-emerald-700">
                                      {releaseImportValidation.manifest.description}
                                    </div>
                                  </div>
                                ) : null}
                              </div>
                            </TabsContent>

                            <TabsContent value="url" className="mt-0 space-y-4">
                              <div className="rounded-[24px] border border-slate-200/80 bg-white/92 p-5 shadow-[0_22px_42px_-34px_rgba(15,23,42,0.18)]">
                                <div className="text-sm font-semibold text-slate-900">链接更新</div>
                                <div className="mt-2 text-sm leading-6 text-slate-500">
                                  支持通过 GitHub、skill.sh 或 Clawhub 链接拉取内容，作为当前技能 的新版本提交审核。
                                </div>

                                <div className="mt-4 flex flex-wrap gap-2">
                                  {IMPORT_URL_SOURCE_OPTIONS.map((option) => {
                                    const Icon = option.icon;
                                    const active = releaseImportUrlSource === option.value;

                                    return (
                                      <button
                                        key={option.value}
                                        type="button"
                                        onClick={() => setReleaseImportUrlSource(option.value)}
                                        className={cn(
                                          "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition-all",
                                          active
                                            ? "border-slate-900 bg-slate-900 text-white shadow-[0_12px_24px_-18px_rgba(15,23,42,0.75)]"
                                            : "border-slate-200/80 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                                        )}
                                      >
                                        <Icon className="h-4 w-4" />
                                        {option.label}
                                      </button>
                                    );
                                  })}
                                </div>

                                <div className="mt-4 space-y-2">
                                  <Label htmlFor="skill-release-url">更新链接</Label>
                                  <Input
                                    id="skill-release-url"
                                    value={releaseImportUrlValue}
                                    onChange={(event) => setReleaseImportUrlValue(event.target.value)}
                                    placeholder={getImportUrlPlaceholder()}
                                    aria-invalid={Boolean(releaseImportUrlError)}
                                    className={cn(
                                      "h-11 rounded-2xl bg-white/95",
                                      releaseImportUrlError
                                        ? "border-rose-200/90 text-rose-700 focus-visible:border-rose-300 focus-visible:ring-rose-100"
                                        : "border-slate-200/80"
                                    )}
                                  />
                                  <p className={cn("text-xs", releaseImportUrlError ? "font-medium text-rose-600" : "text-slate-500")}>
                                    {releaseImportUrlError || getImportUrlHint(releaseImportUrlSource)}
                                  </p>
                                </div>
                              </div>
                            </TabsContent>
                          </Tabs>
                        </>
                      ) : null}

                      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.08fr)_minmax(380px,0.92fr)]">
                        <div className="space-y-5">
                          <div className="space-y-4 rounded-[22px] border border-slate-200/80 bg-slate-50/65 p-4">
                            <div className="space-y-1">
                              <div className="text-sm font-semibold text-slate-900">平台展示名称 / 描述</div>
                              <div className="text-xs leading-5 text-slate-500">
                                该名称与描述主要用于 技能广场、技能详情页等面向使用者的展示场景；默认复用当前展示名称和展示描述，可按本次发布需要调整。
                              </div>
                            </div>

                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-3">
                                <Label htmlFor="skill-release-display-name" className="text-sm text-slate-700">
                                  展示名称
                                </Label>
                                <span className="text-[11px] text-slate-400">
                                  {releaseDisplayNameInput.length}/100
                                </span>
                              </div>
                              <Input
                                id="skill-release-display-name"
                                value={releaseDisplayNameInput}
                                maxLength={100}
                                onChange={(event) => setReleaseDisplayNameInput(event.target.value)}
                                placeholder="建议填写中文名称，不填则沿用当前展示名称"
                                className="h-11 rounded-2xl border-slate-200/80 bg-white/95"
                              />
                            </div>

                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-3">
                                <Label htmlFor="skill-release-display-description" className="text-sm text-slate-700">
                                  展示描述
                                </Label>
                                <span className="text-[11px] text-slate-400">
                                  {releaseDisplayDescriptionInput.length}/500
                                </span>
                              </div>
                              <Textarea
                                id="skill-release-display-description"
                                value={releaseDisplayDescriptionInput}
                                maxLength={500}
                                onChange={(event) => setReleaseDisplayDescriptionInput(event.target.value)}
                                placeholder="建议填写中文易懂的描述，不填则沿用当前展示描述"
                                className="min-h-[128px] rounded-[22px] border-slate-200/80 bg-white/95"
                              />
                            </div>
                          </div>

                          {!isPublishRelease ? (
                            <div className="grid gap-5 lg:grid-cols-[minmax(220px,0.42fr)_minmax(0,1fr)]">
                              <div className="space-y-2 rounded-[22px] border border-slate-200/80 bg-white/92 p-4">
                                <Label htmlFor="skill-update-version">版本号</Label>
                                <Input
                                  id="skill-update-version"
                                  value={updateVersionInput}
                                  onChange={(event) => setUpdateVersionInput(event.target.value)}
                                  placeholder="例如 1.1 或 1.1.2"
                                  aria-invalid={Boolean(updateVersionError)}
                                  className={cn(
                                    "h-11 rounded-2xl bg-white/95",
                                    updateVersionError
                                      ? "border-rose-200/90 text-rose-700 focus-visible:border-rose-300 focus-visible:ring-rose-100"
                                      : "border-slate-200/80"
                                  )}
                                />
                                <p
                                  className={cn(
                                    "text-xs",
                                    updateVersionError ? "font-medium text-rose-600" : "text-slate-500"
                                  )}
                                >
                                  {updateVersionError ||
                                    `当前版本 ${formatSkillVersion(updateCurrentVersion)}，支持 \`1.1\` 或 \`1.1.2\` 这类格式。`}
                                </p>
                              </div>

                              <div className="space-y-2 rounded-[22px] border border-slate-200/80 bg-white/92 p-4">
                                <Label htmlFor="skill-release-notes">发布说明</Label>
                                <Textarea
                                  id="skill-release-notes"
                                  value={releaseNotesInput}
                                  onChange={(event) => setReleaseNotesInput(event.target.value)}
                                  placeholder="请说明本次发布/更新新增了什么、修复了什么、是否有兼容性影响。"
                                  className="min-h-[124px] rounded-[22px] border-slate-200/80 bg-white/95 px-4 py-3 text-sm leading-6"
                                />
                                <p className="text-xs text-slate-500">
                                  类似提交 PR 时的说明，便于审核人快速判断本次变更内容。
                                </p>
                              </div>
                            </div>
                          ) : null}
                        </div>

                        <div className="space-y-5">
                          <div className="rounded-[24px] border border-slate-200/80 bg-white/92 p-5 shadow-[0_22px_42px_-34px_rgba(15,23,42,0.16)]">
                            <div className="space-y-3">
                              <Label>发布范围</Label>
                              <div className="grid gap-3 md:grid-cols-2">
                                {PUBLISH_SCOPE_OPTIONS.map((option) => {
                                  const Icon = option.icon;
                                  const active = releaseScope === option.value;

                                  return (
                                    <button
                                      key={option.value}
                                      type="button"
                                      onClick={() => setReleaseScope(option.value)}
                                      className={cn(
                                        "rounded-[20px] border px-4 py-4 text-left transition-all",
                                        active
                                          ? "border-slate-900 bg-slate-950 text-white shadow-[0_22px_42px_-28px_rgba(15,23,42,0.45)]"
                                          : "border-slate-200/80 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                                      )}
                                    >
                                      <div className="flex items-start gap-3">
                                        <div
                                          className={cn(
                                            "flex h-10 w-10 items-center justify-center rounded-[14px] border",
                                            active
                                              ? "border-white/20 bg-white/10 text-white"
                                              : "border-slate-200/80 bg-slate-50 text-slate-600"
                                          )}
                                        >
                                          <Icon className="h-4 w-4" />
                                        </div>
                                        <div className="space-y-1">
                                          <div className="text-sm font-semibold">{option.label}</div>
                                          <div className={cn("text-xs leading-5", active ? "text-slate-200" : "text-slate-500")}>
                                            {option.hint}
                                          </div>
                                        </div>
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>

                          <div className="space-y-2 rounded-[24px] border border-slate-200/80 bg-white/92 p-5 shadow-[0_22px_42px_-34px_rgba(15,23,42,0.16)]">
                            <Label htmlFor="skill-release-category">Skill类型</Label>
                            <Select
                              value={releaseCategory}
                              onValueChange={setReleaseCategory}
                              options={CATEGORY_OPTIONS}
                              className="h-11 rounded-2xl border-slate-200/80 bg-white/95"
                            />
                            <p className="text-xs text-slate-500">发布后会按该类型进入 技能广场对应分类。</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <DialogFooter className="border-t border-slate-200/70 px-6 py-4">
                      <Button
                        variant="outline"
                        className="rounded-2xl border-slate-200/80 bg-white hover:bg-slate-50"
                        onClick={() => {
                          setUpdateDialogOpen(false);
                          resetReleaseDraft();
                        }}
                      >
                        取消
                      </Button>
                      <Button
                        className="rounded-2xl bg-slate-950 text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                        onClick={handleSubmitRelease}
                        disabled={!canSubmitRelease}
                      >
                        {releaseRemoteImportLoading ? (
                          <LoaderCircle className="h-4 w-4 animate-spin" />
                        ) : releaseMode === "publish" ? (
                          <Rocket className="h-4 w-4" />
                        ) : (
                          <Upload className="h-4 w-4" />
                        )}
                        提交审核
                      </Button>
                    </DialogFooter>
                  </div>
                </DialogContent>
              </Dialog>
	            </>
          ) : (
            <Card className="overflow-hidden rounded-[30px] border-slate-200/80 bg-[linear-gradient(180deg,rgba(255,255,255,0.96),rgba(248,250,252,0.92))] shadow-[0_28px_60px_-46px_rgba(15,23,42,0.32)] backdrop-blur-sm">
              <CardHeader className="gap-4 border-b border-slate-200/70 bg-[radial-gradient(circle_at_top_left,rgba(224,242,254,0.4),transparent_32%),linear-gradient(180deg,rgba(255,255,255,0.94),rgba(248,250,252,0.92))] pb-6">
                <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                  <div className="space-y-2">
                    <CardTitle className="skills-display text-[1.85rem] text-slate-950">
                      技能管理
                    </CardTitle>
                    <CardDescription className="max-w-2xl leading-6 text-slate-500">
                      支持导入本地压缩包或 URL 链接，继续编辑文件内容、保存修改，并发布到 技能广场。
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Select
                      value={selectedSkillId}
                      onValueChange={selectSkill}
                      options={[
                        { value: ALL_SKILLS_VALUE, label: "全部" },
                        ...mySkills.map((skill) => ({
                          value: skill.id,
                          label: `${skill.name}${skill.dirty ? " · 未保存" : ""}`,
                        })),
                      ]}
                      className="w-[240px] rounded-2xl border-white bg-white/80 shadow-sm"
                    />
                    <Button
                      variant="outline"
                      className="rounded-2xl border-white bg-white/85 shadow-sm hover:bg-white"
                      onClick={openImportDialog}
                    >
                      <Upload className="h-4 w-4" />
                      导入技能
                    </Button>
                    <Button
                      variant="outline"
                      className="rounded-2xl border-white bg-white/85 shadow-sm hover:bg-white"
                      onClick={handleSave}
                      disabled={!activeSkill}
                    >
                      <Save className="h-4 w-4" />
                      保存
                    </Button>
                    <Button
                      className="rounded-2xl bg-slate-900 text-white shadow-[0_18px_30px_-24px_rgba(15,23,42,0.75)] hover:bg-slate-800"
                      onClick={handlePublish}
                      disabled={!activeSkill}
                    >
                      <Rocket className="h-4 w-4" />
                      发布到技能广场
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                {activeSkill ? (
                  <div className="grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
                  <aside className="rounded-[28px] border border-white/85 bg-white/82 p-4 shadow-[0_24px_50px_-36px_rgba(15,23,42,0.28)] backdrop-blur-sm">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-slate-950">文件列表</div>
                        <div className="mt-1 text-xs text-slate-500">
                          {isAllSkillsSelected
                            ? `${mySkills.length} 个技能 · ${totalMySkillFileCount} 个文件`
                            : `${activeSkill.files.length} 个文件 · 最近保存于 ${activeSkill.updatedAt}（${activeSkill.updatedBy}）`}
                        </div>
                      </div>
                      <Button variant="outline" size="icon" onClick={handleAddFile}>
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="relative mt-4">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        value={fileSearch}
                        onChange={(event) => setFileSearch(event.target.value)}
                        placeholder="Search files..."
                        className="rounded-2xl border-white bg-slate-50/90 pl-9 shadow-inner shadow-slate-200/50"
                      />
                    </div>

                    <div className="mt-4 rounded-[22px] border border-slate-200/80 bg-slate-50/70 p-2">
                      {isAllSkillsSelected ? (
                        <div className="rounded-lg px-2 py-2 text-sm font-medium text-slate-900">
                          全部技能
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-slate-900">
                          <FolderOpen className="h-4 w-4 text-sky-600" />
                          <span className="truncate">{activeSkill.name}</span>
                        </div>
                      )}

                      <div className="mt-1 space-y-0.5">
                        {fileTree.length > 0 ? (
                          renderTree(fileTree)
                        ) : (
                          <div className="px-2 py-6 text-center text-sm text-slate-500">
                            没有匹配的文件
                          </div>
                        )}
                      </div>
                    </div>
                  </aside>

                  <div className="space-y-4">
                    <div className="rounded-[28px] border border-white/85 bg-white/86 p-5 shadow-[0_24px_50px_-36px_rgba(15,23,42,0.28)] backdrop-blur-sm">
                      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px]">
                        <div className="space-y-2">
                          <Label>技能名称</Label>
                          <Input
                            value={activeSkill.name}
                            onChange={(event) => updateActiveSkillField("name", event.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>类目</Label>
                          <Select
                            value={activeSkill.category}
                            onValueChange={(value) => updateActiveSkillField("category", value)}
                            options={CATEGORY_OPTIONS}
                          />
                        </div>
                        <div className="space-y-2 lg:col-span-2">
                          <Label>技能描述</Label>
                          <Textarea
                            value={activeSkill.description}
                            onChange={(event) =>
                              updateActiveSkillField("description", event.target.value)
                            }
                            className="min-h-24"
                          />
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <Badge variant="outline" className="border-slate-200 bg-slate-50 text-slate-700">
                          来源：
                          {activeSkill.source === "template"
                            ? "模板"
                            : activeSkill.source === "imported"
                              ? "导入"
                              : "空白"}
                        </Badge>
                        <span
                          className={cn(
                            SKILL_STATUS_ARCO_TAG_FRAME,
                            getSkillStatusArcoTagClass(activeSkill.status)
                          )}
                        >
                          {activeSkill.status === "published"
                            ? "已发布"
                            : activeSkill.status === "reviewing"
                              ? "审核中"
                              : activeSkill.status === "reviewFailed"
                                ? "审核失败"
                                : "草稿"}
                        </span>
                        {activeSkill.dirty ? (
                          <Badge variant="outline" className="border-rose-200 bg-rose-50 text-rose-700">
                            未保存修改
                          </Badge>
                        ) : null}
                      </div>
                    </div>

                    <div className="overflow-hidden rounded-[28px] border border-white/85 bg-white/88 shadow-[0_24px_50px_-36px_rgba(15,23,42,0.28)] backdrop-blur-sm">
                      <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-200/70 bg-slate-50/80 px-3 py-2">
                        {activeSkill.openFileIds.map((fileId) => {
                          const file = activeSkill.files.find((item) => item.id === fileId);
                          if (!file) {
                            return null;
                          }

                          const isActive = file.id === activeSkill.activeFileId;
                          const FileIcon = fileIcon(file.path);

                          return (
                            <div
                              key={file.id}
                              className={cn(
                                "flex items-center gap-2 rounded-t-2xl border px-3 py-2 text-sm transition-colors",
                                isActive
                                  ? "border-slate-200 bg-white text-slate-950 shadow-sm"
                                  : "border-transparent bg-transparent text-slate-500 hover:text-slate-800"
                              )}
                            >
                              <button
                                type="button"
                                onClick={() => selectFile(file.id, activeSkill.id)}
                                className="flex items-center gap-2"
                              >
                                <FileIcon className="h-4 w-4" />
                                <span>
                                  {isAllSkillsSelected
                                    ? `${activeSkill.name}/${file.path.split("/").slice(-1)[0]}`
                                    : file.path.split("/").slice(-1)[0]}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => closeFile(file.id, activeSkill.id)}
                                className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {activeFile ? (
                        <>
                          <div className="border-b border-slate-200/70 bg-white/90 px-4 py-3 text-sm text-slate-500">
                            当前文件：
                            <span className="font-medium text-slate-900">
                              {isAllSkillsSelected ? `${activeSkill.name}/${activeFile.path}` : activeFile.path}
                            </span>
                          </div>
                          <Textarea
                            value={activeFile.content}
                            onChange={(event) => updateActiveFileContent(event.target.value)}
                            spellCheck={false}
                            className="min-h-[560px] rounded-none border-0 bg-white/70 px-4 py-4 font-mono text-[13px] leading-6 shadow-none focus-visible:ring-0"
                          />
                          <div className="flex items-center justify-between border-t border-slate-200/70 bg-slate-50/80 px-4 py-2 text-xs text-slate-500">
                            <span>
                              {isAllSkillsSelected ? `${activeSkill.name}/${activeFile.path}` : activeFile.path}
                            </span>
                            <span>
                              {activeFileLineCount} 行 / {activeFileCharCount} 字符
                            </span>
                          </div>
                        </>
                      ) : (
                        <div className="flex min-h-[420px] items-center justify-center px-6 text-sm text-slate-500">
                          从左侧文件列表选择一个文件开始编辑。
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-[28px] border border-dashed border-slate-200/90 bg-white/80 px-6 py-12 text-center text-sm text-slate-500 shadow-[0_24px_50px_-40px_rgba(15,23,42,0.2)]">
                  还没有任何技能，先导入一个本地压缩包或 URL 链接吧。
                </div>
              )}
            </CardContent>
          </Card>
          )}
          </TabsContent>
        ) : null}
      </Tabs>

      <SkillCreateModal
        open={createModalOpen}
        onOpenChange={(open) => {
          setCreateModalOpen(open);
          if (!open) {
            resetImportDraft();
          }
        }}
        fileName={localImportFile?.name ?? localImportValidation.fileName}
        validationStatus={localImportValidation.status}
        validationError={localImportValidation.errors[0]}
        parsedName={localImportValidation.manifest?.name}
        parsedDescription={localImportValidation.manifest?.description}
        onPickFile={() => importInputRef.current?.click()}
        onDropFile={processLocalImportFile}
        onClearFile={() => {
          setLocalImportFile(null);
          setLocalImportValidation({
            status: "idle",
            errors: [],
            fileName: "",
          });
          setLocalImportDisplayName("");
          setLocalImportDisplayDescription("");
          setLocalImportUsageInstructions("");
        }}
        onConfirm={handleConfirmCreateModal}
      />

      <style jsx>{`
        .skills-page {
          --skills-display-font: "Songti SC", "Noto Serif SC", "STSong", serif;
          --skills-body-font: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
          font-family: var(--skills-body-font);
        }

        .skills-hub-cecloud {
          --skills-display-font: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
        }

        .skills-display {
          font-family: var(--skills-display-font);
          letter-spacing: -0.04em;
        }

        .skills-hub-cecloud .skills-display {
          letter-spacing: -0.02em;
        }

        .skills-ambient-orb {
          animation: skillsFloat 16s ease-in-out infinite;
          will-change: transform;
        }

        .skills-ambient-orb-delay {
          animation-delay: -5s;
        }

        .skills-ambient-orb-slow {
          animation-duration: 22s;
        }

        .skills-card-orb {
          transition: transform 320ms ease, opacity 320ms ease;
        }

        .skills-marketplace-card:hover .skills-card-orb {
          opacity: 0.92;
          transform: scale(1.08);
        }

        .skills-stagger {
          animation: skillsRise 0.72s both;
        }

        @keyframes skillsFloat {
          0%,
          100% {
            transform: translate3d(0, 0, 0) scale(1);
          }
          50% {
            transform: translate3d(0, -14px, 0) scale(1.06);
          }
        }

        @keyframes skillsRise {
          from {
            opacity: 0;
            transform: translate3d(0, 18px, 0);
          }
          to {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }
      `}</style>
    </div>
  );
}
