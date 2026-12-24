"use client";

import { useState } from "react";
import { Radio, Select, Tag, Tree } from "@arco-design/web-react";
import type { TreeDataType } from "@arco-design/web-react/es/Tree/interface";
import { CURRENT_USER } from "@/lib/agentos/agent-store";
import {
  childOrgs,
  compactOrgIds,
  coveredOrgIds,
  orgPath,
  orgRelations,
  permittedOrgIds,
  primaryOrgScope,
  PUBLIC_SCOPE,
  type PublishScope,
} from "@/lib/agentos/publish-scope";
import { ORGANIZATIONS } from "@/lib/mock/agentos/organizations";

type OrgScope = Extract<PublishScope, { type: "org" }>;

const HINT_CLASS = "mt-2 text-[12px] leading-[18px] text-[color:var(--color-text-3)]";

function OrgPicker({ value, onChange, person }: { value: OrgScope; onChange: (value: OrgScope) => void; person: string }) {
  const permitted = permittedOrgIds(person);
  // 别人选过、自己没有权限的组织也要列出来，否则看不到完整的当前范围。
  const [initialIds] = useState(value.orgIds);
  const shown = new Set([...permitted, ...initialIds.flatMap((id) => orgPath(id).map((org) => org.id))]);
  const covered = coveredOrgIds(value);

  const toNode = (id: string, name: string): TreeDataType => {
    const picked = value.orgIds.includes(id);
    const relations = orgRelations(person, id);
    const allowed = permitted.has(id);
    return {
      key: id,
      // 没有权限的只能去掉，不能再选；上级已经包含的不用单独选。
      disableCheckbox: picked ? false : !allowed || covered.has(id),
      title: (
        <span className="inline-flex flex-wrap items-center gap-1.5">
          <span className={allowed ? "text-[color:var(--color-text-1)]" : undefined}>{name}</span>
          {relations.map((relation) => (
            <Tag key={relation} size="small" color={relation === "主组织" ? "arcoblue" : undefined}>
              {relation}
            </Tag>
          ))}
          {allowed ? null : <span className="text-[12px] text-[color:var(--color-text-3)]">你没有权限</span>}
        </span>
      ),
      children: childOrgs(id)
        .filter((org) => shown.has(org.id))
        .map((org) => toNode(org.id, org.name)),
    };
  };

  const toggle = (keys: string[]) => {
    const added = keys.find((id) => !covered.has(id));
    const removed = value.orgIds.find((id) => !keys.includes(id));
    const next = added ? [...value.orgIds, added] : value.orgIds.filter((id) => id !== removed);
    onChange({ ...value, orgIds: compactOrgIds(next, value.includeChildren) });
  };

  return (
    <div className="mt-3">
      <div className="max-h-[min(320px,32vh)] overflow-y-auto rounded-[4px] border border-[color:var(--color-border-2)] px-3 py-2">
        <Tree
          checkable
          checkStrictly
          blockNode
          actionOnClick="check"
          defaultExpandedKeys={[...shown]}
          checkedKeys={[...covered]}
          onCheck={toggle}
          treeData={ORGANIZATIONS.filter((org) => !org.parentId && shown.has(org.id)).map((org) => toNode(org.id, org.name))}
        />
      </div>
      <Radio.Group
        className="mt-3"
        value={value.includeChildren}
        onChange={(includeChildren: boolean) =>
          onChange({ ...value, includeChildren, orgIds: compactOrgIds(value.orgIds, includeChildren) })
        }
        options={[
          { value: true, label: "所选组织和全部下级可见" },
          { value: false, label: "只有所选组织可见" },
        ]}
      />
      <p className={HINT_CLASS}>可以选你的主组织、兼职组织和项目所属组织，以及它们的各级上下级。</p>
    </div>
  );
}

export type MemberScope = { type: "member"; members: string[] };

/** 上架范围：公开发布，或任意一级有权限的组织。传了 members 才能指定成员。 */
export function PublishScopeField<Scope extends PublishScope | MemberScope = PublishScope>({
  value,
  onChange,
  person = CURRENT_USER,
  members,
}: {
  /** 放在 Form.Item 里时由它传入 */
  value?: Scope;
  onChange?: (value: Scope) => void;
  /** 按谁的权限列组织 */
  person?: string;
  members?: string[];
}) {
  const scope: PublishScope | MemberScope = value ?? PUBLIC_SCOPE;
  const change = (next: PublishScope | MemberScope) => onChange?.(next as Scope);

  return (
    <div className="min-w-0 flex-1">
      <Radio.Group
        value={scope.type}
        onChange={(type: MemberScope["type"] | PublishScope["type"]) =>
          change(type === "public" ? PUBLIC_SCOPE : type === "org" ? primaryOrgScope(person) : { type, members: [] })
        }
        options={[
          { value: "org", label: "指定组织" },
          ...(members ? [{ value: "member", label: "指定成员" }] : []),
          { value: "public", label: "公开发布" },
        ]}
      />
      {scope.type === "public" ? <p className={HINT_CLASS}>平台里的所有人都能看到，不限组织。</p> : null}
      {scope.type === "org" ? <OrgPicker key={person} value={scope} onChange={change} person={person} /> : null}
      {scope.type === "member" ? (
        <Select
          className="mt-3"
          mode="multiple"
          placeholder="请选择成员"
          value={scope.members}
          onChange={(next: string[]) => change({ type: "member", members: next })}
          options={members}
        />
      ) : null}
    </div>
  );
}
