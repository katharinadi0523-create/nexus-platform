"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Bot, Box, Building2, ChevronDown, Minus, Search, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { MY_CLAW_BRAND_ICON_SRC } from "@/lib/mock/my-claw/branding";
import { cn } from "@/lib/utils";
import {
  CURRENT_USER_ID,
  PUBLISHED_CLAWS,
  TENANT_USERS,
  VISIBLE_ORGS,
  VISIBLE_PROJECTS,
  findUserByAccount,
  getUser,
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

export function GroupAvatar({ name, color, size = 32 }: { name: string; color: string; size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, background: color, fontSize: Math.round(size * 0.42) }}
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

/* ---------- 第一级：组织 / 工作空间选择器（对齐 AF 应用广场左上角） ---------- */

export type MemberScope = { type: "org" | "project"; name: string };

function ScopeTile({ type, active }: { type: MemberScope["type"]; active?: boolean }) {
  const Icon = type === "org" ? Building2 : Box;
  return (
    <span
      className={cn(
        "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] text-white",
        active ? "bg-[linear-gradient(135deg,#4d8bff,#184ff2)]" : "bg-[#9ca3b8]",
      )}
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={2} />
    </span>
  );
}

export function ScopeSelector({ value, onChange }: { value: MemberScope; onChange: (scope: MemberScope) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const orgs = VISIBLE_ORGS.filter((name) => name.toLowerCase().includes(q));
  const projects = VISIBLE_PROJECTS.filter((name) => name.toLowerCase().includes(q));
  const pick = (scope: MemberScope) => {
    onChange(scope);
    setOpen(false);
    setQuery("");
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex h-8 max-w-[240px] items-center gap-2 rounded-[8px] border bg-white pl-1.5 pr-2 text-[14px] text-[#292f42] transition-colors",
            open ? "border-[#184ff2]" : "border-[#dfe2eb] hover:border-[#c3c7d4]",
          )}
        >
          <ScopeTile type={value.type} active />
          <span className="min-w-0 flex-1 truncate">{value.name}</span>
          <ChevronDown className={cn("h-4 w-4 shrink-0 text-[#292f42] transition-transform", open && "rotate-180")} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={6} className="w-[300px] rounded-[12px] border border-[#ebeef5] p-3 shadow-[0_10px_30px_rgba(15,19,31,0.10)]">
        <div className="flex h-9 items-center gap-2 rounded-[8px] border border-[#c3c7d4] px-3 focus-within:border-[#184ff2]">
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="输入组织或工作空间名称搜索"
            className="min-w-0 flex-1 bg-transparent text-[14px] text-[#292f42] outline-none placeholder:text-[#9ca3b8]"
          />
          <Search className="h-4 w-4 shrink-0 text-[#292f42]" />
        </div>
        <div className="mt-2 max-h-[320px] overflow-y-auto">
          {orgs.length ? <div className="px-2 pb-1 pt-2 text-[12px] text-[#9ca3b8]">组织</div> : null}
          {orgs.map((name) => (
            <button key={name} type="button" onClick={() => pick({ type: "org", name })} className={cn("flex h-10 w-full items-center gap-3 rounded-[8px] px-2 text-left text-[14px] text-[#292f42] hover:bg-[#f5f7fc]", value.type === "org" && value.name === name && "bg-[#f5f7fc] text-[#184ff2]")}>
              <ScopeTile type="org" />
              <span className="truncate">{name}</span>
            </button>
          ))}
          {projects.length ? <div className="px-2 pb-1 pt-2 text-[12px] text-[#9ca3b8]">工作空间</div> : null}
          {projects.map((name) => (
            <button key={name} type="button" onClick={() => pick({ type: "project", name })} className={cn("flex h-10 w-full items-center gap-3 rounded-[8px] px-2 text-left text-[14px] text-[#292f42] hover:bg-[#f5f7fc]", value.type === "project" && value.name === name && "bg-[#f5f7fc] text-[#184ff2]")}>
              <ScopeTile type="project" />
              <span className="truncate">{name}</span>
            </button>
          ))}
          {!orgs.length && !projects.length ? <p className="py-6 text-center text-[13px] text-[#9ca3b8]">没有匹配的组织或工作空间</p> : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/* ---------- 选择成员：人 ---------- */

export type DutyMap = Record<string, string>;

function inScope(user: TenantUser, scope: MemberScope) {
  if (!user.visible) return false;
  return scope.type === "org" ? user.org === scope.name : user.projects.includes(scope.name);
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
  const [scope, setScope] = useState<MemberScope>({ type: "org", name: getUser(CURRENT_USER_ID)?.org ?? VISIBLE_ORGS[0] });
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
      toast.error("没有找到这个账号，请输入完整的账号或邮箱");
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
        <div className="flex items-center gap-2">
          <ScopeSelector value={scope} onChange={setScope} />
          <div className="flex h-8 w-[200px] items-center gap-2 rounded-[8px] border border-[#cbd5e1] bg-white px-3 focus-within:border-[#184ff2]">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索成员名称"
              className="min-w-0 flex-1 bg-transparent text-[14px] text-[#292f42] outline-none placeholder:text-[#7f8c9f]"
            />
            <Search className="h-3.5 w-3.5 shrink-0 text-[#292f42]" />
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-2">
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
                "flex items-center gap-4 rounded-[12px] border border-[#dfe2eb] px-[17px] py-[15px] transition-colors",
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
              <div className="flex w-[260px] min-w-0 shrink-0 items-center gap-2">
                <PersonAvatar userId={user.id} />
                <span className="truncate text-[14px] text-[#292f42]">{user.name}</span>
                {user.id === CURRENT_USER_ID ? <Tag>我</Tag> : null}
                {user.id === ownerId ? <Tag tone="blue">群主</Tag> : null}
                {isLocked && user.id !== ownerId && user.id !== CURRENT_USER_ID ? <Tag>已在群里</Tag> : null}
                {!user.visible ? <Tag>按账号添加</Tag> : null}
                {!user.hasClaw ? <Tag>未开通 Claw</Tag> : null}
              </div>
              {isLocked ? (
                <span className="min-w-0 flex-1 truncate px-2 text-[13px] text-[#9ca3b8]">{user.org}</span>
              ) : (
                <DutyInput
                  value={selected[user.id] ?? ""}
                  onFocus={() => toggle(user.id, true)}
                  onChange={(duty) => onChange({ ...selected, [user.id]: duty })}
                />
              )}
            </div>
          );
        })}
        {!rows.length ? <p className="py-6 text-center text-[13px] text-[#9ca3b8]">当前范围内没有匹配的成员</p> : null}
      </div>

      <div className="mt-3 flex items-center gap-2 rounded-[8px] bg-[#f5f7fc] px-3 py-2">
        <UserPlus className="h-4 w-4 shrink-0 text-[#646c85]" />
        <span className="shrink-0 text-[13px] text-[#646c85]">不在可选范围内？</span>
        <input
          value={account}
          onChange={(event) => setAccount(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addByAccount();
            }
          }}
          placeholder="输入完整的账号或邮箱"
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

/* ---------- 选择成员：已发布 Claw（平铺列表） ---------- */

export function PublishedClawPicker({
  selected,
  onChange,
  lockedIds = [],
}: {
  selected: DutyMap;
  onChange: (next: DutyMap) => void;
  lockedIds?: string[];
}) {
  const locked = new Set(lockedIds);
  const toggle = (id: string, force?: boolean) => {
    if (locked.has(id)) return;
    const isOn = id in selected;
    const nextOn = force ?? !isOn;
    if (nextOn === isOn) return;
    const next = { ...selected };
    if (nextOn) next[id] = "";
    else delete next[id];
    onChange(next);
  };
  const count = Object.keys(selected).length;

  return (
    <section className="rounded-[12px] border border-[#dfe2eb] px-5 py-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[16px] font-semibold leading-6 text-[#292f42]">已发布 Claw</h2>
        <span className="text-[14px] text-[#646c85]">已选 {count}</span>
      </div>
      <p className="mt-1 text-[14px] leading-[22px] text-[#9ca3b8]">组织内已发布的 Claw 可以作为群成员，被 @ 时用自己的配置干活，产物放进群工作空间</p>
      <div className="mt-4 space-y-2">
        {PUBLISHED_CLAWS.map((claw) => {
          const isLocked = locked.has(claw.id);
          const checked = isLocked || claw.id in selected;
          return (
            <div
              key={claw.id}
              role="button"
              tabIndex={0}
              onClick={() => toggle(claw.id)}
              onKeyDown={(event) => {
                if (event.key === " " || event.key === "Enter") {
                  event.preventDefault();
                  toggle(claw.id);
                }
              }}
              className={cn(
                "flex items-center gap-4 rounded-[12px] border border-[#dfe2eb] px-[17px] py-[13px] transition-colors",
                isLocked ? "cursor-default" : "cursor-pointer hover:bg-[#f5f7fc]",
              )}
            >
              <Checkbox
                checked={checked}
                disabled={isLocked}
                onClick={(event) => event.stopPropagation()}
                onCheckedChange={(value) => toggle(claw.id, value === true)}
                className="size-[14px] rounded-[3px] border-[#c3c7d4] data-[state=checked]:border-[#184ff2] data-[state=checked]:bg-[#184ff2] disabled:opacity-40"
              />
              <div className="flex w-[260px] min-w-0 shrink-0 items-center gap-2">
                <PublishedClawAvatar size={32} />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[14px] text-[#292f42]">{claw.name}</span>
                    {isLocked ? <Tag>已在群里</Tag> : null}
                  </div>
                  <p className="truncate text-[12px] leading-[18px] text-[#9ca3b8]" title={claw.description}>{claw.description}</p>
                </div>
              </div>
              {isLocked ? (
                <span className="min-w-0 flex-1" />
              ) : (
                <DutyInput
                  value={selected[claw.id] ?? ""}
                  onFocus={() => toggle(claw.id, true)}
                  onChange={(duty) => onChange({ ...selected, [claw.id]: duty })}
                />
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
