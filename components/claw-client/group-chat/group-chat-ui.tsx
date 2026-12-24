"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Bot, Box, Building2, Check, ChevronRight, Flame, Minus, Network, Search, Share2, Star, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { KIND_BADGE_CLASS } from "@/components/agentos/shared/agent-fields";
import { AgentSourceBadge } from "@/components/agentos/shared/agent-source-badge";
import { Checkbox } from "@/components/ui/checkbox";
import { AGENT_KINDS, agentSource } from "@/lib/agentos/agent-kinds";
import { getAgentAvatarSrc } from "@/lib/mock/my-claw/agents";
import { MY_CLAW_BRAND_ICON_SRC } from "@/lib/mock/my-claw/branding";
import { cn } from "@/lib/utils";
import {
  CURRENT_USER_ID,
  PUBLISHED_AGENTS,
  TENANT_USERS,
  VISIBLE_SCOPES,
  findUserByAccount,
  getUser,
  publishedAgentKind,
  type PublishedAgent,
  type PublishedAgentKind,
  type TenantUser,
} from "./group-chat-data";

/* ---------- 基础元素（样式取自 Figma「对话 & 群聊」页） ---------- */

export function PersonAvatar({ userId, size = 32, className }: { userId: string; size?: number; className?: string }) {
  const name = getUser(userId)?.name ?? "?";
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full bg-[#292f42] font-semibold text-white", className)}
      style={{ width: size, height: size, fontSize: size >= 32 ? 14 : 12 }}
      aria-hidden="true"
    >
      {name.slice(0, 1)}
    </span>
  );
}

export function PersonalClawAvatar({ size = 28 }: { size?: number }) {
  return (
    <Image
      src={MY_CLAW_BRAND_ICON_SRC}
      alt=""
      width={size}
      height={size}
      className="shrink-0 rounded-full border border-[#ebeef5] bg-white object-cover"
      style={{ width: size, height: size }}
    />
  );
}

export function PublishedClawAvatar({ size = 28 }: { size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#eef3ff] text-[#184ff2]"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <Bot style={{ width: size * 0.55, height: size * 0.55 }} strokeWidth={1.75} />
    </span>
  );
}

/** 已发布智能体头像：和智能体广场用同一套插画头像（按 id 稳定分配）。 */
export function PublishedAgentAvatar({ agentId, kind, size = 28 }: { agentId?: string; kind?: PublishedAgentKind; size?: number }) {
  const resolved = kind ?? publishedAgentKind(agentId);
  const src = agentId ? getAgentAvatarSrc(agentId) : undefined;
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        aria-hidden="true"
        className="shrink-0 rounded-[8px] border border-blue-100/80 bg-[#eef4ff] object-cover"
        style={{
          width: size,
          height: size,
          borderRadius: Math.max(6, size * 0.22),
        }}
      />
    );
  }
  const Icon = resolved === "multi" ? Network : Bot;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-[8px]",
        resolved === "multi" ? "bg-[#f1edff] text-[#7b61ff]" : "bg-[#eef3ff] text-[#184ff2]",
      )}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <Icon style={{ width: size * 0.55, height: size * 0.55 }} strokeWidth={1.75} />
    </span>
  );
}

/** 已发布智能体的类型标签。 */
export function AgentKindTag({ agentId, kind }: { agentId?: string; kind?: PublishedAgentKind }) {
  const resolved = kind ?? publishedAgentKind(agentId);
  return (
    <span
      className={cn(
        "inline-flex h-[20px] shrink-0 items-center rounded-[4px] px-1.5 text-[12px] leading-none",
        resolved === "multi" ? "bg-[#f1edff] text-[#6a4fe8]" : resolved === "claw" ? "bg-[#eef3ff] text-[#184ff2]" : KIND_BADGE_CLASS[AGENT_KINDS[resolved].color],
      )}
    >
      {AGENT_KINDS[resolved].label}
    </span>
  );
}

/** 已发布智能体的来源和类型。 */
export function PublishedAgentBadges({ agentId }: { agentId?: string }) {
  const kind = publishedAgentKind(agentId);
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5">
      <AgentSourceBadge source={agentSource(kind)} />
      <AgentKindTag kind={kind} />
    </span>
  );
}

export function GroupAvatar({ name, color, size = 32 }: { name: string; color: string; size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{
        width: size,
        height: size,
        background: color,
        fontSize: Math.round(size * 0.42),
      }}
      aria-hidden="true"
    >
      {name.slice(0, 1) || "群"}
    </span>
  );
}

export function Tag({ children, tone = "gray" }: { children: React.ReactNode; tone?: "gray" | "blue" }) {
  return (
    <span
      className={cn(
        "inline-flex h-[20px] shrink-0 items-center rounded-[4px] border px-1.5 text-[12px] leading-none",
        tone === "blue" ? "border-[#184ff2] text-[#184ff2]" : "border-[#dfe2eb] text-[#646c85]",
      )}
    >
      {children}
    </span>
  );
}

export function DutyInput({
  value,
  onChange,
  onFocus,
  placeholder = "请输入群分工",
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  onFocus?: () => void;
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <input
      value={value}
      disabled={disabled}
      maxLength={40}
      onChange={(event) => onChange(event.target.value)}
      onFocus={onFocus}
      onClick={(event) => event.stopPropagation()}
      placeholder={placeholder}
      className="h-8 min-w-0 flex-1 border-b border-[#dfe2eb] bg-transparent px-2 text-[14px] text-[#292f42] outline-none transition-colors placeholder:text-[#9ca3b8] focus:border-[#184ff2] disabled:cursor-not-allowed"
    />
  );
}

/* ---------- 范围树：组织（可多级）+ 组织下的工作空间，复用管控端「组织管理 - 组织架构」的交互 ---------- */

export type MemberScope = { type: "org"; org: string } | { type: "project"; org: string; project: string };

function scopeKey(scope: MemberScope) {
  return scope.type === "org" ? `org:${scope.org}` : `project:${scope.org}/${scope.project}`;
}

function scopeName(scope: MemberScope) {
  return scope.type === "org" ? (scope.org.split("/").pop() ?? scope.org) : scope.project;
}

type ScopeNode = { scope: MemberScope; children: ScopeNode[] };

/** 由可见组织路径（如“总公司/市场部”）拼出组织树；工作空间挂在所属组织下面。 */
function buildScopeTree(): ScopeNode[] {
  const roots: ScopeNode[] = [];
  const index = new Map<string, ScopeNode>();
  const ensureOrg = (path: string): ScopeNode => {
    const found = index.get(path);
    if (found) return found;
    const node: ScopeNode = { scope: { type: "org", org: path }, children: [] };
    index.set(path, node);
    const parent = path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "";
    (parent ? ensureOrg(parent).children : roots).push(node);
    return node;
  };
  VISIBLE_SCOPES.forEach((item) => {
    const node = ensureOrg(item.org);
    item.projects.forEach((project) =>
      node.children.push({
        scope: { type: "project", org: item.org, project },
        children: [],
      }),
    );
  });
  return roots;
}

function ScopeTree({ value, onChange }: { value: MemberScope; onChange: (scope: MemberScope) => void }) {
  const tree = useMemo(() => buildScopeTree(), []);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(() => {
    const open = new Set<string>();
    const parts = value.org.split("/");
    parts.forEach((_, i) => open.add(`org:${parts.slice(0, i + 1).join("/")}`));
    return open;
  });
  const q = query.trim().toLowerCase();
  const hit = (node: ScopeNode): boolean => !q || scopeName(node.scope).toLowerCase().includes(q) || node.children.some(hit);

  const renderNode = (node: ScopeNode, depth: number) => {
    if (!hit(node)) return null;
    const key = scopeKey(node.scope);
    const hasChildren = node.children.length > 0;
    const isOpen = Boolean(q) || expanded.has(key);
    const isActive = key === scopeKey(value);
    const count = TENANT_USERS.filter((user) => inScope(user, node.scope)).length;
    const Icon = node.scope.type === "org" ? Building2 : Box;
    return (
      <div key={key}>
        <div className="flex h-9 items-center rounded-[6px] hover:bg-[#f5f7fc]" style={{ paddingLeft: depth * 16 }}>
          <button
            type="button"
            aria-label={isOpen ? "收起" : "展开"}
            onClick={() =>
              setExpanded((current) => {
                const next = new Set(current);
                if (next.has(key)) next.delete(key);
                else next.add(key);
                return next;
              })
            }
            className={cn("flex h-6 w-5 shrink-0 items-center justify-center text-[#646c85]", !hasChildren && "invisible")}
          >
            <ChevronRight className={cn("h-3.5 w-3.5 transition-transform", isOpen && "rotate-90")} />
          </button>
          <button
            type="button"
            onClick={() => {
              onChange(node.scope);
              if (hasChildren) setExpanded((current) => new Set(current).add(key));
            }}
            title={node.scope.type === "org" ? node.scope.org : `${node.scope.org} / ${node.scope.project}`}
            className={cn("flex min-w-0 flex-1 items-center gap-1.5 pr-2 text-left text-[14px]", isActive ? "text-[#184ff2]" : "text-[#292f42]")}
          >
            <Icon className={cn("h-3.5 w-3.5 shrink-0", isActive ? "text-[#184ff2]" : "text-[#9ca3b8]")} />
            <span className="truncate">{scopeName(node.scope)}</span>
            <span className={cn("shrink-0", isActive ? "text-[#184ff2]" : "text-[#9ca3b8]")}>({count})</span>
          </button>
        </div>
        {hasChildren && isOpen ? node.children.map((child) => renderNode(child, depth + 1)) : null}
      </div>
    );
  };

  const nodes = tree.map((node) => renderNode(node, 0)).filter(Boolean);
  return (
    <div className="flex min-w-0 flex-col">
      <div className="flex h-8 items-center gap-2 rounded-[8px] border border-[#cbd5e1] bg-white px-3 focus-within:border-[#184ff2]">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="搜索组织或工作空间"
          className="min-w-0 flex-1 bg-transparent text-[14px] text-[#292f42] outline-none placeholder:text-[#7f8c9f]"
        />
        <Search className="h-3.5 w-3.5 shrink-0 text-[#292f42]" />
      </div>
      <div className="mt-2 max-h-[180px] overflow-y-auto sm:max-h-[460px]">
        {nodes.length ? nodes : <p className="py-6 text-center text-[13px] text-[#9ca3b8]">没有匹配的组织或工作空间</p>}
      </div>
    </div>
  );
}

/* ---------- 选择成员：人 ---------- */

export type DutyMap = Record<string, string>;

function inScope(user: TenantUser, scope: MemberScope) {
  if (!user.visible) return false;
  return scope.type === "org" ? user.org === scope.org || user.org.startsWith(`${scope.org}/`) : user.projects.includes(scope.project);
}

export function PeoplePicker({
  selected,
  onChange,
  lockedIds = [],
  ownerId,
  description,
}: {
  /** userId → 群分工 */
  selected: DutyMap;
  onChange: (next: DutyMap) => void;
  /** 已在群里的人：显示为勾选且不可改 */
  lockedIds?: string[];
  ownerId?: string;
  description: string;
}) {
  const [scope, setScope] = useState<MemberScope>({
    type: "org",
    org: getUser(CURRENT_USER_ID)?.org ?? VISIBLE_SCOPES[0].org,
  });
  const [query, setQuery] = useState("");
  const [account, setAccount] = useState("");
  const [accountAdded, setAccountAdded] = useState<string[]>([]);
  const selectedIds = Object.keys(selected);
  const locked = new Set(lockedIds);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pinned = [ownerId, ...accountAdded].filter((id): id is string => Boolean(id));
    const scoped = TENANT_USERS.filter((user) => inScope(user, scope) && !pinned.includes(user.id));
    const list = [...pinned.map((id) => getUser(id)).filter((u): u is TenantUser => Boolean(u)), ...scoped];
    return q ? list.filter((user) => user.name.toLowerCase().includes(q) || user.account.includes(q)) : list;
  }, [accountAdded, ownerId, query, scope]);

  const toggle = (userId: string, force?: boolean) => {
    if (locked.has(userId) || userId === ownerId) return;
    const isOn = userId in selected;
    const nextOn = force ?? !isOn;
    if (nextOn === isOn) return;
    const next = { ...selected };
    if (nextOn) next[userId] = "";
    else delete next[userId];
    onChange(next);
  };

  const addByAccount = () => {
    const user = findUserByAccount(account);
    if (!user) {
      toast.error("没有找到这个账号，请输入完整的账号");
      return;
    }
    if (locked.has(user.id) || user.id in selected) {
      toast.message(`${user.name} 已经在列表里`);
    } else {
      onChange({ ...selected, [user.id]: "" });
      toast.success(`已添加 ${user.name}`);
    }
    setAccountAdded((current) => (current.includes(user.id) ? current : [user.id, ...current]));
    setAccount("");
  };

  return (
    <section className="rounded-[12px] border border-[#dfe2eb] px-5 py-4">
      <h2 className="text-[16px] font-semibold leading-6 text-[#292f42]">选择成员</h2>
      <p className="mt-1 text-[14px] leading-[22px] text-[#9ca3b8]">{description}</p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 text-[14px] text-[#646c85]">已选 {selectedIds.length + lockedIds.filter((id) => !(id in selected)).length}</span>
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            {[...lockedIds.filter((id) => !(id in selected)), ...selectedIds].map((id) => (
              <span key={id} className="group relative" title={getUser(id)?.name}>
                <PersonAvatar userId={id} size={24} />
                {!locked.has(id) && id !== ownerId ? (
                  <button
                    type="button"
                    onClick={() => toggle(id, false)}
                    aria-label={`移除 ${getUser(id)?.name ?? ""}`}
                    className="absolute -right-1 -top-1 hidden h-3.5 w-3.5 items-center justify-center rounded-full bg-[#184ff2] text-white group-hover:flex"
                  >
                    <Minus className="h-2.5 w-2.5" strokeWidth={3} />
                  </button>
                ) : null}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 grid overflow-hidden rounded-[12px] border border-[#dfe2eb] sm:grid-cols-[232px_minmax(0,1fr)]">
        <div className="min-w-0 border-b border-[#ebeef5] p-3 sm:border-b-0 sm:border-r">
          <ScopeTree value={scope} onChange={setScope} />
        </div>
        <div className="min-w-0 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className="min-w-0 truncate text-[14px] font-medium text-[#292f42]"
              title={scope.type === "org" ? scope.org : `${scope.org} / ${scope.project}`}
            >
              {scopeName(scope)}
            </span>
            <div className="flex h-8 w-[200px] max-w-full items-center gap-2 rounded-[8px] border border-[#cbd5e1] bg-white px-3 focus-within:border-[#184ff2]">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜索成员名称或账号"
                className="min-w-0 flex-1 bg-transparent text-[14px] text-[#292f42] outline-none placeholder:text-[#7f8c9f]"
              />
              <Search className="h-3.5 w-3.5 shrink-0 text-[#292f42]" />
            </div>
          </div>
          <div className="mt-3 max-h-[460px] space-y-2 overflow-y-auto">
            {rows.map((user) => {
              const isLocked = locked.has(user.id);
              const isOwner = user.id === ownerId;
              const checked = isLocked || isOwner || user.id in selected;
              return (
                <div
                  key={user.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => toggle(user.id)}
                  onKeyDown={(event) => {
                    if (event.key === " " || event.key === "Enter") {
                      event.preventDefault();
                      toggle(user.id);
                    }
                  }}
                  className={cn(
                    "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[12px] border border-[#dfe2eb] px-[17px] py-[15px] transition-colors sm:flex-nowrap",
                    isLocked || isOwner ? "cursor-default" : "cursor-pointer hover:bg-[#f5f7fc]",
                  )}
                >
                  <Checkbox
                    checked={checked}
                    disabled={isLocked || isOwner}
                    onClick={(event) => event.stopPropagation()}
                    onCheckedChange={(value) => toggle(user.id, value === true)}
                    className="size-[14px] rounded-[3px] border-[#c3c7d4] data-[state=checked]:border-[#184ff2] data-[state=checked]:bg-[#184ff2] disabled:opacity-40"
                  />
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:w-[260px] sm:flex-none sm:flex-nowrap">
                    <PersonAvatar userId={user.id} />
                    <span className="truncate text-[14px] text-[#292f42]">{user.name}</span>
                    {user.id === CURRENT_USER_ID ? <Tag>我</Tag> : null}
                    {user.id === ownerId ? <Tag tone="blue">群主</Tag> : null}
                    {isLocked && user.id !== ownerId && user.id !== CURRENT_USER_ID ? <Tag>已在群里</Tag> : null}
                    {!user.visible ? <Tag>按账号添加</Tag> : null}
                    {!user.hasClaw ? <Tag>未开通 Claw</Tag> : null}
                  </div>
                  {isLocked ? (
                    <span className="min-w-0 basis-full truncate pl-[30px] text-[13px] text-[#9ca3b8] sm:basis-auto sm:flex-1 sm:px-2">{user.org}</span>
                  ) : (
                    <div className="flex min-w-0 basis-full pl-[30px] sm:basis-auto sm:flex-1 sm:pl-0">
                      <DutyInput
                        value={selected[user.id] ?? ""}
                        onFocus={() => toggle(user.id, true)}
                        onChange={(duty) => onChange({ ...selected, [user.id]: duty })}
                      />
                    </div>
                  )}
                </div>
              );
            })}
            {!rows.length ? <p className="py-6 text-center text-[13px] text-[#9ca3b8]">当前范围内没有匹配的成员</p> : null}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-[8px] bg-[#f5f7fc] px-3 py-2">
        <UserPlus className="h-4 w-4 shrink-0 text-[#646c85]" />
        <span className="shrink-0 text-[13px] text-[#646c85]">不在上面的组织和工作空间内？</span>
        <input
          value={account}
          onChange={(event) => setAccount(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addByAccount();
            }
          }}
          placeholder="输入完整的账号添加"
          className="h-7 min-w-0 flex-1 rounded-[6px] border border-[#dfe2eb] bg-white px-2 text-[13px] text-[#292f42] outline-none placeholder:text-[#9ca3b8] focus:border-[#184ff2]"
        />
        <button
          type="button"
          onClick={addByAccount}
          disabled={!account.trim()}
          className="h-7 shrink-0 rounded-[6px] border border-[#dfe2eb] bg-white px-3 text-[13px] text-[#292f42] transition-colors hover:border-[#184ff2] hover:text-[#184ff2] disabled:cursor-not-allowed disabled:opacity-50"
        >
          添加
        </button>
      </div>
    </section>
  );
}

/* ---------- 选择成员：已发布智能体（Claw、多智能体和纳管的，卡片样式复用智能体广场） ---------- */

type AgentKindFilter = "all" | "claw" | "multi" | "connected";

const AGENT_KIND_TABS: Array<{ id: AgentKindFilter; label: string }> = [
  { id: "all", label: "全部" },
  { id: "claw", label: "Claw" },
  { id: "multi", label: "多智能体" },
  { id: "connected", label: "纳管智能体" },
];

function formatMetric(value?: number) {
  const n = Number(value) || 0;
  return n >= 10000 ? `${(n / 10000).toFixed(1)}万` : n.toLocaleString("zh-CN");
}

/** 和智能体广场的卡片同一套样式；底部动作从“调用”换成“添加进群”，选中后填群分工。 */
function PublishedAgentCard({
  agent,
  checked,
  locked,
  duty,
  onToggle,
  onDutyChange,
}: {
  agent: PublishedAgent;
  checked: boolean;
  locked: boolean;
  duty: string;
  onToggle: () => void;
  onDutyChange: (duty: string) => void;
}) {
  return (
    <article
      className={cn(
        "group relative flex min-h-[200px] flex-col overflow-hidden rounded-xl border bg-white p-5 transition-all duration-200 hover:shadow-[0_8px_24px_rgba(15,23,42,0.08)]",
        checked && !locked ? "border-[#2773ff] shadow-[0_0_0_1px_rgba(39,115,255,0.24)]" : "border-slate-200 hover:border-slate-300/80",
      )}
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <PublishedAgentAvatar agentId={agent.id} kind={agent.kind} size={48} />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <h3 className="truncate text-[16px] font-semibold leading-6 text-slate-900">{agent.name}</h3>
            <PublishedAgentBadges agentId={agent.id} />
          </div>
          <div className="mt-1 flex min-w-0 items-center gap-2 text-[12px] leading-4 text-slate-400">
            <span className="truncate">@{agent.author || "平台"}</span>
            {agent.updatedAt ? (
              <>
                <span aria-hidden="true" className="h-3 w-px shrink-0 bg-slate-200" />
                <span className="shrink-0">{agent.updatedAt} 更新</span>
              </>
            ) : null}
          </div>
        </div>
      </div>

      <p className="mt-3.5 line-clamp-2 min-h-[44px] text-[14px] leading-[22px] text-slate-500" title={agent.description}>
        {agent.description}
      </p>

      {agent.tags.length ? (
        <div className="mt-3 flex min-h-6 flex-wrap items-center gap-1.5">
          {agent.tags.map((tag) => (
            <span key={tag} className="rounded bg-[#f3f4f6] px-2 py-0.5 text-[11px] font-medium text-slate-500">
              {tag}
            </span>
          ))}
        </div>
      ) : (
        <div className="mt-3 min-h-6" />
      )}

      <div className="mt-auto flex items-center justify-between gap-3 pt-4">
        {checked && !locked ? (
          <DutyInput value={duty} onChange={onDutyChange} />
        ) : (
          <div className="flex min-w-0 items-center gap-4 text-[12px] text-slate-500">
            {agent.kind === "claw" ? (
              <>
                <span className="inline-flex items-center gap-1" title="收藏量">
                  <Star className="h-4 w-4" strokeWidth={1.6} />
                  <span className="tabular-nums text-slate-600">{formatMetric(agent.favoriteCount)}</span>
                </span>
                <span className="inline-flex items-center gap-1" title="使用量">
                  <Flame className="h-4 w-4" strokeWidth={1.6} />
                  <span className="tabular-nums text-slate-600">{formatMetric(agent.usageCount)}</span>
                </span>
              </>
            ) : null}
            <span className="inline-flex items-center" title="分享">
              <Share2 className="h-4 w-4" strokeWidth={1.6} />
            </span>
          </div>
        )}
        <button
          type="button"
          aria-pressed={checked}
          disabled={locked}
          onClick={onToggle}
          className={cn(
            "inline-flex h-8 min-w-[68px] shrink-0 items-center justify-center gap-1 rounded-md px-3.5 text-[13px] font-medium transition-all duration-150",
            locked
              ? "cursor-default bg-slate-100 text-slate-400"
              : checked
                ? "bg-[#e8f0fb] text-[#2773ff] shadow-[0_0_0_1px_rgba(39,115,255,0.24)]"
                : "bg-[#2773ff] text-white hover:bg-[#1f63e6]",
          )}
        >
          {locked ? (
            "已在群里"
          ) : checked ? (
            <>
              <Check className="h-3.5 w-3.5" />
              已添加
            </>
          ) : (
            "添加"
          )}
        </button>
      </div>
    </article>
  );
}

export function PublishedAgentPicker({
  selected,
  onChange,
  lockedIds = [],
}: {
  /** agentId → 群分工 */
  selected: DutyMap;
  onChange: (next: DutyMap) => void;
  lockedIds?: string[];
}) {
  const [kind, setKind] = useState<AgentKindFilter>("all");
  const [query, setQuery] = useState("");
  const locked = new Set(lockedIds);
  const toggle = (id: string) => {
    if (locked.has(id)) return;
    const next = { ...selected };
    if (id in next) delete next[id];
    else next[id] = "";
    onChange(next);
  };
  const count = Object.keys(selected).length;
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PUBLISHED_AGENTS.filter((agent) => (kind === "all" || agent.kind === kind || agentSource(agent.kind) === kind) && (!q || agent.name.toLowerCase().includes(q)));
  }, [kind, query]);

  return (
    <section className="rounded-[12px] border border-[#dfe2eb] px-5 py-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[16px] font-semibold leading-6 text-[#292f42]">已发布智能体</h2>
        <span className="shrink-0 text-[14px] text-[#646c85]">已选 {count}</span>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <nav className="flex flex-wrap items-center gap-0.5" aria-label="智能体类型筛选">
          {AGENT_KIND_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={kind === tab.id}
              onClick={() => setKind(tab.id)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1 text-[13px] leading-6 transition-colors",
                kind === tab.id ? "bg-[#eaf2ff] font-medium text-[#2773ff]" : "text-[#334155] hover:text-[#2773ff]",
              )}
            >
              {tab.label}
            </button>
          ))}
        </nav>
        <label className="relative flex w-full max-w-[260px] items-center sm:w-[260px]">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#2773ff]" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="输入智能体名称检索"
            autoComplete="off"
            className="h-9 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 text-[13px] text-[#292f42] outline-none placeholder:text-slate-400 focus:border-[#2773ff]"
          />
        </label>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        {rows.map((agent) => (
          <PublishedAgentCard
            key={agent.id}
            agent={agent}
            locked={locked.has(agent.id)}
            checked={locked.has(agent.id) || agent.id in selected}
            duty={selected[agent.id] ?? ""}
            onToggle={() => toggle(agent.id)}
            onDutyChange={(duty) => onChange({ ...selected, [agent.id]: duty })}
          />
        ))}
        {!rows.length ? (
          <div className="col-span-full rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
            未找到匹配的智能体，试试调整关键词或筛选条件。
          </div>
        ) : null}
      </div>
    </section>
  );
}
