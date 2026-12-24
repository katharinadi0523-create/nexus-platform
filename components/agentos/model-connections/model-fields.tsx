"use client";

import { Select } from "@arco-design/web-react";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { PRESET_MODEL_IDS } from "@/lib/model-schemas";
import { useModelConnections, type ModelConnection } from "@/lib/mock/agentos/model-connections";
import { modelRef, parseModelRef, SERVICE_HEALTH_LABEL, useModelRoutes, type ModelRef, type ServiceHealth } from "@/lib/mock/agentos/model-routes";

const HEALTH_COLOR: Record<ServiceHealth, string> = {
  normal: STATUS_DOT_COLOR.success,
  slow: STATUS_DOT_COLOR.warning,
  down: STATUS_DOT_COLOR.failed,
  unknown: STATUS_DOT_COLOR.stopped,
};

export function ServiceHealthDot({ health }: { health: ServiceHealth }) {
  return <ListTableStatusDot color={HEALTH_COLOR[health]} label={SERVICE_HEALTH_LABEL[health]} />;
}

/** “qwen4-35b-a3b（通义对话服务）” */
export function modelRefLabel(connections: ModelConnection[], ref: ModelRef) {
  const { connectionId, modelId } = parseModelRef(ref);
  const connection = connections.find((item) => item.id === connectionId);
  return `${modelId}（${connection?.name ?? "服务已删除"}）`;
}

/** 选一个已接入的对话模型。可以当表单控件用。 */
export function ModelRefSelect({ value, onChange, imageOnly, placeholder = "请选择模型", ariaLabel }: { value?: ModelRef; onChange?: (value: ModelRef) => void; imageOnly?: boolean; placeholder?: string; ariaLabel?: string }) {
  const connections = useModelConnections();
  return (
    <Select value={value || undefined} onChange={onChange} placeholder={placeholder} aria-label={ariaLabel}>
      {connections
        .filter((connection) => !imageOnly || connection.imageInput)
        .flatMap((connection) => {
          const models = connection.models.filter((item) => item.kind === "chat");
          if (!models.length) return [];
          return [
            <Select.OptGroup key={connection.id} label={connection.name}>
              {models.map((item) => (
                <Select.Option key={item.modelId} value={modelRef(connection.id, item.modelId)}>
                  {item.modelId}
                </Select.Option>
              ))}
            </Select.OptGroup>,
          ];
        })}
    </Select>
  );
}

/** 智能体用哪个模型：选一条路由，或者固定用一个模型。 */
export function AgentModelSelect({ value, onChange }: { value?: string; onChange?: (value: string) => void }) {
  const routes = useModelRoutes().filter((route) => route.enabled || route.name === value);
  return (
    <Select value={value} onChange={onChange} placeholder="请选择模型">
      <Select.OptGroup label="模型路由（出问题时自动换备选）">
        {routes.map((route) => (
          <Select.Option key={route.id} value={route.name}>
            {route.name}
          </Select.Option>
        ))}
      </Select.OptGroup>
      <Select.OptGroup label="固定用一个模型">
        {PRESET_MODEL_IDS.map((id) => (
          <Select.Option key={id} value={id}>
            {id}
          </Select.Option>
        ))}
      </Select.OptGroup>
    </Select>
  );
}
