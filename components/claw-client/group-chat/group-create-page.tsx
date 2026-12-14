"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { CURRENT_USER_ID, GROUP_NAME_MAX } from "./group-chat-data";
import { useGroupChats } from "./group-chat-store";
import { PeoplePicker, PublishedAgentPicker, type DutyMap } from "./group-chat-ui";

export function GroupCreatePage() {
  const router = useRouter();
  const { createGroup } = useGroupChats();
  const [name, setName] = useState("");
  const [people, setPeople] = useState<DutyMap>({ [CURRENT_USER_ID]: "" });
  const [claws, setClaws] = useState<DutyMap>({});
  const canCreate = name.trim().length > 0;

  const submit = () => {
    if (!canCreate) return;
    const id = createGroup({
      name: name.trim(),
      people: Object.entries(people).map(([userId, duty]) => ({ userId, duty: duty.trim() })),
      claws: Object.entries(claws).map(([clawId, duty]) => ({ clawId, duty: duty.trim() })),
    });
    router.push(`/claw-client?tab=group&groupId=${encodeURIComponent(id)}`);
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-[60px]">
        <div className="mx-auto flex w-full max-w-[800px] flex-col gap-4">
          <h1 className="text-[20px] font-semibold leading-[30px] text-[#292f42]">创建群聊</h1>

          <section className="rounded-[12px] border-[0.5px] border-[#c3c7d4] bg-white px-5 py-4">
            <label htmlFor="group-name" className="block text-[16px] font-semibold leading-6 text-[#292f42]">群名称</label>
            <div className="mt-2.5 flex items-center gap-3 border-b border-[#c3c7d4] px-3 py-[5px] focus-within:border-[#184ff2]">
              <input
                id="group-name"
                value={name}
                maxLength={GROUP_NAME_MAX}
                onChange={(event) => setName(event.target.value)}
                placeholder="请输入群名称"
                className="h-[22px] min-w-0 flex-1 bg-transparent text-[14px] text-[#292f42] outline-none placeholder:text-[#9ca3b8]"
              />
              <span className="shrink-0 text-[12px] text-[#646c85]">{name.length}/{GROUP_NAME_MAX}</span>
            </div>
          </section>

          <PeoplePicker
            selected={people}
            onChange={(next) => setPeople({ ...next, [CURRENT_USER_ID]: next[CURRENT_USER_ID] ?? people[CURRENT_USER_ID] ?? "" })}
            lockedIds={[]}
            ownerId={CURRENT_USER_ID}
            description="成员的个人 Claw 会随本人自动进群；Claw 会参考群分工协作完成任务"
          />

          <PublishedAgentPicker selected={claws} onChange={setClaws} />
        </div>
      </div>
      <div className="flex shrink-0 justify-center border-t border-[#ebeef5] bg-white py-4">
        <button
          type="button"
          onClick={submit}
          disabled={!canCreate}
          className={cn(
            "h-9 w-[200px] rounded-[8px] text-[14px] transition-colors",
            canCreate
              ? "bg-[#184ff2] text-white hover:bg-[#1443d0]"
              : "cursor-not-allowed border border-[#dfe2eb] bg-[#f5f7fc] text-[#9ca3b8]",
          )}
        >
          创建
        </button>
      </div>
    </div>
  );
}
