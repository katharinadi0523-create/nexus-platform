"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Form, Grid, Input, Modal, Radio, Select } from "@arco-design/web-react";
import { OptionCards } from "@/components/agentos/shared/option-cards";
import { FORM_PAGE_ARCO_CLASS, FORM_PAGE_FORM_STYLE } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { AGENT_KINDS, type AgentKind } from "@/lib/agentos/agent-kinds";
import { addAgent, currentTimestamp, CURRENT_USER } from "@/lib/agentos/agent-store";
import { PRESET_MODEL_IDS } from "@/lib/model-schemas";

interface ClawFormValues {
  mode: "single" | "multi";
  name: string;
  description: string;
  model: string;
  storage: string;
  securityLevel: string;
}

const KIND_OPTIONS = (Object.keys(AGENT_KINDS) as AgentKind[])
  .filter((kind) => AGENT_KINDS[kind].entry === "create")
  .map((kind) => ({
    value: kind,
    title: AGENT_KINDS[kind].label,
    description: AGENT_KINDS[kind].description,
    disabled: !AGENT_KINDS[kind].available,
    badge: AGENT_KINDS[kind].available ? undefined : "后续支持",
  }));

const STORAGE_OPTIONS = ["办公共享存储卷", "研发测试存储卷", "GF专用存储卷"];
const SECURITY_LEVELS = ["公开", "内部", "秘密"];

export function CreateAgentModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const router = useRouter();
  const [kind, setKind] = useState<AgentKind>("claw");
  const [form] = Form.useForm<ClawFormValues>();
  const mode = Form.useWatch("mode", form) as ClawFormValues["mode"] | undefined;
  const createsHere = kind === "claw" && mode !== "multi";

  const submit = async () => {
    if (kind === "hosted") {
      router.push("/agents/create/hosted");
      return;
    }
    if (mode === "multi") {
      router.push("/multi-agent/create");
      return;
    }
    let values: ClawFormValues;
    try {
      values = await form.validate();
    } catch {
      return;
    }
    const id = `claw-${Date.now()}`;
    const updatedAt = currentTimestamp();
    const params = new URLSearchParams({
      name: values.name,
      creator: CURRENT_USER,
      securityLevel: values.securityLevel,
      model: values.model,
      summary: values.description,
      updatedAt,
      updatedBy: CURRENT_USER,
    });
    const href = `/claw-hub-next/claws/${id}?${params.toString()}`;
    addAgent({
      id,
      name: values.name,
      kind: "claw",
      location: "平台",
      health: "stopped",
      publish: "draft",
      owner: CURRENT_USER,
      updatedAt,
      updatedBy: CURRENT_USER,
      href,
    });
    globalMessage.ok("创建");
    router.push(href);
  };

  return (
    <Modal
      title="新建 Agent"
      visible={visible}
      onCancel={onClose}
      onOk={() => void submit()}
      okText={createsHere ? "创建" : "下一步"}
      cancelText="取消"
      style={{ width: 688 }}
      unmountOnExit
    >
      <OptionCards
        ariaLabel="Agent 类别"
        options={KIND_OPTIONS}
        value={kind}
        onChange={(value) => setKind(value as AgentKind)}
      />
      {kind === "claw" ? (
        <Form<ClawFormValues>
          form={form}
          layout="vertical"
          className={`${FORM_PAGE_ARCO_CLASS} mt-6`}
          style={FORM_PAGE_FORM_STYLE}
          requiredSymbol
          initialValues={{ mode: "single", model: PRESET_MODEL_IDS[0], storage: STORAGE_OPTIONS[0], securityLevel: "内部" }}
        >
          <Form.Item label="模式" field="mode">
            <Radio.Group>
              <Radio value="single">单个 Claw</Radio>
              <Radio value="multi">多智能体</Radio>
            </Radio.Group>
          </Form.Item>
          {mode === "multi" ? (
            <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
              由一个主 Agent 分派任务，几个子 Agent 分工完成。下一步配置主 Agent 和子 Agent。
            </p>
          ) : (
            <>
              <Form.Item label="名称" field="name" rules={[{ required: true, message: "请输入名称" }]}>
                <Input placeholder="例如：值班助手" maxLength={30} showWordLimit />
              </Form.Item>
              <Form.Item label="描述" field="description" rules={[{ required: true, message: "请输入描述" }]}>
                <Input.TextArea placeholder="它负责什么、给谁用" autoSize={{ minRows: 2, maxRows: 4 }} />
              </Form.Item>
              <Grid.Row gutter={16}>
                <Grid.Col span={8}>
                  <Form.Item label="主模型" field="model" rules={[{ required: true }]}>
                    <Select options={PRESET_MODEL_IDS} />
                  </Form.Item>
                </Grid.Col>
                <Grid.Col span={8}>
                  <Form.Item label="存储卷" field="storage" rules={[{ required: true }]}>
                    <Select options={STORAGE_OPTIONS} />
                  </Form.Item>
                </Grid.Col>
                <Grid.Col span={8}>
                  <Form.Item label="密级" field="securityLevel" rules={[{ required: true }]}>
                    <Select options={SECURITY_LEVELS} />
                  </Form.Item>
                </Grid.Col>
              </Grid.Row>
            </>
          )}
        </Form>
      ) : null}
    </Modal>
  );
}
