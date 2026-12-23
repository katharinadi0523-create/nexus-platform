"use client";

import { Button, Drawer } from "@arco-design/web-react";
import { FieldList } from "@/components/agentos/shared/field-list";
import { FORM_DRAWER_ARCO_CLASS, FORM_DRAWER_WIDTH } from "@/components/aiux/patterns/formPageLayout";
import type { CredentialAuditLog, ServiceCredentialItem } from "@/lib/mock/credential-vault";
import { CredentialStateDot, credentialScopeText } from "./credential-list";
import { CREDENTIAL_ACTION_TEXT, CREDENTIAL_USAGE_TEXT } from "./credential-text";

const RECENT_COUNT = 5;

export function CredentialDetailDrawer({
  credential,
  auditLogs,
  onClose,
}: {
  credential: ServiceCredentialItem | null;
  auditLogs: CredentialAuditLog[];
  onClose: () => void;
}) {
  const logs = auditLogs.filter((log) => log.credentialId === credential?.id).slice(0, RECENT_COUNT);

  return (
    <Drawer
      className={FORM_DRAWER_ARCO_CLASS}
      width={FORM_DRAWER_WIDTH}
      title={credential?.name}
      visible={Boolean(credential)}
      onCancel={onClose}
      unmountOnExit
      footer={
        <div className="flex items-center gap-3">
          <Button type="secondary" onClick={onClose}>
            关闭
          </Button>
        </div>
      }
    >
      {credential ? (
        <div className="flex flex-col gap-6">
          <FieldList
            columns={1}
            labelWidth={104}
            fields={[
              { label: "状态", value: <CredentialStateDot item={credential} /> },
              { label: "检测结果", value: credential.healthMessage },
              { label: "服务", value: credential.serviceName },
              { label: "用途", value: `${CREDENTIAL_USAGE_TEXT[credential.usage ?? "skill"]}：${credential.skillName}` },
              { label: "能访问的域名", value: credential.allowedDomain },
              { label: "可用范围", value: credentialScopeText(credential) },
              { label: "说明", value: credential.description || undefined },
              { label: "创建人", value: credential.creator },
              { label: "更新时间", value: credential.updatedAt },
              { label: "最近使用", value: credential.lastUsedAt ?? undefined },
              { label: "打码次数", value: credential.scrubHitCount },
            ]}
          />
          <section>
            <h3 className="mb-3 text-[16px] leading-6 font-semibold text-[color:var(--color-text-1)]">保存的内容</h3>
            <FieldList
              columns={1}
              labelWidth={160}
              fields={credential.fields.map((field) => ({ label: field.label, value: field.maskedPreview }))}
            />
          </section>
          <section>
            <h3 className="mb-3 text-[16px] leading-6 font-semibold text-[color:var(--color-text-1)]">最近记录</h3>
            {logs.length === 0 ? (
              <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">还没有记录</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {logs.map((log) => (
                  <li key={log.id} className="text-[14px] leading-[22px] text-[color:var(--color-text-2)]">
                    <span className="mr-3 tabular-nums text-[color:var(--color-text-3)]">{log.timestamp.slice(0, 16)}</span>
                    {CREDENTIAL_ACTION_TEXT[log.action]}：{log.detail}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}
    </Drawer>
  );
}
