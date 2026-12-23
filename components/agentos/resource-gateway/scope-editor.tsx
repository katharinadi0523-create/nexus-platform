"use client";

import { Checkbox, Radio } from "@arco-design/web-react";
import {
  EMPTY_GATEWAY_SCOPES,
  GATEWAY_RESOURCE_KINDS,
  GATEWAY_RESOURCES,
  GATEWAY_SCOPE_OPTIONS,
  type GatewayResourceKind,
  type GatewayScope,
  type GatewayScopeMode,
  type GatewayScopes,
} from "@/lib/mock/agentos/resource-gateway";

/** 选一个 Key 能用哪些资源。可以当表单控件用。 */
export function ScopeEditor({
  value = EMPTY_GATEWAY_SCOPES,
  onChange,
}: {
  value?: GatewayScopes;
  onChange?: (value: GatewayScopes) => void;
}) {
  const patch = (kind: GatewayResourceKind, next: Partial<GatewayScope>) =>
    onChange?.({ ...value, [kind]: { ...value[kind], ...next } });

  return (
    <div className="flex flex-col divide-y divide-[color:var(--yb-border-2)] rounded-[4px] border border-[color:var(--yb-border-2)]">
      {GATEWAY_RESOURCE_KINDS.map(({ key, label, allHint }) => {
        const scope = value[key];
        return (
          <div key={key} role="group" aria-label={`${label}开放范围`} className="flex flex-col gap-3 px-4 py-3">
            <div className="flex min-h-8 items-center justify-between gap-4">
              <span className="text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">{label}</span>
              <Radio.Group
                type="button"
                value={scope.mode}
                options={GATEWAY_SCOPE_OPTIONS}
                onChange={(mode: GatewayScopeMode) => patch(key, { mode })}
              />
            </div>
            {scope.mode === "all" ? (
              <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">{allHint}</p>
            ) : null}
            {scope.mode === "specified" ? (
              <Checkbox.Group
                value={scope.selectedIds}
                onChange={(selectedIds) => patch(key, { selectedIds: selectedIds as string[] })}
              >
                <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                  {GATEWAY_RESOURCES[key].map((resource) => (
                    <Checkbox key={resource.id} value={resource.id}>
                      {resource.name}
                    </Checkbox>
                  ))}
                </div>
              </Checkbox.Group>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
