"use client";

import { useEffect, useMemo, useState } from "react";
import { buildConnectorTools, buildSkillFiles, recommendOutput, shortSummary, skillDescription, OUTPUT_LABEL, type CapabilityAudience, type CapabilityOutput, type ConnectorTool } from "@/lib/agentos/api-capability";
import { parseApiDoc, type ApiDoc, type ApiOperation } from "@/lib/agentos/api-doc";
import { currentTimestamp } from "@/lib/agentos/agent-store";
import { saveGeneratedConnector, saveGeneratedSkill } from "@/lib/agentos/generated-capabilities";

export type FromApiStep = "doc" | "scope" | "output" | "credential" | "building" | "ready" | "saved";

const STEP_ORDER: readonly FromApiStep[] = ["doc", "scope", "output", "credential", "building", "ready", "saved"];

export interface Note {
  id: number;
  from: "user" | "agent";
  text: string;
}

/** 名字只能用小写字母、数字和连字符。 */
export const isValidCapabilityName = (name: string) => /^[a-z][a-z0-9-]{1,48}$/.test(name);

/** 用户说的是哪个接口：写了名字就按名字，否则看和说明重合最长的一段，至少三个字。 */
function findMentioned(text: string, operations: ApiOperation[]) {
  const overlap = (summary: string) => {
    for (let size = summary.length; size >= 3; size -= 1) {
      for (let start = 0; start + size <= summary.length; start += 1) {
        if (text.includes(summary.slice(start, start + size))) return size;
      }
    }
    return 0;
  };
  const byName = operations.find((item) => text.includes(item.id));
  if (byName) return byName;
  const ranked = operations.map((item) => ({ item, size: overlap(item.summary) })).sort((a, b) => b.size - a.size);
  return ranked[0]?.size && ranked[0].size !== ranked[1]?.size ? ranked[0].item : undefined;
}

/** 从 API 创建的全过程。每一步的选择都在这里，左边对话和右边结果都从它取。 */
export function useFromApi() {
  const [step, setStep] = useState<FromApiStep>("doc");
  const [source, setSource] = useState("");
  const [doc, setDoc] = useState<ApiDoc | null>(null);
  const [operationIds, setOperationIds] = useState<string[]>([]);
  const [audience, setAudience] = useState<CapabilityAudience>("claw");
  const [output, setOutput] = useState<CapabilityOutput>("skill");
  const [credentialId, setCredentialId] = useState<string>();
  const [name, setName] = useState("");
  const [approvals, setApprovals] = useState<Record<string, ConnectorTool["approval"]>>({});
  const [notes, setNotes] = useState<Note[]>([]);

  const operations = useMemo(() => doc?.operations.filter((item) => operationIds.includes(item.id)) ?? [], [doc, operationIds]);
  const advice = useMemo(() => (doc && operations.length ? recommendOutput(doc, operations, audience) : null), [doc, operations, audience]);
  const files = useMemo(() => (doc && operations.length ? buildSkillFiles(doc, operations, name) : []), [doc, operations, name]);
  const tools = useMemo(() => buildConnectorTools(operations).map((tool) => ({ ...tool, approval: approvals[tool.name] ?? tool.approval })), [operations, approvals]);

  useEffect(() => {
    if (step !== "building") return;
    const timer = window.setTimeout(() => setStep("ready"), 1600);
    return () => window.clearTimeout(timer);
  }, [step]);

  const note = (from: Note["from"], text: string) => setNotes((current) => [...current, { id: current.length, from, text }]);
  const after = (target: FromApiStep) => STEP_ORDER.indexOf(step) > STEP_ORDER.indexOf(target);

  const readDoc = (text: string, label: string) => {
    const parsed = parseApiDoc(text);
    note("user", label);
    if (!parsed) {
      note("agent", "这里面没找到接口。请贴上接口地址、方法和参数，或者放一份 OpenAPI 文件。");
      return;
    }
    setNotes([]);
    setSource(label);
    setDoc(parsed);
    setName(parsed.slug);
    setOperationIds(parsed.operations.map((item) => item.id));
    setStep("scope");
  };

  const confirmScope = () => {
    if (!advice) return;
    setOutput(advice.output);
    setStep("output");
  };

  const confirmOutput = () => setStep(doc?.auth ? "credential" : "building");

  /** 做好以后，用一句话接着改。 */
  const revise = (text: string) => {
    note("user", text);
    const rename = text.match(/(?:改名|名字|名称)[为成叫改到是：:\s]*([a-z][a-z0-9-]+)/i)?.[1]?.toLowerCase();
    if (rename) {
      setName(rename);
      note("agent", `名字改成 ${rename} 了，文件里的名字也一起改了。`);
      return;
    }
    const target = findMentioned(text, doc?.operations ?? []);
    if (target && /去掉|删掉|不要|移除/.test(text)) {
      if (operationIds.length === 1 && operationIds[0] === target.id) {
        note("agent", "只剩这一个接口了，去掉就没有内容了。");
        return;
      }
      setOperationIds((current) => current.filter((id) => id !== target.id));
      note("agent", `去掉了“${shortSummary(target)}”。`);
      return;
    }
    if (target && /加上|加回|增加|需要/.test(text)) {
      setOperationIds((current) => (current.includes(target.id) ? current : [...current, target.id]));
      note("agent", `加上了“${shortSummary(target)}”。`);
      return;
    }
    note("agent", "可以这样告诉我：去掉某个接口、加上某个接口，或者改名为 weather-query。");
  };

  const save = () => {
    if (!doc || !isValidCapabilityName(name)) return false;
    const base = {
      id: `api-${output}-${name}`,
      name,
      displayName: doc.title.replace(/接口$/, ""),
      description: skillDescription(doc, operations),
      host: doc.host,
      credentialId,
      createdAt: currentTimestamp(),
    };
    if (output === "skill") saveGeneratedSkill({ ...base, envKey: doc.auth?.envKey, files });
    else saveGeneratedConnector({ ...base, tools, published: false });
    note("agent", `已保存到${OUTPUT_LABEL[output]}。`);
    setStep("saved");
    return true;
  };

  return {
    step,
    after,
    source,
    doc,
    operations,
    operationIds,
    setOperationIds,
    audience,
    setAudience,
    advice,
    output,
    setOutput,
    credentialId,
    setCredentialId,
    name,
    setName,
    files,
    tools,
    setApproval: (tool: string, approval: ConnectorTool["approval"]) => setApprovals((current) => ({ ...current, [tool]: approval })),
    notes,
    readDoc,
    confirmScope,
    confirmOutput,
    confirmCredential: () => setStep("building"),
    revise,
    save,
    restart: () => {
      setStep("doc");
      setDoc(null);
      setNotes([]);
      setCredentialId(undefined);
      setApprovals({});
      setAudience("claw");
    },
  };
}

export type FromApi = ReturnType<typeof useFromApi>;

