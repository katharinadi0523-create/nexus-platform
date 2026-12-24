"use client";

import { Form, Grid, Input, Select } from "@arco-design/web-react";
import type { SecurityLevel } from "@/lib/security-level";

export interface BasicValues {
  name: string;
  description: string;
  securityLevel: SecurityLevel;
}

export const DEFAULT_SECURITY_LEVEL: SecurityLevel = "内部";

const SECURITY_LEVELS: SecurityLevel[] = ["公开", "内部", "秘密"];

/** 每一类智能体都要填的基础信息，新建弹窗和编辑抽屉共用。纳管的没有密级。 */
export function BasicFields({ withLevel = true }: { withLevel?: boolean }) {
  return (
    <>
      <Grid.Row gutter={16}>
        <Grid.Col span={withLevel ? 16 : 24}>
          <Form.Item label="名称" field="name" rules={[{ required: true, message: "请输入名称" }]}>
            <Input placeholder="例如：值班助手" maxLength={30} showWordLimit />
          </Form.Item>
        </Grid.Col>
        {withLevel ? (
          <Grid.Col span={8}>
            <Form.Item label="密级" field="securityLevel" rules={[{ required: true }]}>
              <Select options={SECURITY_LEVELS} />
            </Form.Item>
          </Grid.Col>
        ) : null}
      </Grid.Row>
      <Form.Item label="描述" field="description" rules={[{ required: true, message: "请输入描述" }]}>
        <Input.TextArea placeholder="它负责什么、给谁用" rows={3} style={{ resize: "none" }} />
      </Form.Item>
    </>
  );
}
