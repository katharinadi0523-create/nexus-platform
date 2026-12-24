"use client";

import { useRouter } from "next/navigation";
import { Form, Input } from "@arco-design/web-react";
import { X } from "lucide-react";
import { FormPage, FormSection } from "@/components/agentos/shared/form-page";
import { FORM_PAGE_ARCO_CLASS, FORM_PAGE_FORM_STYLE } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { AttachmentFileBadge } from "@/components/claw-client/conversation-events";
import { MemberFields } from "@/components/claw-client/projects/agent-fields";
import { UploadButton } from "@/components/claw-client/projects/files-tab";
import { ICON_BUTTON, LIST } from "@/components/claw-client/projects/panel-parts";
import type { ProjectMember } from "@/components/claw-client/projects/project-types";
import { mergeFiles } from "@/components/claw-client/work/run-engine";
import { useWorkAgents } from "@/components/claw-client/work/work-agents";
import type { WorkFile } from "@/components/claw-client/work/work-types";
import { currentTimestamp, CURRENT_USER, updateAgent, updateAgentDetail } from "@/lib/agentos/agent-store";
import type { AgentTeam } from "@/lib/mock/agentos/agent-details";
import type { AgentRecord } from "@/lib/mock/agentos/agents";

/** 别人用不了某个人电脑上的智能体，所以只能选空间里已发布的。 */
function usePublishedAgents() {
  return useWorkAgents().filter((agent) => agent.group === "已发布");
}

function MemberPicker({ value = [], onChange }: { value?: ProjectMember[]; onChange?: (members: ProjectMember[]) => void }) {
  return <MemberFields agents={usePublishedAgents()} value={value} onChange={(members) => onChange?.(members)} />;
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

/** 配置 Team Agent：成员和项目上下文。 */
export function TeamConfigForm({ agent, team }: { agent: AgentRecord; team: AgentTeam }) {
  const router = useRouter();
  const [form] = Form.useForm<AgentTeam>();
  const backHref = `/agents/${agent.id}`;

  const submit = async () => {
    let values: AgentTeam;
    try {
      values = await form.validate();
    } catch {
      return;
    }
    updateAgent(agent.id, { health: agent.health === "stopped" ? "running" : agent.health, updatedAt: currentTimestamp(), updatedBy: CURRENT_USER });
    updateAgentDetail(agent.id, {
      team: { members: values.members ?? [], goal: values.goal?.trim() ?? "", instructions: values.instructions?.trim() ?? "", files: values.files ?? [] },
    });
    globalMessage.ok("保存");
    router.push(backHref);
  };

  return (
    <FormPage title={`配置「${agent.name}」`} backHref={backHref} okText="保存" onOk={() => void submit()} onCancel={() => router.push(backHref)}>
      <Form<AgentTeam> form={form} layout="vertical" className={FORM_PAGE_ARCO_CLASS} style={FORM_PAGE_FORM_STYLE} requiredSymbol initialValues={team}>
        <FormSection title="成员智能体" description="主智能体由平台默认提供，不用配置。使用者只和它说话，它按分工把任务派给成员，再汇总结果。">
          <Form.Item
            label="成员"
            field="members"
            rules={[{ required: true, type: "array", minLength: 1, message: "请至少添加一个成员" }]}
          >
            <MemberPicker />
          </Form.Item>
        </FormSection>
        <FormSection title="项目上下文" description="选填。填了以后，使用者用这个 Team Agent 开项目时会自动带上，还可以改。">
          <Form.Item label="目标" field="goal">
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
