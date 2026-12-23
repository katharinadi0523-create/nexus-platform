"use client";

import Link from "next/link";
import { Grid, Select } from "@arco-design/web-react";
import { latestReady, useEnvironmentState, type EnvironmentBinding, type EnvironmentRecord } from "@/lib/mock/agentos/environments";

export type EnvironmentChoice = Pick<EnvironmentBinding, "environmentId" | "version">;

/** 能不能选：自托管的要连着，其他的要有可用版本。 */
function isUsable(env: EnvironmentRecord) {
  return env.host ? env.host.connected : Boolean(latestReady(env));
}

function note(env: EnvironmentRecord) {
  if (env.host) return env.host.connected ? env.host.location : "未连接";
  const config = latestReady(env)?.config;
  return config ? `${config.spec}，${config.storage}` : "没有可用版本";
}

export function requireEnvironment(value: EnvironmentChoice | undefined, callback: (error?: string) => void) {
  callback(value?.environmentId ? undefined : "请选择环境");
}

/** 选环境和版本。可以当表单控件用。 */
export function EnvironmentSelect({ value, onChange }: { value?: EnvironmentChoice; onChange?: (value: EnvironmentChoice) => void }) {
  const { environments } = useEnvironmentState();
  const env = environments.find((item) => item.id === value?.environmentId);
  const latest = env && latestReady(env);

  return (
    <>
      <Grid.Row gutter={16}>
        <Grid.Col span={14}>
          <Select aria-label="环境" placeholder="请选择环境" value={value?.environmentId} onChange={(environmentId: string) => onChange?.({ environmentId, version: "latest" })}>
            {environments.map((item) => (
              <Select.Option key={item.id} value={item.id} disabled={!isUsable(item)}>
                {item.name}
                <span className="ml-2 text-[12px] text-[color:var(--color-text-3)]">{note(item)}</span>
              </Select.Option>
            ))}
          </Select>
        </Grid.Col>
        {env?.versions.length ? (
          <Grid.Col span={10}>
            <Select aria-label="环境版本" value={value?.version} onChange={(version: number | "latest") => onChange?.({ environmentId: env.id, version })}>
              <Select.Option value="latest">跟随最新{latest ? `（现在是 v${latest.version}）` : ""}</Select.Option>
              {env.versions
                .filter((item) => item.status === "ready")
                .map((item) => (
                  <Select.Option key={item.version} value={item.version}>
                    固定 v{item.version}
                  </Select.Option>
                ))}
            </Select>
          </Grid.Col>
        ) : null}
      </Grid.Row>
      <p className="mt-1 text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
        没有合适的？
        <Link href="/environments/create" target="_blank" className="text-[color:rgb(var(--primary-6))] no-underline">
          新建环境
        </Link>
      </p>
    </>
  );
}
