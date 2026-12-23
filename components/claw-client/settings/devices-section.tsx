"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Input, Modal } from "@arco-design/web-react";
import { Laptop, Pencil } from "lucide-react";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { ConnectDeviceSteps, type ConnectedDevice } from "@/components/agentos/shared/connect-device-steps";
import { FieldList } from "@/components/agentos/shared/field-list";
import { OptionCards } from "@/components/agentos/shared/option-cards";
import { AgentMark } from "@/components/claw-client/work/agent-mark";
import { agentNameError, defaultAgentName, useWorkAgents } from "@/components/claw-client/work/work-agents";
import { useWork } from "@/components/claw-client/work/work-store";
import { AGENT_KINDS, frameworkLabel } from "@/lib/agentos/agent-kinds";
import { currentTimestamp } from "@/lib/agentos/agent-store";
import { connectLocalAgent, removeMyDevice, useMyDevices } from "@/lib/agentos/my-devices";
import type { LocalAgent, MyDevice } from "@/lib/mock/claw-client/my-devices";
import { SettingsSectionLayout } from "./settings-section";

const FRAMEWORKS = AGENT_KINDS["local-cli"].frameworks ?? [];
const NAME_MAX = 20;
const errorClassName = "text-[12px] leading-[18px] text-[color:rgb(var(--danger-6))]";

function AddDevice({ onDone }: { onDone: () => void }) {
  const agents = useWorkAgents();
  const [framework, setFramework] = useState(FRAMEWORKS.find((item) => item.available)?.key ?? "");
  const [connected, setConnected] = useState<ConnectedDevice>();
  const [typedName, setTypedName] = useState<string>();
  const label = frameworkLabel("local-cli", framework) ?? framework;
  const name = typedName ?? defaultAgentName(label, agents);
  const nameError = agentNameError(name, agents);

  const finish = () => {
    if (!connected) return;
    connectLocalAgent(
      {
        id: `device-${connected.nodeName}`,
        name: connected.nodeName,
        nodeName: connected.nodeName,
        bridgeVersion: connected.bridgeVersion,
        online: true,
        lastSeen: currentTimestamp(),
      },
      {
        id: `local-${Date.now().toString(36)}`,
        name: name.trim(),
        framework,
        frameworkVersion: connected.frameworkVersion,
        workspaces: ["~/work"],
        confirmPolicy: "写操作前询问",
        sessions: [],
      },
    );
    onDone();
  };

  return (
    <SettingsSectionLayout title="添加电脑" description="把这台电脑上的命令行 Agent 接进来，之后在对话里用 @ 就能派任务。只有你自己能派。">
      <OptionCards
        columns={4}
        ariaLabel="Agent"
        value={framework}
        onChange={setFramework}
        options={FRAMEWORKS.map((item) => ({ value: item.key, title: item.label, disabled: !item.available, badge: item.available ? undefined : "后续支持" }))}
      />
      <div className="mt-6 flex items-start gap-3">
        <label htmlFor="local-agent-name" className="shrink-0 text-[14px] leading-8 text-[#292f42]">
          Agent 名称
        </label>
        <div>
          <Input id="local-agent-name" value={name} onChange={setTypedName} maxLength={NAME_MAX} status={nameError ? "error" : undefined} style={{ width: 280 }} />
          {nameError ? <p className={`mt-1 ${errorClassName}`}>{nameError}</p> : <p className="mt-1 text-[12px] leading-[18px] text-[#646c85]">按用途起名，方便在对话里选它、@ 它。之后可以改。</p>}
        </div>
      </div>
      <div className="mt-6">
        <ConnectDeviceSteps frameworkKey={framework} frameworkLabel={label} onConnected={setConnected} />
      </div>
      <div className="flex gap-2 pl-10">
        <Button type="primary" disabled={!connected || Boolean(nameError)} onClick={finish}>
          完成
        </Button>
        <Button type="secondary" onClick={onDone}>
          取消
        </Button>
      </div>
    </SettingsSectionLayout>
  );
}

/** 电脑上的一个 Agent：名称、能动哪些目录、有哪些会话。 */
function DeviceAgent({ agent, online }: { agent: LocalAgent; online: boolean }) {
  const router = useRouter();
  const { agents, renameAgent } = useWork();
  /** 正在改的名称；没有值就是没在改 */
  const [draft, setDraft] = useState<string>();
  const label = frameworkLabel("local-cli", agent.framework) ?? agent.framework;
  const error = draft === undefined ? undefined : agentNameError(draft, agents.filter((item) => item.id !== agent.id));
  const save = () => {
    if (draft === undefined || error) return;
    if (draft.trim() !== agent.name) renameAgent(agent.id, draft.trim());
    setDraft(undefined);
  };

  return (
    <li className="mt-4 border-t border-[#ebeef5] pt-4">
      <div className="flex items-start gap-3">
        <AgentMark agent={{ id: agent.id, kind: "local-cli" }} size={36} />
        <div className="min-w-0 flex-1">
          {draft === undefined ? (
            <div className="flex items-center gap-1">
              <h4 className="truncate text-[14px] leading-[22px] font-semibold text-[#0f131f]">{agent.name}</h4>
              <button
                type="button"
                aria-label={`修改“${agent.name}”的名称`}
                onClick={() => setDraft(agent.name)}
                className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-[6px] text-[#646c85] hover:bg-[rgba(15,19,31,0.05)]"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="mb-1">
              <div className="flex items-center gap-2">
                <Input
                  autoFocus
                  aria-label="Agent 名称"
                  value={draft}
                  onChange={setDraft}
                  onPressEnter={save}
                  maxLength={NAME_MAX}
                  status={error ? "error" : undefined}
                  style={{ width: 240 }}
                />
                <Button type="primary" disabled={Boolean(error)} onClick={save}>
                  保存
                </Button>
                <Button type="secondary" onClick={() => setDraft(undefined)}>
                  取消
                </Button>
              </div>
              {error ? <p className={`mt-1 ${errorClassName}`}>{error}</p> : null}
            </div>
          )}
          <p className="text-[12px] leading-[18px] text-[#646c85]">
            {label} {agent.frameworkVersion}
          </p>
        </div>
        <Button type="secondary" disabled={!online} onClick={() => router.push(`/claw-client?agentId=${encodeURIComponent(agent.id)}`)}>
          开始对话
        </Button>
      </div>
      <div className="mt-3 pl-12">
        <FieldList
          fields={[
            { label: "允许读写", value: agent.workspaces.join("、") },
            { label: "操作确认", value: agent.confirmPolicy },
          ]}
        />
        {agent.sessions.length ? (
          <>
            <h5 className="mt-3 text-[14px] leading-[22px] text-[#646c85]">电脑上的会话</h5>
            <ul>
              {agent.sessions.map((session) => (
                <li key={session.id} className="flex items-center justify-between gap-4 py-1 text-[14px] leading-[22px]">
                  <span className="min-w-0 truncate text-[#292f42]">{session.title}</span>
                  <span className="shrink-0 text-[12px] text-[#646c85] tabular-nums">
                    {session.turns} 轮 · {session.updatedAt}
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </div>
    </li>
  );
}

function DeviceCard({ device }: { device: MyDevice }) {
  return (
    <article className="rounded-[12px] border border-[#dfe2eb] bg-white p-5">
      <header className="flex flex-wrap items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[#edf5ff] text-[#184ff2]">
          <Laptop className="h-5 w-5" strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[16px] leading-6 font-semibold text-[#0f131f]">{device.name}</h3>
          <ListTableStatusDot color={device.online ? STATUS_DOT_COLOR.running : STATUS_DOT_COLOR.stopped} label={device.online ? "在线" : `离线，最后在线 ${device.lastSeen}`} />
        </div>
        <Button
          type="secondary"
          onClick={() =>
            Modal.confirm({
              title: "移除电脑",
              content: `移除后不能再给“${device.name}”上的${device.agents.map((agent) => `“${agent.name}”`).join("")}派任务，这台电脑的接入凭证会失效。电脑上的文件不受影响。`,
              okText: "移除",
              onOk: () => removeMyDevice(device.id),
            })
          }
        >
          移除
        </Button>
      </header>
      <div className="mt-4 border-t border-[#ebeef5] pt-4">
        <FieldList
          fields={[
            { label: "节点名", value: device.nodeName },
            { label: "桥接程序", value: device.bridgeVersion },
          ]}
        />
      </div>
      <ul>
        {device.agents.map((agent) => (
          <DeviceAgent key={agent.id} agent={agent} online={device.online} />
        ))}
      </ul>
      <div className="mt-4 border-t border-[#ebeef5] pt-3 text-[13px] leading-5 text-[#646c85]">
        <p>要改允许读写的目录或操作确认，在那台电脑上改 ~/.af-bridge/config.json，再重启桥接程序。</p>
        <p>会话只同步标题、轮数和时间，内容留在电脑上。</p>
      </div>
    </article>
  );
}

/** 设置 · 我的电脑。 */
export function DevicesSection() {
  const devices = useMyDevices();
  const [adding, setAdding] = useState(false);
  if (adding) return <AddDevice onDone={() => setAdding(false)} />;
  return (
    <SettingsSectionLayout
      title="我的电脑"
      description="你接入的电脑，和每台电脑上的 Agent。任务在那台电脑上运行，只接你自己派的。"
      extra={
        <Button type="primary" onClick={() => setAdding(true)}>
          添加电脑
        </Button>
      }
    >
      <div className="space-y-4">
        {devices.map((device) => (
          <DeviceCard key={device.id} device={device} />
        ))}
        {!devices.length ? <p className="rounded-[12px] border border-dashed border-[#dfe2eb] py-12 text-center text-[14px] text-[#646c85]">还没有接入电脑</p> : null}
      </div>
    </SettingsSectionLayout>
  );
}
