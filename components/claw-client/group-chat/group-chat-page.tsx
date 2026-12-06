"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUp,
  AtSign,
  Bot,
  Check,
  FileSpreadsheet,
  FolderOpen,
  Pencil,
  Plus,
  Search,
  Upload,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { CURRENT_USER_ID, GROUP_AVATAR_COLORS, GROUP_NAME_MAX, PUBLISHED_CLAWS, getUser } from "./group-chat-data";
import {
  clawName,
  personalClawName,
  useGroupChats,
  userName,
  type ChatGroup,
  type GroupMessage,
  type MentionTarget,
} from "./group-chat-store";
import {
  GroupAvatar,
  PeoplePicker,
  PersonAvatar,
  PersonalClawAvatar,
  PublishedClawAvatar,
  PublishedClawPicker,
  Tag,
  type DutyMap,
} from "./group-chat-ui";

type PanelView = "detail" | "workspace" | null;

function formatTime(at: number) {
  const date = new Date(at);
  const today = new Date();
  const hm = `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  if (date.toDateString() === today.toDateString()) return `今天 ${hm}`;
  const yesterday = new Date(today.getTime() - 86400000);
  if (date.toDateString() === yesterday.toDateString()) return `昨天 ${hm}`;
  return `${date.getMonth() + 1}月${date.getDate()}日 ${hm}`;
}

function mentionLabel(target: MentionTarget) {
  if (target.type === "person") return userName(target.userId);
  if (target.type === "personal-claw") return personalClawName(target.userId);
  return clawName(target.clawId);
}

function agentCount(group: ChatGroup) {
  return group.people.filter((item) => getUser(item.userId)?.hasClaw).length + group.claws.length;
}

/* ---------- 消息 ---------- */

function MessageText({ text, group }: { text: string; group: ChatGroup }) {
  const labels = useMemo(() => {
    const list = [
      ...group.people.flatMap((item) => [personalClawName(item.userId), userName(item.userId)]),
      ...group.claws.map((item) => clawName(item.clawId)),
    ];
    return Array.from(new Set(list)).sort((a, b) => b.length - a.length);
  }, [group]);
  const parts: Array<{ text: string; mention: boolean }> = [];
  let rest = text;
  while (rest.length) {
    const at = rest.indexOf("@");
    if (at < 0) {
      parts.push({ text: rest, mention: false });
      break;
    }
    if (at > 0) parts.push({ text: rest.slice(0, at), mention: false });
    const hit = labels.find((label) => rest.startsWith(`@${label}`, at));
    if (hit) {
      parts.push({ text: `@${hit}`, mention: true });
      rest = rest.slice(at + hit.length + 1);
    } else {
      parts.push({ text: "@", mention: false });
      rest = rest.slice(at + 1);
    }
  }
  return (
    <>
      {parts.map((part, index) =>
        part.mention ? (
          <span key={index} className="text-[#184ff2]">{part.text}</span>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </>
  );
}

function MessageItem({ message, group }: { message: GroupMessage; group: ChatGroup }) {
  if (message.kind === "system") {
    return (
      <div className="flex justify-center">
        <span className="max-w-[90%] rounded-[4px] bg-[#f5f7fc] px-2 py-1 text-center text-[12px] leading-[18px] text-[#646c85]">{message.text}</span>
      </div>
    );
  }
  const mine = message.kind === "user" && message.authorId === CURRENT_USER_ID;
  const isAgent = message.kind === "agent";
  const name = isAgent
    ? message.agentType === "published"
      ? clawName(message.authorId ?? "")
      : personalClawName(message.authorId ?? "")
    : userName(message.authorId ?? "");
  const avatar = isAgent ? (
    message.agentType === "published" ? <PublishedClawAvatar size={28} /> : <PersonalClawAvatar size={28} />
  ) : (
    <PersonAvatar userId={message.authorId ?? ""} size={28} />
  );

  if (mine) {
    return (
      <div className="flex flex-col items-end gap-2">
        <div className="flex items-center gap-2 text-[14px]">
          <span className="text-[#9ca3b8]">{formatTime(message.at)}</span>
          <span className="text-[#292f42]">{name}</span>
          {avatar}
        </div>
        <div className="mr-9 max-w-[80%] whitespace-pre-wrap rounded-[8px] bg-[#f5f7fc] px-4 py-2 text-[14px] leading-[22px] text-[#292f42]">
          <MessageText text={message.text} group={group} />
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-start gap-2">
      <div className="flex items-center gap-2 text-[14px]">
        {avatar}
        <span className="text-[#292f42]">{name}</span>
        {isAgent ? <Bot className="h-4 w-4 text-[#292f42]" strokeWidth={1.75} aria-label="Agent" /> : null}
        {isAgent && message.agentType === "published" ? <Tag>已发布</Tag> : null}
        <span className="text-[#9ca3b8]">{formatTime(message.at)}</span>
      </div>
      <div className="ml-9 max-w-[80%] whitespace-pre-wrap rounded-[8px] border border-[#dfe2eb] bg-white px-4 py-2 text-[14px] leading-[22px] text-[#292f42]">
        <MessageText text={message.text} group={group} />
      </div>
    </div>
  );
}

/* ---------- 输入框与 @ 选择器 ---------- */

type MentionOption = { key: string; target: MentionTarget; label: string; section: string; avatar: React.ReactNode; hint?: string };

function buildMentionOptions(group: ChatGroup): MentionOption[] {
  const options: MentionOption[] = [];
  if (getUser(CURRENT_USER_ID)?.hasClaw && group.people.some((item) => item.userId === CURRENT_USER_ID)) {
    options.push({ key: `pc-${CURRENT_USER_ID}`, target: { type: "personal-claw", userId: CURRENT_USER_ID }, label: personalClawName(CURRENT_USER_ID), section: "我的 Claw", avatar: <PersonalClawAvatar size={24} /> });
  }
  group.people
    .filter((item) => item.userId !== CURRENT_USER_ID)
    .forEach((item) => {
      options.push({ key: `p-${item.userId}`, target: { type: "person", userId: item.userId }, label: userName(item.userId), section: "成员", avatar: <PersonAvatar userId={item.userId} size={24} />, hint: getUser(item.userId)?.hasClaw ? item.userId : undefined });
    });
  group.claws.forEach((item) => {
    options.push({ key: `c-${item.clawId}`, target: { type: "published-claw", clawId: item.clawId }, label: clawName(item.clawId), section: "已发布 Claw", avatar: <PublishedClawAvatar size={24} /> });
  });
  return options;
}

function filterMentionOptions(options: MentionOption[], query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return options;
  return options.filter((item) => item.label.toLowerCase().includes(q) || (item.hint && personalClawName(item.hint).toLowerCase().includes(q)));
}

function MentionMenu({
  options,
  query,
  onPick,
}: {
  options: MentionOption[];
  query: string;
  onPick: (target: MentionTarget) => void;
}) {
  const filtered = filterMentionOptions(options, query);
  const sections = Array.from(new Set(filtered.map((item) => item.section)));
  return (
    <div className="absolute bottom-full left-4 z-30 mb-2 max-h-[300px] w-[260px] overflow-y-auto rounded-[12px] border border-[#ebeef5] bg-white p-2 shadow-[0_10px_30px_rgba(15,19,31,0.10)]">
      {sections.map((section) => (
        <div key={section}>
          <div className="px-3 pb-1 pt-1.5 text-[12px] text-[#9ca3b8]">{section}</div>
          {filtered
            .filter((item) => item.section === section)
            .map((item) => (
              <div key={item.key} className="group flex h-[42px] items-center gap-2 rounded-[8px] px-3 hover:bg-[#f5f7fc]">
                <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => onPick(item.target)} className="flex min-w-0 flex-1 items-center gap-2 text-left text-[14px] text-[#292f42]">
                  {item.avatar}
                  <span className="truncate">{item.label}</span>
                </button>
                {item.hint ? (
                  <button
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => onPick({ type: "personal-claw", userId: item.hint! })}
                    className="hidden h-[22px] shrink-0 items-center rounded-[4px] border border-[#dfe2eb] bg-white px-1.5 text-[12px] text-[#292f42] hover:border-[#184ff2] hover:text-[#184ff2] group-hover:inline-flex"
                  >
                    @他的 Claw
                  </button>
                ) : null}
              </div>
            ))}
        </div>
      ))}
      {!filtered.length ? <p className="px-3 py-4 text-center text-[13px] text-[#9ca3b8]">没有匹配的成员或 Claw</p> : null}
    </div>
  );
}

function GroupComposer({ group }: { group: ChatGroup }) {
  const { sendMessage } = useGroupChats();
  const [text, setText] = useState("");
  const [mentions, setMentions] = useState<MentionTarget[]>([]);
  const [menu, setMenu] = useState<{ start: number; query: string } | null>(null);
  const ref = useRef<HTMLTextAreaElement>(null);
  const options = useMemo(() => buildMentionOptions(group), [group]);

  const updateMenu = (value: string, caret: number) => {
    const before = value.slice(0, caret);
    const at = before.lastIndexOf("@");
    if (at >= 0 && !/\s/.test(before.slice(at + 1))) {
      setMenu({ start: at, query: before.slice(at + 1) });
    } else {
      setMenu(null);
    }
  };

  const pick = (target: MentionTarget) => {
    const label = mentionLabel(target);
    const el = ref.current;
    const caret = el?.selectionStart ?? text.length;
    // 有菜单时按「@ + 已输入的查询词」整段替换，不依赖点击瞬间的光标位置。
    const start = menu ? menu.start : caret;
    const end = menu ? menu.start + 1 + menu.query.length : caret;
    const next = `${text.slice(0, start)}@${label} ${text.slice(end)}`;
    setText(next);
    setMentions((current) => [...current.filter((item) => mentionLabel(item) !== label), target]);
    setMenu(null);
    window.requestAnimationFrame(() => {
      const pos = start + label.length + 2;
      el?.focus();
      el?.setSelectionRange(pos, pos);
    });
  };

  const openMenuByButton = () => {
    const el = ref.current;
    const caret = el?.selectionStart ?? text.length;
    const next = `${text.slice(0, caret)}@${text.slice(caret)}`;
    setText(next);
    setMenu({ start: caret, query: "" });
    window.requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(caret + 1, caret + 1);
    });
  };

  const send = () => {
    const value = text.trim();
    if (!value) return;
    const used = mentions.filter((item) => value.includes(`@${mentionLabel(item)}`));
    sendMessage(group.id, value, used);
    setText("");
    setMentions([]);
    setMenu(null);
  };

  return (
    <div className="relative rounded-[16px] border border-[#dfe2eb] bg-white shadow-[0_4px_16px_rgba(15,19,31,0.06)] focus-within:border-[#c3c7d4]">
      {menu ? <MentionMenu options={options} query={menu.query} onPick={pick} /> : null}
      <textarea
        ref={ref}
        value={text}
        rows={3}
        onChange={(event) => {
          setText(event.target.value);
          updateMenu(event.target.value, event.target.selectionStart);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") setMenu(null);
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            const first = menu ? filterMentionOptions(options, menu.query)[0] : undefined;
            if (first) pick(first.target);
            else send();
          }
        }}
        onBlur={() => window.setTimeout(() => setMenu(null), 120)}
        placeholder="输入消息，@ 成员或 Claw 让它干活"
        className="block w-full resize-none bg-transparent px-4 pt-3 text-[14px] leading-[22px] text-[#292f42] outline-none placeholder:text-[#9ca3b8]"
      />
      <div className="flex items-center gap-2 px-3 pb-3 pt-1">
        <button type="button" onClick={() => toast.message("原型：上传的文件会放进群工作空间")} className="flex h-8 w-8 items-center justify-center rounded-full border border-[#dfe2eb] text-[#292f42] hover:bg-[#f5f7fc]" aria-label="上传文件" title="上传文件">
          <Plus className="h-4 w-4" />
        </button>
        <button type="button" onClick={openMenuByButton} className="flex h-8 items-center gap-1 rounded-full border border-[#dfe2eb] px-3 text-[13px] text-[#292f42] hover:bg-[#f5f7fc]" aria-label="@ 成员或 Claw">
          <AtSign className="h-3.5 w-3.5" />
          提及
        </button>
        <span className="flex-1" />
        <button
          type="button"
          onClick={send}
          disabled={!text.trim()}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-[#184ff2] text-white transition-colors disabled:bg-[#c3c7d4]"
          aria-label="发送"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

/* ---------- 右侧：群聊详情 ---------- */

function ConfirmDialog({
  open,
  title,
  description,
  confirmText,
  danger,
  onConfirm,
  onOpenChange,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmText: string;
  danger?: boolean;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 rounded-[12px] p-0 sm:max-w-[420px]" showCloseButton={false}>
        <DialogHeader className="px-6 pb-2 pt-5">
          <DialogTitle className="text-[16px] text-[#0f131f]">{title}</DialogTitle>
        </DialogHeader>
        <p className="px-6 pb-5 text-[14px] leading-[22px] text-[#646c85]">{description}</p>
        <DialogFooter className="border-t border-[#ebeef5] px-6 py-3 sm:justify-end">
          <button type="button" onClick={() => onOpenChange(false)} className="h-8 rounded-[8px] border border-[#dfe2eb] px-4 text-[14px] text-[#292f42] hover:bg-[#f5f7fc]">取消</button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
            className={cn("h-8 rounded-[8px] px-4 text-[14px] text-white", danger ? "bg-[#e52e2d] hover:bg-[#cc2827]" : "bg-[#184ff2] hover:bg-[#1443d0]")}
          >
            {confirmText}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AddMembersDialog({ group, open, onOpenChange }: { group: ChatGroup; open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[86vh] flex-col gap-0 rounded-[12px] p-0 sm:max-w-[860px]">
        <DialogHeader className="border-b border-[#ebeef5] px-6 py-4">
          <DialogTitle className="text-[16px] text-[#0f131f]">添加成员</DialogTitle>
        </DialogHeader>
        {/* 弹窗关闭时内容卸载，再打开时选择状态自然清空 */}
        <AddMembersBody group={group} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function AddMembersBody({ group, onDone }: { group: ChatGroup; onDone: () => void }) {
  const { addMembers } = useGroupChats();
  const [people, setPeople] = useState<DutyMap>({});
  const [claws, setClaws] = useState<DutyMap>({});
  const total = Object.keys(people).length + Object.keys(claws).length;
  return (
    <>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4">
        <PeoplePicker
          selected={people}
          onChange={setPeople}
          lockedIds={group.people.map((item) => item.userId)}
          description="群里的所有成员都可以拉人；新成员的个人 Claw 会随本人一起进群"
        />
        <PublishedClawPicker selected={claws} onChange={setClaws} lockedIds={group.claws.map((item) => item.clawId)} />
      </div>
      <DialogFooter className="border-t border-[#ebeef5] px-6 py-3 sm:justify-end">
        <button type="button" onClick={onDone} className="h-8 rounded-[8px] border border-[#dfe2eb] px-4 text-[14px] text-[#292f42] hover:bg-[#f5f7fc]">取消</button>
        <button
          type="button"
          disabled={!total}
          onClick={() => {
            addMembers(
              group.id,
              Object.entries(people).map(([userId, duty]) => ({ userId, duty: duty.trim() })),
              Object.entries(claws).map(([clawId, duty]) => ({ clawId, duty: duty.trim() })),
            );
            toast.success(`已添加 ${total} 位成员`);
            onDone();
          }}
          className="h-8 rounded-[8px] bg-[#184ff2] px-4 text-[14px] text-white hover:bg-[#1443d0] disabled:cursor-not-allowed disabled:bg-[#c3c7d4]"
        >
          添加{total ? `（${total}）` : ""}
        </button>
      </DialogFooter>
    </>
  );
}

function InlineEdit({ value, maxLength, onSave, onCancel }: { value: string; maxLength: number; onSave: (value: string) => void; onCancel: () => void }) {
  const [draft, setDraft] = useState(value);
  return (
    <span className="flex min-w-0 flex-1 items-center gap-1">
      <input
        autoFocus
        value={draft}
        maxLength={maxLength}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") onSave(draft.trim());
          if (event.key === "Escape") onCancel();
        }}
        className="h-7 min-w-0 flex-1 rounded-[6px] border border-[#184ff2] px-2 text-[14px] text-[#292f42] outline-none"
      />
      <button type="button" onClick={() => onSave(draft.trim())} className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[#184ff2] hover:bg-[#eef3ff]" aria-label="保存"><Check className="h-4 w-4" /></button>
      <button type="button" onClick={onCancel} className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[#646c85] hover:bg-[#f5f7fc]" aria-label="取消"><X className="h-4 w-4" /></button>
    </span>
  );
}

function GroupDetailPanel({ group, onClose }: { group: ChatGroup; onClose: () => void }) {
  const router = useRouter();
  const store = useGroupChats();
  const isOwner = group.ownerId === CURRENT_USER_ID;
  const [query, setQuery] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [editingDuty, setEditingDuty] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [confirm, setConfirm] = useState<null | { title: string; description: string; confirmText: string; danger?: boolean; run: () => void }>(null);

  const q = query.trim().toLowerCase();
  const people = [...group.people]
    .sort((a, b) => (a.userId === group.ownerId ? -1 : b.userId === group.ownerId ? 1 : a.userId === CURRENT_USER_ID ? -1 : b.userId === CURRENT_USER_ID ? 1 : 0))
    .filter((item) => !q || userName(item.userId).toLowerCase().includes(q));
  const claws = group.claws.filter((item) => !q || clawName(item.clawId).toLowerCase().includes(q));

  return (
    <aside className="flex h-full w-[400px] shrink-0 flex-col border-l border-[#ebeef5] bg-white">
      <div className="bg-[linear-gradient(200deg,rgba(166,192,254,0.35)_0%,rgba(255,255,255,0)_55%)] px-6 pb-5 pt-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-semibold text-[#0f131f]">群聊详情</h2>
          <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[#292f42] hover:bg-[rgba(15,19,31,0.05)]" aria-label="关闭群聊详情"><X className="h-4 w-4" /></button>
        </div>
        <div className="mt-3 flex flex-col items-center">
          <Popover>
            <PopoverTrigger asChild>
              <button type="button" className="rounded-full ring-offset-2 hover:ring-2 hover:ring-[#c3c7d4]" title="更换群头像" aria-label="更换群头像">
                <GroupAvatar name={group.name} color={group.avatarColor} size={64} />
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-auto rounded-[12px] p-3" align="center">
              <div className="mb-2 text-[12px] text-[#9ca3b8]">选择默认头像</div>
              <div className="flex gap-2">
                {GROUP_AVATAR_COLORS.map((color) => (
                  <button key={color} type="button" onClick={() => store.setAvatarColor(group.id, color)} className={cn("rounded-full", group.avatarColor === color && "ring-2 ring-[#184ff2] ring-offset-2")} aria-label="选择这个头像">
                    <GroupAvatar name={group.name} color={color} size={32} />
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
          <div className="mt-3 flex w-full items-center justify-center gap-1">
            {editingName ? (
              <InlineEdit
                value={group.name}
                maxLength={GROUP_NAME_MAX}
                onCancel={() => setEditingName(false)}
                onSave={(value) => {
                  if (value && value !== group.name) store.renameGroup(group.id, value);
                  setEditingName(false);
                }}
              />
            ) : (
              <>
                <span className="truncate text-[18px] font-semibold text-[#0f131f]">{group.name}</span>
                {isOwner ? (
                  <button type="button" onClick={() => setEditingName(true)} className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[#646c85] hover:bg-[rgba(15,19,31,0.05)]" aria-label="修改群名"><Pencil className="h-3.5 w-3.5" /></button>
                ) : null}
              </>
            )}
          </div>
          <div className="mt-1 flex items-center gap-4 text-[14px] text-[#646c85]">
            <span className="flex items-center gap-1"><Users className="h-4 w-4" />{group.people.length}</span>
            <span className="flex items-center gap-1"><Bot className="h-4 w-4" />{agentCount(group)}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 px-6 pt-2">
        <span className="text-[16px] font-semibold text-[#0f131f]">群成员 {group.people.length + group.claws.length}</span>
      </div>
      <div className="flex items-center gap-2 px-6 pt-3">
        <div className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-[8px] border border-[#cbd5e1] px-3 focus-within:border-[#184ff2]">
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索成员名称" className="min-w-0 flex-1 bg-transparent text-[14px] text-[#292f42] outline-none placeholder:text-[#7f8c9f]" />
          <Search className="h-3.5 w-3.5 text-[#292f42]" />
        </div>
        <button type="button" onClick={() => setAddOpen(true)} className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#cbd5e1] text-[#292f42] hover:border-[#184ff2] hover:text-[#184ff2]" aria-label="添加成员" title="添加成员">
          <UserPlus className="h-4 w-4" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-4 pt-2">
        {people.map((item) => {
          const user = getUser(item.userId);
          const me = item.userId === CURRENT_USER_ID;
          return (
            <div key={item.userId} className="group flex min-h-[64px] items-center gap-3 border-b border-[#ebeef5] py-3">
              <PersonAvatar userId={item.userId} />
              <div className="min-w-0 w-[150px] shrink-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[14px] text-[#292f42]">{user?.name}</span>
                  {me ? <Tag tone="blue">我</Tag> : null}
                  {item.userId === group.ownerId ? <Tag>群主</Tag> : null}
                </div>
                <div className="mt-0.5 truncate text-[12px] text-[#9ca3b8]">{user?.hasClaw ? "个人 Claw 随行" : "未开通 Claw"}</div>
              </div>
              {editingDuty === item.userId ? (
                <InlineEdit
                  value={item.duty}
                  maxLength={40}
                  onCancel={() => setEditingDuty(null)}
                  onSave={(value) => {
                    store.updateDuty(group.id, item.userId, value);
                    setEditingDuty(null);
                  }}
                />
              ) : (
                <div className="flex min-w-0 flex-1 items-center gap-1">
                  <span className={cn("min-w-0 flex-1 truncate text-[14px]", item.duty ? "text-[#292f42]" : "text-[#9ca3b8]")} title={item.duty}>{item.duty || "暂无群分工"}</span>
                  {me ? (
                    <button type="button" onClick={() => setEditingDuty(item.userId)} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-[#646c85] hover:bg-[rgba(15,19,31,0.05)]" aria-label="编辑我的群分工"><Pencil className="h-3.5 w-3.5" /></button>
                  ) : null}
                  {isOwner && !me ? (
                    <span className="hidden shrink-0 items-center gap-1 group-hover:flex">
                      <button type="button" onClick={() => setConfirm({ title: "设为群主", description: `把群主转给 ${user?.name}？转让后你会成为普通成员，之后可以退出群聊。`, confirmText: "确认转让", run: () => store.transferOwner(group.id, item.userId) })} className="h-6 rounded-[4px] px-1.5 text-[12px] text-[#184ff2] hover:bg-[#eef3ff]">设为群主</button>
                      <button type="button" onClick={() => setConfirm({ title: "移出群聊", description: `把 ${user?.name} 移出群聊？他的个人 Claw 会一起退出，他放进群里的文件保留。`, confirmText: "移出", danger: true, run: () => store.removePerson(group.id, item.userId) })} className="h-6 rounded-[4px] px-1.5 text-[12px] text-[#e52e2d] hover:bg-[#fdecec]">移出</button>
                    </span>
                  ) : null}
                </div>
              )}
            </div>
          );
        })}

        {claws.length ? <div className="pb-1 pt-4 text-[12px] text-[#9ca3b8]">已发布 Claw</div> : null}
        {claws.map((item) => (
          <div key={item.clawId} className="group flex min-h-[64px] items-center gap-3 border-b border-[#ebeef5] py-3">
            <PublishedClawAvatar size={32} />
            <div className="min-w-0 w-[150px] shrink-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-[14px] text-[#292f42]">{clawName(item.clawId)}</span>
                <Tag>已发布</Tag>
              </div>
              <div className="mt-0.5 truncate text-[12px] text-[#9ca3b8]">{PUBLISHED_CLAWS.find((claw) => claw.id === item.clawId)?.org}</div>
            </div>
            {editingDuty === item.clawId ? (
              <InlineEdit
                value={item.duty}
                maxLength={40}
                onCancel={() => setEditingDuty(null)}
                onSave={(value) => {
                  store.updateClawDuty(group.id, item.clawId, value);
                  setEditingDuty(null);
                }}
              />
            ) : (
              <div className="flex min-w-0 flex-1 items-center gap-1">
                <span className={cn("min-w-0 flex-1 truncate text-[14px]", item.duty ? "text-[#292f42]" : "text-[#9ca3b8]")} title={item.duty}>{item.duty || "暂无群分工"}</span>
                {isOwner ? (
                  <span className="hidden shrink-0 items-center gap-1 group-hover:flex">
                    <button type="button" onClick={() => setEditingDuty(item.clawId)} className="flex h-6 w-6 items-center justify-center rounded-[4px] text-[#646c85] hover:bg-[rgba(15,19,31,0.05)]" aria-label="编辑群分工"><Pencil className="h-3.5 w-3.5" /></button>
                    <button type="button" onClick={() => setConfirm({ title: "移出群聊", description: `把 ${clawName(item.clawId)} 移出群聊？它已经放进群里的产物保留。`, confirmText: "移出", danger: true, run: () => store.removeClaw(group.id, item.clawId) })} className="h-6 rounded-[4px] px-1.5 text-[12px] text-[#e52e2d] hover:bg-[#fdecec]">移出</button>
                  </span>
                ) : null}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-[#ebeef5] px-6 py-3">
        <button
          type="button"
          onClick={() => {
            if (isOwner) {
              toast.message("群主要先把群主转给其他成员，才能退出群聊");
              return;
            }
            setConfirm({ title: "退出群聊", description: "退出后你的个人 Claw 会一起退出；你放进群里的文件保留。", confirmText: "退出", danger: true, run: () => { store.leaveGroup(group.id); router.push("/claw-client"); } });
          }}
          className={cn("h-8 rounded-[8px] border border-[#dfe2eb] px-3 text-[14px]", isOwner ? "text-[#9ca3b8]" : "text-[#292f42] hover:bg-[#f5f7fc]")}
          title={isOwner ? "先把群主转给其他成员" : undefined}
        >
          退出群聊
        </button>
        {isOwner ? (
          <button
            type="button"
            onClick={() => setConfirm({ title: "解散群聊", description: "解散后群消息和群工作空间一并删除（软删除，可找回）。", confirmText: "解散", danger: true, run: () => { store.dissolveGroup(group.id); router.push("/claw-client"); } })}
            className="h-8 rounded-[8px] border border-[#f5c2c2] px-3 text-[14px] text-[#e52e2d] hover:bg-[#fdecec]"
          >
            解散群聊
          </button>
        ) : null}
      </div>

      <AddMembersDialog group={group} open={addOpen} onOpenChange={setAddOpen} />
      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.title ?? ""}
        description={confirm?.description ?? ""}
        confirmText={confirm?.confirmText ?? "确定"}
        danger={confirm?.danger}
        onConfirm={() => confirm?.run()}
        onOpenChange={(open) => !open && setConfirm(null)}
      />
    </aside>
  );
}

/* ---------- 右侧：群工作空间 ---------- */

function GroupWorkspacePanel({ group, onClose }: { group: ChatGroup; onClose: () => void }) {
  const files = group.files ?? [];
  return (
    <aside className="flex h-full w-[400px] shrink-0 flex-col border-l border-[#ebeef5] bg-white">
      <div className="flex h-[52px] shrink-0 items-center justify-between px-5">
        <h2 className="text-[16px] font-semibold text-[#0f131f]">群工作空间</h2>
        <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[#292f42] hover:bg-[rgba(15,19,31,0.05)]" aria-label="关闭群工作空间"><X className="h-4 w-4" /></button>
      </div>
      <div className="flex gap-2 px-5">
        <button type="button" onClick={() => toast.message("原型：上传的文件进入群工作空间，来源记为「上传」")} className="flex h-8 items-center gap-1.5 rounded-[8px] border border-[#dfe2eb] px-3 text-[13px] text-[#292f42] hover:bg-[#f5f7fc]"><Upload className="h-3.5 w-3.5" />上传文件</button>
        <button type="button" onClick={() => toast.message("原型：从你的个人工作空间复制一份快照进群，只有你本人能操作")} className="flex h-8 items-center gap-1.5 rounded-[8px] border border-[#dfe2eb] px-3 text-[13px] text-[#292f42] hover:bg-[#f5f7fc]"><FolderOpen className="h-3.5 w-3.5" />从我的工作空间添加</button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3">
        {files.length ? (
          files.map((file) => (
            <div key={file.id} className="flex items-center gap-3 rounded-[8px] px-2 py-2.5 hover:bg-[#f5f7fc]">
              <FileSpreadsheet className="h-5 w-5 shrink-0 text-[#0cbf92]" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14px] text-[#292f42]">{file.name}</div>
                <div className="text-[12px] text-[#9ca3b8]">{file.source === "agent" ? "Agent 产出" : file.source === "personal" ? "个人工作空间快照" : "上传"} · {file.by} · {formatTime(file.at)}</div>
              </div>
            </div>
          ))
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <FolderOpen className="h-8 w-8 text-[#c3c7d4]" />
            <p className="mt-3 text-[14px] text-[#646c85]">群工作空间还是空的</p>
            <p className="mt-1 max-w-[260px] text-[12px] leading-5 text-[#9ca3b8]">群里上传的文件和 Agent 的产物都会放在这里，群里所有人和所有 Claw 都能读写。</p>
          </div>
        )}
      </div>
    </aside>
  );
}

/* ---------- 页面 ---------- */

export function GroupChatPage({ groupId }: { groupId: string | null }) {
  const { getGroup } = useGroupChats();
  const group = getGroup(groupId);
  const [panel, setPanel] = useState<PanelView>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [group?.messages.length, groupId]);

  if (!group) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-white text-center">
        <Users className="h-8 w-8 text-[#c3c7d4]" />
        <p className="mt-3 text-[14px] text-[#646c85]">这个群聊不存在，或你已不在群里</p>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 bg-white">
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[52px] shrink-0 items-center gap-3 px-4">
          <h1 className="min-w-0 truncate text-[14px] font-semibold text-[#292f42]">{group.name}</h1>
          <button type="button" onClick={() => setPanel("detail")} className="flex h-7 items-center gap-1 rounded-[6px] px-1.5 text-[14px] text-[#646c85] hover:bg-[rgba(15,19,31,0.05)]" title="群成员"><Users className="h-4 w-4" />{group.people.length}</button>
          <button type="button" onClick={() => setPanel("detail")} className="-ml-2 flex h-7 items-center gap-1 rounded-[6px] px-1.5 text-[14px] text-[#646c85] hover:bg-[rgba(15,19,31,0.05)]" title="群里的 Claw"><Bot className="h-4 w-4" />{agentCount(group)}</button>
        </header>
        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          <div className="mx-auto flex w-full max-w-[800px] flex-col gap-6">
            {group.messages.map((message) => (
              <MessageItem key={message.id} message={message} group={group} />
            ))}
          </div>
        </div>
        <div className="shrink-0 px-6 pb-2">
          <div className="mx-auto w-full max-w-[800px]">
            <GroupComposer group={group} />
            <p className="py-1.5 text-center text-[12px] text-[#9ca3b8]">内容由 AI 生成，仅供参考</p>
          </div>
        </div>
      </div>

      {panel === "detail" ? <GroupDetailPanel group={group} onClose={() => setPanel(null)} /> : null}
      {panel === "workspace" ? <GroupWorkspacePanel group={group} onClose={() => setPanel(null)} /> : null}

      <div className="flex w-12 shrink-0 flex-col items-center gap-2 border-l border-[#ebeef5] py-3">
        <button type="button" onClick={() => setPanel(panel === "workspace" ? null : "workspace")} className={cn("flex h-8 w-8 items-center justify-center rounded-[8px] text-[#292f42] hover:bg-[rgba(15,19,31,0.05)]", panel === "workspace" && "bg-[rgba(15,19,31,0.06)]")} aria-label="群工作空间" title="群工作空间"><FolderOpen className="h-4 w-4" /></button>
        <button type="button" onClick={() => setPanel(panel === "detail" ? null : "detail")} className={cn("flex h-8 w-8 items-center justify-center rounded-[8px] text-[#292f42] hover:bg-[rgba(15,19,31,0.05)]", panel === "detail" && "bg-[rgba(15,19,31,0.06)]")} aria-label="群聊详情" title="群聊详情"><Users className="h-4 w-4" /></button>
      </div>
    </div>
  );
}
