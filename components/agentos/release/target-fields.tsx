"use client";

import { Checkbox, Form, Radio, Select } from "@arco-design/web-react";
import { DEPARTMENTS, RELEASE_CHANNELS, SPACE_PEOPLE, type ReleaseChannel, type ReleaseTarget, type ScopeType } from "@/lib/mock/agentos/releases";

export interface TargetFormValues {
  channels: ReleaseChannel[];
  scopeType: ScopeType;
  /** 只在选了对应范围时才有 */
  departments?: string[];
  members?: string[];
}

export function targetToForm({ channels, scope }: ReleaseTarget): TargetFormValues {
  return {
    channels,
    scopeType: scope.type,
    departments: scope.type === "department" ? scope.values : [],
    members: scope.type === "member" ? scope.values : [],
  };
}

export function formToTarget({ channels, scopeType, departments, members }: TargetFormValues): ReleaseTarget {
  const values = { all: [], department: departments ?? [], member: members ?? [] }[scopeType];
  return { channels, scope: { type: scopeType, values } };
}

/** 发布渠道和可用范围，放在 Form 里用。 */
export function TargetFields() {
  return (
    <>
      <Form.Item label="发布渠道" field="channels" rules={[{ required: true, type: "array", minLength: 1, message: "请至少选择一个渠道" }]}>
        <Checkbox.Group className="grid grid-cols-2 gap-3">
          {RELEASE_CHANNELS.map((channel) => (
            <Checkbox key={channel.value} value={channel.value} style={{ display: "flex", alignItems: "center", marginRight: 0 }}>
              <span className="block text-[14px] leading-[22px] text-[color:var(--color-text-1)]">{channel.label}</span>
              <span className="block text-[12px] leading-[18px] text-[color:var(--color-text-3)]">{channel.description}</span>
            </Checkbox>
          ))}
        </Checkbox.Group>
      </Form.Item>
      <Form.Item label="可用范围" field="scopeType">
        <Radio.Group
          options={[
            { value: "all", label: "全空间" },
            { value: "department", label: "指定部门" },
            { value: "member", label: "指定成员" },
          ]}
        />
      </Form.Item>
      <Form.Item noStyle shouldUpdate={(prev: Partial<TargetFormValues>, next: Partial<TargetFormValues>) => prev.scopeType !== next.scopeType}>
        {(values: TargetFormValues) =>
          values.scopeType === "department" ? (
            <Form.Item label="部门" field="departments" rules={[{ required: true, type: "array", minLength: 1, message: "请选择部门" }]}>
              <Select mode="multiple" placeholder="请选择部门" options={DEPARTMENTS} />
            </Form.Item>
          ) : values.scopeType === "member" ? (
            <Form.Item label="成员" field="members" rules={[{ required: true, type: "array", minLength: 1, message: "请选择成员" }]}>
              <Select mode="multiple" placeholder="请选择成员" options={SPACE_PEOPLE.map((person) => person.name)} />
            </Form.Item>
          ) : null
        }
      </Form.Item>
    </>
  );
}
