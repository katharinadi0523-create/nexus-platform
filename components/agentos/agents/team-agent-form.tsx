"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Form, Input } from "@arco-design/web-react";
import { X } from "lucide-react";
import { FormPage, FormSection } from "@/components/agentos/shared/form-page";
import { FORM_PAGE_ARCO_CLASS, FORM_PAGE_FORM_STYLE } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { AttachmentFileBadge } from "@/components/claw-client/conversation-events";
import { LeadField, MemberFields } from "@/components/claw-client/projects/agent-fields";
import { UploadButton } from "@/components/claw-client/projects/files-tab";
import { ICON_BUTTON, LIST } from "@/components/claw-client/projects/panel-parts";
import type { ProjectMember } from "@/components/claw-client/projects/project-types";
import { mergeFiles } from "@/components/claw-client/work/run-engine";
import { useWorkAgents } from "@/components/claw-client/work/work-agents";
import type { WorkFile } from "@/components/claw-client/work/work-types";
import { addAgent, currentTimestamp, CURRENT_USER, updateAgent, updateAgentDetail, useAgent } from "@/lib/agentos/agent-store";
import type { AgentTeam } from "@/lib/mock/agentos/agent-details";

interface TeamValues extends AgentTeam {
  name: string;
  description: string;
}

/** 别人用不了某个人电脑上的智能体，所以只能选空间里已发布的。 */
function usePublishedAgents() {
  return useWorkAgents().filter((agent) => agent.group === "已发布");
}

function LeadPicker({ value, onChange }: { value?: string; onChange?: (id: string) => void }) {
  return <LeadField agents={usePublishedAgents()} value={value ?? ""} onChange={(id) => onChange?.(id)} />;
}

function MemberPicker({ leadId, value = [], onChange }: { leadId: string; value?: ProjectMember[]; onChange?: (members: ProjectMember[]) => void }) {
  return <MemberFields agents={usePublishedAgents()} leadId={leadId} value={value} onChange={(members) => onChange?.(members)} />;
}

function FilePicker({ value = [], onChange }: { value?: WorkFile[]; onChange?: (files: WorkFile[]) => void }) {
  return (
    <div>
      {value.length ? (
        <ul className={`${LIST} mb-2`}>
          {value.map((file) => (
            <li key={file.id} className="flex items-center gap-2.5 px-3 py-2">
              <AttachmentFileBadge name={file.name} />
              <span className="min-w-0 flex-1 truncate text-[14px] leading-[22px]">{file.name}</span>
              <span className="shrink-0 text-[12px] text-[color:var(--color-text-3)]">{file.size}</span>
              <button type="button" aria-label={`移除 ${file.name}`} className={ICON_BUTTON} onClick={() => onChange?.(value.filter((item) => item.id !== file.id))}>
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <UploadButton onAdd={(files) => onChange?.(mergeFiles(value, files))}>上传文件</UploadButton>
    </div>
  );
}

/** 新建和编辑 Team Agent。 */
export function TeamAgentForm() {
  const router = useRouter();
  const editingId = useSearchParams().get("id");
  const { agent, detail } = useAgent(editingId ?? "");
  // 刷新页面时要等本地数据读出来，用 key 重新填一次
  return <TeamForm key={agent?.id ?? "new"} router={router} id={agent?.id} initial={agent && detail?.team ? { name: agent.name, description: detail.description, ...detail.team } : undefined} />;
}

function TeamForm({ router, id: editingId, initial }: { router: ReturnType<typeof useRouter>; id?: string; initial?: TeamValues }) {
  const [form] = Form.useForm<TeamValues>();
  const agents = usePublishedAgents();
  const leadId: string = Form.useWatch("leadId", form) ?? initial?.leadId ?? "";
  const backHref = editingId ? `/agents/${editingId}` : "/agents";

  const submit = async () => {
    let values: TeamValues;
    try {
      values = await form.validate();
    } catch {
      return;
    }
    const updatedAt = currentTimestamp();
    const name = values.name.trim();
    const { description } = values;
    const team: AgentTeam = { goal: values.goal.trim(), instructions: values.instructions?.trim() ?? "", leadId: values.leadId, members: values.members ?? [], files: values.files ?? [] };
    if (editingId) {
      updateAgent(editingId, { name, updatedAt, updatedBy: CURRENT_USER });
      updateAgentDetail(editingId, { description, team });
      globalMessage.ok("保存");
      router.push(backHref);
      return;
    }
    const id = `team-${Date.now()}`;
    addAgent(
      { id, name, kind: "team", location: "平台", health: "running", publish: "draft", owner: CURRENT_USER, updatedAt, updatedBy: CURRENT_USER, href: `/agents/${id}` },
      { description, skills: [], connectors: [], credentials: [], team, memberOf: [] }
    );
    globalMessage.ok("创建");
    router.push(`/agents/${id}`);
  };

  return (
    <FormPage title={editingId ? "编辑 Team Agent" : "新建 Team Agent"} backHref={backHref} okText={editingId ? "保存" : "创建"} onOk={() => void submit()} onCancel={() => router.push(backHref)}>
      <Form<TeamValues>
        form={form}
        layout="vertical"
        className={FORM_PAGE_ARCO_CLASS}
        style={FORM_PAGE_FORM_STYLE}
        requiredSymbol
        initialValues={initial ?? { members: [], files: [] }}
      >
        <FormSection title="基本信息">
          <Form.Item label="名称" field="name" rules={[{ required: true, message: "请输入名称" }]}>
            <Input placeholder="例如：投标 Team Agent" maxLength={30} showWordLimit />
          </Form.Item>
          <Form.Item label="描述" field="description" rules={[{ required: true, message: "请输入描述" }]}>
            <Input.TextArea placeholder="它负责什么、给谁用" autoSize={{ minRows: 2, maxRows: 4 }} />
          </Form.Item>
        </FormSection>
        <FormSection title="团队" description="和使用端的项目一样：使用者只和主智能体说话，它开任务、派给成员，再汇总结果。">
          <Form.Item label="主智能体" field="leadId" extra="只有一个，只能是已发布的 Claw" rules={[{ required: true, message: "请选择主智能体" }]}>
            <LeadPicker />
          </Form.Item>
          <Form.Item
            label="成员"
            field="members"
            rules={[
              {
                required: true,
                validator: (value: ProjectMember[] | undefined, callback) => {
                  const empty = value?.find((member) => !member.duty.trim());
                  if (!value?.length) callback("请至少添加一个成员");
                  else if (empty) callback(`请写明「${agents.find((agent) => agent.id === empty.agentId)?.name ?? "成员"}」的分工，主智能体按分工派任务`);
                  else callback();
                },
              },
            ]}
          >
            <MemberPicker leadId={leadId} />
          </Form.Item>
        </FormSection>
        <FormSection title="带进项目的内容" description="使用者用它新建项目时会自动填好，还可以改。">
          <Form.Item label="目标" field="goal" rules={[{ required: true, message: "请输入目标" }]}>
            <Input.TextArea placeholder="做到什么算完成，例如：在截止时间前交出能通过资格审查的投标文件" maxLength={200} showWordLimit autoSize={{ minRows: 2, maxRows: 4 }} />
          </Form.Item>
          <Form.Item label="说明" field="instructions" extra="每个智能体开工前都会读">
            <Input.TextArea placeholder="例如：金额一律写含税价；对外发出去的内容先给我看" maxLength={2000} autoSize={{ minRows: 3, maxRows: 8 }} />
          </Form.Item>
          <Form.Item label="文件" field="files">
            <FilePicker />
          </Form.Item>
        </FormSection>
      </Form>
    </FormPage>
  );
}
