"use client";

import { createBrowserStore } from "@/lib/agentos/browser-store";
import { MY_DEVICES, type LocalAgent, type MyDevice } from "@/lib/mock/claw-client/my-devices";

const store = createBrowserStore<MyDevice[]>("claw-client.devices.v3", MY_DEVICES);

export const useMyDevices = store.use;
export const getMyDevices = store.get;

/** 接入电脑上的一个 Agent。这台电脑已经接过的话，加到它下面。 */
export function connectLocalAgent(device: Omit<MyDevice, "agents">, agent: LocalAgent) {
  store.set((current) => {
    const known = current.find((item) => item.nodeName === device.nodeName);
    if (!known) return [{ ...device, agents: [agent] }, ...current];
    return current.map((item) => (item === known ? { ...device, id: known.id, name: known.name, agents: [...known.agents, agent] } : item));
  });
}

export function renameLocalAgent(id: string, name: string) {
  store.set((current) => current.map((device) => ({ ...device, agents: device.agents.map((agent) => (agent.id === id ? { ...agent, name } : agent)) })));
}

export function removeMyDevice(id: string) {
  store.set((current) => current.filter((item) => item.id !== id));
}
