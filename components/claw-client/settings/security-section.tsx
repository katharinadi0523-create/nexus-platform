"use client";

import { useEffect, useState } from "react";
import { Button, Modal, Tabs } from "@arco-design/web-react";
import { PermissionSettings } from "@/components/agentos/shared/permission-settings";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { mySecurityStore as store, type SecurityScope as Scope } from "@/lib/agentos/my-security";
import { DEFAULT_PERMISSION_CONFIG, clonePermissionConfig, type PermissionConfig } from "@/lib/agentos/permission-rules";
import { SettingsSectionLayout } from "./settings-section";

const SCOPES: Array<{ key: Scope; label: string; note: string }> = [
  { key: "personal", label: "个人使用", note: "你自己和 Claw 对话、在项目里派任务时按这套。审批模式在输入框底部选。" },
  { key: "group", label: "群组使用", note: "群里不管谁 @ 你的 Claw，都按这套。遇到要问的操作，由 @ 它的人批准。" },
];

/** 设置 · 安全中心。两套配置各存各的。 */
export function SecuritySection({ onDirtyChange }: { onDirtyChange: (dirty: boolean) => void }) {
  const saved = store.use();
  const [scope, setScope] = useState<Scope>("personal");
  const [drafts, setDrafts] = useState<Partial<Record<Scope, PermissionConfig>>>({});
  const [invalid, setInvalid] = useState(false);
  const draft = drafts[scope] ?? saved[scope];
  const changed = (Object.keys(drafts) as Scope[]).some((key) => JSON.stringify(drafts[key]) !== JSON.stringify(saved[key]));

  useEffect(() => {
    onDirtyChange(changed);
    return () => onDirtyChange(false);
  }, [changed, onDirtyChange]);

  const save = () => {
    store.set((current) => ({ ...current, ...drafts }));
    setDrafts({});
    globalMessage.ok("保存");
  };
  const reset = () =>
    Modal.confirm({
      title: "恢复默认",
      content: `“${SCOPES.find((item) => item.key === scope)?.label}”的设置会恢复成默认值，保存后生效。`,
      okText: "恢复默认",
      onOk: () => setDrafts((current) => ({ ...current, [scope]: clonePermissionConfig(DEFAULT_PERMISSION_CONFIG) })),
    });

  return (
    <SettingsSectionLayout
      title="安全中心"
      description="Claw 要动文件、执行命令、调用工具、访问网络时，哪些直接做，哪些先问你，哪些不许做。"
      extra={
        <>
          <Button type="secondary" onClick={reset}>
            恢复默认
          </Button>
          <Button type="primary" disabled={!changed || invalid} onClick={save}>
            保存
          </Button>
        </>
      }
    >
      <Tabs activeTab={scope} onChange={(key) => setScope(key as Scope)}>
        {SCOPES.map((item) => (
          <Tabs.TabPane key={item.key} title={item.label}>
            <p className="mb-4 text-[14px] leading-[22px] text-[#646c85]">{item.note}</p>
            <PermissionSettings value={draft} showApprovalMode={item.key === "group"} onChange={(next) => setDrafts((current) => ({ ...current, [scope]: next }))} onValidationChange={setInvalid} />
          </Tabs.TabPane>
        ))}
      </Tabs>
    </SettingsSectionLayout>
  );
}
