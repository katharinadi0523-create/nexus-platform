"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Boxes,
  Building2,
  CheckCircle2,
  ExternalLink,
  FileCode2,
  Hexagon,
  Link2,
  Loader2,
  Package,
  Search,
  ShoppingCart,
  Truck,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  buildBinding,
  demoIssueFromKey,
  maskKey,
  mockFetchSceneLibrary,
  MOCK_ONTOLOGY_SCENES,
  ONTOLOGY_KEY_GUIDE_URL,
  ONTOLOGY_PLATFORM_NAME,
  type OntologyBinding,
  type OntologyBindingScope,
  type OntologyScene,
  type OntologySceneTone,
} from "@/lib/mock/ontology-binding";
import { cn } from "@/lib/utils";

const TONE_CLASS: Record<OntologySceneTone, string> = {
  blue: "from-[#5b8cff] to-[#2f5bea]",
  indigo: "from-[#7c83ff] to-[#4b4fd6]",
  sky: "from-[#5cc3ff] to-[#2b8fe0]",
  teal: "from-[#43c6b8] to-[#1f8f87]",
  violet: "from-[#a17cff] to-[#6c47e0]",
};

const SCENE_ICON: Record<string, LucideIcon> = {
  "scene-2001": Building2,
  "scene-1001": ShoppingCart,
  "scene-1002": ShoppingCart,
  "scene-1003": Package,
  "scene-1004": Truck,
};

export function OntologySceneIcon({ scene, size = "md" }: { scene: Pick<OntologyScene, "id" | "tone">; size?: "md" | "lg" }) {
  const Icon = SCENE_ICON[scene.id] ?? Boxes;
  return (
    <div
      className={cn(
        "grid shrink-0 place-items-center rounded-lg bg-gradient-to-br text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]",
        TONE_CLASS[scene.tone],
        size === "lg" ? "h-12 w-12" : "h-11 w-11",
      )}
    >
      <Icon className={size === "lg" ? "h-6 w-6" : "h-5 w-5"} strokeWidth={1.8} />
    </div>
  );
}

const MAX_VISIBLE_ABILITY_TAGS = 14;

function AbilityTagRow({
  icon: Icon,
  label,
  count,
  names,
}: {
  icon: LucideIcon;
  label: string;
  count: number;
  names: string[];
}) {
  const visible = names.slice(0, MAX_VISIBLE_ABILITY_TAGS);
  const restCount = Math.max(0, names.length - visible.length);

  return (
    <div className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-start sm:gap-4">
      <div className="flex w-[104px] shrink-0 items-center gap-1.5 pt-0.5 text-[13px] text-[#292f42]">
        <Icon className="h-4 w-4 shrink-0 text-[#646c85]" strokeWidth={1.8} />
        <span>{label}</span>
        <span className="font-semibold text-[#0f131f] tabular-nums">{count}</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
        {names.length === 0 ? (
          <span className="text-[12px] text-[#9ca3b8]">无</span>
        ) : (
          <>
            {visible.map((name) => (
              <span
                key={name}
                className="inline-flex h-6 items-center rounded-[4px] border border-[#ebeef5] bg-[#f8f9fc] px-2 text-[12px] text-[#4a5169]"
              >
                {name}
              </span>
            ))}
            {restCount > 0 ? (
              <TooltipProvider delayDuration={120}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      className="inline-flex h-6 items-center rounded-[4px] border border-[#ebeef5] bg-[#f8f9fc] px-2 text-[12px] font-medium text-[#292f42] transition-colors hover:border-[#184ff2] hover:text-[#184ff2]"
                    >
                      +{restCount}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent
                    side="top"
                    className="max-h-[400px] max-w-[400px] overflow-y-auto rounded-[8px] border border-[#ebeef5] bg-white p-3 text-[#292f42] shadow-[0_8px_24px_rgba(15,19,31,0.12)]"
                  >
                    <div className="mb-2 text-[12px] font-semibold text-[#0f131f]">
                      全部{label}（{names.length}）
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {names.map((name) => (
                        <span
                          key={name}
                          className="inline-flex h-6 items-center rounded-[4px] border border-[#ebeef5] bg-[#f8f9fc] px-2 text-[12px] text-[#4a5169]"
                        >
                          {name}
                        </span>
                      ))}
                    </div>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

/** 本体能力：对象与行动的能力详情；较多内容以标签及“+N”形式收纳，hover 展示 tooltip。 */
export function OntologyAbilitySummary({
  scene,
}: {
  scene: Pick<OntologyScene, "description" | "objectNames" | "actionNames"> &
    Partial<Pick<OntologyScene, "objectCount" | "actionCount">>;
}) {
  return (
    <div className="divide-y divide-[#ebeef5] rounded-[8px] border border-[#ebeef5] bg-white px-4 py-1">
      <AbilityTagRow
        icon={Hexagon}
        label="对象"
        count={scene.objectCount ?? scene.objectNames.length}
        names={scene.objectNames}
      />
      <AbilityTagRow
        icon={Zap}
        label="行动"
        count={scene.actionCount ?? scene.actionNames.length}
        names={scene.actionNames}
      />
    </div>
  );
}

export function OntologyStatGrid({
  counts,
}: {
  counts: Pick<OntologyScene, "objectCount" | "linkCount" | "actionCount" | "functionCount">;
}) {
  const items: Array<{ label: string; value: number; icon: LucideIcon }> = [
    { label: "对象", value: counts.objectCount, icon: Hexagon },
    { label: "链接", value: counts.linkCount, icon: Link2 },
    { label: "行动", value: counts.actionCount, icon: Zap },
    { label: "函数", value: counts.functionCount, icon: FileCode2 },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className="flex min-w-0 items-center justify-between rounded-[8px] bg-[#f8f9fc] px-3.5 py-3"
          >
            <div className="flex flex-col gap-1">
              <Icon className="h-3.5 w-3.5 text-[#646c85]" strokeWidth={1.8} />
              <span className="whitespace-nowrap text-[12px] text-[#646c85]">{item.label}</span>
            </div>
            <span className="text-[20px] font-semibold tabular-nums text-[#0f131f]">{item.value}</span>
          </div>
        );
      })}
    </div>
  );
}

export interface OntologyBindingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  scope: OntologyBindingScope;
  /** 已有绑定：Key 以密文展示、场景库直接展开、描述可改 */
  initial?: OntologyBinding | null;
  onConfirm: (binding: OntologyBinding) => void;
}

export function OntologyBindingDialog({ open, onOpenChange, scope, initial, onConfirm }: OntologyBindingDialogProps) {
  const [keyInput, setKeyInput] = useState("");
  const [keyTail, setKeyTail] = useState<string | null>(initial?.keyTail ?? null);
  const [demoIssue, setDemoIssue] = useState(initial?.demoIssue);
  const [scenes, setScenes] = useState<OntologyScene[]>(initial ? MOCK_ONTOLOGY_SCENES : []);
  const [verifying, setVerifying] = useState(false);
  const [keyError, setKeyError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sceneId, setSceneId] = useState<string | null>(initial?.sceneId ?? null);
  const [description, setDescription] = useState(initial?.sceneDescription ?? "");
  const describeRef = useRef<HTMLDivElement | null>(null);
  const [noteOpen, setNoteOpen] = useState(Boolean(initial?.sceneDescription));
  const [bannerVisible, setBannerVisible] = useState(true);

  const isPersonal = scope === "personal";
  const scene = scenes.find((item) => item.id === sceneId) ?? null;
  const filteredScenes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scenes.filter((item) => !q || `${item.name}${item.description}`.toLowerCase().includes(q));
  }, [scenes, query]);

  useEffect(() => {
    if (scene && !initial) describeRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [scene, initial]);

  async function connect(raw: string) {
    const value = raw.trim();
    if (!value) return;
    setKeyError(null);
    setVerifying(true);
    const result = await mockFetchSceneLibrary(value);
    setVerifying(false);
    if (!result.ok) {
      setKeyError(result.reason);
      return;
    }
    setKeyTail(value.slice(-4));
    setDemoIssue(demoIssueFromKey(value));
    setKeyInput("");
    setScenes(result.scenes);
    setSceneId(null);
  }

  function resetKey() {
    setKeyTail(null);
    setScenes([]);
    setSceneId(null);
    setKeyError(null);
    setQuery("");
  }

  function handleConfirm() {
    if (!keyTail || !scene) return;
    onConfirm({ ...buildBinding(keyTail, scene, description.trim()), demoIssue });
  }

  const canConfirm = Boolean(keyTail && scene);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] w-[calc(100vw-32px)] max-w-[900px] flex-col gap-0 overflow-hidden rounded-[12px] border-[#ebeef5] p-0 sm:max-w-[900px]">
        <DialogHeader className="shrink-0 px-6 pb-3 pt-5 text-left">
          <DialogTitle className="text-[16px] font-semibold text-[#0f131f]">
            {initial ? "编辑本体" : "绑定本体"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {isPersonal
              ? "通过 API Key 连接本体构建与运营平台并选择场景库。"
              : "通过 API Key 连接本体构建与运营平台并选择场景库。"}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 pb-6 pt-1">
          {bannerVisible ? (
            <div className="flex items-center justify-between gap-3 rounded-[6px] bg-[#edf5ff] px-4 py-2.5 text-[12px] text-[#292f42]">
              <span>
                通过 API Key 连接「{ONTOLOGY_PLATFORM_NAME}」，并选择工作空间内的一个场景库进行绑定
              </span>
              <div className="flex shrink-0 items-center gap-3">
                <a
                  href={ONTOLOGY_KEY_GUIDE_URL}
                  onClick={(event) => event.preventDefault()}
                  className="inline-flex items-center gap-1 font-medium text-[#184ff2] hover:underline"
                >
                  如何获取 API Key
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => setBannerVisible(false)}
                  aria-label="关闭提示"
                  className="text-[#646c85] hover:text-[#0f131f]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : null}

          {/* 1. 连接平台 */}
          <section className="space-y-3">
            <h3 className="text-[14px] font-semibold text-[#0f131f]">连接平台</h3>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
              <label className="flex shrink-0 items-center gap-1 text-[13px] text-[#292f42] sm:w-[76px]">
                <span className="text-[#e52e2d]">*</span>
                <span>API Key</span>
              </label>
              {keyTail ? (
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <div className="flex h-9 min-w-0 flex-1 items-center justify-between gap-2 rounded-[6px] border border-[#dfe2eb] bg-white px-3">
                    <span className="truncate font-mono text-[13px] text-[#292f42]">{maskKey(keyTail)}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-[12px] font-medium text-[#0cbf92]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      连接成功
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={resetKey}
                    className="h-9 shrink-0 rounded-[6px] border-[#184ff2] px-4 text-[13px] text-[#184ff2] hover:bg-[#edf5ff]"
                  >
                    更换
                  </Button>
                </div>
              ) : (
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <Input
                    type="password"
                    value={keyInput}
                    onChange={(event) => setKeyInput(event.target.value)}
                    onPaste={(event) => {
                      const pasted = event.clipboardData.getData("text");
                      if (pasted.trim()) {
                        event.preventDefault();
                        setKeyInput(pasted.trim());
                        void connect(pasted);
                      }
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") void connect(keyInput);
                    }}
                    disabled={verifying}
                    placeholder={`粘贴在${ONTOLOGY_PLATFORM_NAME}创建的 API Key`}
                    autoComplete="off"
                    aria-label="API Key"
                    className="h-9 flex-1 rounded-[6px] border-[#dfe2eb] font-mono text-[13px]"
                  />
                  <Button
                    size="sm"
                    className="h-9 shrink-0 rounded-[6px] bg-[#184ff2] px-4 text-[13px] hover:bg-[#1442cc]"
                    onClick={() => void connect(keyInput)}
                    disabled={!keyInput.trim() || verifying}
                  >
                    {verifying ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : null}
                    {verifying ? "连接中" : "连接"}
                  </Button>
                </div>
              )}
            </div>
            {keyError ? (
              <div className="rounded-[6px] border border-[#fbd5d5] bg-[#fff5f5] px-3 py-2 text-[12px] text-[#b42318]">
                {keyError}
              </div>
            ) : null}
          </section>

          {/* 2. 选择场景库 */}
          <section ref={describeRef} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[14px] font-semibold text-[#0f131f]">选择场景库</h3>
              {keyTail && !scene ? (
                <label className="relative flex w-full items-center sm:w-[240px]">
                  <Input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="搜索场景名称或描述"
                    aria-label="搜索本体场景"
                    className="h-8 rounded-[6px] border-[#dfe2eb] pr-8 text-[12px]"
                  />
                  <Search className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[#9ca3b8]" />
                </label>
              ) : null}
            </div>

            {!keyTail ? (
              <div className="rounded-[10px] border border-dashed border-[#dfe2eb] bg-[#fafbff] px-4 py-8 text-center text-[13px] text-[#9ca3b8]">
                连接 API Key 后显示可绑定的场景库
              </div>
            ) : scene ? (
              <div className="rounded-[10px] border border-[#ebeef5] bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    {scene.id === "scene-1004" || scene.name.includes("供应") ? (
                      <Image
                        src="/claw-client/ontology-scene-supply.png"
                        alt={scene.name}
                        width={48}
                        height={48}
                        className="h-12 w-12 shrink-0 rounded-[10px] object-cover"
                      />
                    ) : (
                      <OntologySceneIcon scene={scene} size="lg" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <span className="text-[15px] font-semibold text-[#0f131f]">{scene.name}</span>
                        <span className="text-[12px] text-[#9ca3b8]">
                          {scene.updatedBy} 更新于 {scene.updatedAt}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[12px] text-[#646c85]">
                        {scene.description || "-"}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSceneId(null)}
                    className="h-8 shrink-0 rounded-[6px] border-[#dfe2eb] px-3 text-[12px] text-[#292f42]"
                  >
                    取消选择
                  </Button>
                </div>

                <div className="mt-4">
                  <OntologyStatGrid counts={scene} />
                </div>

                <div className="mt-4 space-y-2">
                  <div className="text-[13px] font-semibold text-[#0f131f]">能力详情</div>
                  <OntologyAbilitySummary scene={scene} />
                </div>

                <div className="mt-4 space-y-2">
                  <div className="text-[13px] font-semibold text-[#0f131f]">补充说明</div>
                  <Textarea
                    value={description}
                    maxLength={300}
                    onChange={(event) => {
                      setDescription(event.target.value);
                      if (!noteOpen) setNoteOpen(true);
                    }}
                    rows={3}
                    aria-label="补充说明"
                    className="rounded-[8px] border-[#dfe2eb] text-[13px] leading-6 placeholder:text-[#9ca3b8]"
                    placeholder="请输入补充说明，如：使用范围、注意事项"
                  />
                </div>
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {filteredScenes.map((item) => (
                  <article
                    key={item.id}
                    className="flex min-w-0 flex-col gap-3 rounded-[10px] border border-[#ebeef5] bg-white p-4 transition hover:border-[#184ff2]"
                  >
                    <div className="flex items-start gap-3">
                      <OntologySceneIcon scene={item} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[14px] font-semibold text-[#0f131f]">{item.name}</div>
                        <div className="truncate text-[12px] text-[#646c85]">{item.description || "-"}</div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 shrink-0 rounded-[6px] border-[#dfe2eb] px-3 text-[12px] text-[#292f42] hover:border-[#184ff2] hover:text-[#184ff2]"
                        onClick={() => setSceneId(item.id)}
                      >
                        选择
                      </Button>
                    </div>
                    <OntologyStatGrid counts={item} />
                    <div className="text-[11px] text-[#9ca3b8]">
                      {item.updatedBy} 更新于 {item.updatedAt}
                    </div>
                  </article>
                ))}
                {filteredScenes.length === 0 ? (
                  <div className="col-span-full rounded-[10px] border border-dashed border-[#dfe2eb] px-4 py-8 text-center text-[13px] text-[#9ca3b8]">
                    没有匹配的本体场景
                  </div>
                ) : null}
              </div>
            )}
          </section>
        </div>

        <DialogFooter className="shrink-0 flex-row justify-end gap-2 border-t border-[#ebeef5] px-6 py-3.5">
          <Button variant="outline" size="sm" className="h-8 rounded-[6px] border-[#dfe2eb] px-4" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            size="sm"
            className="h-8 rounded-[6px] bg-[#184ff2] px-5 text-white hover:bg-[#1442cc]"
            onClick={handleConfirm}
            disabled={!canConfirm}
          >
            确定
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
