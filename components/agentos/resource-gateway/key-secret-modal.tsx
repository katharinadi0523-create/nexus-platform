"use client";

import { Button, Modal } from "@arco-design/web-react";
import { CopyBlock } from "@/components/agentos/shared/copy-block";
import { GATEWAY_MCP_SNIPPET } from "@/lib/mock/agentos/resource-gateway";

/** 创建或重新生成后，把 Key 的明文显示一次。 */
export function KeySecretModal({ secret, onClose }: { secret?: string; onClose: () => void }) {
  return (
    <Modal
      title="保存这个 Key"
      visible={Boolean(secret)}
      onCancel={onClose}
      maskClosable={false}
      style={{ width: 600 }}
      footer={
        <Button type="primary" onClick={onClose}>
          我已保存
        </Button>
      }
    >
      <div className="flex min-w-0 flex-col gap-2">
        <CopyBlock text={secret ?? ""} label="Key" />
        <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
          只显示这一次，请先复制。丢了可以重新生成，旧的会失效。
        </p>
        <h3 className="mt-2 text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">接入配置</h3>
        <CopyBlock text={GATEWAY_MCP_SNIPPET} label="接入配置" />
        <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
          加到要接入的 Agent 里，把 Key 放进环境变量 GATEWAY_KEY。
        </p>
      </div>
    </Modal>
  );
}
