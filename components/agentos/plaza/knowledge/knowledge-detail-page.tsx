"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button, Form, Input, Modal } from "@arco-design/web-react";
import { FieldList } from "@/components/agentos/shared/field-list";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { submitApproval, useReleaseState, withdrawApproval } from "@/lib/agentos/release-store";
import {
  addKnowledgeToSpace,
  applyForKnowledge,
  clearKnowledgeUsage,
  knowledgePlazaItems,
  useKnowledgeUsage,
  type KnowledgePlazaItem,
} from "@/lib/mock/agentos/knowledge-plaza";
import { ResourceContent } from "./resource-content";
import { RESOURCE_KINDS } from "./resource-kinds";

const PLAZA_PATH = "/knowledge-plaza";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="min-w-0">
      <h2 className="mb-4 text-[16px] leading-6 font-semibold text-[color:var(--color-text-1)]">{title}</h2>
      {children}
    </section>
  );
}

function ApplyDrawer({ item, visible, onClose }: { item: KnowledgePlazaItem; visible: boolean; onClose: () => void }) {
  const [form] = Form.useForm<{ purpose: string }>();
  return (
    <FormDrawer<{ purpose: string }>
      title={`申请使用「${item.name}」`}
      visible={visible}
      form={form}
      initialValues={{ purpose: "" }}
      onSubmit={({ purpose }) => {
        const reason = purpose.trim();
        applyForKnowledge(item.id, reason);
        submitApproval({
          type: "permission",
          title: `使用${RESOURCE_KINDS[item.type].name}「${item.name}」`,
          subject: item.name,
          reason,
          fields: [
            { label: "资源", value: `${RESOURCE_KINDS[item.type].name}，${RESOURCE_KINDS[item.type].size(item)}` },
            { label: "发布者", value: item.publisher },
            { label: "使用方式", value: "只读" },
          ],
          effect: { kind: "knowledge", itemId: item.id },
        });
        globalMessage.ok("提交");
      }}
      onClose={onClose}
    >
      <Form.Item
        label="用途"
        field="purpose"
        rules={[
          { required: true, message: "请输入用途" },
          { validator: (value, callback) => callback(value && !value.trim() ? "请输入用途" : undefined) },
        ]}
      >
        <Input.TextArea
          placeholder="说明哪个智能体要用、用来做什么"
          maxLength={300}
          showWordLimit
          autoSize={{ minRows: 4, maxRows: 8 }}
        />
      </Form.Item>
    </FormDrawer>
  );
}

export function KnowledgeDetailPage({ id }: { id: string }) {
  const router = useRouter();
  const item = knowledgePlazaItems.find((entry) => entry.id === id);
  const record = useKnowledgeUsage()[id];
  const { approvals } = useReleaseState();
  const approval = approvals.find((entry) => entry.status === "pending" && entry.effect?.kind === "knowledge" && entry.effect.itemId === id);
  const [applyOpen, setApplyOpen] = useState(false);

  if (!item) {
    return (
      <div className="flex h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
        <PageHeader title="资源详情" backHref={PLAZA_PATH} />
        <div className="min-h-0 flex-1">
          <PageLevelEmpty
            title="未找到该资源"
            description="它可能已从广场下架"
            actions={
              <Button type="primary" onClick={() => router.push(PLAZA_PATH)}>
                返回知识广场
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  const kind = RESOURCE_KINDS[item.type];

  const confirmClear = (title: string, content: string, action: string) =>
    Modal.confirm({
      title,
      content,
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        if (approval) withdrawApproval(approval.id);
        clearKnowledgeUsage(item.id);
        globalMessage.ok(action);
      },
    });

  let action: ReactNode;
  let status: ReactNode = null;
  if (record?.usage === "added") {
    status = <ListTableStatusDot color={STATUS_DOT_COLOR.success} label="已添加" />;
    action = (
      <Button
        type="secondary"
        onClick={() => confirmClear(`确定要移出「${item.name}」吗？`, `移出后，本空间不能再使用这个${kind.name}。`, "移出")}
      >
        移出空间
      </Button>
    );
  } else if (record?.usage === "pending") {
    status = <ListTableStatusDot color={STATUS_DOT_COLOR.warning} label="申请中" />;
    action = (
      <>
        {approval ? (
          <Button type="secondary" onClick={() => router.push(`/approvals/${approval.id}`)}>
            查看审批进度
          </Button>
        ) : null}
        <Button
          type="secondary"
          onClick={() => confirmClear("确定要撤回申请吗？", "撤回后需要重新填写用途再申请。", "撤回")}
        >
          撤回申请
        </Button>
      </>
    );
  } else if (item.access === "apply") {
    action = (
      <Button type="primary" onClick={() => setApplyOpen(true)}>
        申请使用
      </Button>
    );
  } else {
    action = (
      <Button
        type="primary"
        onClick={() => {
          addKnowledgeToSpace(item.id);
          globalMessage.ok("添加");
        }}
      >
        添加到空间
      </Button>
    );
  }

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader title={item.name} status={status} backHref={`${PLAZA_PATH}?type=${item.type}`} extra={action} />
      <div className="service-detail-page min-h-0 flex-1 overflow-auto p-6">
        <div className="flex min-w-0 flex-col gap-6">
          <Section title="基本信息">
            <FieldList
              labelWidth={74}
              fields={[
                { label: "类型", value: `${kind.name} · ${item.category}` },
                { label: "规模", value: kind.size(item) },
                { label: "发布者", value: item.publisher },
                { label: "更新时间", value: item.updatedAt },
                { label: "使用情况", value: `${item.agentCount} 个智能体在用` },
                { label: "使用权限", value: item.access === "open" ? "直接添加，只读" : "审批通过后可用，只读" },
                ...(item.type === "database" ? [{ label: "数据库", value: item.databaseType }] : []),
                { label: "描述", value: item.description, wide: true },
                ...(record?.purpose ? [{ label: "申请用途", value: record.purpose, wide: true }] : []),
              ]}
            />
          </Section>
          <Section title="可以问什么">
            <ul className="flex flex-wrap gap-2">
              {item.questions.map((question) => (
                <li
                  key={question}
                  className="rounded-[4px] bg-[color:var(--color-fill-2)] px-3 py-1 text-[14px] leading-[22px] text-[color:var(--color-text-2)]"
                >
                  {question}
                </li>
              ))}
            </ul>
          </Section>
          <Section title="内容预览">
            <ResourceContent item={item} />
          </Section>
        </div>
      </div>
      <ApplyDrawer item={item} visible={applyOpen} onClose={() => setApplyOpen(false)} />
    </div>
  );
}
