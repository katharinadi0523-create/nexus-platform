"use client";

import { Checkbox, Form } from "@arco-design/web-react";
import { PublishScopeField } from "@/components/agentos/shared/publish-scope-field";
import { useReleaseState } from "@/lib/agentos/release-store";
import { RELEASE_CHANNELS, SPACE_PEOPLE, type ReleaseScope } from "@/lib/mock/agentos/releases";

const MEMBER_NAMES = SPACE_PEOPLE.map((person) => person.name);

/** 发布渠道和上架范围，放在 Form 里用，字段和 ReleaseTarget 一致。 */
export function TargetFields() {
  const { identity } = useReleaseState();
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
      <Form.Item
        label="上架范围"
        field="scope"
        required
        rules={[
          {
            validator: (scope: ReleaseScope | undefined, callback) => {
              if (scope?.type === "org" && scope.orgIds.length === 0) callback("请选择组织");
              else if (scope?.type === "member" && scope.members.length === 0) callback("请选择成员");
              else callback();
            },
          },
        ]}
      >
        <PublishScopeField<ReleaseScope> person={identity} members={MEMBER_NAMES} />
      </Form.Item>
    </>
  );
}
