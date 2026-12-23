"use client";

import { useState, type ReactNode } from "react";
import { Button, Input } from "@arco-design/web-react";
import { CopyBlock } from "@/components/agentos/shared/copy-block";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { createAccessKey } from "@/lib/agentos/access-key";

export interface ConnectedDevice {
  nodeName: string;
  frameworkVersion: string;
  bridgeVersion: string;
}

function Step({ index, title, children }: { index: number; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-4">
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[color:rgb(var(--primary-1))] text-[14px] leading-none font-semibold text-[color:rgb(var(--primary-6))]">
        {index}
      </span>
      <div className="min-w-0 flex-1 space-y-2 pb-6">
        <h3 className="text-[14px] leading-6 font-semibold text-[color:var(--color-text-1)]">{title}</h3>
        {children}
      </div>
    </li>
  );
}

const noteClassName = "text-[14px] leading-[22px] text-[color:var(--color-text-3)]";

/** 把一台电脑或服务器上的命令行 Agent 接进来。平台端纳管和使用端“我的电脑”共用。 */
export function ConnectDeviceSteps({
  frameworkKey,
  frameworkLabel,
  defaultNodeName = "my-computer",
  onConnected,
}: {
  frameworkKey: string;
  frameworkLabel: string;
  defaultNodeName?: string;
  onConnected: (device: ConnectedDevice) => void;
}) {
  const [accessKey, setAccessKey] = useState<string>();
  const [nodeName, setNodeName] = useState(defaultNodeName);
  const [checking, setChecking] = useState(false);
  const [device, setDevice] = useState<ConnectedDevice>();

  const check = () => {
    setChecking(true);
    window.setTimeout(() => {
      const connected = { nodeName, frameworkVersion: "0.9.2", bridgeVersion: "1.2.0" };
      setChecking(false);
      setDevice(connected);
      onConnected(connected);
    }, 1200);
  };

  const config = JSON.stringify(
    { nodeName, agent: frameworkKey, workspaces: ["~/work"], confirm: "before-write" },
    null,
    2
  );

  return (
    <ol>
      <Step index={1} title="生成接入凭证">
        {accessKey ? (
          <>
            <CopyBlock text={accessKey} label="接入凭证" />
            <p className={noteClassName}>只显示这一次，请先复制。丢了可以重新生成，旧的会失效。</p>
          </>
        ) : (
          <Button type="secondary" onClick={() => setAccessKey(createAccessKey())}>
            生成接入凭证
          </Button>
        )}
      </Step>
      <Step index={2} title="在那台电脑上安装桥接程序">
        <CopyBlock text="curl -fsSL https://ai.example.com/bridge/install.sh | sh" label="安装命令" />
        <p className={noteClassName}>需要已经装好 {frameworkLabel}。桥接程序主动连到平台，不用开放端口。</p>
      </Step>
      <Step index={3} title="写好本机配置">
        <label className="flex items-center gap-3">
          <span className="shrink-0 text-[14px] leading-[22px] text-[color:var(--color-text-2)]">这台电脑的名称</span>
          <Input value={nodeName} onChange={setNodeName} style={{ width: 240 }} disabled={Boolean(device)} />
        </label>
        <CopyBlock text={config} label="本机配置" />
        <p className={noteClassName}>
          保存为 ~/.af-bridge/config.json。workspaces 是允许它读写的目录，confirm 决定哪些操作要先问你。以后要改，改这个文件再重启桥接程序。
        </p>
      </Step>
      <Step index={4} title="启动并检查连接">
        <CopyBlock text={`AF_BRIDGE_KEY=${accessKey ?? "<接入凭证>"} af-bridge start`} label="启动命令" />
        {device ? (
          <ListTableStatusDot
            color={STATUS_DOT_COLOR.running}
            label={`已连接：${device.nodeName}，${frameworkLabel} ${device.frameworkVersion}`}
          />
        ) : (
          <Button type="secondary" loading={checking} disabled={!accessKey || !nodeName.trim()} onClick={check}>
            {checking ? "正在等待连接" : "检查连接"}
          </Button>
        )}
      </Step>
    </ol>
  );
}
